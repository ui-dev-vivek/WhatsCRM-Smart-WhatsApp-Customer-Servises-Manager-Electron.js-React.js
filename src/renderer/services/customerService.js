const customerService = {
  getAll: () => window.electron.ipcRenderer.invoke('db-get-customers'),
  getById: (id) => window.electron.ipcRenderer.invoke('db-get-customer-by-id', id),
  create: (customerData) => window.electron.ipcRenderer.invoke('db-create-customer', customerData),
  update: (id, customerData) => window.electron.ipcRenderer.invoke('db-update-customer', { id, customerData }),
  delete: (id) => window.electron.ipcRenderer.invoke('db-delete-customer', id),
  search: (query) => window.electron.ipcRenderer.invoke('db-search-customers', query),
  checkPhoneExists: (phoneNumbers) => window.electron.ipcRenderer.invoke('db-check-phone-exists', phoneNumbers),
};

export default customerService;
