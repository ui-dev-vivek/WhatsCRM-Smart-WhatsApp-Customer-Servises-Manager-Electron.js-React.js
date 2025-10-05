import Database from 'better-sqlite3';
import { paths } from '../paths.js'; // Use the new centralized paths

// Initialize database connection
let db;

const getDb = () => {
  if (!db) {
    try {
      // Use the consistent path from the paths utility
      db = new Database(paths.database);
      db.pragma('journal_mode = WAL');
      db.pragma('foreign_keys = ON');
      console.log('Database connection established successfully.');
    } catch (error) {
      console.error('Failed to establish database connection:', error);
      throw new Error('Could not connect to the database.');
    }
  }
  return db;
};

export const initDatabase = () => {
  const dbInstance = getDb();
  createTables(dbInstance);
};

export const closeDatabase = () => {
  if (db) {
    db.close();
    db = null; // Reset the db variable
    console.log('Database connection closed.');
  }
};

const createTables = (dbInstance) => {
  // Series of table creation statements
  const tableCreationScripts = [
    `CREATE TABLE IF NOT EXISTS labels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT DEFAULT '#28a745',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT NOT NULL UNIQUE,
      label_id INTEGER,
      group_id INTEGER,
      notes TEXT,
      last_contact DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (label_id) REFERENCES labels (id) ON DELETE SET NULL,
      FOREIGN KEY (group_id) REFERENCES groups (id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS message_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      direction TEXT NOT NULL, -- 'sent' or 'received'
      status TEXT DEFAULT 'sent', -- 'sent', 'delivered', 'read', 'failed'
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS bulk_messaging_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      total_numbers INTEGER NOT NULL,
      sent_count INTEGER NOT NULL,
      failed_count INTEGER NOT NULL,
      message_text TEXT NOT NULL,
      source_type TEXT NOT NULL, -- 'customers', 'labels', 'groups', 'manual'
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'Promotional', -- 'Promotional', 'Transactional', 'Informational'
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      value TEXT NOT NULL,
      type TEXT DEFAULT 'string', -- 'string', 'number', 'boolean', 'json'
      category TEXT DEFAULT 'general', -- 'general', 'notifications', 'messaging', 'sync', 'anti-ban', 'theme'
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      unit TEXT,
      category TEXT,
      dynamic_fields TEXT, -- JSON string
      description TEXT,
      image TEXT -- Base64 encoded image or file path
    )`,
    `CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      services TEXT, -- JSON string of services + dynamic field values
      subtotal REAL,
      extra_charges TEXT, -- JSON string
      total REAL,
      status TEXT DEFAULT 'Pending', -- Pending, Paid, Partial
      due_date TEXT, -- ISO date string
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      sent_on_whatsapp INTEGER DEFAULT 0, -- 0/1 Boolean
      FOREIGN KEY (customer_id) REFERENCES customers (id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      payment_date TEXT, -- ISO datetime
      amount REAL, -- Paid amount
      method TEXT, -- Cash/UPI/Bank
      status TEXT, -- Paid, Partial, Failed
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (invoice_id) REFERENCES invoices (id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS message_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      header TEXT DEFAULT '',
      footer TEXT DEFAULT 'Thank you for your business!',
      is_default INTEGER DEFAULT 0, -- 0/1 Boolean
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`
  ];

  const alterTableScripts = [
    `ALTER TABLE services ADD COLUMN image TEXT`,
    `ALTER TABLE services ADD COLUMN pricing_tiers TEXT`,
    `ALTER TABLE services ADD COLUMN is_template INTEGER DEFAULT 0`,
    `ALTER TABLE services ADD COLUMN tags TEXT`,
    `ALTER TABLE services ADD COLUMN duration TEXT`,
    `ALTER TABLE services ADD COLUMN status TEXT DEFAULT 'active'`,
    `ALTER TABLE services ADD COLUMN sort_order INTEGER DEFAULT 0`,
    `ALTER TABLE invoices ADD COLUMN customer_name TEXT`,
    `ALTER TABLE invoices ADD COLUMN customer_phone TEXT`,
    `ALTER TABLE invoices ADD COLUMN customer_email TEXT`,
    `ALTER TABLE invoices ADD COLUMN messages_sent INTEGER DEFAULT 0`,
    `ALTER TABLE invoices ADD COLUMN last_message_sent DATETIME`,
    `ALTER TABLE customers ADD COLUMN category TEXT`,
    `ALTER TABLE customers ADD COLUMN tags TEXT`,
    `ALTER TABLE customers ADD COLUMN status TEXT DEFAULT 'active'`,
    `ALTER TABLE customers ADD COLUMN address TEXT`,
    `ALTER TABLE customers ADD COLUMN company TEXT`,
    `ALTER TABLE customers ADD COLUMN website TEXT`,
    `ALTER TABLE customers ADD COLUMN birthday DATE`,
    `ALTER TABLE customers ADD COLUMN source TEXT`,
    `ALTER TABLE customers ADD COLUMN priority INTEGER DEFAULT 0`,
    `ALTER TABLE customers ADD COLUMN total_orders INTEGER DEFAULT 0`,
    `ALTER TABLE customers ADD COLUMN total_spent REAL DEFAULT 0`,
    `ALTER TABLE customers ADD COLUMN last_order_date DATETIME`,
    `ALTER TABLE customers ADD COLUMN custom_fields TEXT`
  ];

  dbInstance.transaction(() => {
    tableCreationScripts.forEach(script => dbInstance.exec(script));
    alterTableScripts.forEach(script => {
      try {
        dbInstance.exec(script);
      } catch (e) {
        if (!e.message.includes('duplicate column name')) {
          console.warn(`Could not run ALTER script: ${e.message}`);
        }
      }
    });
  })();

  insertDefaultData(dbInstance);
};

