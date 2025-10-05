const paymentService = {
  getByInvoiceId: (invoiceId) => window.electron.ipcRenderer.invoke('get-payments-by-invoice-id', invoiceId),
  getAllByInvoiceId: (invoiceId) => window.electron.ipcRenderer.invoke('get-payments-by-invoice-id', invoiceId), // Alias for compatibility
  create: (paymentData) => window.electron.ipcRenderer.invoke('create-payment', paymentData),
  delete: (id) => window.electron.ipcRenderer.invoke('delete-payment', id),
};

export default paymentService;
