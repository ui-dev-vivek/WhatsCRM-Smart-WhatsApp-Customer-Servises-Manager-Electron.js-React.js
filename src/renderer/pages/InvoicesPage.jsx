import React, { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { 
  FaFileInvoiceDollar, 
  FaPlus, 
  FaSearch, 
  FaFilter, 
  FaCalendarAlt, 
  FaEye,
  FaEdit,
  FaTrash,
  FaMoneyBillWave,
  FaList,
  FaTh,
  FaWhatsapp,
  FaCheckCircle,
  FaClock,
  FaExclamationTriangle,
  FaRupeeSign,
  FaComments,
  FaChartLine
} from 'react-icons/fa';
import AddInvoiceModal from '../components/AddInvoiceModal';
import PaymentsModal from '../components/PaymentsModal';
import InvoiceDetailsModal from '../components/InvoiceDetailsModal';
import MessageTemplateModal from '../components/MessageTemplateModal';
import DashboardCard from '../components/DashboardCard';
import invoiceService from '../services/invoiceService';
import customerService from '../services/customerService';
import paymentService from '../services/paymentService';
import { messageTemplateService } from '../services/database';

const InvoicesPage = () => {
  const [invoices, setInvoices] = useState([]);
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPaymentsModalOpen, setIsPaymentsModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [selectedInvoicePayments, setSelectedInvoicePayments] = useState([]);
  
  // WhatsApp related states
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  
  // Filter and search states
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortOrder, setSortOrder] = useState('desc');

  // Dashboard stats
  const [stats, setStats] = useState({
    totalInvoices: 0,
    paidInvoices: 0,
    pendingInvoices: 0,
    overdueInvoices: 0,
    totalRevenue: 0,
    paidAmount: 0,
    pendingAmount: 0,
    messagesSent: 0
  });

  useEffect(() => {
    loadInvoices();
  }, []);

  // Filter and search effect
  useEffect(() => {
    filterAndSortInvoices();
    calculateStats();
  }, [invoices, searchTerm, statusFilter, startDate, endDate, sortBy, sortOrder]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const data = await invoiceService.getAll();
      
      // Parse JSON fields and add message count
      const parsedData = data.map(invoice => ({
        ...invoice,
        services: typeof invoice.services === 'string' ? JSON.parse(invoice.services) : invoice.services,
        extra_charges: typeof invoice.extra_charges === 'string' ? JSON.parse(invoice.extra_charges) : invoice.extra_charges,
        messages_sent: invoice.messages_sent || 0
      }));
      
      setInvoices(parsedData);
    } catch (error) {
      console.error('Error loading invoices:', error);
      toast.error('Failed to load invoices.');
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortInvoices = () => {
    let filtered = [...invoices];

    if (searchTerm) {
      filtered = filtered.filter(invoice => 
        invoice.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        invoice.id.toString().includes(searchTerm) ||
        (invoice.customer_phone && invoice.customer_phone.includes(searchTerm))
      );
    }

    if (statusFilter !== 'All') {
      filtered = filtered.filter(invoice => invoice.status === statusFilter);
    }

    if (startDate) {
      filtered = filtered.filter(invoice => 
        new Date(invoice.created_at) >= new Date(startDate)
      );
    }
    if (endDate) {
      filtered = filtered.filter(invoice => 
        new Date(invoice.created_at) <= new Date(endDate + 'T23:59:59')
      );
    }

    filtered.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];
      
      if (sortBy === 'created_at' || sortBy === 'due_date') {
        aValue = new Date(aValue);
        bValue = new Date(bValue);
      } else if (sortBy === 'total') {
        aValue = parseFloat(aValue);
        bValue = parseFloat(bValue);
      }
      
      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredInvoices(filtered);
  };

  const calculateStats = () => {
    const now = new Date();
    const totalInvoices = invoices.length;
    const paidInvoices = invoices.filter(inv => inv.status === 'Paid').length;
    const pendingInvoices = invoices.filter(inv => inv.status === 'Pending').length;
    
    const overdueInvoices = invoices.filter(inv => 
      inv.status !== 'Paid' && 
      inv.due_date && 
      new Date(inv.due_date) < now
    ).length;

    const totalRevenue = invoices.reduce((sum, inv) => sum + (parseFloat(inv.total) || 0), 0);
    const paidAmount = invoices
      .filter(inv => inv.status === 'Paid')
      .reduce((sum, inv) => sum + (parseFloat(inv.total) || 0), 0);
    const pendingAmount = totalRevenue - paidAmount;
    const messagesSent = invoices.reduce((sum, inv) => sum + (inv.messages_sent || 0), 0);

    setStats({
      totalInvoices,
      paidInvoices,
      pendingInvoices,
      overdueInvoices,
      totalRevenue,
      paidAmount,
      pendingAmount,
      messagesSent
    });
  };

  const generateInvoiceMessage = async (invoiceData, customer) => {
    try {
      const template = await messageTemplateService.getDefault();
      
      if (template) {
        let message = template.header || '';
        
        message = message.replace(/{user\.name}/g, customer.name || invoiceData.customer_name);
        message = message.replace(/{user\.phone}/g, customer.phone || invoiceData.customer_phone);
        message = message.replace(/{user\.email}/g, customer.email || invoiceData.customer_email);
        
        message += `\n\n*INVOICE #${invoiceData.id}*`;
        message += `\n${'─'.repeat(35)}`;
        message += `\n_Date:_ ${new Date(invoiceData.created_at).toLocaleDateString('en-IN')}`;
        message += `\n_Status:_ *${invoiceData.status}*`;
        
        if (invoiceData.due_date) {
          message += `\n_Due Date:_ ${new Date(invoiceData.due_date).toLocaleDateString('en-IN')}`;
        }
        
        message += '\n\n*SERVICES / PRODUCTS:*';
        const services = Array.isArray(invoiceData.services) ? invoiceData.services : [];
        
        services.forEach((item, index) => {
          const itemTotal = (item.quantity || 1) * (item.price || 0);
          message += `\n${index + 1}. *${item.name}*`;
          message += `\n   _Qty:_ ${item.quantity || 1} × ₹${(item.price || 0).toFixed(2)} = *₹${itemTotal.toFixed(2)}*`;
          
          if (item.dynamic_field_values && Object.keys(item.dynamic_field_values).length > 0) {
            Object.entries(item.dynamic_field_values).forEach(([key, value]) => {
              message += `\n   • _${key}:_ ${value}`;
            });
          }
        });
        
        message += `\n\n${'─'.repeat(35)}`;
        message += `\n_Subtotal:_ ₹${(invoiceData.subtotal || 0).toFixed(2)}`;
        
        const extraCharges = Array.isArray(invoiceData.extra_charges) ? invoiceData.extra_charges : [];
        if (extraCharges.length > 0) {
          message += '\n\n*ADDITIONAL CHARGES:*';
          extraCharges.forEach((charge, index) => {
            message += `\n${index + 1}. ${charge.description}: ₹${(charge.amount || 0).toFixed(2)}`;
          });
        }
        
        message += `\n${'─'.repeat(35)}`;
        message += `\n*TOTAL AMOUNT: ₹${(invoiceData.total || 0).toFixed(2)}*`;
        
        if (template.footer) {
          message += `\n\n${template.footer}`;
        }
        
        return message;
      }
    } catch (error) {
      console.error('Error generating message from template:', error);
    }
    
    return generateFallbackInvoiceMessage(invoiceData);
  };

  const generateFallbackInvoiceMessage = (invoiceData) => {
    let message = `*INVOICE #${invoiceData.id}*\n`;
    message += `${'─'.repeat(35)}\n`;
    message += `Hello *${invoiceData.customer_name}*,\n\n`;
    message += `_Date:_ ${new Date(invoiceData.created_at).toLocaleDateString('en-IN')}\n`;
    message += `_Status:_ *${invoiceData.status}*\n`;
    
    if (invoiceData.due_date) {
      message += `_Due Date:_ ${new Date(invoiceData.due_date).toLocaleDateString('en-IN')}\n`;
    }
    
    message += '\n*SERVICES / PRODUCTS:*\n';
    const services = Array.isArray(invoiceData.services) ? invoiceData.services : [];
    
    services.forEach((item, index) => {
      const itemTotal = (item.quantity || 1) * (item.price || 0);
      message += `${index + 1}. *${item.name}*\n`;
      message += `   ₹${(item.price || 0).toFixed(2)} × ${item.quantity || 1} = *₹${itemTotal.toFixed(2)}*\n`;
    });
    
    message += `\n${'─'.repeat(35)}\n`;
    message += `_Subtotal:_ ₹${(invoiceData.subtotal || 0).toFixed(2)}\n`;
    message += `*TOTAL: ₹${(invoiceData.total || 0).toFixed(2)}*\n\n`;
    message += '_Thank you for your business!_';
    
    return message;
  };

  const handleSendWhatsApp = async (invoice) => {
    if (sendingWhatsApp) {
      toast.warning('Please wait, sending another message...');
      return;
    }

    try {
      setSendingWhatsApp(true);
      
      const customer = await customerService.getById(invoice.customer_id);
      
      if (!customer || !customer.phone) {
        toast.error('Customer phone number not found');
        return;
      }

      const message = await generateInvoiceMessage(invoice, customer);
      
      const result = await window.electron.ipcRenderer.invoke('send-whatsapp-message', {
        number: customer.phone,
        message: message
      });

      if (result.success) {
        toast.success('Invoice sent via WhatsApp successfully!');
        
        // Update invoice with message count
        const updatedInvoice = {
          ...invoice,
          messages_sent: (invoice.messages_sent || 0) + 1,
          last_message_sent: new Date().toISOString()
        };
        
        await invoiceService.update(invoice.id, updatedInvoice);
        
        // Reload invoices to update UI
        await loadInvoices();
      } else {
        toast.error('Failed to send WhatsApp message');
      }
    } catch (error) {
      console.error('Error sending WhatsApp:', error);
      toast.error(`Failed to send: ${error.message}`);
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const handleSaveInvoice = async (invoiceData) => {
    try {
      let savedInvoice;
      
      const customer = await customerService.getById(invoiceData.customer_id);
      const invoiceWithCustomerData = {
        ...invoiceData,
        customer_name: customer.name,
        customer_phone: customer.phone,
        customer_email: customer.email,
        messages_sent: invoiceData.messages_sent || 0
      };
      
      if (invoiceData.id) {
        await invoiceService.update(invoiceData.id, invoiceWithCustomerData);
        savedInvoice = await invoiceService.getById(invoiceData.id);
        toast.success('Invoice updated successfully');
        
        // If status changed, ask to send notification
        if (invoiceData.status !== selectedInvoice?.status) {
          if (window.confirm(`Invoice status changed to "${invoiceData.status}". Send WhatsApp notification to customer?`)) {
            const statusMessage = `Hello *${customer.name}*,\n\n*INVOICE STATUS UPDATE*\n${'─'.repeat(35)}\n\n_Invoice #${invoiceData.id}_\nStatus updated to: *${invoiceData.status}*\n\n_Total Amount:_ ₹${invoiceData.total.toFixed(2)}\n\n_Thank you for your business!_`;
            
            try {
              await window.electron.ipcRenderer.invoke('send-whatsapp-message', {
                number: customer.phone,
                message: statusMessage
              });
              
              toast.success('Status notification sent!');
              
              const updatedInvoice = {
                ...invoiceWithCustomerData,
                messages_sent: (invoiceWithCustomerData.messages_sent || 0) + 1
              };
              await invoiceService.update(invoiceData.id, updatedInvoice);
            } catch {
              toast.error('Failed to send status notification');
            }
          }
        }
      } else {
        const newInvoice = await invoiceService.create(invoiceWithCustomerData);
        savedInvoice = await invoiceService.getById(newInvoice.id);
        toast.success('Invoice created successfully');
        
        if (window.confirm('Invoice created! Send it via WhatsApp now?')) {
          await handleSendWhatsApp(savedInvoice);
        }
      }
      
      loadInvoices();
    } catch (error) {
      console.error('Error saving invoice:', error);
      toast.error(`Failed to save invoice: ${error.message}`);
    }
  };
  
  const handleDeleteInvoice = async (invoiceId) => {
    if (window.confirm('Are you sure you want to delete this invoice?')) {
      try {
        await invoiceService.delete(invoiceId);
        toast.success('Invoice deleted successfully');
        loadInvoices();
      } catch (error) {
        console.error('Error deleting invoice:', error);
        toast.error('Failed to delete invoice');
      }
    }
  };

  const openModal = (invoice = null) => {
    setSelectedInvoice(invoice);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setSelectedInvoice(null);
    setIsModalOpen(false);
  };

  const openPaymentsModal = (invoice) => {
    setSelectedInvoice(invoice);
    setIsPaymentsModalOpen(true);
  };

  const closePaymentsModal = async () => {
    if (selectedInvoice) {
      try {
        const payments = await paymentService.getAllByInvoiceId(selectedInvoice.id);
        const totalPaid = payments.reduce((sum, payment) => sum + (parseFloat(payment.amount) || 0), 0);
        const invoiceTotal = parseFloat(selectedInvoice.total);
        
        let newStatus = 'Pending';
        if (totalPaid >= invoiceTotal) {
          newStatus = 'Paid';
        } else if (totalPaid > 0) {
          newStatus = 'Partial';
        }
        
        if (newStatus !== selectedInvoice.status) {
          await invoiceService.update(selectedInvoice.id, {
            ...selectedInvoice,
            status: newStatus
          });
        }
      } catch (error) {
        console.error('Error updating invoice status:', error);
      }
    }
    
    setSelectedInvoice(null);
    setIsPaymentsModalOpen(false);
    loadInvoices();
  };

  const openDetailsModal = async (invoice) => {
    try {
      const payments = await paymentService.getAllByInvoiceId(invoice.id);
      setSelectedInvoice(invoice);
      setSelectedInvoicePayments(payments);
      setIsDetailsModalOpen(true);
    } catch (error) {
      toast.error('Could not load invoice details.');
      console.error('Error loading invoice details:', error);
    }
  };

  const closeDetailsModal = () => {
    setSelectedInvoice(null);
    setSelectedInvoicePayments([]);
    setIsDetailsModalOpen(false);
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Paid':
        return 'bg-success';
      case 'Partial':
        return 'bg-warning';
      case 'Pending':
      default:
        return 'bg-danger';
    }
  };

  const formatCurrency = (amount) => {
    return `₹${parseFloat(amount || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid p-4">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h2 mb-1">Invoice Management</h1>
          <p className="text-muted mb-0">Manage and track all your customer invoices</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <button 
            className="btn btn-outline-secondary d-flex align-items-center" 
            onClick={() => setIsTemplateModalOpen(true)}
          >
            <FaComments className="me-2" />
            Templates
          </button>
          <button 
            className="btn btn-primary d-flex align-items-center" 
            onClick={() => openModal()}
          >
            <FaPlus className="me-2" />
            Create Invoice
          </button>
        </div>
      </div>

      {/* Dashboard Stats */}
      <div className="row g-3 mb-4">
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaFileInvoiceDollar size={24} />} 
            title="Total Invoices" 
            value={stats.totalInvoices.toString()} 
            color="primary"
            subtitle={`${stats.paidInvoices} Paid • ${stats.pendingInvoices} Pending`}
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaRupeeSign size={24} />} 
            title="Total Revenue" 
            value={formatCurrency(stats.totalRevenue)} 
            color="success"
            subtitle={`${stats.paidInvoices} invoices paid`}
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaClock size={24} />} 
            title="Pending Amount" 
            value={formatCurrency(stats.pendingAmount)} 
            color="warning"
            subtitle={`${stats.pendingInvoices} pending payments`}
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaWhatsapp size={24} />} 
            title="Messages Sent" 
            value={stats.messagesSent.toString()} 
            color="info"
            subtitle="WhatsApp notifications sent"
          />
        </div>
      </div>

      {/* Additional Stats Row */}
      <div className="row g-3 mb-4">
        <div className="col-xl-4 col-md-6">
          <div className="card h-100 border-success">
            <div className="card-body">
              <div className="d-flex align-items-center">
                <div className="flex-shrink-0">
                  <FaCheckCircle size={32} className="text-success" />
                </div>
                <div className="flex-grow-1 ms-3">
                  <h6 className="card-title mb-0 text-muted">Paid Amount</h6>
                  <h4 className="mb-0 text-success">{formatCurrency(stats.paidAmount)}</h4>
                  <small className="text-muted">{stats.paidInvoices} invoices completed</small>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-4 col-md-6">
          <div className="card h-100 border-warning">
            <div className="card-body">
              <div className="d-flex align-items-center">
                <div className="flex-shrink-0">
                  <FaClock size={32} className="text-warning" />
                </div>
                <div className="flex-grow-1 ms-3">
                  <h6 className="card-title mb-0 text-muted">Pending Payment</h6>
                  <h4 className="mb-0 text-warning">{formatCurrency(stats.pendingAmount)}</h4>
                  <small className="text-muted">{stats.pendingInvoices} awaiting payment</small>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-4 col-md-6">
          <div className="card h-100 border-danger">
            <div className="card-body">
              <div className="d-flex align-items-center">
                <div className="flex-shrink-0">
                  <FaExclamationTriangle size={32} className="text-danger" />
                </div>
                <div className="flex-grow-1 ms-3">
                  <h6 className="card-title mb-0 text-muted">Overdue Invoices</h6>
                  <h4 className="mb-0 text-danger">{stats.overdueInvoices}</h4>
                  <small className="text-muted">Require immediate attention</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters Section */}
      <div className="card shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3 mb-3">
            <div className="col-md-4">
              <label className="form-label fw-semibold">
                <FaSearch className="me-2" />
                Search Invoices
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="Search by customer, phone, or invoice ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label fw-semibold">
                <FaFilter className="me-2" />
                Status
              </label>
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Status</option>
                <option value="Pending">Pending</option>
                <option value="Partial">Partial</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label fw-semibold">
                <FaCalendarAlt className="me-2" />
                Start Date
              </label>
              <input
                type="date"
                className="form-control"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label fw-semibold">End Date</label>
              <input
                type="date"
                className="form-control"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="col-md-2">
              <label className="form-label fw-semibold">View Mode</label>
              <div className="btn-group w-100" role="group">
                <button
                  type="button"
                  className={`btn ${viewMode === 'table' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => setViewMode('table')}
                  title="Table View"
                >
                  <FaList />
                </button>
                <button
                  type="button"
                  className={`btn ${viewMode === 'cards' ? 'btn-primary' : 'btn-outline-primary'}`}
                  onClick={() => setViewMode('cards')}
                  title="Card View"
                >
                  <FaTh />
                </button>
              </div>
            </div>
          </div>
          
          <div className="row g-3">
            <div className="col-md-3">
              <label className="form-label fw-semibold">Sort By</label>
              <select
                className="form-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="created_at">Date Created</option>
                <option value="due_date">Due Date</option>
                <option value="total">Amount</option>
                <option value="customer_name">Customer Name</option>
                <option value="status">Status</option>
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label fw-semibold">Order</label>
              <select
                className="form-select"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </div>
            <div className="col-md-7 d-flex align-items-end">
              <button
                className="btn btn-outline-secondary"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('All');
                  setStartDate('');
                  setEndDate('');
                  setSortBy('created_at');
                  setSortOrder('desc');
                }}
              >
                Clear All Filters
              </button>
              <button
                className="btn btn-outline-primary ms-2"
                onClick={loadInvoices}
              >
                Refresh Data
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Invoices List */}
      {filteredInvoices.length === 0 ? (
        <div className="card shadow-sm">
          <div className="card-body text-center py-5">
            <FaFileInvoiceDollar size={64} className="text-muted mb-3" />
            <h4 className="text-muted">
              {invoices.length === 0 ? 'No invoices yet' : 'No invoices match your filters'}
            </h4>
            <p className="text-muted mb-4">
              {invoices.length === 0 
                ? 'Create your first invoice to get started' 
                : 'Try adjusting your search criteria'
              }
            </p>
            {invoices.length === 0 && (
              <button className="btn btn-primary btn-lg" onClick={() => openModal()}>
                <FaPlus className="me-2" />
                Create Your First Invoice
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'table' ? (
        // Table View
        <div className="card shadow-sm">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover table-striped mb-0 align-middle">
                <thead className="table-light">
                  <tr>
                    <th className="px-4 py-3">Invoice #</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3 text-end">Amount</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3">Due Date</th>
                    <th className="px-4 py-3 text-center">Messages</th>
                    <th className="px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((invoice) => {
                    const isOverdue = invoice.status !== 'Paid' && 
                                     invoice.due_date && 
                                     new Date(invoice.due_date) < new Date();
                    
                    return (
                      <tr key={invoice.id} className={isOverdue ? 'table-danger' : ''}>
                        <td className="px-4 py-3">
                          <strong className="text-primary">#{invoice.id}</strong>
                        </td>
                        <td className="px-4 py-3">
                          <div className="fw-semibold">{invoice.customer_name}</div>
                        </td>
                        <td className="px-4 py-3">
                          <small className="text-muted">{invoice.customer_phone || 'N/A'}</small>
                        </td>
                        <td className="px-4 py-3 text-end">
                          <strong>{formatCurrency(invoice.total)}</strong>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`badge ${getStatusBadge(invoice.status)}`}>
                            {invoice.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <small>{new Date(invoice.created_at).toLocaleDateString('en-IN')}</small>
                        </td>
                        <td className="px-4 py-3">
                          {invoice.due_date ? (
                            <small className={isOverdue ? 'text-danger fw-bold' : ''}>
                              {new Date(invoice.due_date).toLocaleDateString('en-IN')}
                              {isOverdue && ' ⚠️'}
                            </small>
                          ) : (
                            <small className="text-muted">No due date</small>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="badge bg-info">
                            <FaWhatsapp className="me-1" />
                            {invoice.messages_sent || 0}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="btn-group" role="group">
                            <button 
                              className="btn btn-sm btn-success" 
                              title="Send via WhatsApp"
                              onClick={() => handleSendWhatsApp(invoice)}
                              disabled={sendingWhatsApp}
                            >
                              <FaWhatsapp />
                            </button>
                            <button 
                              className="btn btn-sm btn-outline-primary" 
                              title="View Details"
                              onClick={() => openDetailsModal(invoice)}
                            >
                              <FaEye />
                            </button>
                            <button 
                              className="btn btn-sm btn-outline-secondary" 
                              title="Edit Invoice"
                              onClick={() => openModal(invoice)}
                            >
                              <FaEdit />
                            </button>
                            <button 
                              className="btn btn-sm btn-outline-info" 
                              title="Manage Payments"
                              onClick={() => openPaymentsModal(invoice)}
                            >
                              <FaMoneyBillWave />
                            </button>
                            <button 
                              className="btn btn-sm btn-outline-danger" 
                              title="Delete Invoice"
                              onClick={() => handleDeleteInvoice(invoice.id)}
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        // Card View
        <div className="row g-3">
          {filteredInvoices.map((invoice) => {
            const isOverdue = invoice.status !== 'Paid' && 
                             invoice.due_date && 
                             new Date(invoice.due_date) < new Date();
            
            return (
              <div key={invoice.id} className="col-xl-4 col-lg-6 col-md-6">
                <div className={`card h-100 shadow-sm ${isOverdue ? 'border-danger' : ''}`}>
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-start mb-3">
                      <div>
                        <h6 className="card-title text-primary mb-1">Invoice #{invoice.id}</h6>
                        <span className={`badge ${getStatusBadge(invoice.status)}`}>
                          {invoice.status}
                        </span>
                      </div>
                      <button 
                        className="btn btn-success btn-sm"
                        onClick={() => handleSendWhatsApp(invoice)}
                        disabled={sendingWhatsApp}
                        title="Send via WhatsApp"
                      >
                        <FaWhatsapp size={18} />
                      </button>
                    </div>
                    
                    <h4 className="text-success mb-3">{formatCurrency(invoice.total)}</h4>
                    
                    <div className="mb-3">
                      <div className="d-flex align-items-center mb-2">
                        <strong className="me-2">Customer:</strong>
                        <span>{invoice.customer_name}</span>
                      </div>
                      {invoice.customer_phone && (
                        <div className="d-flex align-items-center mb-2">
                          <strong className="me-2">Phone:</strong>
                          <span className="text-muted small">{invoice.customer_phone}</span>
                        </div>
                      )}
                      <div className="d-flex align-items-center mb-2">
                        <strong className="me-2">Created:</strong>
                        <span className="text-muted small">
                          {new Date(invoice.created_at).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      {invoice.due_date && (
                        <div className="d-flex align-items-center mb-2">
                          <strong className="me-2">Due:</strong>
                          <span className={`small ${isOverdue ? 'text-danger fw-bold' : 'text-muted'}`}>
                            {new Date(invoice.due_date).toLocaleDateString('en-IN')}
                            {isOverdue && ' ⚠️ OVERDUE'}
                          </span>
                        </div>
                      )}
                      <div className="d-flex align-items-center">
                        <strong className="me-2">Messages:</strong>
                        <span className="badge bg-info">
                          <FaWhatsapp className="me-1" />
                          {invoice.messages_sent || 0} sent
                        </span>
                      </div>
                    </div>
                    
                    <div className="d-flex gap-2 flex-wrap">
                      <button 
                        className="btn btn-sm btn-outline-primary flex-fill"
                        onClick={() => openDetailsModal(invoice)}
                      >
                        <FaEye className="me-1" />
                        View
                      </button>
                      <button 
                        className="btn btn-sm btn-outline-info"
                        onClick={() => openPaymentsModal(invoice)}
                        title="Manage Payments"
                      >
                        <FaMoneyBillWave />
                      </button>
                      <button 
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => openModal(invoice)}
                        title="Edit"
                      >
                        <FaEdit />
                      </button>
                      <button 
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => handleDeleteInvoice(invoice.id)}
                        title="Delete"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                  
                  {isOverdue && (
                    <div className="card-footer bg-danger text-white text-center py-2">
                      <small><FaExclamationTriangle className="me-1" />This invoice is overdue!</small>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <AddInvoiceModal
        isOpen={isModalOpen}
        onClose={closeModal}
        onSave={handleSaveInvoice}
        invoice={selectedInvoice}
      />

      <PaymentsModal 
        isOpen={isPaymentsModalOpen}
        onClose={closePaymentsModal}
        invoice={selectedInvoice}
      />

      <InvoiceDetailsModal
        isOpen={isDetailsModalOpen}
        onClose={closeDetailsModal}
        invoice={selectedInvoice}
        payments={selectedInvoicePayments}
      />

      <MessageTemplateModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        onSave={() => {
          toast.success('Template settings updated');
          setIsTemplateModalOpen(false);
        }}
      />
    </div>
  );
};

export default InvoicesPage;