const insertDefaultData = (dbInstance) => {
  const defaultSettings = [
    { key: 'theme', value: 'green-minimal', type: 'string', category: 'theme', description: 'Application theme' },
    { key: 'desktop_alerts', value: 'true', type: 'boolean', category: 'notifications', description: 'Show desktop notifications' },
    { key: 'sound_notifications', value: 'true', type: 'boolean', category: 'notifications', description: 'Play sound for notifications' },
    { key: 'silent_mode', value: 'false', type: 'boolean', category: 'notifications', description: 'Silent mode - no sounds or alerts' },
    { key: 'message_delay_min', value: '4', type: 'number', category: 'messaging', description: 'Minimum delay between messages (seconds)' },
    { key: 'message_delay_max', value: '8', type: 'number', category: 'messaging', description: 'Maximum delay between messages (seconds)' },
    { key: 'typing_simulation', value: 'true', type: 'boolean', category: 'messaging', description: 'Simulate typing before sending messages' },
    { key: 'auto_sync_enabled', value: 'true', type: 'boolean', category: 'sync', description: 'Enable automatic sync with server' },
    { key: 'auto_sync_interval', value: '300', type: 'number', category: 'sync', description: 'Auto sync interval in seconds (300 = 5 minutes)' },
    { key: 'last_sync_time', value: 'null', type: 'string', category: 'sync', description: 'Last successful sync timestamp' },
    { key: 'anti_ban_enabled', value: 'true', type: 'boolean', category: 'anti-ban', description: 'Enable anti-ban protection' },
    { key: 'min_delay', value: '3', type: 'number', category: 'anti-ban', description: 'Minimum delay between messages in seconds' },
    { key: 'max_delay', value: '7', type: 'number', category: 'anti-ban', description: 'Maximum delay between messages in seconds' },
    { key: 'max_messages_per_hour', value: '100', type: 'number', category: 'anti-ban', description: 'Maximum messages per hour' },
    { key: 'max_messages_per_day', value: '500', type: 'number', category: 'anti-ban', description: 'Maximum messages per day' },
    { key: 'random_delay_variation', value: 'true', type: 'boolean', category: 'anti-ban', description: 'Add random variation to message delays' },
    { key: 'batch_size', value: '10', type: 'number', category: 'anti-ban', description: 'Number of messages per batch' },
    { key: 'batch_delay', value: '30', type: 'number', category: 'anti-ban', description: 'Delay between batches in seconds' },
    { key: 'logging_enabled', value: 'true', type: 'boolean', category: 'logging', description: 'Enable application logging' },
    { key: 'error_reporting', value: 'true', type: 'boolean', category: 'logging', description: 'Enable error reporting' },
    { key: 'log_level', value: 'info', type: 'string', category: 'logging', description: 'Logging level (debug, info, warn, error)' },
    { key: 'max_log_files', value: '10', type: 'number', category: 'logging', description: 'Maximum number of log files to keep' },
    { key: 'user_name', value: '', type: 'string', category: 'profile', description: 'User display name' },
    { key: 'user_email', value: '', type: 'string', category: 'profile', description: 'User email address' },
    { key: 'subscription_plan', value: 'free', type: 'string', category: 'profile', description: 'Current subscription plan' },
    { key: 'subscription_expiry', value: 'null', type: 'string', category: 'profile', description: 'Subscription expiry date' }
  ];

  const defaultLabels = [
    { name: 'New', color: '#28a745' },
    { name: 'VIP', color: '#ffc107' },
    { name: 'Regular', color: '#007bff' },
    { name: 'Inactive', color: '#6c757d' }
  ];

  const defaultGroups = [
    { name: 'General', description: 'General customers' },
    { name: 'Premium', description: 'Premium customers' }
  ];

  const defaultTemplate = {
    name: 'Default Invoice Template',
    header: 'Hello {user.name},\n\nHere is your invoice for the services rendered:',
    footer: 'Thank you for your business!\n\nBest regards,\nYour Service Team',
    is_default: 1
  };

  dbInstance.transaction(() => {
    const insertSetting = dbInstance.prepare(`INSERT OR IGNORE INTO settings (key, value, type, category, description) VALUES (?, ?, ?, ?, ?)`);
    defaultSettings.forEach(s => insertSetting.run(s.key, s.value, s.type, s.category, s.description));

    const insertLabel = dbInstance.prepare('INSERT OR IGNORE INTO labels (name, color) VALUES (?, ?)');
    defaultLabels.forEach(l => insertLabel.run(l.name, l.color));

    const insertGroup = dbInstance.prepare('INSERT OR IGNORE INTO groups (name, description) VALUES (?, ?)');
    defaultGroups.forEach(g => insertGroup.run(g.name, g.description));

    const insertTemplate = dbInstance.prepare(`INSERT OR IGNORE INTO message_templates (name, header, footer, is_default) VALUES (?, ?, ?, ?)`);
    insertTemplate.run(defaultTemplate.name, defaultTemplate.header, defaultTemplate.footer, defaultTemplate.is_default);
  })();
};

