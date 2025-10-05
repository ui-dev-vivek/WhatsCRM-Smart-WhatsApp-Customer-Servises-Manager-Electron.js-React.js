import React, { useState, useEffect } from 'react';
import { FaPlus, FaTrash, FaTimes, FaCalculator } from 'react-icons/fa';
import Select from 'react-select';
import customerService from '../services/customerService';
import serviceService from '../services/serviceService';

const AddInvoiceModal = ({ isOpen, onClose, onSave, invoice }) => {
  const [customers, setCustomers] = useState([]);
  const [services, setServices] = useState([]);
  
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedServices, setSelectedServices] = useState([]);
  const [extraCharges, setExtraCharges] = useState([]);
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('Pending');

  const [subtotal, setSubtotal] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    if (isOpen) {
      // Load services and customers
      Promise.all([
        serviceService.getAll(),
        customerService.getAll()
      ]).then(([serviceData, customerData]) => {
        setServices(serviceData);
        const customerOptions = customerData.map(c => ({ value: c.id, label: `${c.name} (${c.phone})` }));
        setCustomers(customerOptions);
        
        // If editing, populate the form
        if (invoice) {
          const selectedCustomerOption = customerOptions.find(c => c.value === invoice.customer_id);
          setSelectedCustomer(selectedCustomerOption || null);
          
          // Parse and set services with their full details
          const parsedServices = typeof invoice.services === 'string' 
            ? JSON.parse(invoice.services) 
            : invoice.services;
          
          // Enrich services with dynamic_fields from the service catalog
          const enrichedServices = parsedServices.map(invoiceService => {
            const catalogService = serviceData.find(s => s.id === invoiceService.service_id);
            if (catalogService) {
              const dynamicFields = catalogService.dynamic_fields 
                ? (typeof catalogService.dynamic_fields === 'string' 
                  ? JSON.parse(catalogService.dynamic_fields) 
                  : catalogService.dynamic_fields)
                : [];
              
              return {
                ...invoiceService,
                dynamic_fields: dynamicFields,
                dynamic_field_values: invoiceService.dynamic_field_values || {}
              };
            }
            return {
              ...invoiceService,
              dynamic_fields: [],
              dynamic_field_values: invoiceService.dynamic_field_values || {}
            };
          });
          
          setSelectedServices(enrichedServices);
          
          // Parse and set extra charges
          const parsedExtraCharges = typeof invoice.extra_charges === 'string'
            ? JSON.parse(invoice.extra_charges)
            : invoice.extra_charges;
          setExtraCharges(parsedExtraCharges || []);
          
          setDueDate(invoice.due_date || '');
          setStatus(invoice.status || 'Pending');
        } else {
          // Reset form for new invoice
          setSelectedCustomer(null);
          setSelectedServices([]);
          setExtraCharges([]);
          setDueDate('');
          setStatus('Pending');
        }
      }).catch(error => {
        console.error('Error loading data:', error);
      });
    }
  }, [isOpen, invoice]);

  useEffect(() => {
    const newSubtotal = selectedServices.reduce((acc, s) => {
      let serviceTotal = s.price * (s.quantity || 1);
      
      // Add dynamic field values that are marked to add to total
      if (s.dynamic_fields && s.dynamic_field_values) {
        s.dynamic_fields.forEach(field => {
          if (field.add_to_total && field.type === 'number' && s.dynamic_field_values[field.name]) {
            const fieldValue = parseFloat(s.dynamic_field_values[field.name]) || 0;
            serviceTotal += fieldValue * (s.quantity || 1);
          }
        });
      }
      
      return acc + serviceTotal;
    }, 0);
    setSubtotal(newSubtotal);
  }, [selectedServices]);

  useEffect(() => {
    const extraChargesTotal = extraCharges.reduce((acc, ec) => acc + parseFloat(ec.amount || 0), 0);
    setTotal(subtotal + extraChargesTotal);
  }, [subtotal, extraCharges]);

  const calculateServiceTotal = (service) => {
    let serviceTotal = (service.price || 0) * (service.quantity || 1);
    
    // Add dynamic field values that are marked to add to total
    if (service.dynamic_fields && service.dynamic_field_values) {
      service.dynamic_fields.forEach(field => {
        if (field.add_to_total && field.type === 'number' && service.dynamic_field_values[field.name]) {
          const fieldValue = parseFloat(service.dynamic_field_values[field.name]) || 0;
          serviceTotal += fieldValue * (service.quantity || 1);
        }
      });
    }
    
    return serviceTotal;
  };

  const handleAddService = () => {
    setSelectedServices([...selectedServices, { service_id: null, quantity: 1, price: 0, dynamic_field_values: {} }]);
  };

  const handleServiceChange = (index, serviceId) => {
    if (!serviceId) return;
    
    const service = services.find(s => s.id === parseInt(serviceId));
    if (!service) return;
    
    const dynamicFields = service.dynamic_fields 
      ? (typeof service.dynamic_fields === 'string' 
        ? JSON.parse(service.dynamic_fields) 
        : service.dynamic_fields)
      : [];
    
    const newSelectedServices = [...selectedServices];
    newSelectedServices[index] = {
      ...newSelectedServices[index],
      service_id: service.id,
      price: service.price,
      name: service.name,
      unit: service.unit || '',
      dynamic_fields: dynamicFields,
      dynamic_field_values: {}
    };
    setSelectedServices(newSelectedServices);
  };

  const handleServiceFieldChange = (index, field, value) => {
    const newSelectedServices = [...selectedServices];
    newSelectedServices[index][field] = value;
    setSelectedServices(newSelectedServices);
  };
  
  const handleDynamicFieldValueChange = (serviceIndex, fieldName, value) => {
    const newSelectedServices = [...selectedServices];
    newSelectedServices[serviceIndex].dynamic_field_values[fieldName] = value;
    setSelectedServices(newSelectedServices);
  };

  const removeService = (index) => {
    const newSelectedServices = [...selectedServices];
    newSelectedServices.splice(index, 1);
    setSelectedServices(newSelectedServices);
  };

  const addExtraCharge = () => {
    setExtraCharges([...extraCharges, { name: '', amount: '' }]);
  };

  const handleExtraChargeChange = (index, field, value) => {
    const newExtraCharges = [...extraCharges];
    newExtraCharges[index][field] = value;
    setExtraCharges(newExtraCharges);
  };

  const removeExtraCharge = (index) => {
    const newExtraCharges = [...extraCharges];
    newExtraCharges.splice(index, 1);
    setExtraCharges(newExtraCharges);
  };

  const handleSave = () => {
    // Validation
    if (!selectedCustomer) {
      alert('Please select a customer');
      return;
    }
    
    if (selectedServices.length === 0) {
      alert('Please add at least one service');
      return;
    }
    
    // Validate all services are selected and have valid quantities
    for (let i = 0; i < selectedServices.length; i++) {
      const service = selectedServices[i];
      if (!service.service_id) {
        alert(`Please select a service for item #${i + 1}`);
        return;
      }
      if (!service.quantity || service.quantity <= 0) {
        alert(`Please enter a valid quantity for ${service.name}`);
        return;
      }
      
      // Validate dynamic fields if required
      if (service.dynamic_fields && service.dynamic_fields.length > 0) {
        for (const field of service.dynamic_fields) {
          if (!service.dynamic_field_values[field.name]) {
            alert(`Please fill in the "${field.name}" field for ${service.name}`);
            return;
          }
        }
      }
    }
    
    // Validate extra charges
    for (let i = 0; i < extraCharges.length; i++) {
      const charge = extraCharges[i];
      if (!charge.name || !charge.name.trim()) {
        alert(`Please enter a name for extra charge #${i + 1}`);
        return;
      }
      if (!charge.amount || parseFloat(charge.amount) <= 0) {
        alert(`Please enter a valid amount for ${charge.name}`);
        return;
      }
    }

    const invoiceData = {
      customer_id: selectedCustomer.value,
      services: selectedServices.map(s => ({
        service_id: s.service_id,
        name: s.name,
        quantity: s.quantity,
        price: s.price,
        unit: s.unit || '',
        dynamic_field_values: s.dynamic_field_values || {}
      })),
      extra_charges: extraCharges,
      subtotal,
      total,
      due_date: dueDate,
      status,
    };
    
    // If editing, preserve all existing fields
    if (invoice && invoice.id) {
      invoiceData.id = invoice.id;
      invoiceData.customer_name = invoice.customer_name;
      invoiceData.customer_phone = invoice.customer_phone;
      invoiceData.customer_email = invoice.customer_email;
      invoiceData.created_at = invoice.created_at;
      invoiceData.sent_on_whatsapp = invoice.sent_on_whatsapp || 0;
      invoiceData.whatsapp_send_count = invoice.whatsapp_send_count || 0;
      invoiceData.last_sent_date = invoice.last_sent_date || null;
    }
    
    onSave(invoiceData);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-xl modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">{invoice ? 'Edit Invoice' : 'Create New Invoice'}</h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            {/* Customer and general info */}
            <div className="row mb-3">
              <div className="col-md-6">
                <label className="form-label">Customer</label>
                <Select
                  options={customers}
                  value={selectedCustomer}
                  onChange={setSelectedCustomer}
                />
              </div>
              <div className="col-md-3">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-control" value={dueDate} onChange={e => setDueDate(e.target.value)} />
              </div>
              <div className="col-md-3">
                <label className="form-label">Status</label>
                <select className="form-select" value={status} onChange={e => setStatus(e.target.value)}>
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                  <option value="Partial">Partial</option>
                </select>
              </div>
            </div>

            <hr />

            {/* Services */}
            <h6>Services / Products</h6>
            {selectedServices.map((service, index) => (
              <div key={index} className="card mb-3">
                <div className="card-body">
                  <div className="row">
                    <div className="col-md-4">
                      <label className="form-label">Service</label>
                      <select 
                        className="form-select" 
                        value={service.service_id || ''} 
                        onChange={e => handleServiceChange(index, e.target.value)}
                      >
                        <option value="">Select a service</option>
                        {services.map(s => (
                          <option key={s.id} value={s.id}>
                            {s.name} - ₹{s.price}{s.unit ? `/${s.unit}` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-2">
                      <label className="form-label">Quantity</label>
                      <input type="number" min="1" className="form-control" value={service.quantity} onChange={e => handleServiceFieldChange(index, 'quantity', parseInt(e.target.value) || 1)} />
                    </div>
                    <div className="col-md-2">
                      <label className="form-label">Price</label>
                      <input type="number" step="0.01" min="0" className="form-control" value={service.price} onChange={e => handleServiceFieldChange(index, 'price', parseFloat(e.target.value) || 0)} />
                    </div>
                    <div className="col-md-2">
                        <label className="form-label">Total</label>
                        <input type="text" className="form-control" readOnly value={`₹${calculateServiceTotal(service).toFixed(2)}`} />
                    </div>
                    <div className="col-md-2 d-flex align-items-end">
                      <button className="btn btn-danger" title="Remove Service" onClick={() => removeService(index)}><FaTrash /></button>
                    </div>
                  </div>
                  {service.dynamic_fields && service.dynamic_fields.length > 0 && (
                    <div className="row mt-3">
                      <div className="col-12">
                        <small className="text-info mb-2 d-block">
                          <strong>Service Details:</strong>
                          {service.dynamic_fields.some(f => f.add_to_total) && (
                            <span className="ms-2 badge bg-warning text-dark">
                              <FaCalculator className="me-1" />
                              Some fields affect total price
                            </span>
                          )}
                        </small>
                      </div>
                      {service.dynamic_fields.map(df => (
                        <div className="col-md-4" key={df.name}>
                          <label className="form-label">
                            {df.name}
                            {df.add_to_total && df.type === 'number' && (
                              <span className="text-warning ms-1" title="This value will be added to the price">
                                <FaCalculator />
                              </span>
                            )}
                          </label>
                          {df.type === 'text' && <input type="text" className="form-control" value={service.dynamic_field_values?.[df.name] || ''} onChange={e => handleDynamicFieldValueChange(index, df.name, e.target.value)} />}
                          {df.type === 'number' && <input type="number" step="0.01" className="form-control" value={service.dynamic_field_values?.[df.name] || ''} onChange={e => handleDynamicFieldValueChange(index, df.name, e.target.value)} />}
                          {df.type === 'date' && <input type="date" className="form-control" value={service.dynamic_field_values?.[df.name] || ''} onChange={e => handleDynamicFieldValueChange(index, df.name, e.target.value)} />}
                          {df.type === 'boolean' && <input type="checkbox" className="form-check-input" checked={service.dynamic_field_values?.[df.name] || false} onChange={e => handleDynamicFieldValueChange(index, df.name, e.target.checked)} />}
                          {df.type === 'dropdown' && (
                            <select className="form-select" value={service.dynamic_field_values?.[df.name] || ''} onChange={e => handleDynamicFieldValueChange(index, df.name, e.target.value)}>
                              <option>Select...</option>
                              {df.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                            </select>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <button className="btn btn-primary" onClick={handleAddService}><FaPlus className="me-2" />Add Service</button>

            <hr />

            {/* Extra Charges */}
            <h6>Extra Charges</h6>
            {extraCharges.map((charge, index) => (
              <div key={index} className="row mb-2">
                <div className="col-md-5">
                  <input type="text" className="form-control" placeholder="Charge Name" value={charge.name} onChange={e => handleExtraChargeChange(index, 'name', e.target.value)} />
                </div>
                <div className="col-md-5">
                  <input type="number" className="form-control" placeholder="Amount" value={charge.amount} onChange={e => handleExtraChargeChange(index, 'amount', e.target.value)} />
                </div>
                <div className="col-md-2">
                  <button className="btn btn-danger" onClick={() => removeExtraCharge(index)}><FaTrash /></button>
                </div>
              </div>
            ))}
            <button className="btn btn-primary" onClick={addExtraCharge}><FaPlus className="me-2" />Add Charge</button>

          </div>
          <div className="modal-footer d-flex justify-content-between">
            <div>
                <strong>Subtotal: ₹{subtotal.toFixed(2)}</strong><br/>
                <strong>Total: ₹{total.toFixed(2)}</strong>
            </div>
            <div>
              <button type="button" className="btn btn-secondary me-2" onClick={onClose}>Close</button>
              <button type="button" className="btn btn-primary" onClick={handleSave}>Save Invoice</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddInvoiceModal;
