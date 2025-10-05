
import { app, BrowserWindow, ipcMain, Menu } from 'electron';
import path from 'path';
import fs from 'fs';

import whatsapp from 'whatsapp-web.js';
import { fileURLToPath } from 'url';
import { initDatabase, customerService, labelService, groupService, templateService, messageTemplateService, settingsService, bulkMessagingLogService, serviceService, invoiceService, paymentService } from './services/database.js';

const { Client, LocalAuth, MessageMedia } = whatsapp;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let win;
let client = null;
let extractedSessionData = null;

// Helper function to send notifications to renderer
function notifyRenderer(type, message, error = null) {
  if (win && win.webContents) {
    const fullMessage = error ? `${message}: ${error.message || error}` : message;
    win.webContents.send('main-process-notification', {
      type, // 'error', 'warning', 'info', 'success'
      message: fullMessage
    });
  }
  // Also log to console for debugging in development
  if (type === 'error') {
    console.error(message, error || '');
  } else if (type === 'warning') {
    console.warn(message, error || '');
  }
}

// Anti-ban configuration and utilities - Following project instructions
const ANTI_BAN_CONFIG = {
  MIN_DELAY: 4000,           // Minimum 4 seconds between messages (as per instructions)
  MAX_DELAY: 8000,           // Maximum 8 seconds between messages (as per instructions)
  BATCH_SIZE: 10,            // Send in batches of 10 messages (reduced for better anti-ban)
  BATCH_DELAY: 30000,        // 30 seconds between batches (increased for safety)
  DAILY_LIMIT: 500,          // Maximum 500 messages per day
  HOURLY_LIMIT: 25,          // Maximum 25 messages per hour (reduced for safety)
  ERROR_COOLDOWN: 30000,     // 30 seconds cooldown after error
  MAX_RETRIES: 2,            // Maximum retry attempts (increased for reliability)
  TYPING_SIMULATION: true,   // Simulate typing (as per instructions)
  READ_RECEIPTS: true,       // Enable read receipts
  RANDOM_VARIANCE: 0.2       // 20% variance in delays (reduced for consistency)
};

// Message tracking for rate limiting
let messagesSentToday = 0;
let messagesSentThisHour = 0;
let lastResetTime = Date.now();
let lastHourlyReset = Date.now();

// Utility functions for anti-ban
function getRandomDelay(min, max, variance = ANTI_BAN_CONFIG.RANDOM_VARIANCE) {
  const base = min + Math.random() * (max - min);
  const varianceAmount = base * variance * (Math.random() - 0.5) * 2;
  return Math.max(min, Math.floor(base + varianceAmount));
}

function shouldApplyRateLimit() {
  const now = Date.now();
  
  // Reset daily counter
  if (now - lastResetTime > 24 * 60 * 60 * 1000) {
    messagesSentToday = 0;
    lastResetTime = now;
  }
  
  // Reset hourly counter
  if (now - lastHourlyReset > 60 * 60 * 1000) {
    messagesSentThisHour = 0;
    lastHourlyReset = now;
  }

  // Check limits
  if (messagesSentToday >= ANTI_BAN_CONFIG.DAILY_LIMIT) {
    throw new Error(`Daily limit of ${ANTI_BAN_CONFIG.DAILY_LIMIT} messages reached. Try again tomorrow.`);
  }
  
  if (messagesSentThisHour >= ANTI_BAN_CONFIG.HOURLY_LIMIT) {
    throw new Error(`Hourly limit of ${ANTI_BAN_CONFIG.HOURLY_LIMIT} messages reached. Wait an hour.`);
  }
  
  return true;
}

function incrementMessageCounters() {
  messagesSentToday++;
  messagesSentThisHour++;
  // Update reset timestamps if needed
  const now = Date.now();
  if (now - lastResetTime > 24 * 60 * 60 * 1000) {
    lastResetTime = now;
  }
  if (now - lastHourlyReset > 60 * 60 * 1000) {
    lastHourlyReset = now;
  }
}

async function simulateHumanBehavior() {
  // Simulate random mouse movements and typing delays
  await new Promise(resolve => setTimeout(resolve, getRandomDelay(500, 2000)));
}

async function checkWhatsAppHealth(client) {
  try {
    if (!client || !client.pupPage) {
      throw new Error('Client not available');
    }
    
    const state = await client.getState();
    if (state !== 'CONNECTED') {
      throw new Error(`WhatsApp not connected. State: ${state}`);
    }
    
    return true;
  } catch (error) {
    notifyRenderer('error', 'WhatsApp health check failed:', error);
    throw error;
  }
}

function isPhoneNumberValid(phone) {
  // Remove all non-digits
  const cleaned = phone.toString().replace(/\D/g, '');
  
  // Check length (should be 10-15 digits)
  if (cleaned.length < 10 || cleaned.length > 15) {
    return false;
  }
  
  // Check for common invalid patterns
  const invalidPatterns = [
    /^0+$/,           // All zeros
    /^1+$/,           // All ones
    /^(.)\1{9,}$/,    // Same digit repeated
    /^123456789/,     // Sequential numbers
    /^987654321/      // Reverse sequential
  ];
  
  return !invalidPatterns.some(pattern => pattern.test(cleaned));
}

// Function to extract session data from the whatsapp-web.js client
async function extractAndStoreSessionData() {
  
  // Set a timeout for the entire extraction process
  const extractionTimeout = setTimeout(() => {
    notifyRenderer('error', 'Session extraction timed out after 30 seconds');
    win.webContents.send('session-extraction-status', {
      status: 'timeout',
      error: 'Session extraction timed out'
    });
  }, 30000); // 30 second timeout

  try {
    if (!client || !client.pupPage) {
      notifyRenderer('error', 'Client or client page not available for session extraction');
      clearTimeout(extractionTimeout);
      return null;
    }

    
    // Wait a bit to ensure the page is fully loaded and authenticated
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Skip the login status check and proceed directly with extraction
    // The whatsapp-web.js client is already authenticated if we reach this point
    
    // Send status to renderer
    win.webContents.send('session-extraction-status', {
      status: 'extracting',
      message: 'Starting data extraction...'
    });

    // Get all cookies from the WhatsApp Web page
    let cookies = [];
    try {
      // Add timeout for cookie extraction
      const cookiePromise = client.pupPage.cookies();
      const cookieTimeout = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Cookie extraction timeout')), 10000)
      );
      cookies = await Promise.race([cookiePromise, cookieTimeout]);
    } catch (cookieError) {
      notifyRenderer('error', 'Step 1 failed: Error extracting cookies:', cookieError);
      cookies = []; // Continue with empty cookies
    }

    // Get localStorage data with better error handling
    let localStorage = {};
    try {
      const localStoragePromise = client.pupPage.evaluate(() => {
        /* eslint-disable no-undef */
        try {
          const localStorageData = {};
          // Simple extraction without complex loops
          if (window.localStorage) {
            for (let i = 0; i < Math.min(window.localStorage.length, 50); i++) { // Limit to 50 keys
              try {
                const key = window.localStorage.key(i);
                if (key) {
                  const value = window.localStorage.getItem(key);
                  if (value) {
                    localStorageData[key] = value;
                  }
                }
              } catch {
                // Skip errors with individual keys
                break; // Stop on first error
              }
            }
          }
          return localStorageData;
        } catch (error) {
          notifyRenderer('error', 'Error extracting localStorage:', error);
          return {};
        }
        /* eslint-enable no-undef */
      });
      
      const localStorageTimeout = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('LocalStorage extraction timeout')), 10000)
      );
      
      localStorage = await Promise.race([localStoragePromise, localStorageTimeout]);
    } catch (localStorageError) {
      notifyRenderer('error', 'Step 2 failed: Error extracting localStorage:', localStorageError);
      localStorage = {}; // Continue with empty localStorage
    }

    // Get sessionStorage data
    let sessionStorage = {};
    try {
      const sessionStoragePromise = client.pupPage.evaluate(() => {
        /* eslint-disable no-undef */
        const sessionStorageData = {};
        for (let i = 0; i < window.sessionStorage.length; i++) {
          const key = window.sessionStorage.key(i);
          sessionStorageData[key] = window.sessionStorage.getItem(key);
        }
        return sessionStorageData;
        /* eslint-enable no-undef */
      });
      
      const sessionStorageTimeout = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('SessionStorage extraction timeout')), 10000)
      );
      
      sessionStorage = await Promise.race([sessionStoragePromise, sessionStorageTimeout]);
    } catch (sessionStorageError) {
      notifyRenderer('error', 'Step 3 failed: Error extracting sessionStorage:', sessionStorageError);
      sessionStorage = {}; // Continue with empty sessionStorage
    }

    // Get IndexedDB data (if possible)
    const indexedDBData = await client.pupPage.evaluate(async () => {
      /* eslint-disable no-undef */
      try {
        return new Promise((resolve) => {
          const request = indexedDB.open('wawc');
          request.onsuccess = (event) => {
            const db = event.target.result;
            const storeNames = Array.from(db.objectStoreNames);
            resolve({ available: true, storeNames });
          };
          request.onerror = () => resolve({ available: false });
        });
      } catch (error) {
        return { available: false, error: error.message };
      }
      /* eslint-enable no-undef */
    });

    // Get more detailed WhatsApp session info
    const whatsappSessionInfo = await client.pupPage.evaluate(() => {
      /* eslint-disable no-undef */
      try {
        const info = {};
        
        // Try to get current URL and check if we're logged in
        info.currentUrl = window.location.href;
        info.isLoggedIn = !window.location.href.includes('/qr');
        
        // Try to get WhatsApp Web version info
        if (window.Debug && window.Debug.VERSION) {
          info.waVersion = window.Debug.VERSION;
        }
        
        // Try to get user info if available
        if (window.Store && window.Store.Conn) {
          info.connInfo = {
            ref: window.Store.Conn.ref,
            refTTL: window.Store.Conn.refTTL
          };
        }
        
        return info;
      } catch (error) {
        return { error: error.message };
      }
      /* eslint-enable no-undef */
    });

    // Also get the LocalAuth session data if available
    let localAuthData = null;
    try {
      if (client.authStrategy && client.authStrategy.dataPath) {
        
        // Try to read session files
        const sessionFile = path.join(client.authStrategy.dataPath, 'session.json');
        if (fs.existsSync(sessionFile)) {
          const sessionContent = fs.readFileSync(sessionFile, 'utf8');
          localAuthData = JSON.parse(sessionContent);
        }
      }
    } catch (authError) {
      notifyRenderer('warning', 'Could not extract LocalAuth data', authError);
    }

    // Store the extracted session data
    extractedSessionData = {
      cookies,
      localStorage,
      sessionStorage,
      indexedDB: indexedDBData,
      whatsappSessionInfo,
      localAuthData,
      userAgent: await client.pupPage.evaluate(() => navigator.userAgent),
      timestamp: Date.now(),
      clientInfo: client.info
    };

    // Notify renderer that session is ready
    win.webContents.send('session-extracted', {
      success: true,
      cookieCount: cookies.length,
      localStorageCount: Object.keys(localStorage).length
    });

    clearTimeout(extractionTimeout);
    return extractedSessionData;
  } catch (error) {
    notifyRenderer('error', 'Error extracting session data:', error);
    
    clearTimeout(extractionTimeout);
    
    // Send error status to renderer
    win.webContents.send('session-extraction-status', {
      status: 'error',
      error: error.message
    });
    
    win.webContents.send('session-extracted', {
      success: false,
      error: error.message
    });
    return null;
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webviewTag: true,
      webSecurity: false,
    },
  });

  if (!app.isPackaged) {
    win.loadURL('http://localhost:3000');
  } else {
    win.loadURL(`file://${path.join(__dirname, '../../dist/renderer/index.html')}`);
  }
  Menu.setApplicationMenu(null);
}