// Export each service individually
export const customerService = {
  getAll: (filters = {}) => {
    const db = getDb();
    let query = `
      SELECT
        c.*,
        l.name as label_name,
        l.color as label_color,
        g.name as group_name
      FROM customers c
      LEFT JOIN labels l ON c.label_id = l.id
      LEFT JOIN groups g ON c.group_id = g.id
      WHERE 1=1
    `;
    const params = [];

    if (filters.category) {
      query += ' AND c.category = ?';
      params.push(filters.category);
    }

    if (filters.status) {
      query += ' AND c.status = ?';
      params.push(filters.status);
    }

    if (filters.label_id) {
      query += ' AND c.label_id = ?';
      params.push(filters.label_id);
    }

    if (filters.group_id) {
      query += ' AND c.group_id = ?';
      params.push(filters.group_id);
    }

    if (filters.priority) {
      query += ' AND c.priority = ?';
      params.push(filters.priority);
    }

    query += ' ORDER BY c.created_at DESC';

    const stmt = db.prepare(query);
    return stmt.all(...params);
  },

  getById: (id) => {
    const stmt = getDb().prepare(`
      SELECT
        c.*,
        l.name as label_name,
        l.color as label_color,
        g.name as group_name
      FROM customers c
      LEFT JOIN labels l ON c.label_id = l.id
      LEFT JOIN groups g ON c.group_id = g.id
      WHERE c.id = ?
    `);
    return stmt.get(id);
  },

  getCategories: () => {
    const stmt = getDb().prepare('SELECT DISTINCT category FROM customers WHERE category IS NOT NULL AND category != "" ORDER BY category');
    return stmt.all().map(row => row.category);
  },

  getTags: () => {
    const stmt = getDb().prepare('SELECT DISTINCT tags FROM customers WHERE tags IS NOT NULL AND tags != ""');
    const rows = stmt.all();
    const allTags = new Set();
    
    rows.forEach(row => {
      try {
        const tags = JSON.parse(row.tags);
        if (Array.isArray(tags)) {
          tags.forEach(tag => allTags.add(tag));
        }
      } catch {
        // Ignore JSON parse errors for individual templates
      }
    });
    
    return Array.from(allTags).sort();
  },

  getStatistics: () => {
    const db = getDb();
    const stats = db.prepare(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive,
        COUNT(CASE WHEN status = 'blocked' THEN 1 END) as blocked,
        AVG(total_spent) as avg_spent,
        SUM(total_spent) as total_revenue,
        COUNT(CASE WHEN created_at >= date('now', '-30 days') THEN 1 END) as new_this_month
      FROM customers
    `).get();

    const topCustomers = db.prepare(`
      SELECT name, total_spent, total_orders 
      FROM customers 
      WHERE total_spent > 0 
      ORDER BY total_spent DESC 
      LIMIT 10
    `).all();

    return { ...stats, topCustomers };
  },

  create: (customerData) => {
    const { 
      name, email, phone, label_id, group_id, notes,
      category, tags, status, address, company, website, 
      birthday, source, priority, custom_fields 
    } = customerData;
    
    const stmt = getDb().prepare(`
      INSERT INTO customers (
        name, email, phone, label_id, group_id, notes,
        category, tags, status, address, company, website,
        birthday, source, priority, custom_fields
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    const result = stmt.run(
      name, email, phone, label_id, group_id, notes,
      category, JSON.stringify(tags || []), status || 'active', 
      address, company, website, birthday, source, priority || 0,
      JSON.stringify(custom_fields || {}))
    ;
    
    return result.lastInsertRowid;
  },

  update: (id, customerData) => {
    const { 
      name, email, phone, label_id, group_id, notes,
      category, tags, status, address, company, website, 
      birthday, source, priority, custom_fields 
    } = customerData;
    
    const stmt = getDb().prepare(`
      UPDATE customers
      SET name = ?, email = ?, phone = ?, label_id = ?, group_id = ?, notes = ?,
          category = ?, tags = ?, status = ?, address = ?, company = ?, website = ?,
          birthday = ?, source = ?, priority = ?, custom_fields = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    
    return stmt.run(
      name, email, phone, label_id, group_id, notes,
      category, JSON.stringify(tags || []), status || 'active', 
      address, company, website, birthday, source, priority || 0,
      JSON.stringify(custom_fields || {}), id
    );
  },

  updateActivityStats: (customerId, orderAmount) => {
    const stmt = getDb().prepare(`
      UPDATE customers 
      SET total_orders = total_orders + 1,
          total_spent = total_spent + ?,
          last_order_date = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(orderAmount, customerId);
  },

  delete: (id) => {
    const stmt = getDb().prepare('DELETE FROM customers WHERE id = ?');
    return stmt.run(id);
  },

  bulkUpdateStatus: (ids, status) => {
    const placeholders = ids.map(() => '?').join(',');
    const stmt = getDb().prepare(`UPDATE customers SET status = ? WHERE id IN (${placeholders})`);
    return stmt.run(status, ...ids);
  },

  bulkUpdateCategory: (ids, category) => {
    const placeholders = ids.map(() => '?').join(',');
    const stmt = getDb().prepare(`UPDATE customers SET category = ? WHERE id IN (${placeholders})`);
    return stmt.run(category, ...ids);
  },

  bulkDelete: (ids) => {
    const placeholders = ids.map(() => '?').join(',');
    const stmt = getDb().prepare(`DELETE FROM customers WHERE id IN (${placeholders})`);
    return stmt.run(...ids);
  },

  search: (query, filters = {}) => {
    const db = getDb();
    const searchTerm = `%${query}%`;
    let searchQuery = `
      SELECT
        c.*,
        l.name as label_name,
        l.color as label_color,
        g.name as group_name
      FROM customers c
      LEFT JOIN labels l ON c.label_id = l.id
      LEFT JOIN groups g ON c.group_id = g.id
      WHERE (c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ? OR c.company LIKE ? OR l.name LIKE ? OR g.name LIKE ?)
    `;
    const params = [searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm];

    if (filters.category) {
      searchQuery += ' AND c.category = ?';
      params.push(filters.category);
    }

    if (filters.status) {
      searchQuery += ' AND c.status = ?';
      params.push(filters.status);
    }

    searchQuery += ' ORDER BY c.created_at DESC';

    const stmt = db.prepare(searchQuery);
    return stmt.all(...params);
  },

  exportToCSV: (filters = {}) => {
    const customers = customerService.getAll(filters);
    return customers.map(customer => ({
      name: customer.name,
      email: customer.email || '',
      phone: customer.phone,
      category: customer.category || '',
      status: customer.status,
      company: customer.company || '',
      address: customer.address || '',
      total_spent: customer.total_spent || 0,
      total_orders: customer.total_orders || 0,
      created_at: customer.created_at,
      label: customer.label_name || '',
      group: customer.group_name || ''
    }));
  },

  importFromCSV: (csvData, options = {}) => {
    const results = { success: 0, failed: 0, duplicates: 0, errors: [] };
    
    getDb().transaction(() => {
      csvData.forEach((row, index) => {
        try {
          let existingCustomers = [];
          if (row.phone) {
            existingCustomers = customerService.checkPhoneExists([row.phone]);
            if (existingCustomers.length > 0) {
              results.duplicates++;
              if (!options.updateExisting) return;
            }
          }

          const customerData = {
            name: row.name || '',
            email: row.email || '',
            phone: row.phone || '',
            category: row.category || '',
            status: row.status || 'active',
            company: row.company || '',
            address: row.address || '',
            source: row.source || 'import',
            notes: row.notes || ''
          };

          if (existingCustomers.length > 0 && options.updateExisting) {
            const existingCustomer = customerService.search(row.phone)[0];
            customerService.update(existingCustomer.id, customerData);
          } else {
            customerService.create(customerData);
          }
          
          results.success++;
        } catch (error) {
          results.failed++;
          results.errors.push(`Row ${index + 1}: ${error.message}`);
        }
      });
    })();

    return results;
  },

  checkPhoneExists: (phoneNumbers) => {
    if (!phoneNumbers || !Array.isArray(phoneNumbers) || phoneNumbers.length === 0) return [];
    const validPhoneNumbers = phoneNumbers.filter(p => p && String(p).trim());
    if (validPhoneNumbers.length === 0) return [];

    const placeholders = validPhoneNumbers.map(() => '?').join(',');
    const sql = `SELECT phone FROM customers WHERE phone IN (${placeholders})`;
    const stmt = getDb().prepare(sql);
    return stmt.all(...validPhoneNumbers).map(row => row.phone);
  }
};

export const labelService = {
  getAll: () => getDb().prepare('SELECT * FROM labels ORDER BY name').all(),
  create: (name, color = '#28a745') => {
    try {
      const stmt = getDb().prepare('INSERT INTO labels (name, color) VALUES (?, ?)');
      return stmt.run(name, color).lastInsertRowid;
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error(`Label with name "${name}" already exists`);
      }
      throw error;
    }
  },
  update: (id, name, color) => {
    try {
      const stmt = getDb().prepare('UPDATE labels SET name = ?, color = ? WHERE id = ?');
      return stmt.run(name, color, id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error(`Label with name "${name}" already exists`);
      }
      throw error;
    }
  },
  delete: (id) => getDb().prepare('DELETE FROM labels WHERE id = ?').run(id)
};

export const groupService = {
  getAll: () => getDb().prepare('SELECT * FROM groups ORDER BY name').all(),
  create: (name, description = '') => {
    try {
      const stmt = getDb().prepare('INSERT INTO groups (name, description) VALUES (?, ?)');
      return stmt.run(name, description).lastInsertRowid;
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error(`Group with name "${name}" already exists`);
      }
      throw error;
    }
  },
  update: (id, name, description) => {
    try {
      const stmt = getDb().prepare('UPDATE groups SET name = ?, description = ? WHERE id = ?');
      return stmt.run(name, description, id);
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error(`Group with name "${name}" already exists`);
      }
      throw error;
    }
  },
  delete: (id) => getDb().prepare('DELETE FROM groups WHERE id = ?').run(id)
};

