const invoiceService = {
  getAll: () => window.electron.ipcRenderer.invoke('get-invoices'),
  getById: (id) => window.electron.ipcRenderer.invoke('get-invoice-by-id', id),
  create: (invoiceData) => window.electron.ipcRenderer.invoke('create-invoice', invoiceData),
  update: (id, invoiceData) => window.electron.ipcRenderer.invoke('update-invoice', { id, invoiceData }),
  delete: (id) => window.electron.ipcRenderer.invoke('delete-invoice', id),
};

export default invoiceService;
