

import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BulkMessagingPage from './pages/BulkMessagingPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import './styles/styles.css';

import QRCodeModal from './components/QRCodeModal';

import CustomersPage from './pages/CustomersPage';
import Settings from './pages/Settings';
import TemplatesPage from './pages/TemplatesPage';
import GroupManagementPage from './pages/GroupManagementPage';
import ChatPage from './pages/ChatPage';
import ServicesPage from './pages/ServicesPage';
import InvoicesPage from './pages/InvoicesPage';

// Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="d-flex justify-content-center align-items-center min-vh-100">
          <div className="text-center">
            <h2 className="text-danger mb-3">Something went wrong</h2>
            <p className="text-muted mb-3">An error occurred while rendering this page.</p>
            <button
              className="btn btn-primary"
              onClick={() => this.setState({ hasError: false, error: null })}
            >
              Try Again
            </button>
            <details className="mt-3">
              <summary className="text-muted small">Error Details</summary>
              <pre className="text-left mt-2 p-2 bg-light rounded small">
                {this.state.error?.toString()}
              </pre>
            </details>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const MainLayout = ({ onLogout, onConnectWhatsApp, isWhatsAppAuthenticated, whatsAppUser }) => (
  <Layout onLogout={onLogout} onConnectWhatsApp={onConnectWhatsApp} isWhatsAppAuthenticated={isWhatsAppAuthenticated} whatsAppUser={whatsAppUser}>
    <ErrorBoundary>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/bulk-messaging" element={<BulkMessagingPage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/invoices" element={<InvoicesPage />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/templates" element={<TemplatesPage />} />
        <Route path="/group-management" element={<GroupManagementPage />} />
        {/* Add other routes here */}
      </Routes>
    </ErrorBoundary>
  </Layout>
);

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('access_token'));
  const [qrCode, setQrCode] = useState('');
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isWhatsAppAuthenticated, setIsWhatsAppAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [whatsAppUser, setWhatsAppUser] = useState(null);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        // Load theme setting first (doesn't need delay)
        await loadTheme();
        
        // Then check WhatsApp auth with delay
        await checkWhatsAppAuth();
      } catch (error) {
        console.error('Error initializing app:', error);
      } finally {
        // Always set checking to false
        setIsCheckingAuth(false);
      }
    };

    const checkWhatsAppAuth = async () => {
      // Wait a bit to ensure Electron is fully loaded
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (window.electron && window.electron.ipcRenderer) {
        try {
          const result = await window.electron.ipcRenderer.invoke('check-whatsapp-auth');
          setIsWhatsAppAuthenticated(result.authenticated);
          
          // If authenticated, get user info
          if (result.authenticated) {
            try {
              const userInfo = await window.electron.ipcRenderer.invoke('get-whatsapp-user-info');
              if (userInfo) {
                setWhatsAppUser(userInfo);
              }
            } catch (error) {
              console.error('Error getting WhatsApp user info:', error);
            }
          } else {
            console.log('No WhatsApp session found - showing connect button');
          }
        } catch (error) {
          console.error('Error checking WhatsApp auth:', error);
          setIsWhatsAppAuthenticated(false);
        }
      }
    };

    const loadTheme = async () => {
      try {
        if (window.electron && window.electron.ipcRenderer) {
          const settings = await window.electron.ipcRenderer.invoke('get-settings');
          if (settings.theme) {
            document.documentElement.setAttribute('data-theme', settings.theme);
          } else {
            document.documentElement.setAttribute('data-theme', 'green-minimal');
          }
        }
      } catch (error) {
        console.error('Error loading theme:', error);
        document.documentElement.setAttribute('data-theme', 'green-minimal');
      }
    };

    initializeApp();

    // Set up event listeners
    if (window.electron && window.electron.ipcRenderer) {
      window.electron.ipcRenderer.on('qr', (event, qr) => {
        setQrCode(qr);
        setIsQrModalOpen(true);
        setIsWhatsAppAuthenticated(false);
      });

      window.electron.ipcRenderer.on('whatsapp-ready', async () => {
        setIsWhatsAppAuthenticated(true);
        setIsQrModalOpen(false);
        
        // Get user info when ready
        try {
          const userInfo = await window.electron.ipcRenderer.invoke('get-whatsapp-user-info');
          if (userInfo) {
            setWhatsAppUser(userInfo);
          }
        } catch (error) {
          console.error('Error getting WhatsApp user info:', error);
        }
      });

      window.electron.ipcRenderer.on('whatsapp-authenticated', async () => {
        setIsWhatsAppAuthenticated(true);
        setIsQrModalOpen(false);
        
        // Get user info when authenticated
        try {
          const userInfo = await window.electron.ipcRenderer.invoke('get-whatsapp-user-info');
          if (userInfo) {
            setWhatsAppUser(userInfo);
          }
        } catch (error) {
          console.error('Error getting WhatsApp user info:', error);
        }
      });

      window.electron.ipcRenderer.on('whatsapp-auth-failure', (event, msg) => {
        console.error('WhatsApp auth failure:', msg);
        setIsWhatsAppAuthenticated(false);
      });

      window.electron.ipcRenderer.on('whatsapp-disconnected', (event, reason) => {
        console.log('WhatsApp disconnected:', reason);
        setIsWhatsAppAuthenticated(false);
      });

      window.electron.ipcRenderer.on('whatsapp-auth-status', (event, status) => {
        setIsWhatsAppAuthenticated(status.authenticated);
        if (status.authenticated) {
          setIsQrModalOpen(false);
          if (status.user) {
            setWhatsAppUser(status.user);
          }
        } else {
          setIsQrModalOpen(true);
        }
      });
    }
  }, []);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    setIsAuthenticated(false);
  };

  const handleConnectWhatsApp = async () => {
    try {
      // Reset QR code and open modal
      setQrCode('');
      setIsQrModalOpen(true);
      
      // Initialize WhatsApp client
      if (window.electron && window.electron.ipcRenderer) {
        await window.electron.ipcRenderer.invoke('initialize-whatsapp');
      }
    } catch (error) {
      console.error('Error initializing WhatsApp:', error);
    }
  };

  const handleCloseQRModal = async () => {
    setIsQrModalOpen(false);
    setQrCode(''); // Clear QR code when modal closes
    
    // Stop QR code generation
    try {
      if (window.electron && window.electron.ipcRenderer) {
        await window.electron.ipcRenderer.invoke('stop-whatsapp-qr');
      }
    } catch (error) {
      console.error('Error stopping WhatsApp QR:', error);
    }
  };

  return (
    <Router>
      {isCheckingAuth ? (
        <div className="d-flex justify-content-center align-items-center vh-100">
          <div className="text-center">
            <i className="fab fa-whatsapp fa-4x"></i>
            <p className="mt-2">Loading.....</p>
          </div>
        </div>
      ) : (
        <Routes>
          {!isAuthenticated ? (
            <>
              <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="*" element={<Navigate to="/login" />} />
            </>
          ) : (
            <Route path="/*" element={<MainLayout onLogout={handleLogout} onConnectWhatsApp={handleConnectWhatsApp} isWhatsAppAuthenticated={isWhatsAppAuthenticated} whatsAppUser={whatsAppUser} />} />
          )}
        </Routes>
      )}
      {isQrModalOpen && <QRCodeModal qr={qrCode} onClose={handleCloseQRModal} isAuthenticated={isWhatsAppAuthenticated} userName={whatsAppUser?.name} />}
      <ToastContainer
        position="bottom-left"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </Router>
  );
}

export default App;