import React from 'react';
import { FaPrint, FaFileInvoiceDollar, FaUser, FaPhone, FaEnvelope, FaCalendarAlt, FaMoneyBillWave } from 'react-icons/fa';

const InvoiceDetailsModal = ({ isOpen, onClose, invoice, payments }) => {
  if (!isOpen) return null;
  
  if (!invoice) {
    return (
      <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header">
              <h5>Invoice Details</h5>
              <button className="btn-close" onClick={onClose}></button>
            </div>
            <div className="modal-body">
              <p>No invoice data available</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={onClose}>Close</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Parse services and charges
  const services = Array.isArray(invoice.services) ? invoice.services : [];
  const extraCharges = Array.isArray(invoice.extra_charges) ? invoice.extra_charges : [];
  const safePayments = Array.isArray(payments) ? payments : [];
  
  // Calculate totals
  const subtotal = invoice.subtotal || 0;
  const extraChargesTotal = extraCharges.reduce((sum, charge) => sum + (charge.amount || 0), 0);
  const grandTotal = invoice.total || 0;
  const totalPaid = safePayments.reduce((sum, payment) => sum + (payment.amount || 0), 0);
  const amountDue = grandTotal - totalPaid;

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Print-specific styles */}
      <style>{`
        @media print {
          /* Hide everything except the invoice */
          body * {
            visibility: hidden;
          }
          
          .invoice-print-content,
          .invoice-print-content * {
            visibility: visible;
          }
          
          .invoice-print-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: white;
          }
          
          /* Hide modal backdrop and buttons */
          .modal-backdrop,
          .modal-header .btn-close,
          .modal-footer,
          .no-print {
            display: none !important;
          }
          
          /* Optimize for A4 paper */
          @page {
            size: A4;
            margin: 1cm;
          }
          
          /* Remove modal styling for print */
          .modal-dialog {
            max-width: 100%;
            margin: 0;
          }
          
          .modal-content {
            border: none;
            box-shadow: none;
          }
          
          .modal-header {
            background: white !important;
            color: black !important;
            border-bottom: 2px solid #333;
            padding: 10px 0;
          }
          
          .modal-body {
            padding: 10px 0;
          }
          
          /* Card adjustments */
          .card {
            border: 1px solid #dee2e6 !important;
            box-shadow: none !important;
            page-break-inside: avoid;
          }
          
          .card-header {
            background: #f8f9fa !important;
            color: #000 !important;
            border-bottom: 1px solid #dee2e6 !important;
            padding: 8px 12px !important;
          }
          
          /* Table optimizations */
          table {
            page-break-inside: auto;
          }
          
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          
          thead {
            display: table-header-group;
          }
          
          /* Color adjustments for print */
          .bg-primary,
          .bg-success,
          .bg-info,
          .bg-warning,
          .bg-danger {
            background: white !important;
            color: black !important;
          }
          
          .text-primary,
          .text-success,
          .text-info,
          .text-warning,
          .text-danger,
          .text-muted {
            color: black !important;
          }
          
          .badge {
            border: 1px solid #333 !important;
            color: black !important;
            background: white !important;
            padding: 2px 6px;
          }
          
          /* Ensure proper spacing */
          .mb-4 {
            margin-bottom: 1rem !important;
          }
          
          /* Make text readable */
          body {
            font-size: 12pt;
            line-height: 1.4;
          }
          
          h5 {
            font-size: 14pt;
            font-weight: bold;
          }
          
          .fw-bold {
            font-weight: bold;
          }
        }
      `}</style>
    
      <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
        <div className="modal-dialog modal-xl modal-dialog-scrollable modal-dialog-centered">
          <div className="modal-content invoice-print-content">
          {/* Enhanced Header */}
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title d-flex align-items-center mb-0">
              <FaFileInvoiceDollar className="me-2" size={24} />
              Invoice Details - #{invoice.id}
            </h5>
            <button className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          
          <div className="modal-body p-4">
            {/* Invoice & Customer Information Section */}
            <div className="row g-3 mb-4">
              {/* Invoice Information Card */}
              <div className="col-md-6">
                <div className="card border-primary h-100">
                  <div className="card-body">
                    <h5 className="card-title text-primary d-flex align-items-center mb-3">
                      <FaFileInvoiceDollar className="me-2" />
                      INVOICE INFORMATION
                    </h5>
                    <div className="mb-3">
                      <div className="row mb-2">
                        <div className="col-5 text-muted fw-semibold">Invoice Number:</div>
                        <div className="col-7">
                          <span className="badge bg-primary fs-6">#{invoice.id}</span>
                        </div>
                      </div>
                      <div className="row mb-2">
                        <div className="col-5 text-muted fw-semibold">Date Issued:</div>
                        <div className="col-7">
                          {new Date(invoice.created_at).toLocaleDateString('en-IN', { 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                          })}
                        </div>
                      </div>
                      {invoice.due_date && (
                        <div className="row mb-2">
                          <div className="col-5 text-muted fw-semibold">
                            <FaCalendarAlt className="me-2" />
                            Due Date:
                          </div>
                          <div className="col-7 text-danger fw-bold">
                            {new Date(invoice.due_date).toLocaleDateString('en-IN', { 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric' 
                            })}
                          </div>
                        </div>
                      )}
                      <div className="row">
                        <div className="col-5 text-muted fw-semibold">Status:</div>
                        <div className="col-7">
                          <span className={`badge fs-6 ${
                            invoice.status === 'Paid' ? 'bg-success' : 
                            invoice.status === 'Partial' ? 'bg-warning text-dark' : 
                            'bg-danger'
                          }`}>
                            {invoice.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Customer Information Card */}
              <div className="col-md-6">
                <div className="card border-info h-100">
                  <div className="card-body">
                    <h5 className="card-title text-info d-flex align-items-center mb-3">
                      <FaUser className="me-2" />
                      CUSTOMER INFORMATION
                    </h5>
                    <div className="mb-3">
                      <div className="row mb-2">
                        <div className="col-4 text-muted fw-semibold">Name:</div>
                        <div className="col-8">
                          <span className="fs-5 fw-bold text-dark">
                            {invoice.customer_name || 'N/A'}
                          </span>
                        </div>
                      </div>
                      {invoice.customer_phone && (
                        <div className="row mb-2">
                          <div className="col-4 text-muted fw-semibold">
                            <FaPhone className="me-2 text-success" />
                            Phone:
                          </div>
                          <div className="col-8">{invoice.customer_phone}</div>
                        </div>
                      )}
                      {invoice.customer_email && (
                        <div className="row">
                          <div className="col-4 text-muted fw-semibold">
                            <FaEnvelope className="me-2 text-primary" />
                            Email:
                          </div>
                          <div className="col-8">{invoice.customer_email}</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Services/Products Section */}
            <div className="mb-4">
              <div className="card border-success">
                <div className="card-header bg-success text-white">
                  <h5 className="mb-0 d-flex align-items-center">
                    📦 SERVICES / PRODUCTS
                  </h5>
                </div>
                <div className="card-body p-0">
                  <div className="table-responsive">
                    <table className="table table-hover table-striped mb-0 align-middle">
                      <thead className="table-light">
                        <tr>
                          <th className="px-4 py-3" style={{ width: '5%' }}>#</th>
                          <th className="px-4 py-3" style={{ width: '40%' }}>Service / Product</th>
                          <th className="px-4 py-3 text-center" style={{ width: '15%' }}>Quantity</th>
                          <th className="px-4 py-3 text-end" style={{ width: '20%' }}>Unit Price</th>
                          <th className="px-4 py-3 text-end" style={{ width: '20%' }}>Line Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {services.length > 0 ? services.map((service, index) => {
                          const itemTotal = (service.quantity || 1) * (service.price || 0);
                          
                          let dynamicTotal = 0;
                          if (Array.isArray(service.dynamic_fields) && service.dynamic_field_values) {
                            service.dynamic_fields.forEach(field => {
                              if (field.add_to_total && field.type === 'number' && service.dynamic_field_values[field.name]) {
                                const fieldValue = parseFloat(service.dynamic_field_values[field.name]) || 0;
                                dynamicTotal += fieldValue * (service.quantity || 1);
                              }
                            });
                          }
                          
                          const finalItemTotal = itemTotal + dynamicTotal;

                          return (
                            <tr key={index}>
                              <td className="px-4 py-3 text-center fw-bold">{index + 1}</td>
                              <td className="px-4 py-3">
                                <div className="fw-bold text-dark">{service.name || 'Unnamed Service'}</div>
                                {service.description && (
                                  <div className="small text-muted mt-1">{service.description}</div>
                                )}
                                {service.dynamic_field_values && Object.keys(service.dynamic_field_values).length > 0 && (
                                  <div className="mt-2 ps-3 border-start border-2 border-info">
                                    {Object.entries(service.dynamic_field_values).map(([key, value]) => (
                                      <div key={key} className="small text-muted">
                                        • <strong>{key}:</strong> <span className="text-dark">{value}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className="badge bg-secondary">{service.quantity || 1}</span>
                              </td>
                              <td className="px-4 py-3 text-end">₹{(service.price || 0).toFixed(2)}</td>
                              <td className="px-4 py-3 text-end fw-bold">₹{(finalItemTotal).toFixed(2)}</td>
                            </tr>
                          );
                        }) : (
                          <tr>
                            <td colSpan="5" className="text-center text-muted py-4">
                              No services listed
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>

            {/* Extra Charges Section */}
            {extraCharges.length > 0 && (
              <div className="mb-4">
                <div className="card border-warning">
                  <div className="card-header bg-warning text-dark">
                    <h5 className="mb-0 d-flex align-items-center">
                      💰 ADDITIONAL CHARGES
                    </h5>
                  </div>
                  <div className="card-body p-0">
                    <div className="table-responsive">
                      <table className="table table-hover mb-0 align-middle">
                        <thead className="table-light">
                          <tr>
                            <th className="px-4 py-3">Description</th>
                            <th className="px-4 py-3 text-end">Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {extraCharges.map((charge, index) => (
                            <tr key={index}>
                              <td className="px-4 py-3">{charge.description || 'Additional Charge'}</td>
                              <td className="px-4 py-3 text-end fw-bold">₹{(charge.amount || 0).toFixed(2)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Payment History Section */}
            {safePayments.length > 0 && (
              <div className="mb-4">
                <div className="card border-info">
                  <div className="card-header bg-info text-white">
                    <h5 className="mb-0 d-flex align-items-center">
                      <FaMoneyBillWave className="me-2" />
                      PAYMENT HISTORY
                    </h5>
                  </div>
                  <div className="card-body p-0">
                    <div className="table-responsive">
                      <table className="table table-hover table-striped mb-0 align-middle">
                        <thead className="table-light">
                          <tr>
                            <th className="px-4 py-3">Date</th>
                            <th className="px-4 py-3">Method</th>
                            <th className="px-4 py-3 text-end">Amount</th>
                            <th className="px-4 py-3">Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {safePayments.map((payment, index) => (
                            <tr key={index}>
                              <td className="px-4 py-3">
                                {payment.payment_date ? new Date(payment.payment_date).toLocaleDateString('en-IN', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                }) : 'N/A'}
                              </td>
                              <td className="px-4 py-3">
                                <span className="badge bg-primary">{payment.method || 'Unknown'}</span>
                              </td>
                              <td className="px-4 py-3 text-end fw-bold text-success">
                                ₹{(payment.amount || 0).toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-muted">{payment.notes || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Totals Summary Section */}
            <div className="row justify-content-end">
              <div className="col-lg-5 col-md-6">
                <div className="card border-dark">
                  <div className="card-header bg-dark text-white">
                    <h5 className="mb-0">💵 PAYMENT SUMMARY</h5>
                  </div>
                  <div className="card-body">
                    <table className="table table-borderless mb-0">
                      <tbody>
                        <tr>
                          <td className="py-2 ps-0">
                            <strong>Subtotal:</strong>
                          </td>
                          <td className="py-2 text-end pe-0">₹{subtotal.toFixed(2)}</td>
                        </tr>
                        {extraChargesTotal > 0 && (
                          <tr>
                            <td className="py-2 ps-0">
                              <strong>Additional Charges:</strong>
                            </td>
                            <td className="py-2 text-end pe-0">₹{extraChargesTotal.toFixed(2)}</td>
                          </tr>
                        )}
                        <tr className="border-top border-2">
                          <td className="py-2 ps-0">
                            <strong className="fs-5">Total Amount:</strong>
                          </td>
                          <td className="py-2 text-end pe-0">
                            <strong className="fs-5 text-primary">₹{grandTotal.toFixed(2)}</strong>
                          </td>
                        </tr>
                        {totalPaid > 0 && (
                          <tr className="bg-success bg-opacity-10">
                            <td className="py-2 ps-0">
                              <strong className="text-success">Amount Paid:</strong>
                            </td>
                            <td className="py-2 text-end pe-0">
                              <strong className="text-success">₹{totalPaid.toFixed(2)}</strong>
                            </td>
                          </tr>
                        )}
                        {amountDue !== 0 && (
                          <tr className={`${amountDue > 0 ? 'bg-danger' : 'bg-success'} bg-opacity-10 border-top border-2`}>
                            <td className="py-3 ps-0">
                              <strong className={`fs-5 ${amountDue > 0 ? 'text-danger' : 'text-success'}`}>
                                {amountDue > 0 ? 'Balance Due:' : 'Overpaid:'}
                              </strong>
                            </td>
                            <td className="py-3 text-end pe-0">
                              <strong className={`fs-5 ${amountDue > 0 ? 'text-danger' : 'text-success'}`}>
                                ₹{Math.abs(amountDue).toFixed(2)}
                              </strong>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="modal-footer bg-light">
            <button className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
            <button className="btn btn-primary" onClick={handlePrint}>
              <FaPrint className="me-2" />
              Print Invoice
            </button>
          </div>
        </div>
      </div>
    </div>
    </>
  );
};

export default InvoiceDetailsModal;
