const serviceService = {
  // Basic CRUD operations
  getAll: (filters = {}) => window.electron.ipcRenderer.invoke('db-get-services', filters),
  getById: (id) => window.electron.ipcRenderer.invoke('db-get-service-by-id', id),
  create: (serviceData) => window.electron.ipcRenderer.invoke('db-create-service', serviceData),
  update: (id, serviceData) => window.electron.ipcRenderer.invoke('db-update-service', { id, serviceData }),
  delete: (id) => window.electron.ipcRenderer.invoke('db-delete-service', id),

  // Enhanced features
  getCategories: () => window.electron.ipcRenderer.invoke('db-get-service-categories'),
  getTags: () => window.electron.ipcRenderer.invoke('db-get-service-tags'),

  // Bulk operations
  bulkUpdateStatus: (ids, status) => window.electron.ipcRenderer.invoke('db-bulk-update-services-status', { ids, status }),
  bulkUpdateCategory: (ids, category) => window.electron.ipcRenderer.invoke('db-bulk-update-services-category', { ids, category }),
  bulkDelete: (ids) => window.electron.ipcRenderer.invoke('db-bulk-delete-services', ids),

  // Advanced features
  updateSortOrder: (serviceOrders) => window.electron.ipcRenderer.invoke('db-update-services-sort-order', serviceOrders),
  duplicateService: (id) => window.electron.ipcRenderer.invoke('db-duplicate-service', id),

  // Filter helpers
  getByCategory: (category) => serviceService.getAll({ category }),
  getByStatus: (status) => serviceService.getAll({ status }),
  getTemplates: () => serviceService.getAll({ is_template: 1 }),
  getActiveServices: () => serviceService.getAll({ status: 'active' })
};

export default serviceService;