export const templateService = {
  getAll: () => getDb().prepare('SELECT * FROM templates ORDER BY name').all(),
  create: (templateData) => {
    const stmt = getDb().prepare('INSERT INTO templates (name, category, content) VALUES (?, ?, ?)');
    return stmt.run(templateData.name, templateData.category, templateData.content).lastInsertRowid;
  },
  update: (id, templateData) => {
    const stmt = getDb().prepare('UPDATE templates SET name = ?, category = ?, content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    return stmt.run(templateData.name, templateData.category, templateData.content, id);
  },
  delete: (id) => getDb().prepare('DELETE FROM templates WHERE id = ?').run(id)
};

export const messageTemplateService = {
  getAll: () => getDb().prepare('SELECT * FROM message_templates ORDER BY is_default DESC, name').all(),
  getDefault: () => getDb().prepare('SELECT * FROM message_templates WHERE is_default = 1 LIMIT 1').get(),
  create: (templateData) => {
    const db = getDb();
    try {
      return db.transaction(() => {
        if (templateData.is_default) {
          db.prepare('UPDATE message_templates SET is_default = 0').run();
        }
        const stmt = db.prepare('INSERT INTO message_templates (name, header, footer, is_default) VALUES (?, ?, ?, ?)');
        return stmt.run(templateData.name, templateData.header, templateData.footer, templateData.is_default || 0).lastInsertRowid;
      })();
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error(`Template with name "${templateData.name}" already exists`);
      }
      throw error;
    }
  },
  update: (id, templateData) => {
    const db = getDb();
    try {
      return db.transaction(() => {
        if (templateData.is_default) {
          db.prepare('UPDATE message_templates SET is_default = 0 WHERE id != ?').run(id);
        }
        const stmt = db.prepare('UPDATE message_templates SET name = ?, header = ?, footer = ?, is_default = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
        return stmt.run(templateData.name, templateData.header, templateData.footer, templateData.is_default || 0, id);
      })();
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        throw new Error(`Template with name "${templateData.name}" already exists`);
      }
      throw error;
    }
  },
  delete: (id) => getDb().prepare('DELETE FROM message_templates WHERE id = ?').run(id)
};

