// Database service for renderer process
// Communicates with main process via IPC

const { ipcRenderer } = window.electron || {};

// Customer operations
export const customerService = {
  // Get all customers
  async getAll() {
    return await ipcRenderer.invoke('db-get-customers');
  },

  // Create customer
  async create(customerData) {
    return await ipcRenderer.invoke('db-create-customer', customerData);
  },

  // Update customer
  async update(id, customerData) {
    return await ipcRenderer.invoke('db-update-customer', { id, customerData });
  },

  // Delete customer
  async delete(id) {
    return await ipcRenderer.invoke('db-delete-customer', id);
  },

  // Search customers
  async search(query) {
    return await ipcRenderer.invoke('db-search-customers', query);
  }
};

// Label operations
export const labelService = {
  // Get all labels
  async getAll() {
    return await ipcRenderer.invoke('db-get-labels');
  },

  // Create label
  async create(name, color = '#28a745') {
    const response = await ipcRenderer.invoke('db-create-label', { name, color });
    if (!response.success) {
      throw new Error(response.error);
    }
    return response.data;
  },

  // Update label
  async update(id, name, color) {
    const response = await ipcRenderer.invoke('db-update-label', { id, name, color });
    if (!response.success) {
      throw new Error(response.error);
    }
    return response.data;
  },

  // Delete label
  async delete(id) {
    return await ipcRenderer.invoke('db-delete-label', id);
  }
};

// Group operations
export const groupService = {
  // Get all groups
  async getAll() {
    return await ipcRenderer.invoke('db-get-groups');
  },

  // Create group
  async create(name, description = '') {
    const response = await ipcRenderer.invoke('db-create-group', { name, description });
    if (!response.success) {
      throw new Error(response.error);
    }
    return response.data;
  },

  // Update group
  async update(id, name, description) {
    const response = await ipcRenderer.invoke('db-update-group', { id, name, description });
    if (!response.success) {
      throw new Error(response.error);
    }
    return response.data;
  },

  // Delete group
  async delete(id) {
    return await ipcRenderer.invoke('db-delete-group', id);
  }
};

// Template operations
export const templateService = {
  // Get all templates
  async getAll() {
    return await ipcRenderer.invoke('db-get-templates');
  },

  // Create template
  async create(templateData) {
    return await ipcRenderer.invoke('db-create-template', templateData);
  },

  // Update template
  async update(id, templateData) {
    return await ipcRenderer.invoke('db-update-template', { id, templateData });
  },

  // Delete template
  async delete(id) {
    return await ipcRenderer.invoke('db-delete-template', id);
  }
};

// Message Template operations
export const messageTemplateService = {
  // Get all message templates
  async getAll() {
    return await ipcRenderer.invoke('db-get-message-templates');
  },

  // Get default message template
  async getDefault() {
    return await ipcRenderer.invoke('db-get-default-message-template');
  },

  // Create message template
  async create(templateData) {
    const response = await ipcRenderer.invoke('db-create-message-template', templateData);
    if (!response.success) {
      throw new Error(response.error);
    }
    return response.data;
  },

  // Update message template
  async update(id, templateData) {
    const response = await ipcRenderer.invoke('db-update-message-template', { id, templateData });
    if (!response.success) {
      throw new Error(response.error);
    }
    return response.data;
  },

  // Delete message template
  async delete(id) {
    return await ipcRenderer.invoke('db-delete-message-template', id);
  }
};

// Settings operations
export const settingsService = {
  // Get all settings
  async getAll() {
    return await ipcRenderer.invoke('get-settings');
  },

  // Update setting
  async update(key, value) {
    return await ipcRenderer.invoke('update-setting', { key, value });
  }
};