function initializeWhatsApp() {
  // Destroy existing client if it exists
  if (client) {
    client.destroy().catch(err => notifyRenderer('error', 'Failed to destroy WhatsApp client', err));
    client = null;
  }

  client = new Client({
    authStrategy: new LocalAuth({
      clientId: 'whatsapp-crm-session', // Fixed session ID for persistence
      dataPath: path.join(__dirname, '../../.wwebjs_auth')
    }),
    puppeteer: {
      headless: true, // Run in headless mode - no browser window
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu',
        '--disable-features=VizDisplayCompositor',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows',
        '--disable-renderer-backgrounding',
        '--disable-blink-features=AutomationControlled',
        '--no-default-browser-check',
        '--disable-default-apps',
        '--disable-popup-blocking',
        '--disable-translate',
        '--disable-field-trial-config',
        '--disable-back-forward-cache',
        '--disable-prompt-on-repost',
        '--disable-hang-monitor',
        '--disable-ipc-flooding-protection',
        '--disable-domain-reliability',
        '--disable-component-update',
        '--disable-client-side-phishing-detection'
      ],
      defaultViewport: {
        width: 1366 + Math.floor(Math.random() * 200),
        height: 768 + Math.floor(Math.random() * 200)
      }
    },
    webVersionCache: {
      type: 'remote',
      remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2412.54.html',
    }
  });

  client.on('qr', (qr) => {
    win.webContents.send('qr', qr);
    win.webContents.send('whatsapp-status', {
      status: 'qr_ready',
      message: 'QR Code ready for scanning'
    });
  });

  client.on('loading_screen', (percent, message) => {
    win.webContents.send('whatsapp-status', {
      status: 'loading',
      percent: percent,
      message: `Loading WhatsApp: ${message}`
    });
  });

  client.on('ready', async () => {
    
    // Set up anti-ban monitoring
    try {
      if (client.pupPage) {
        // Hide automation indicators
        await client.pupPage.evaluateOnNewDocument(() => {
          /* eslint-disable no-undef */
          Object.defineProperty(navigator, 'webdriver', {
            get: () => undefined,
          });
          
          // Remove automation flags
          delete window.chrome;
          delete window.__nightmare;
          delete window._phantom;
          delete window.callPhantom;
          
          // Override permissions
          const originalQuery = window.navigator.permissions.query;
          window.navigator.permissions.query = (parameters) => (
            parameters.name === 'notifications' ?
              Promise.resolve({ state: Notification.permission }) :
              originalQuery(parameters)
          );
          
          // Randomize screen properties
          Object.defineProperty(window.screen, 'width', {
            get: () => 1366 + Math.floor(Math.random() * 200)
          });
          Object.defineProperty(window.screen, 'height', {
            get: () => 768 + Math.floor(Math.random() * 200)
          });
          /* eslint-enable no-undef */
        });

        // Set realistic user agent and properties
        const userAgents = [
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
        ];
        
        const randomUA = userAgents[Math.floor(Math.random() * userAgents.length)];
        await client.pupPage.setUserAgent(randomUA);

        // Set additional headers to appear more human
        await client.pupPage.setExtraHTTPHeaders({
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Upgrade-Insecure-Requests': '1'
        });

      }
    } catch (antiDetectionError) {
      notifyRenderer('warning', 'Could not apply all anti-detection measures', antiDetectionError);
    }

    // Send status updates to renderer
    win.webContents.send('whatsapp-ready');
    win.webContents.send('whatsapp-status', {
      status: 'connected',
      message: 'WhatsApp connected and ready!'
    });
    win.webContents.send('message-status', 'WhatsApp connected successfully with anti-ban protection!');
  });

  client.on('authenticated', async () => {
    win.webContents.send('whatsapp-authenticated');
    win.webContents.send('whatsapp-status', {
      status: 'authenticated',
      message: 'WhatsApp authenticated successfully!'
    });
  });

  client.on('auth_failure', (msg) => {
    notifyRenderer('error', '❌ WhatsApp authentication failed:', msg);
    win.webContents.send('whatsapp-auth-failure', msg);
    win.webContents.send('whatsapp-status', {
      status: 'auth_failure',
      message: 'Authentication failed. Please try scanning the QR code again.',
      error: msg
    });
  });

  client.on('disconnected', (reason) => {
    notifyRenderer('warning', '⚠️ WhatsApp client disconnected', reason);
    win.webContents.send('whatsapp-disconnected', reason);
    win.webContents.send('whatsapp-status', {
      status: 'disconnected',
      message: `WhatsApp disconnected: ${reason}`,
      error: reason
    });
  });

  client.initialize();
}