export const serviceService = {
  getAll: (filters = {}) => {
    const db = getDb();
    let query = 'SELECT * FROM services WHERE 1=1';
    const params = [];
    
    if (filters.category) {
      query += ' AND category = ?';
      params.push(filters.category);
    }
    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }
    if (filters.is_template !== undefined) {
      query += ' AND is_template = ?';
      params.push(filters.is_template);
    }
    
    query += ' ORDER BY sort_order ASC, name ASC';
    
    return db.prepare(query).all(...params);
  },
  getById: (id) => getDb().prepare('SELECT * FROM services WHERE id = ?').get(id),
  getCategories: () => getDb().prepare('SELECT DISTINCT category FROM services WHERE category IS NOT NULL AND category != "" ORDER BY category').all().map(row => row.category),
  getTags: () => {
    const rows = getDb().prepare('SELECT DISTINCT tags FROM services WHERE tags IS NOT NULL AND tags != ""').all();
    const allTags = new Set();
    rows.forEach(row => {
      try {
        const tags = JSON.parse(row.tags);
        if (Array.isArray(tags)) tags.forEach(tag => allTags.add(tag));
      } catch {
        // Ignore JSON parse errors for individual rows
      }
    });
    return Array.from(allTags).sort();
  },
  create: (serviceData) => {
    const { 
      name, price, unit, category, dynamic_fields, description, image,
      pricing_tiers, is_template, tags, duration, status, sort_order 
    } = serviceData;
    
    const stmt = getDb().prepare(`
      INSERT INTO services (
        name, price, unit, category, dynamic_fields, description, image,
        pricing_tiers, is_template, tags, duration, status, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    return stmt.run(
      name, price, unit, category, JSON.stringify(dynamic_fields || []), description, image,
      JSON.stringify(pricing_tiers || []), is_template || 0, JSON.stringify(tags || []), duration,
      status || 'active', sort_order || 0
    ).lastInsertRowid;
  },
  update: (id, serviceData) => {
    const { 
      name, price, unit, category, dynamic_fields, description, image,
      pricing_tiers, is_template, tags, duration, status, sort_order 
    } = serviceData;
    
    const stmt = getDb().prepare(`
      UPDATE services SET 
        name = ?, price = ?, unit = ?, category = ?, dynamic_fields = ?, 
        description = ?, image = ?, pricing_tiers = ?, is_template = ?, 
        tags = ?, duration = ?, status = ?, sort_order = ?
      WHERE id = ?
    `);
    
    return stmt.run(
      name, price, unit, category, JSON.stringify(dynamic_fields || []), description, image,
      JSON.stringify(pricing_tiers || []), is_template || 0, JSON.stringify(tags || []), duration,
      status || 'active', sort_order || 0, id
    );
  },
  delete: (id) => getDb().prepare('DELETE FROM services WHERE id = ?').run(id),
  bulkUpdateStatus: (ids, status) => {
    const placeholders = ids.map(() => '?').join(',');
    const stmt = getDb().prepare(`UPDATE services SET status = ? WHERE id IN (${placeholders})`);
    return stmt.run(status, ...ids);
  },
  bulkUpdateCategory: (ids, category) => {
    const placeholders = ids.map(() => '?').join(',');
    const stmt = getDb().prepare(`UPDATE services SET category = ? WHERE id IN (${placeholders})`);
    return stmt.run(category, ...ids);
  },
  bulkDelete: (ids) => {
    const placeholders = ids.map(() => '?').join(',');
    const stmt = getDb().prepare(`DELETE FROM services WHERE id IN (${placeholders})`);
    return stmt.run(...ids);
  },
  updateSortOrder: (serviceOrders) => {
    const db = getDb();
    const stmt = db.prepare('UPDATE services SET sort_order = ? WHERE id = ?');
    db.transaction(() => {
      serviceOrders.forEach(({ id, sort_order }) => stmt.run(sort_order, id));
    })();
  },
  duplicateService: (id) => {
    const service = serviceService.getById(id);
    if (!service) throw new Error('Service not found');
    const copyData = { ...service, name: `${service.name} (Copy)`, id: undefined };
    return serviceService.create(copyData);
  }
};

export const invoiceService = {
  getAll: () => {
    const stmt = getDb().prepare(`
      SELECT i.*, c.name as customer_name, c.phone as customer_phone
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      ORDER BY i.created_at DESC
    `);
    return stmt.all();
  },
  getById: (id) => {
    const stmt = getDb().prepare(`
      SELECT i.*, c.name as customer_name, c.phone as customer_phone
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      WHERE i.id = ?
    `);
    return stmt.get(id);
  },
  create: (invoiceData) => {
    const { customer_id, customer_name, customer_phone, customer_email, services, subtotal, extra_charges, total, status, due_date } = invoiceData;
    const servicesStr = typeof services === 'string' ? services : JSON.stringify(services);
    const extraChargesStr = typeof extra_charges === 'string' ? extra_charges : JSON.stringify(extra_charges);
    
    const stmt = getDb().prepare(`
      INSERT INTO invoices 
      (customer_id, customer_name, customer_phone, customer_email, services, subtotal, extra_charges, total, status, due_date) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return stmt.run(customer_id, customer_name, customer_phone, customer_email, servicesStr, subtotal, extraChargesStr, total, status || 'Pending', due_date).lastInsertRowid;
  },
  update: (id, invoiceData) => {
    const { customer_id, customer_name, customer_phone, customer_email, services, subtotal, extra_charges, total, status, due_date, sent_on_whatsapp } = invoiceData;
    const servicesStr = typeof services === 'string' ? services : JSON.stringify(services);
    const extraChargesStr = typeof extra_charges === 'string' ? extra_charges : JSON.stringify(extra_charges);
    
    const stmt = getDb().prepare(`
      UPDATE invoices SET 
      customer_id = ?, customer_name = ?, customer_phone = ?, customer_email = ?, 
      services = ?, subtotal = ?, extra_charges = ?, total = ?, status = ?, due_date = ?, sent_on_whatsapp = ? 
      WHERE id = ?
    `);
    return stmt.run(customer_id, customer_name, customer_phone, customer_email, servicesStr, subtotal, extraChargesStr, total, status, due_date, sent_on_whatsapp, id);
  },
  updateStatus: (id, status) => getDb().prepare('UPDATE invoices SET status = ? WHERE id = ?').run(status, id),
  delete: (id) => getDb().prepare('DELETE FROM invoices WHERE id = ?').run(id)
};

