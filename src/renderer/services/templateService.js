// Template service for renderer process
// Communicates with main process via IPC

const { ipcRenderer } = window.electron || {};

// Template operations
const templateService = {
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

export default templateService;