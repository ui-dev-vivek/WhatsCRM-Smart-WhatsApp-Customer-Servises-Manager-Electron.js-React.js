import React, { useState, useEffect, useCallback } from 'react';
import { FaPlus, FaTrash, FaCalculator, FaWhatsapp, FaMoneyBillWave } from 'react-icons/fa';
import { toast } from 'react-toastify';
import paymentService from '../services/paymentService';
import invoiceService from '../services/invoiceService';
import customerService from '../services/customerService';

const PaymentsModal = ({ isOpen, onClose, invoice }) => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentInvoice, setCurrentInvoice] = useState(invoice);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [sendWhatsAppNotification, setSendWhatsAppNotification] = useState(true);

  const loadPayments = useCallback(async () => {
    if (!currentInvoice) return;
    setLoading(true);
    try {
      const data = await paymentService.getAllByInvoiceId(currentInvoice.id);
      setPayments(data);
    } catch (error) {
      console.error('Error loading payments:', error);
      toast.error('Failed to load payments.');
    } finally {
      setLoading(false);
    }
  }, [currentInvoice]);

  useEffect(() => {
    if (isOpen && invoice) {
      setCurrentInvoice(invoice);
      loadPayments();
    }
  }, [isOpen, invoice, loadPayments]);

  const updateInvoiceStatus = async () => {
    try {
      const currentPayments = await paymentService.getAllByInvoiceId(currentInvoice.id);
      const totalPaid = currentPayments.reduce((sum, payment) => sum + parseFloat(payment.amount || 0), 0);
      const invoiceTotal = parseFloat(currentInvoice.total);
      
      let newStatus = 'Pending';
      if (totalPaid >= invoiceTotal) {
        newStatus = 'Paid';
      } else if (totalPaid > 0) {
        newStatus = 'Partial';
      }
      
      // Update invoice status if changed
      if (newStatus !== currentInvoice.status) {
        const updatedInvoice = {
          ...currentInvoice,
          status: newStatus
        };
        
        await invoiceService.update(currentInvoice.id, updatedInvoice);
        setCurrentInvoice(updatedInvoice);
        
        // Send status change notification
        if (sendWhatsAppNotification) {
          await sendStatusChangeNotification(updatedInvoice, newStatus, totalPaid);
        }
      }
      
      return { totalPaid, newStatus };
    } catch (error) {
      console.error('Error updating invoice status:', error);
      throw error;
    }
  };

  const sendPaymentConfirmation = async (paymentData, remainingBalance) => {
    try {
      setSendingWhatsApp(true);
      
      const customer = await customerService.getById(currentInvoice.customer_id);
      
      if (!customer || !customer.phone) {
        toast.warning('Customer phone number not found. Payment added but notification not sent.');
        return;
      }

      let message = `Hello *${customer.name}*,\n\n`;
      message += `*PAYMENT RECEIVED*\n`;
      message += `${'─'.repeat(35)}\n\n`;
      message += `_Invoice:_ #${currentInvoice.id}\n`;
      message += `_Amount Paid:_ ₹${paymentData.amount.toFixed(2)}\n`;
      message += `_Payment Method:_ ${paymentData.method}\n`;
      message += `_Date:_ ${new Date(paymentData.payment_date).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })}\n\n`;
      
      if (paymentData.notes) {
        message += `_Notes:_ ${paymentData.notes}\n\n`;
      }
      
      message += `${'─'.repeat(35)}\n`;
      message += `_Invoice Total:_ ₹${currentInvoice.total.toFixed(2)}\n`;
      
      if (remainingBalance > 0) {
        message += `*Remaining Balance: ₹${remainingBalance.toFixed(2)}*\n`;
      } else if (remainingBalance === 0) {
        message += `*Status: FULLY PAID*\n`;
        message += `\n_Thank you for your payment!_\n`;
      } else {
        message += `_Overpaid:_ ₹${Math.abs(remainingBalance).toFixed(2)}\n`;
      }
      
      message += `\n_Thank you for your business!_`;

      const result = await window.electron.ipcRenderer.invoke('send-whatsapp-message', {
        number: customer.phone,
        message: message
      });

      if (result.success) {
        toast.success('Payment confirmation sent via WhatsApp!');
        
        // Update invoice message count
        const updatedInvoice = {
          ...currentInvoice,
          messages_sent: (currentInvoice.messages_sent || 0) + 1
        };
        await invoiceService.update(currentInvoice.id, updatedInvoice);
      }
    } catch (error) {
      console.error('Error sending WhatsApp payment confirmation:', error);
      toast.error('Failed to send WhatsApp notification');
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const sendStatusChangeNotification = async (invoice, newStatus, totalPaid) => {
    try {
      const customer = await customerService.getById(invoice.customer_id);
      
      if (!customer || !customer.phone) {
        return;
      }

      let message = `Hello *${customer.name}*,\n\n`;
      message += `*INVOICE STATUS UPDATE*\n`;
      message += `${'─'.repeat(35)}\n\n`;
      message += `_Invoice:_ #${invoice.id}\n`;
      message += `_New Status:_ *${newStatus}*\n`;
      message += `_Total Amount:_ ₹${invoice.total.toFixed(2)}\n`;
      message += `_Amount Paid:_ ₹${totalPaid.toFixed(2)}\n`;
      
      const remaining = invoice.total - totalPaid;
      if (remaining > 0) {
        message += `*Balance Due: ₹${remaining.toFixed(2)}*\n`;
      }
      
      message += `\n_Thank you for your business!_`;

      await window.electron.ipcRenderer.invoke('send-whatsapp-message', {
        number: customer.phone,
        message: message
      });
    } catch (error) {
      console.error('Error sending status change notification:', error);
    }
  };

  const handleAddPayment = async () => {
    if (!amount) {
      toast.error('Amount is required.');
      return;
    }
    
    const paymentAmount = parseFloat(amount);
    if (isNaN(paymentAmount) || paymentAmount <= 0) {
      toast.error('Please enter a valid amount.');
      return;
    }
    
    const paymentData = {
      invoice_id: currentInvoice.id,
      amount: paymentAmount,
      method,
      payment_date: paymentDate,
      notes
    };

    try {
      await paymentService.create(paymentData);
      toast.success('Payment added successfully');
      
      // Reset form
      setAmount('');
      setNotes('');
      
      // Reload payments
      await loadPayments();
      
      // Update invoice status and get remaining balance
      const { totalPaid } = await updateInvoiceStatus();
      const remainingBalance = parseFloat(currentInvoice.total) - totalPaid;
      
      // Send WhatsApp confirmation if enabled
      if (sendWhatsAppNotification && !sendingWhatsApp) {
        await sendPaymentConfirmation(paymentData, remainingBalance);
      }
      
    } catch (error) {
      console.error('Error adding payment:', error);
      toast.error('Failed to add payment.');
    }
  };
  
  const handleDeletePayment = async (paymentId) => {
    if (window.confirm('Are you sure you want to delete this payment?')) {
      try {
        await paymentService.delete(paymentId);
        toast.success('Payment deleted successfully');
        await loadPayments();
        await updateInvoiceStatus();
      } catch (error) {
        console.error('Error deleting payment:', error);
        toast.error('Failed to delete payment.');
      }
    }
  };

  const calculateTotals = () => {
    const totalPaid = payments.reduce((sum, payment) => sum + parseFloat(payment.amount || 0), 0);
    const invoiceTotal = parseFloat(currentInvoice?.total || 0);
    const remaining = invoiceTotal - totalPaid;
    
    return { totalPaid, invoiceTotal, remaining };
  };

  const handleQuickFill = () => {
    const { remaining } = calculateTotals();
    if (remaining > 0) {
      setAmount(remaining.toFixed(2));
    }
  };

  if (!isOpen || !currentInvoice) return null;

  const { totalPaid, invoiceTotal, remaining } = calculateTotals();

  return (
    <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg modal-dialog-scrollable modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header bg-info text-white">
            <h5 className="modal-title d-flex align-items-center">
              <FaMoneyBillWave className="me-2" size={24} />
              Manage Payments - Invoice #{currentInvoice.id}
            </h5>
            <button className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          
          <div className="modal-body">
            {/* Payment Summary Cards */}
            <div className="row g-3 mb-4">
              <div className="col-md-4">
                <div className="card border-primary h-100">
                  <div className="card-body text-center">
                    <h6 className="text-muted mb-2">Invoice Total</h6>
                    <h3 className="text-primary mb-0">₹{invoiceTotal.toFixed(2)}</h3>
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card border-success h-100">
                  <div className="card-body text-center">
                    <h6 className="text-muted mb-2">Total Paid</h6>
                    <h3 className="text-success mb-0">₹{totalPaid.toFixed(2)}</h3>
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className={`card h-100 ${remaining > 0 ? 'border-danger' : 'border-success'}`}>
                  <div className="card-body text-center">
                    <h6 className="text-muted mb-2">{remaining > 0 ? 'Balance Due' : remaining < 0 ? 'Overpaid' : 'Paid'}</h6>
                    <h3 className={`mb-0 ${remaining > 0 ? 'text-danger' : 'text-success'}`}>
                      ₹{Math.abs(remaining).toFixed(2)}
                    </h3>
                  </div>
                </div>
              </div>
            </div>

            {/* Add Payment Form */}
            <div className="card mb-4 border-primary">
              <div className="card-header bg-primary text-white">
                <h6 className="mb-0">
                  <FaPlus className="me-2" />
                  Add New Payment
                </h6>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Amount *</label>
                    <div className="input-group">
                      <span className="input-group-text">₹</span>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        step="0.01"
                        min="0"
                      />
                      {remaining > 0 && (
                        <button 
                          className="btn btn-outline-secondary" 
                          type="button"
                          onClick={handleQuickFill}
                          title="Fill remaining amount"
                        >
                          <FaCalculator />
                        </button>
                      )}
                    </div>
                    {remaining > 0 && (
                      <small className="text-muted">Remaining: ₹{remaining.toFixed(2)}</small>
                    )}
                  </div>
                  
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Payment Method</label>
                    <select
                      className="form-select"
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                    >
                      <option value="Cash">Cash</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">Payment Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                    />
                  </div>
                  
                  <div className="col-md-6">
                    <label className="form-label fw-semibold">
                      <FaWhatsapp className="me-2 text-success" />
                      Send Notification
                    </label>
                    <div className="form-check form-switch mt-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={sendWhatsAppNotification}
                        onChange={(e) => setSendWhatsAppNotification(e.target.checked)}
                        id="whatsappNotificationSwitch"
                      />
                      <label className="form-check-label" htmlFor="whatsappNotificationSwitch">
                        Send payment confirmation via WhatsApp
                      </label>
                    </div>
                  </div>
                  
                  <div className="col-12">
                    <label className="form-label fw-semibold">Notes (Optional)</label>
                    <textarea
                      className="form-control"
                      rows="2"
                      placeholder="Add any notes about this payment..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    ></textarea>
                  </div>
                </div>
                
                <div className="mt-3">
                  <button 
                    className="btn btn-primary w-100"
                    onClick={handleAddPayment}
                    disabled={sendingWhatsApp}
                  >
                    {sendingWhatsApp ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" />
                        Sending...
                      </>
                    ) : (
                      <>
                        <FaPlus className="me-2" />
                        Add Payment
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Payment History */}
            <div className="card border-secondary">
              <div className="card-header bg-secondary text-white">
                <h6 className="mb-0">Payment History ({payments.length})</h6>
              </div>
              <div className="card-body p-0">
                {loading ? (
                  <div className="text-center py-4">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                ) : payments.length === 0 ? (
                  <div className="text-center text-muted py-4">
                    <FaMoneyBillWave size={48} className="mb-3 opacity-50" />
                    <p className="mb-0">No payments recorded yet</p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-hover table-striped mb-0 align-middle">
                      <thead className="table-light">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Method</th>
                          <th className="px-4 py-3 text-end">Amount</th>
                          <th className="px-4 py-3">Notes</th>
                          <th className="px-4 py-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.map((payment) => (
                          <tr key={payment.id}>
                            <td className="px-4 py-3">
                              {new Date(payment.payment_date).toLocaleDateString('en-IN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </td>
                            <td className="px-4 py-3">
                              <span className="badge bg-info">{payment.method}</span>
                            </td>
                            <td className="px-4 py-3 text-end fw-bold text-success">
                              ₹{parseFloat(payment.amount).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-muted">
                              {payment.notes || '-'}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <button
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => handleDeletePayment(payment.id)}
                                title="Delete payment"
                              >
                                <FaTrash />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
          
          <div className="modal-footer bg-light">
            <button className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentsModal;