export const paymentService = {
  getAllByInvoiceId: (invoice_id) => getDb().prepare('SELECT * FROM payments WHERE invoice_id = ? ORDER BY payment_date DESC').all(invoice_id),
  create: (paymentData) => {
    const { invoice_id, payment_date, amount, method, status, notes } = paymentData;
    const stmt = getDb().prepare('INSERT INTO payments (invoice_id, payment_date, amount, method, status, notes) VALUES (?, ?, ?, ?, ?, ?)');
    return stmt.run(invoice_id, payment_date, amount, method, status, notes).lastInsertRowid;
  },
  update: (id, paymentData) => {
    const { payment_date, amount, method, status, notes } = paymentData;
    const stmt = getDb().prepare('UPDATE payments SET payment_date = ?, amount = ?, method = ?, status = ?, notes = ? WHERE id = ?');
    return stmt.run(payment_date, amount, method, status, notes, id);
  },
  delete: (id) => getDb().prepare('DELETE FROM payments WHERE id = ?').run(id)
};

export const settingsService = {
  getAll: () => getDb().prepare('SELECT * FROM settings ORDER BY category, key').all(),
  getByCategory: (category) => getDb().prepare('SELECT * FROM settings WHERE category = ? ORDER BY key').all(category),
  getByKey: (key) => getDb().prepare('SELECT * FROM settings WHERE key = ?').get(key),
  update: (key, value) => getDb().prepare('UPDATE settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ?').run(value, key),
  updateMultiple: (settings) => {
    const db = getDb();
    const stmt = db.prepare('UPDATE settings SET value = ?, updated_at = CURRENT_TIMESTAMP WHERE key = ?');
    db.transaction(() => {
      for (const setting of settings) {
        stmt.run(setting.value, setting.key);
      }
    })();
  },
  getSettingsObject: () => {
    const settings = settingsService.getAll();
    const result = {};
    settings.forEach(setting => {
      let value = setting.value;
      switch (setting.type) {
        case 'boolean': value = value === 'true'; break;
        case 'number': value = parseFloat(value); break;
        case 'json': try { value = JSON.parse(value); } catch { value = null; } break;
        default: break;
      }
      result[setting.key] = value;
    });
    return result;
  },
  resetToDefault: (key) => {
    const defaults = settingsService.getDefaults();
    if (defaults[key] !== undefined) {
      settingsService.update(key, String(defaults[key]));
    }
  },
  getDefaults: () => ({
    theme: 'green-minimal',
    desktop_alerts: true,
    sound_notifications: true,
    silent_mode: false,
    message_delay_min: 4,
    message_delay_max: 8,
    typing_simulation: true,
    auto_sync_enabled: true,
    auto_sync_interval: 300,
    last_sync_time: null,
    anti_ban_enabled: true,
    max_messages_per_hour: 100,
    max_messages_per_day: 500,
    random_delay_variation: true,
    logging_enabled: true,
    error_reporting: true,
    log_level: 'info',
    max_log_files: 10,
    user_name: '',
    user_email: '',
    subscription_plan: 'free',
    subscription_expiry: null
  })
};

export const bulkMessagingLogService = {
  create: (totalNumbers, sentCount, failedCount, messageText, sourceType) => {
    const stmt = getDb().prepare(`
      INSERT INTO bulk_messaging_logs (total_numbers, sent_count, failed_count, message_text, source_type)
      VALUES (?, ?, ?, ?, ?)
    `);
    return stmt.run(totalNumbers, sentCount, failedCount, messageText, sourceType).lastInsertRowid;
  },
  getAll: () => getDb().prepare('SELECT * FROM bulk_messaging_logs ORDER BY created_at DESC').all(),
  getById: (id) => getDb().prepare('SELECT * FROM bulk_messaging_logs WHERE id = ?').get(id),
  delete: (id) => getDb().prepare('DELETE FROM bulk_messaging_logs WHERE id = ?').run(id)
};