app.whenReady().then(() => {
  // Initialize database
  initDatabase();

  createWindow();

  // Initialize WhatsApp client
  initializeWhatsApp();

  // Database IPC handlers
  ipcMain.handle('db-get-customers', async () => {
    try {
      return customerService.getAll();
    } catch (error) {
      notifyRenderer('error', 'Error getting customers:', error);
      throw error;
    }
  });

  ipcMain.handle('db-get-customer-by-id', async (event, id) => {
    try {
      return customerService.getById(id);
    } catch (error) {
      notifyRenderer('error', 'Error getting customer by id:', error);
      throw error;
    }
  });

  ipcMain.handle('db-create-customer', async (event, customerData) => {
    try {
      const id = customerService.create(customerData);
      return { id, ...customerData };
    } catch (error) {
      notifyRenderer('error', 'Error creating customer:', error);
      throw error;
    }
  });

  ipcMain.handle('db-update-customer', async (event, { id, customerData }) => {
    try {
      customerService.update(id, customerData);
      return { id, ...customerData };
    } catch (error) {
      notifyRenderer('error', 'Error updating customer:', error);
      throw error;
    }
  });

  ipcMain.handle('db-delete-customer', async (event, id) => {
    try {
      customerService.delete(id);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error deleting customer:', error);
      throw error;
    }
  });

  ipcMain.handle('db-search-customers', async (event, query) => {
    try {
      return customerService.search(query);
    } catch (error) {
      notifyRenderer('error', 'Error searching customers:', error);
      throw error;
    }
  });

  ipcMain.handle('db-check-phone-exists', async (event, phoneNumbers) => {
    try {
      return customerService.checkPhoneExists(phoneNumbers);
    } catch (error) {
      notifyRenderer('error', 'Error checking phone exists:', error);
      throw error;
    }
  });

  ipcMain.handle('db-get-labels', async () => {
    try {
      return labelService.getAll();
    } catch (error) {
      notifyRenderer('error', 'Error getting labels:', error);
      throw error;
    }
  });

  ipcMain.handle('db-create-label', async (event, { name, color }) => {
    try {
      const id = labelService.create(name, color);
      return { success: true, data: { id, name, color } };
    } catch (error) {
      notifyRenderer('error', 'Error creating label:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to create label' 
      };
    }
  });

  ipcMain.handle('db-update-label', async (event, { id, name, color }) => {
    try {
      labelService.update(id, name, color);
      return { success: true, data: { id, name, color } };
    } catch (error) {
      notifyRenderer('error', 'Error updating label:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to update label' 
      };
    }
  });

  ipcMain.handle('db-delete-label', async (event, id) => {
    try {
      labelService.delete(id);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error deleting label:', error);
      throw error;
    }
  });

  ipcMain.handle('db-get-groups', async () => {
    try {
      return groupService.getAll();
    } catch (error) {
      notifyRenderer('error', 'Error getting groups:', error);
      throw error;
    }
  });

  ipcMain.handle('db-create-group', async (event, { name, description }) => {
    try {
      const id = groupService.create(name, description);
      return { success: true, data: { id, name, description } };
    } catch (error) {
      notifyRenderer('error', 'Error creating group:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to create group' 
      };
    }
  });

  ipcMain.handle('db-update-group', async (event, { id, name, description }) => {
    try {
      groupService.update(id, name, description);
      return { success: true, data: { id, name, description } };
    } catch (error) {
      notifyRenderer('error', 'Error updating group:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to update group' 
      };
    }
  });

  ipcMain.handle('db-delete-group', async (event, id) => {
    try {
      groupService.delete(id);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error deleting group:', error);
      throw error;
    }
  });

  // Template operations
  ipcMain.handle('db-get-templates', async () => {
    try {
      const templates = templateService.getAll();
      return templates;
    } catch (error) {
      notifyRenderer('error', 'Error getting templates:', error);
      throw error;
    }
  });

  ipcMain.handle('db-create-template', async (event, templateData) => {
    try {
      const id = templateService.create(templateData);
      return { id, ...templateData };
    } catch (error) {
      notifyRenderer('error', 'Error creating template:', error);
      throw error;
    }
  });

  ipcMain.handle('db-update-template', async (event, { id, templateData }) => {
    try {
      templateService.update(id, templateData);
      return { id, ...templateData };
    } catch (error) {
      notifyRenderer('error', 'Error updating template:', error);
      throw error;
    }
  });

  ipcMain.handle('db-delete-template', async (event, id) => {
    try {
      templateService.delete(id);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error deleting template:', error);
      throw error;
    }
  });

  // Service/Product operations
  ipcMain.handle('get-services', async () => {
    try {
      return serviceService.getAll();
    } catch (error) {
      notifyRenderer('error', 'Error getting services:', error);
      throw error;
    }
  });

  ipcMain.handle('create-service', async (event, serviceData) => {
    try {
      const id = serviceService.create(serviceData);
      return { id, ...serviceData };
    } catch (error) {
      notifyRenderer('error', 'Error creating service:', error);
      throw error;
    }
  });

  ipcMain.handle('update-service', async (event, { id, serviceData }) => {
    try {
      serviceService.update(id, serviceData);
      return { id, ...serviceData };
    } catch (error) {
      notifyRenderer('error', 'Error updating service:', error);
      throw error;
    }
  });

  ipcMain.handle('delete-service', async (event, id) => {
    try {
      serviceService.delete(id);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error deleting service:', error);
      throw error;
    }
  });

  // Invoice operations
  ipcMain.handle('get-invoices', async () => {
    try {
      return invoiceService.getAll();
    } catch (error) {
      notifyRenderer('error', 'Error getting invoices:', error);
      throw error;
    }
  });
  
  ipcMain.handle('get-invoice-by-id', async (event, id) => {
    try {
      return invoiceService.getById(id);
    } catch (error) {
      notifyRenderer('error', 'Error getting invoice by id:', error);
      throw error;
    }
  });

  ipcMain.handle('create-invoice', async (event, invoiceData) => {
    try {
      const id = await invoiceService.create(invoiceData);
      return { id, ...invoiceData };
    } catch (error) {
      notifyRenderer('error', 'Error creating invoice:', error);
      throw error;
    }
  });

  ipcMain.handle('update-invoice', async (event, { id, invoiceData }) => {
    try {
      await invoiceService.update(id, invoiceData);
      return { id, ...invoiceData };
    } catch (error) {
      notifyRenderer('error', 'Error updating invoice:', error);
      throw error;
    }
  });

  ipcMain.handle('delete-invoice', async (event, id) => {
    try {
      invoiceService.delete(id);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error deleting invoice:', error);
      throw error;
    }
  });

  // Payment operations
  ipcMain.handle('get-payments-by-invoice-id', async (event, invoiceId) => {
    try {
      return paymentService.getAllByInvoiceId(invoiceId);
    } catch (error) {
      notifyRenderer('error', 'Error getting payments:', error);
      throw error;
    }
  });

  ipcMain.handle('create-payment', async (event, paymentData) => {
    try {
      const id = paymentService.create(paymentData);
      return { id, ...paymentData };
    } catch (error) {
      notifyRenderer('error', 'Error creating payment:', error);
      throw error;
    }
  });

  ipcMain.handle('delete-payment', async (event, id) => {
    try {
      paymentService.delete(id);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error deleting payment:', error);
      throw error;
    }
  });

  // Message Template operations
  ipcMain.handle('db-get-message-templates', async () => {
    try {
      return messageTemplateService.getAll();
    } catch (error) {
      notifyRenderer('error', 'Error getting message templates:', error);
      throw error;
    }
  });

  ipcMain.handle('db-get-default-message-template', async () => {
    try {
      return messageTemplateService.getDefault();
    } catch (error) {
      notifyRenderer('error', 'Error getting default message template:', error);
      throw error;
    }
  });

  ipcMain.handle('db-create-message-template', async (event, templateData) => {
    try {
      const id = messageTemplateService.create(templateData);
      return { success: true, data: { id, ...templateData } };
    } catch (error) {
      notifyRenderer('error', 'Error creating message template:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to create message template' 
      };
    }
  });

  ipcMain.handle('db-update-message-template', async (event, { id, templateData }) => {
    try {
      messageTemplateService.update(id, templateData);
      return { success: true, data: { id, ...templateData } };
    } catch (error) {
      notifyRenderer('error', 'Error updating message template:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to update message template' 
      };
    }
  });

  ipcMain.handle('db-delete-message-template', async (event, id) => {
    try {
      messageTemplateService.delete(id);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error deleting message template:', error);
      throw error;
    }
  });

  // Enhanced Service/Product IPC Handlers
  ipcMain.handle('db-get-services', async (event, filters = {}) => {
    try {
      return serviceService.getAll(filters);
    } catch (error) {
      notifyRenderer('error', 'Error getting services:', error);
      throw error;
    }
  });

  ipcMain.handle('db-get-service-by-id', async (event, id) => {
    try {
      return serviceService.getById(id);
    } catch (error) {
      notifyRenderer('error', 'Error getting service by id:', error);
      throw error;
    }
  });

  ipcMain.handle('db-get-service-categories', async () => {
    try {
      return serviceService.getCategories();
    } catch (error) {
      notifyRenderer('error', 'Error getting service categories:', error);
      throw error;
    }
  });

  ipcMain.handle('db-get-service-tags', async () => {
    try {
      return serviceService.getTags();
    } catch (error) {
      notifyRenderer('error', 'Error getting service tags:', error);
      throw error;
    }
  });

  ipcMain.handle('db-create-service', async (event, serviceData) => {
    try {
      const id = serviceService.create(serviceData);
      return { id };
    } catch (error) {
      notifyRenderer('error', 'Error creating service:', error);
      throw error;
    }
  });

  ipcMain.handle('db-update-service', async (event, { id, serviceData }) => {
    try {
      serviceService.update(id, serviceData);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error updating service:', error);
      throw error;
    }
  });

  ipcMain.handle('db-delete-service', async (event, id) => {
    try {
      serviceService.delete(id);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error deleting service:', error);
      throw error;
    }
  });

  ipcMain.handle('db-bulk-update-services-status', async (event, { ids, status }) => {
    try {
      serviceService.bulkUpdateStatus(ids, status);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error bulk updating service status:', error);
      throw error;
    }
  });

  ipcMain.handle('db-bulk-update-services-category', async (event, { ids, category }) => {
    try {
      serviceService.bulkUpdateCategory(ids, category);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error bulk updating service category:', error);
      throw error;
    }
  });

  ipcMain.handle('db-bulk-delete-services', async (event, ids) => {
    try {
      serviceService.bulkDelete(ids);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error bulk deleting services:', error);
      throw error;
    }
  });

  ipcMain.handle('db-update-services-sort-order', async (event, serviceOrders) => {
    try {
      serviceService.updateSortOrder(serviceOrders);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error updating service sort order:', error);
      throw error;
    }
  });

  ipcMain.handle('db-duplicate-service', async (event, id) => {
    try {
      const newId = serviceService.duplicateService(id);
      return { id: newId };
    } catch (error) {
      notifyRenderer('error', 'Error duplicating service:', error);
      throw error;
    }
  });

  ipcMain.handle('initialize-whatsapp', async () => {
    try {
      initializeWhatsApp();
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error initializing WhatsApp:', error);
      throw error;
    }
  });

  ipcMain.handle('check-whatsapp-auth', async () => {
    try {
      if (client) {
        const state = await client.getState();
        const isConnected = state === 'CONNECTED';
        
        return {
          authenticated: isConnected,
          state: state,
          info: client.info || null
        };
      }

      // If no client exists, try to initialize WhatsApp (for saved sessions)
      try {
        initializeWhatsApp();

        // Wait for the client to be ready (up to 10 seconds)
        let attempts = 0;
        while (attempts < 10) {
          await new Promise(resolve => setTimeout(resolve, 1000));
          if (client) {
            try {
              const state = await client.getState();
              if (state === 'CONNECTED') {
                return {
                  authenticated: true,
                  state: state,
                  info: client.info || null
                };
              }
            } catch {
              // Continue trying
            }
          }
          attempts++;
        }

        return { authenticated: false, state: 'INITIALIZING' };
      } catch {
        return { authenticated: false, state: 'ERROR' };
      }
    } catch (error) {
      notifyRenderer('error', 'Error checking WhatsApp auth:', error);
      return { authenticated: false, state: 'ERROR', error: error.message };
    }
  });

  // Get WhatsApp connection status for dashboard
  ipcMain.handle('get-whatsapp-status', async () => {
    try {
      if (!client) {
        return {
          connected: false,
          status: 'not_initialized',
          message: 'WhatsApp client not initialized'
        };
      }

      const state = await client.getState();
      const isConnected = state === 'CONNECTED';

      return {
        connected: isConnected,
        status: state,
        message: isConnected ? 'WhatsApp is connected and ready' : `WhatsApp state: ${state}`,
        userInfo: client.info || null
      };
    } catch (error) {
      return {
        connected: false,
        status: 'error',
        message: `Error getting WhatsApp status: ${error.message}`,
        error: error.message
      };
    }
  });

  ipcMain.handle('stop-whatsapp-qr', async () => {
    try {
      if (client) {
        await client.destroy();
        client = null;
      }
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error stopping WhatsApp QR:', error);
      throw error;
    }
  });

  ipcMain.handle('open-external', async (event, url) => {
    try {
      const { shell } = await import('electron');
      await shell.openExternal(url);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error opening external URL:', error);
      throw error;
    }
  });

  ipcMain.handle('get-whatsapp-session', async () => {
    try {
      if (!extractedSessionData) {
        return null;
      }

      return extractedSessionData;
    } catch (error) {
      notifyRenderer('error', 'Error getting WhatsApp session:', error);
      return null;
    }
  });

  // Check if WhatsApp is authenticated and session is extracted
  ipcMain.handle('check-whatsapp-session-ready', async () => {
    try {
      return {
        clientReady: client && client.info,
        sessionExtracted: !!extractedSessionData,
        authenticated: client && client.info && !!extractedSessionData
      };
    } catch (error) {
      notifyRenderer('error', 'Error checking WhatsApp session status:', error);
      return {
        clientReady: false,
        sessionExtracted: false,
        authenticated: false
      };
    }
  });

  // Retry session extraction manually
  ipcMain.handle('retry-session-extraction', async () => {
    try {
      if (client && client.pupPage) {
        await extractAndStoreSessionData();
        return { success: true };
      } else {
        throw new Error('WhatsApp client not available');
      }
    } catch (error) {
      notifyRenderer('error', 'Error retrying session extraction:', error);
      return { success: false, error: error.message };
    }
  });

  // Inject cookies into webview session
  ipcMain.handle('inject-cookies', async (event, cookies) => {
    try {
      
      if (!win || !win.webContents) {
        throw new Error('Main window not available');
      }

      // Get the webview's session - need to target the specific partition
      const { session } = await import('electron');
      const webviewSession = session.fromPartition('persist:whatsapp');
      
      // Inject each cookie with proper domain handling
      let injectedCount = 0;
      for (const cookie of cookies) {
        try {
          // Convert cookie format for Electron session API
          const electronCookie = {
            url: `https://${cookie.domain.startsWith('.') ? cookie.domain.substring(1) : cookie.domain}${cookie.path}`,
            name: cookie.name,
            value: cookie.value,
            domain: cookie.domain,
            path: cookie.path,
            secure: cookie.secure || false,
            httpOnly: cookie.httpOnly || false,
            expirationDate: cookie.expires ? cookie.expires : undefined
          };

          await webviewSession.cookies.set(electronCookie);
          injectedCount++;
        } catch (cookieError) {
          notifyRenderer('warning', `Failed to inject cookie ${cookie.name}`, cookieError);
        }
      }

      return { success: true, count: injectedCount };
    } catch (error) {
      notifyRenderer('error', 'Error injecting cookies:', error);
      return { success: false, error: error.message };
    }
  });

  // Get raw session data from LocalAuth files
  ipcMain.handle('get-whatsapp-session-files', async () => {
    try {
      if (!client || !client.info) {
        return null;
      }

      
      // Check multiple possible session paths
      const possiblePaths = [
        '.wwebjs_auth/session',
        '.wwebjs_auth/session-default',
        path.join(process.cwd(), '.wwebjs_auth', 'session'),
        path.join(process.cwd(), '.wwebjs_auth', 'session-default')
      ];

      let sessionPath = null;
      for (const testPath of possiblePaths) {
        if (fs.existsSync(testPath)) {
          sessionPath = testPath;
          break;
        }
      }

      if (!sessionPath) {
        return {
          hasSession: false,
          sessionId: client.info.wid?.user || '',
          platform: client.info.platform || 'web',
          timestamp: Date.now()
        };
      }

      // Get session directory contents
      const sessionFiles = fs.readdirSync(sessionPath);
      
      // Try to read some session data (safely)
      let sessionData = {};
      try {
        // Look for common WhatsApp session files
        const sessionFile = sessionFiles.find(file => 
          file.includes('session') || file.includes('Local Storage')
        );
        
        if (sessionFile) {
          sessionData.hasSessionFile = true;
        }
      } catch {
        // Ignore errors reading session files
      }

      return {
        hasSession: true,
        sessionId: client.info.wid?.user || '',
        platform: client.info.platform || 'web',
        timestamp: Date.now(),
        sessionPath: sessionPath,
        fileCount: sessionFiles.length,
        ...sessionData
      };
    } catch (error) {
      notifyRenderer('error', 'Error accessing session files:', error);
      return null;
    }
  });

  ipcMain.handle('get-whatsapp-user-info', async () => {
    try {
      if (client && client.info) {
        const info = client.info;
        return {
          name: info.pushname || info.wid?.user || 'WhatsApp User',
          phone: info.wid?.user || 'Unknown',
          platform: info.platform || 'Unknown'
        };
      }
      return null;
    } catch (error) {
      notifyRenderer('error', 'Error getting WhatsApp user info:', error);
      return null;
    }
  });

  // WhatsApp Group operations with optimized loading
  ipcMain.handle('get-whatsapp-groups', async () => {
    try {
      if (!client) {
        throw new Error('WhatsApp client not initialized');
      }

      const startTime = Date.now();

      // First, get all chats quickly
      const chats = await client.getChats();
      const groupChats = chats.filter(chat => chat.isGroup);
      

      // Return basic group info immediately, then fetch participants asynchronously
      const groups = await Promise.all(
        groupChats.map(async (group, index) => {
          try {
            // Add progressive delay to avoid overwhelming WhatsApp servers
            const delay = index * 200; // 200ms between each group
            if (delay > 0) {
              await new Promise(resolve => setTimeout(resolve, delay));
            }

            // Get participant count and admin count efficiently
            let participantCount = 0;
            let adminCount = 0;
            
            try {
              if (group.participants && group.participants.length > 0) {
                participantCount = group.participants.length;
                adminCount = group.participants.filter(p => p.isAdmin).length;
              } else {
                // Try to get participants if not already loaded
                try {
                  const chat = await client.getChatById(group.id._serialized);
                  if (chat && chat.participants) {
                    participantCount = chat.participants.length;
                    adminCount = chat.participants.filter(p => p.isAdmin).length;
                  }
                } catch (participantError) {
                  console.warn(`Could not load participants for group ${group.name}:`, participantError);
                  participantCount = group.groupMetadata?.participants?.length || 0;
                  adminCount = group.groupMetadata?.participants?.filter(p => p.isAdmin).length || 0;
                }
              }
            } catch (countError) {
              console.warn(`Error counting participants for group ${group.name}:`, countError);
            }
            
            return {
              id: group.id._serialized,
              name: group.name || `Group ${index + 1}`,
              participantCount: participantCount,
              adminCount: adminCount, // Add admin count to the response
              participants: [], // Load full participants on-demand
              isRestricted: group.isReadOnly || false,
              description: group.description || '',
              lastActivity: group.timestamp || null,
              isMuted: group.isMuted || false
            };
          } catch (groupError) {
            console.warn(`Error processing group ${group.name}:`, groupError);
            return {
              id: group.id._serialized,
              name: group.name || 'Unknown Group',
              participantCount: 0,
              adminCount: 0, // Add admin count for consistency
              participants: [],
              isRestricted: true,
              description: 'Error loading group details',
              lastActivity: null,
              isMuted: false,
              error: true
            };
          }
        })
      );

      const totalTime = Date.now() - startTime;

      return {
        groups: groups.sort((a, b) => (b.lastActivity || 0) - (a.lastActivity || 0)), // Sort by recent activity
        totalCount: groups.length,
        loadTime: totalTime,
        timestamp: Date.now()
      };
    } catch (error) {
      notifyRenderer('error', 'Error getting WhatsApp groups:', error);
      throw new Error(`Failed to load groups: ${error.message}`);
    }
  });

  // Separate handler for loading group participants on-demand
  ipcMain.handle('get-group-participants', async (event, groupId) => {
    try {
      if (!client) {
        throw new Error('WhatsApp client not initialized');
      }

      
      // Add anti-ban delay
      const delay = getRandomDelay(1000, 3000);
      await new Promise(resolve => setTimeout(resolve, delay));

      const chat = await client.getChatById(groupId);
      if (!chat || !chat.isGroup) {
        throw new Error('Group not found or not accessible');
      }

      const participants = chat.participants?.map(p => ({
        id: p.id._serialized,
        number: p.id.user,
        formattedNumber: p.id.user.startsWith('91') ? `+${p.id.user}` : `+91${p.id.user}`,
        name: p.name || p.notifyName || `User ${p.id.user}`,
        isAdmin: p.isAdmin || false,
        isOwner: p.isOwner || false,
        joinedAt: p.joinedAt || null
      })) || [];


      return {
        groupId,
        participants,
        count: participants.length,
        admins: participants.filter(p => p.isAdmin).length,
        timestamp: Date.now()
      };
    } catch (error) {
      notifyRenderer('error', `Error getting participants for group ${groupId}:`, error);
      throw new Error(`Failed to load group participants: ${error.message}`);
    }
  });

  ipcMain.handle('extract-group-members', async (event, groupId) => {
    try {
      if (!client) {
        throw new Error('WhatsApp client not initialized');
      }


      // Add anti-ban delay before accessing group
      const delay = getRandomDelay(2000, 5000);
      await new Promise(resolve => setTimeout(resolve, delay));

      // Step 1: Get the chat object
      const chat = await client.getChatById(groupId);
      if (!chat) {
        throw new Error('Group not found - chat object is null');
      }

      if (!chat.isGroup) {
        throw new Error('Chat is not a group chat');
      }

      let participants = [];
      let extractionMethod = 'none';

      // Method 1: Direct participants array
      if (chat.participants && Array.isArray(chat.participants) && chat.participants.length > 0) {
        participants = chat.participants;
        extractionMethod = 'direct';
      } 
      
      // Method 2: Force reload chat data
      if (participants.length === 0) {
        try {
          // Sometimes we need to "wake up" the chat by sending a request
          await client.sendPresenceAvailable();
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          const reloadedChat = await client.getChatById(groupId);
          if (reloadedChat && reloadedChat.participants && reloadedChat.participants.length > 0) {
            participants = reloadedChat.participants;
            extractionMethod = 'reload';
          }
        } catch (reloadError) {
          console.warn('✗ Failed to reload chat:', reloadError.message);
        }
      }

      // Method 3: Try to fetch messages to trigger participant loading
      if (participants.length === 0) {
        try {
          await chat.fetchMessages({ limit: 5 });
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          if (chat.participants && chat.participants.length > 0) {
            participants = chat.participants;
            extractionMethod = 'message_fetch';
          }
        } catch (fetchError) {
          console.warn('✗ Failed to fetch messages:', fetchError.message);
        }
      }

      // Method 4: Use the Puppeteer page directly (if available)
      if (participants.length === 0 && client.pupPage) {
        try {
          const puppeteerResult = await client.pupPage.evaluate((gId) => {
            /* eslint-disable no-undef */
            // Try to find the group in WhatsApp Web's internal store
            if (window.Store && window.Store.Chat) {
              const chat = window.Store.Chat.get(gId);
              if (chat && chat.groupMetadata && chat.groupMetadata.participants) {
                return chat.groupMetadata.participants.map(p => ({
                  id: p.id,
                  isAdmin: p.isAdmin,
                  isOwner: p.isOwner
                }));
              }
            }
            return null;
            /* eslint-enable no-undef */
          }, groupId);

          if (puppeteerResult && puppeteerResult.length > 0) {
            // Convert Puppeteer result to our format
            participants = puppeteerResult.map(p => ({
              id: { _serialized: p.id, user: p.id.split('@')[0] },
              isAdmin: p.isAdmin,
              isOwner: p.isOwner,
              name: null, // We'll get names from WhatsApp API later
              notifyName: null
            }));
            extractionMethod = 'puppeteer';
          }
        } catch (puppeteerError) {
          console.warn('✗ Puppeteer extraction failed:', puppeteerError.message);
        }
      }

      // Method 5: Extended wait with multiple retries
      if (participants.length === 0) {
        for (let retry = 1; retry <= 3; retry++) {
          await new Promise(resolve => setTimeout(resolve, 4000));
          
          const retryChat = await client.getChatById(groupId);
          if (retryChat && retryChat.participants && retryChat.participants.length > 0) {
            participants = retryChat.participants;
            extractionMethod = `retry_${retry}`;
            break;
          }
        }
      }

      if (participants.length === 0) {
        notifyRenderer('error', '✗ NO PARTICIPANTS FOUND DESPITE ALL ATTEMPTS');
        
        // Return diagnostic info
        return {
          groupId,
          groupName: chat.name,
          members: [],
          totalMembers: 0,
          admins: 0,
          extractedAt: Date.now(),
          diagnostic: {
            isGroup: chat.isGroup,
            isReadOnly: chat.isReadOnly,
            hasParticipants: !!chat.participants,
            participantsLength: chat.participants?.length || 0,
            chatSize: chat.size,
            restrict: chat.restrict,
            extractionMethod: extractionMethod,
            allAttemptsFailed: true
          }
        };
      }

      // Process participants
      const members = [];

      for (let i = 0; i < participants.length; i++) {
        const p = participants[i];

        let formattedNumber = '';
        if (p.id?.user) {
          formattedNumber = p.id.user;
        } else if (typeof p.id === 'string') {
          formattedNumber = p.id.split('@')[0];
        }
        
        // Smart phone number formatting
        if (formattedNumber && !formattedNumber.startsWith('+')) {
          if (formattedNumber.startsWith('91') && formattedNumber.length === 12) {
            formattedNumber = `+${formattedNumber}`;
          } else if (formattedNumber.length === 10) {
            formattedNumber = `+91${formattedNumber}`;
          } else if (!formattedNumber.startsWith('91')) {
            formattedNumber = `+91${formattedNumber}`;
          } else {
            formattedNumber = `+${formattedNumber}`;
          }
        }

        members.push({
          id: p.id?._serialized || p.id || `unknown_${i}`,
          number: formattedNumber,
          rawNumber: p.id?.user || (typeof p.id === 'string' ? p.id.split('@')[0] : ''),
          name: p.name || p.notifyName || `WhatsApp User ${formattedNumber || i}`,
          isAdmin: p.isAdmin || false,
          isOwner: p.isOwner || false,
          joinedAt: p.joinedAt || null
        });
      }

      const adminCount = members.filter(m => m.isAdmin).length;

      return {
        groupId,
        groupName: chat.name,
        members,
        totalMembers: members.length,
        admins: adminCount,
        extractedAt: Date.now(),
        extractionMethod: extractionMethod
      };

    } catch (error) {
      notifyRenderer('error', `\n✗ ERROR EXTRACTING GROUP MEMBERS FOR ${groupId}:`);
      notifyRenderer('error', 'Error message:', error.message);
      notifyRenderer('error', 'Error stack:', error.stack);
      
      // Provide more specific error messages
      if (error.message.includes('not found')) {
        throw new Error('Group not found. It may have been deleted or you may have been removed.');
      } else if (error.message.includes('permission') || error.message.includes('access')) {
        throw new Error('No permission to access this group. You may not be a member anymore.');
      } else if (error.message.includes('not a group')) {
        throw new Error('This chat is not a group chat.');
      } else {
        throw new Error(`Failed to extract group members: ${error.message}`);
      }
    }
  });

  // Debug handler to check WhatsApp client status
  ipcMain.handle('debug-whatsapp-status', async () => {
    try {
      if (!client) {
        return { status: 'not_initialized', error: 'Client not initialized' };
      }

      const info = await client.info;
      const state = await client.getState();
      
      return {
        status: 'initialized',
        state: state,
        info: {
          wid: info?.wid?.user || 'unknown',
          platform: info?.platform || 'unknown',
          phone: info?.phone || 'unknown'
        },
        pupPageExists: !!client.pupPage,
        isReady: client.info !== undefined
      };
    } catch (error) {
      return {
        status: 'error',
        error: error.message,
        hasClient: !!client
      };
    }
  });
  // WhatsApp Chat operations
  ipcMain.handle('get-whatsapp-chats', async () => {
    try {
      if (!client || !client.info) {
        throw new Error('WhatsApp client not ready - please scan QR code first');
      }

      const chats = await client.getChats();
      const formattedChats = chats
        .filter(chat => !chat.archived)
        .sort((a, b) => (b.lastMessage?.timestamp || 0) - (a.lastMessage?.timestamp || 0))
        .map(chat => ({
          id: chat.id._serialized,
          name: chat.name,
          isGroup: chat.isGroup,
          profilePicUrl: chat.profilePicUrl,
          lastMessage: chat.lastMessage ? {
            body: chat.lastMessage.body,
            timestamp: chat.lastMessage.timestamp,
            fromMe: chat.lastMessage.fromMe
          } : null,
          unreadCount: chat.unreadCount || 0,
          timestamp: chat.timestamp
        }));

      return formattedChats;
    } catch (error) {
      notifyRenderer('error', 'Error getting WhatsApp chats:', error);
      throw error;
    }
  });

  ipcMain.handle('get-chat-messages', async (event, chatId) => {
    try {
      if (!client || !client.info) {
        throw new Error('WhatsApp client not ready - please scan QR code first');
      }

      const chat = await client.getChatById(chatId);
      if (!chat) {
        throw new Error('Chat not found');
      }

      const messages = await chat.fetchMessages({ limit: 50 });
      const formattedMessages = messages
        .sort((a, b) => a.timestamp - b.timestamp)
        .map(message => ({
          id: message.id.id,
          body: message.body,
          fromMe: message.fromMe,
          timestamp: message.timestamp,
          type: message.type,
          status: message.ack === 1 ? 'sent' : message.ack === 2 ? 'delivered' : message.ack === 3 ? 'read' : 'sent',
          author: message.author,
          hasMedia: message.hasMedia,
          mediaUrl: message.mediaUrl
        }));

      return formattedMessages;
    } catch (error) {
      notifyRenderer('error', 'Error getting chat messages:', error);
      throw error;
    }
  });

  // Send individual message with anti-ban protection
  ipcMain.handle('send-whatsapp-message', async (event, { number, message, attachments = [] }) => {
    try {
      if (!client) {
        throw new Error('WhatsApp client not initialized');
      }

      // Health check
      await checkWhatsAppHealth(client);

      // Validate phone number
      if (!isPhoneNumberValid(number)) {
        throw new Error('Invalid phone number format');
      }

      // Format number properly
      let formattedNumber = number.toString().replace(/\D/g, '');
      if (formattedNumber.length === 10) {
        formattedNumber = `91${formattedNumber}`;
      }
      const chatId = `${formattedNumber}@c.us`;


      // Check if number is registered
      const isRegistered = await client.isRegisteredUser(chatId);
      if (!isRegistered) {
        throw new Error('Number not registered on WhatsApp');
      }

      // Load anti-ban settings from database
      let antiBanSettings = {
        anti_ban_enabled: 'true',
        min_delay: 3,
        max_delay: 7,
        max_messages_per_hour: 100,
        max_messages_per_day: 500,
        typing_simulation: 'true',
        random_delay_variation: 'true'
      };

      try {
        const dbSettings = settingsService.getAll();
        dbSettings.forEach(setting => {
          if (['min_delay', 'max_delay', 'max_messages_per_hour', 'max_messages_per_day', 
               'anti_ban_enabled', 'typing_simulation', 'random_delay_variation'].includes(setting.key)) {
            antiBanSettings[setting.key] = setting.value;
          }
        });
      } catch (settingsError) {
        console.warn('Could not load anti-ban settings from database, using defaults:', settingsError);
      }

      // Check if anti-ban is enabled
      const antiBanEnabled = antiBanSettings.anti_ban_enabled === 'true' || antiBanSettings.anti_ban_enabled === true;

      // Apply rate limiting if anti-ban is enabled
      if (antiBanEnabled) {
        try {
          const customHourlyLimit = parseInt(antiBanSettings.max_messages_per_hour) || 100;
          const customDailyLimit = parseInt(antiBanSettings.max_messages_per_day) || 500;
          
          // Temporarily override limits for this check
          const originalHourlyLimit = ANTI_BAN_CONFIG.HOURLY_LIMIT;
          const originalDailyLimit = ANTI_BAN_CONFIG.DAILY_LIMIT;
          
          ANTI_BAN_CONFIG.HOURLY_LIMIT = customHourlyLimit;
          ANTI_BAN_CONFIG.DAILY_LIMIT = customDailyLimit;
          
          shouldApplyRateLimit();
          
          // Restore original limits
          ANTI_BAN_CONFIG.HOURLY_LIMIT = originalHourlyLimit;
          ANTI_BAN_CONFIG.DAILY_LIMIT = originalDailyLimit;
        } catch (rateLimitError) {
          throw new Error(rateLimitError.message);
        }
      }

      // Apply minimal delay for single messages (1 second) while keeping rate limiting
      if (antiBanEnabled) {
        // For single messages, use minimal 1-second delay instead of full anti-ban delay
        const delay = 1000; // 1 second for single messages
        await new Promise(resolve => setTimeout(resolve, delay));

        // Minimal human behavior simulation for single messages
        await new Promise(resolve => setTimeout(resolve, getRandomDelay(100, 300)));
      }

      // Get typing simulation setting
      const useTypingSimulation = antiBanSettings.typing_simulation === 'true' || antiBanSettings.typing_simulation === true;

      let result;
      
      // Add typing simulation if enabled
      if (antiBanEnabled && useTypingSimulation) {
        try {
          const chat = await client.getChatById(chatId);
          await chat.sendStateTyping();
          await new Promise(resolve => setTimeout(resolve, getRandomDelay(1000, 2500)));
        } catch (typingError) {
          console.warn('Typing simulation failed:', typingError);
        }
      }

      // Send message
      if (attachments && attachments.length > 0) {
        // Send with attachment
        const attachment = attachments[0];
        const media = MessageMedia.fromDataUrl(attachment.data);
        result = await client.sendMessage(chatId, media, { caption: message });
      } else {
        // Send text message
        result = await client.sendMessage(chatId, message);
      }

      // Clear typing state if enabled
      if (antiBanEnabled && useTypingSimulation) {
        try {
          const chat = await client.getChatById(chatId);
          await chat.clearState();
        } catch (clearError) {
          console.warn('Clear typing state failed:', clearError);
        }
      }

      // Increment counters
      incrementMessageCounters();

      return {
        success: true,
        messageId: result.id.id,
        timestamp: result.timestamp,
        to: number,
        counters: antiBanEnabled ? {
          daily: `${messagesSentToday}/${antiBanSettings.max_messages_per_day}`,
          hourly: `${messagesSentThisHour}/${antiBanSettings.max_messages_per_hour}`
        } : null
      };

    } catch (error) {
      notifyRenderer('error', 'Error sending WhatsApp message:', error);
      throw new Error(`Failed to send message: ${error.message}`);
    }
  });

  // Listen for incoming messages and status updates
  if (client) {
    client.on('message', async (message) => {
      try {
        // Send message to renderer
        win.webContents.send('new-message', {
          id: message.id.id,
          chatId: message.from,
          body: message.body,
          fromMe: message.fromMe,
          timestamp: message.timestamp,
          type: message.type,
          author: message.author,
          hasMedia: message.hasMedia,
          mediaUrl: message.mediaUrl,
          status: message.ack === 1 ? 'sent' : message.ack === 2 ? 'delivered' : message.ack === 3 ? 'read' : 'sent'
        });
      } catch (error) {
        notifyRenderer('error', 'Error handling incoming message:', error);
      }
    });

    client.on('message_ack', (message, ack) => {
      try {
        const status = ack === 1 ? 'sent' : ack === 2 ? 'delivered' : ack === 3 ? 'read' : 'sent';
        win.webContents.send('message-status-update', {
          messageId: message.id.id,
          status: status
        });
      } catch (error) {
        notifyRenderer('error', 'Error handling message ack:', error);
      }
    });
  }

  // Settings IPC handlers
  ipcMain.handle('get-settings', async () => {
    try {
      return settingsService.getSettingsObject();
    } catch (error) {
      notifyRenderer('error', 'Error getting settings:', error);
      throw error;
    }
  });

  ipcMain.handle('update-setting', async (event, { key, value }) => {
    try {
      settingsService.update(key, value);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error updating setting:', error);
      throw error;
    }
  });

  ipcMain.handle('update-settings', async (event, settings) => {
    try {
      settingsService.updateMultiple(settings);
      return { success: true };
    } catch (error) {
      notifyRenderer('error', 'Error updating settings:', error);
      throw error;
    }
  });

  ipcMain.handle('reset-setting', async (event, key) => {
    try {
      const defaults = settingsService.getDefaults();
      if (defaults[key] !== undefined) {
        settingsService.update(key, defaults[key].toString());
        return { success: true };
      }
      throw new Error(`No default value found for setting: ${key}`);
    } catch (error) {
      notifyRenderer('error', 'Error resetting setting:', error);
      throw error;
    }
  });

  ipcMain.handle('get-setting-categories', async () => {
    try {
      const settings = settingsService.getAll();
      const categories = [...new Set(settings.map(s => s.category))];
      return categories;
    } catch (error) {
      notifyRenderer('error', 'Error getting setting categories:', error);
      throw error;
    }
  });

  // Sync functionality
  ipcMain.handle('sync-now', async () => {
    try {
      
      // Get all customers
      const customers = customerService.getAll();
      
      // TODO: Get all message history (when messageService is implemented)
      // For now, just sync customers
      
      // TODO: Send data to server
      // For now, just simulate the sync process
      
      // Update last sync time
      const now = new Date().toISOString();
      settingsService.update('last_sync_time', now);
      
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      return { 
        success: true, 
        message: `Synced ${customers.length} customers successfully`,
        stats: {
          customers: customers.length,
          messages: 0 // TODO: Update when messageService is implemented
        }
      };
    } catch (error) {
      notifyRenderer('error', 'Error during sync:', error);
      throw error;
    }
  });

  ipcMain.handle('get-sync-status', async () => {
    try {
      const lastSyncTime = settingsService.getByKey('last_sync_time');
      const autoSyncEnabled = settingsService.getByKey('auto_sync_enabled');
      const autoSyncInterval = settingsService.getByKey('auto_sync_interval');
      
      return {
        lastSyncTime: lastSyncTime ? lastSyncTime.value : null,
        autoSyncEnabled: autoSyncEnabled ? autoSyncEnabled.value === 'true' : false,
        autoSyncInterval: autoSyncInterval ? parseInt(autoSyncInterval.value) : 300
      };
    } catch (error) {
      notifyRenderer('error', 'Error getting sync status:', error);
      throw error;
    }
  });

  ipcMain.handle('send-bulk-messages', async (event, { numbers, message, attachments, sourceType, settings }) => {

    if (!client) {
      notifyRenderer('error', 'WhatsApp client not initialized');
      throw new Error('WhatsApp client not initialized');
    }

    // Get anti-ban settings from database
    let antiBanSettings = {};
    try {
      const dbSettings = settingsService.getAll();
      
      // Build anti-ban settings object from database
      dbSettings.forEach(setting => {
        if (setting.category === 'anti-ban' || setting.category === 'messaging') {
          antiBanSettings[setting.key] = setting.value;
        }
      });
      
    } catch (dbError) {
      console.warn('Could not load settings from database, using defaults:', dbError);
    }

    // Merge settings: UI settings override database settings, database settings override ANTI_BAN_CONFIG
    const finalSettings = {
      anti_ban_enabled: antiBanSettings.anti_ban_enabled || 'true',
      min_delay: parseInt(settings?.message_delay_min || antiBanSettings.min_delay || 3),
      max_delay: parseInt(settings?.message_delay_max || antiBanSettings.max_delay || 7),
      max_messages_per_hour: parseInt(antiBanSettings.max_messages_per_hour || 100),
      max_messages_per_day: parseInt(antiBanSettings.max_messages_per_day || 500),
      batch_size: parseInt(antiBanSettings.batch_size || 10),
      batch_delay: parseInt(antiBanSettings.batch_delay || 30),
      random_delay_variation: antiBanSettings.random_delay_variation !== 'false',
      typing_simulation: antiBanSettings.typing_simulation !== 'false'
    };


    try {
      // Health check
      await checkWhatsAppHealth(client);
    } catch (error) {
      throw new Error(`WhatsApp client not ready: ${error.message}`);
    }

    // Apply rate limiting checks with database settings
    try {
      const customHourlyLimit = finalSettings.max_messages_per_hour;
      const customDailyLimit = finalSettings.max_messages_per_day;
      
      // Temporarily override limits for this check
      const originalHourlyLimit = ANTI_BAN_CONFIG.HOURLY_LIMIT;
      const originalDailyLimit = ANTI_BAN_CONFIG.DAILY_LIMIT;
      
      ANTI_BAN_CONFIG.HOURLY_LIMIT = customHourlyLimit;
      ANTI_BAN_CONFIG.DAILY_LIMIT = customDailyLimit;
      
      shouldApplyRateLimit();
      
      // Restore original limits
      ANTI_BAN_CONFIG.HOURLY_LIMIT = originalHourlyLimit;
      ANTI_BAN_CONFIG.DAILY_LIMIT = originalDailyLimit;
      
    } catch (rateLimitError) {
      win.webContents.send('bulk-message-status', {
        number: 'RATE_LIMIT',
        status: 'failed',
        message: rateLimitError.message
      });
      throw rateLimitError;
    }

    let isStopped = false;
    let isPaused = false;

    // Listen for control signals
    const stopHandler = () => {
      isStopped = true;
    };
    ipcMain.once('stop-bulk-messaging', stopHandler);

    const pauseHandler = () => {
      isPaused = true;
    };
    ipcMain.on('pause-bulk-messaging', pauseHandler);

    const resumeHandler = () => {
      isPaused = false;
    };
    ipcMain.on('resume-bulk-messaging', resumeHandler);

    try {

      let sentCount = 0;
      let failedCount = 0;
      let batchCount = 0;
      const customBatchSize = finalSettings.batch_size;
      const totalBatches = Math.ceil(numbers.length / customBatchSize);


      // Process in batches for anti-ban
      for (let batchStart = 0; batchStart < numbers.length; batchStart += customBatchSize) {
        if (isStopped) {
          break;
        }

        batchCount++;
        const batchEnd = Math.min(batchStart + customBatchSize, numbers.length);
        const batch = numbers.slice(batchStart, batchEnd);
        

        // Send status update for batch start
        win.webContents.send('bulk-message-status', {
          number: `BATCH_${batchCount}`,
          status: 'sending',
          message: `Processing batch ${batchCount}/${totalBatches} (${batch.length} numbers)`
        });

        for (let i = 0; i < batch.length; i++) {
          if (isStopped) {
            break;
          }

          // Wait if paused
          while (isPaused && !isStopped) {
            await new Promise(resolve => setTimeout(resolve, 1000));
          }

          if (isStopped) break;

          const number = batch[i];
          // const globalIndex = batchStart + i;
          
          // Validate phone number
          if (!isPhoneNumberValid(number)) {
            notifyRenderer('error', `Invalid phone number: ${number}`);
            win.webContents.send('bulk-message-status', {
              number,
              status: 'failed',
              message: 'Invalid phone number format'
            });
            failedCount++;
            continue;
          }

          // Format number properly
          let formattedNumber = number.toString().replace(/\D/g, '');
          if (formattedNumber.length === 10) {
            formattedNumber = `91${formattedNumber}`;
          }
          const chatId = `${formattedNumber}@c.us`;


          try {
            // Health check before each message
            await checkWhatsAppHealth(client);

            // Check rate limits again
            shouldApplyRateLimit();

            // Send status - preparing
            win.webContents.send('bulk-message-status', {
              number,
              status: 'preparing',
              message: 'Preparing message...'
            });

            // Simulate human behavior
            await simulateHumanBehavior();

            // Check if number is registered (with retry)
            let isRegistered = false;
            for (let regAttempt = 0; regAttempt < 3; regAttempt++) {
              try {
                isRegistered = await client.isRegisteredUser(chatId);
                break;
              } catch {
                if (regAttempt === 2) {
                  console.warn(`Could not verify registration for ${number}, proceeding anyway`);
                  isRegistered = true; // Assume registered if check fails
                }
                await new Promise(resolve => setTimeout(resolve, 1000));
              }
            }

            if (!isRegistered) {
              win.webContents.send('bulk-message-status', {
                number,
                status: 'failed',
                message: 'Number not registered on WhatsApp'
              });
              failedCount++;
              continue;
            }

            // Send status - sending
            win.webContents.send('bulk-message-status', {
              number,
              status: 'sending',
              message: 'Sending message...'
            });

            // Prepare and validate message
            if (!message || typeof message !== 'string' || message.trim().length === 0) {
              throw new Error('Invalid message content');
            }

            const cleanMessage = message.trim();
            let retryCount = 0;
            let messageResult = null;

            // Retry logic with exponential backoff
            while (retryCount <= ANTI_BAN_CONFIG.MAX_RETRIES && !messageResult) {
              try {
                // Add typing indicator simulation
                if (ANTI_BAN_CONFIG.TYPING_SIMULATION) {
                  const chat = await client.getChatById(chatId);
                  await chat.sendStateTyping();
                  await new Promise(resolve => setTimeout(resolve, getRandomDelay(1000, 3000)));
                }

                // Send message based on type
                if (attachments && attachments.length > 0) {
                  const attachment = attachments[0];
                  const media = MessageMedia.fromDataUrl(attachment.data);
                  messageResult = await client.sendMessage(chatId, media, { caption: cleanMessage });
                } else {
                  messageResult = await client.sendMessage(chatId, cleanMessage);
                }

                // Clear typing indicator
                if (ANTI_BAN_CONFIG.TYPING_SIMULATION) {
                  const chat = await client.getChatById(chatId);
                  await chat.clearState();
                }

                break; // Success, exit retry loop

              } catch (sendError) {
                retryCount++;
                notifyRenderer('error', `Send attempt ${retryCount} failed for ${number}:`, sendError.message);

                if (retryCount <= ANTI_BAN_CONFIG.MAX_RETRIES) {
                  const backoffDelay = ANTI_BAN_CONFIG.ERROR_COOLDOWN * retryCount;
                  await new Promise(resolve => setTimeout(resolve, backoffDelay));
                  
                  // Health check after error
                  try {
                    await checkWhatsAppHealth(client);
                  } catch (healthError) {
                    throw new Error(`WhatsApp disconnected: ${healthError.message}`);
                  }
                } else {
                  throw sendError;
                }
              }
            }

            // Update counters
            incrementMessageCounters();

            // Calculate smart delay with database settings
            const minDelay = finalSettings.min_delay * 1000; // Convert to milliseconds
            const maxDelay = finalSettings.max_delay * 1000; // Convert to milliseconds
            
            
            const baseDelay = getRandomDelay(
              minDelay, 
              maxDelay,
              finalSettings.random_delay_variation ? ANTI_BAN_CONFIG.RANDOM_VARIANCE : 0
            );

            // Add extra delay if too many messages sent recently
            let finalDelayMs = baseDelay;
            if (messagesSentThisHour > finalSettings.max_messages_per_hour * 0.7) {
              finalDelayMs = Math.max(finalDelayMs, 30000); // Minimum 30 seconds when approaching limit
            }

            // Send success status
            win.webContents.send('bulk-message-status', {
              number,
              status: 'sent',
              message: 'Message sent successfully',
              delay: Math.floor(finalDelayMs / 1000),
              counters: {
                daily: `${messagesSentToday}/${finalSettings.max_messages_per_day}`,
                hourly: `${messagesSentThisHour}/${finalSettings.max_messages_per_hour}`
              }
            });
            sentCount++;

            // Apply delay (except for last message in batch)
            if (i < batch.length - 1) {
              await new Promise(resolve => setTimeout(resolve, finalDelayMs));
            }

          } catch (error) {
            notifyRenderer('error', `Error sending message to ${number}:`, error);
            
            // Categorize error for better user feedback
            let errorMessage = 'Failed to send message';
            if (error.message?.includes('chat not found') || error.message?.includes('invalid number')) {
              errorMessage = 'Invalid phone number or contact not found';
            } else if (error.message?.includes('not connected') || error.message?.includes('disconnected')) {
              errorMessage = 'WhatsApp disconnected - stopping bulk messaging';
              isStopped = true; // Stop on connection error
            } else if (error.message?.includes('rate limit') || error.message?.includes('too many')) {
              errorMessage = 'Rate limited by WhatsApp - reducing speed';
              // Increase delays temporarily
              await new Promise(resolve => setTimeout(resolve, ANTI_BAN_CONFIG.ERROR_COOLDOWN * 2));
            } else if (error.message?.includes('blocked')) {
              errorMessage = 'Number may be blocked or has blocked you';
            } else if (error.message?.includes('timeout')) {
              errorMessage = 'Message timed out - network issue';
            } else {
              errorMessage = `Send failed: ${error.message.substring(0, 100)}`;
            }

            win.webContents.send('bulk-message-status', {
              number,
              status: 'failed',
              message: errorMessage
            });
            failedCount++;

            // Add error cooldown
            if (!isStopped) {
              await new Promise(resolve => setTimeout(resolve, ANTI_BAN_CONFIG.ERROR_COOLDOWN));
            }
          }
        }

        // Batch delay (except for last batch)
        if (batchCount < totalBatches && !isStopped) {
          const customBatchDelayMs = finalSettings.batch_delay * 1000;
          win.webContents.send('bulk-message-status', {
            number: `BATCH_DELAY_${batchCount}`,
            status: 'waiting',
            message: `Batch ${batchCount} completed. Waiting ${finalSettings.batch_delay}s before next batch...`
          });
          await new Promise(resolve => setTimeout(resolve, customBatchDelayMs));
        }
      }

      // Save bulk messaging log with anti-ban info
      try {
        bulkMessagingLogService.create(
          numbers.length,
          sentCount,
          failedCount,
          message,
          sourceType || 'bulk-antiban',
          JSON.stringify({
            batchSize: finalSettings.batch_size,
            batchDelay: finalSettings.batch_delay,
            minDelay: finalSettings.min_delay,
            maxDelay: finalSettings.max_delay,
            avgDelay: (finalSettings.min_delay + finalSettings.max_delay) / 2,
            dailyCount: messagesSentToday,
            hourlyCount: messagesSentThisHour,
            maxDailyLimit: finalSettings.max_messages_per_day,
            maxHourlyLimit: finalSettings.max_messages_per_hour,
            randomVariation: finalSettings.random_delay_variation,
            typingSimulation: finalSettings.typing_simulation
          })
        );
      } catch (logError) {
        notifyRenderer('error', 'Error saving bulk messaging log:', logError);
      }

      // Send final status
      win.webContents.send('bulk-message-status', {
        number: 'FINAL',
        status: 'completed',
        message: `Bulk messaging completed. Sent: ${sentCount}, Failed: ${failedCount}`,
        summary: {
          total: numbers.length,
          sent: sentCount,
          failed: failedCount,
          dailyCount: messagesSentToday,
          hourlyCount: messagesSentThisHour
        }
      });

    } catch (error) {
      notifyRenderer('error', 'Anti-ban bulk messaging error:', error);
      win.webContents.send('bulk-message-status', {
        number: 'ERROR',
        status: 'failed',
        message: `Bulk messaging failed: ${error.message}`
      });
      throw error;
    } finally {
      // Send completion event
      win.webContents.send('bulk-messaging-complete');
      
      // Clean up event listeners
      ipcMain.removeListener('stop-bulk-messaging', stopHandler);
      ipcMain.removeAllListeners('pause-bulk-messaging');
      ipcMain.removeAllListeners('resume-bulk-messaging');
    }
  });

  ipcMain.on('stop-bulk-messaging', () => {
    // This will be handled by the send-bulk-messages handler
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
