import React, { useState, useEffect } from 'react';
import { FaUser, FaPhone, FaEnvelope, FaTag, FaUsers, FaStickyNote, FaExclamationTriangle, FaCheckCircle } from 'react-icons/fa';
import { customerService } from '../services/database';

const AddCustomerModal = ({ isOpen, onClose, onAddCustomer, labels, groups }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    label_id: '',
    group_id: '',
    notes: ''
  });
  const [errors, setErrors] = useState({});
  const [phoneCheckStatus, setPhoneCheckStatus] = useState(null); // null, 'checking', 'exists', 'available'
  const [existingCustomer, setExistingCustomer] = useState(null);

  // Check phone number when it changes
  useEffect(() => {
    const checkPhoneExists = async () => {
      if (formData.phone && formData.phone.replace(/\D/g, '').length === 10) {
        setPhoneCheckStatus('checking');
        try {
          const cleanPhone = formData.phone.replace(/^\+91/, '').replace(/\D/g, '');
          const customers = await customerService.getAll();
          const existing = customers.find(c => c.phone === cleanPhone);
          
          if (existing) {
            setPhoneCheckStatus('exists');
            setExistingCustomer(existing);
            setErrors(prev => ({
              ...prev,
              phone: `Customer already exists: ${existing.name}`
            }));
          } else {
            setPhoneCheckStatus('available');
            setExistingCustomer(null);
            // Clear phone error if it was about existing customer
            setErrors(prev => {
              const newErrors = { ...prev };
              if (newErrors.phone && newErrors.phone.includes('already exists')) {
                delete newErrors.phone;
              }
              return newErrors;
            });
          }
        } catch (error) {
          console.error('Error checking phone:', error);
          setPhoneCheckStatus(null);
        }
      } else {
        setPhoneCheckStatus(null);
        setExistingCustomer(null);
      }
    };

    const debounceTimer = setTimeout(checkPhoneExists, 500);
    return () => clearTimeout(debounceTimer);
  }, [formData.phone]);

  if (!isOpen) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    // For phone number, only allow digits
    if (name === 'phone') {
      const cleanValue = value.replace(/\D/g, '').slice(0, 10);
      setFormData(prev => ({
        ...prev,
        [name]: cleanValue
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else {
      // Remove any non-numeric characters and check length
      const cleanPhone = formData.phone.replace(/\D/g, '');
      if (cleanPhone.length !== 10) {
        newErrors.phone = 'Phone number must be exactly 10 digits';
      } else if (phoneCheckStatus === 'exists') {
        newErrors.phone = `Customer already exists: ${existingCustomer?.name}`;
      }
    }

    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    // Clean phone number (remove +91 if present)
    const cleanPhone = formData.phone.replace(/^\+91/, '').replace(/\D/g, '');

    const customerData = {
      name: formData.name.trim(),
      email: formData.email.trim() || null,
      phone: cleanPhone,
      label_id: formData.label_id ? parseInt(formData.label_id) : null,
      group_id: formData.group_id ? parseInt(formData.group_id) : null,
      notes: formData.notes.trim() || null
    };

    onAddCustomer(customerData);

    // Reset form
    setFormData({
      name: '',
      email: '',
      phone: '',
      label_id: '',
      group_id: '',
      notes: ''
    });
    setErrors({});
  };

  const handleClose = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      label_id: '',
      group_id: '',
      notes: ''
    });
    setErrors({});
    setPhoneCheckStatus(null);
    setExistingCustomer(null);
    onClose();
  };

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content border-0 shadow-lg">
          <div className="modal-header bg-primary text-white border-0" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
            <h5 className="modal-title d-flex align-items-center fw-bold">
              <div className="bg-white bg-opacity-20 rounded-circle p-2 me-3 d-flex align-items-center justify-content-center" style={{ width: '40px', height: '40px' }}>
               <i className="fas fa-user-plus text-primary" style={{ fontSize: '20px' }}></i>
              </div>
              Add New Customer
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={handleClose}></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4" style={{ backgroundColor: '#f8f9fa' }}>
              {/* Info Banner */}
             

              <div className="card border-0 shadow-sm mb-3">
                <div className="card-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label htmlFor="name" className="form-label fw-semibold">
                        <FaUser className="me-1 text-primary" />
                        Customer Name <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className={`form-control form-control-lg ${errors.name ? 'is-invalid' : formData.name ? 'is-valid' : ''}`}
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        placeholder="e.g., Rajesh Kumar"
                      />
                      {errors.name && <div className="invalid-feedback d-block">{errors.name}</div>}
                      {formData.name && !errors.name && (
                        <small className="text-success d-flex align-items-center mt-1">
                          <FaCheckCircle className="me-1" /> Looks good!
                        </small>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="email" className="form-label fw-semibold">
                        <FaEnvelope className="me-1 text-primary" />
                        Email Address <span className="text-muted small">(Optional)</span>
                      </label>
                      <input
                        type="email"
                        className={`form-control form-control-lg ${errors.email ? 'is-invalid' : formData.email && /\S+@\S+\.\S+/.test(formData.email) ? 'is-valid' : ''}`}
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="email@example.com"
                      />
                      {errors.email && <div className="invalid-feedback d-block">{errors.email}</div>}
                      {formData.email && !errors.email && /\S+@\S+\.\S+/.test(formData.email) && (
                        <small className="text-success d-flex align-items-center mt-1">
                          <FaCheckCircle className="me-1" /> Valid email
                        </small>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Information Card */}
              <div className="card border-0 shadow-sm mb-3">
                <div className="card-body">
                  <div className="row g-3">
                    <div className="col-12">
                      <label htmlFor="phone" className="form-label fw-semibold">
                        <FaPhone className="me-1 text-primary" />
                        Phone Number <span className="text-danger">*</span>
                      </label>
                      <div className="input-group input-group-lg">
                        <span className="input-group-text bg-light border-end-0">
                          <strong>+91</strong>
                        </span>
                        <input
                          type="text"
                          className={`form-control border-start-0 ps-2 ${
                            errors.phone ? 'is-invalid' : 
                            phoneCheckStatus === 'available' ? 'is-valid' : 
                            phoneCheckStatus === 'exists' ? 'is-invalid' : ''
                          }`}
                          id="phone"
                          name="phone"
                          value={formData.phone}
                          onChange={handleInputChange}
                          placeholder="9876543210"
                          maxLength="10"
                          style={{ fontSize: '1.1rem', letterSpacing: '0.5px' }}
                        />
                        {phoneCheckStatus === 'checking' && (
                          <span className="input-group-text bg-light border-start-0">
                            <div className="spinner-border spinner-border-sm text-primary" role="status">
                              <span className="visually-hidden">Checking...</span>
                            </div>
                          </span>
                        )}
                        {phoneCheckStatus === 'available' && (
                          <span className="input-group-text bg-light border-start-0 text-success">
                            <FaCheckCircle />
                          </span>
                        )}
                        {phoneCheckStatus === 'exists' && (
                          <span className="input-group-text bg-light border-start-0 text-danger">
                            <FaExclamationTriangle />
                          </span>
                        )}
                      </div>
                      {errors.phone && (
                        <div className="alert alert-danger d-flex align-items-center mt-2 py-2 px-3 border-0">
                          <FaExclamationTriangle className="me-2" />
                          <small>{errors.phone}</small>
                        </div>
                      )}
                      {phoneCheckStatus === 'available' && !errors.phone && (
                        <small className="text-success d-flex align-items-center mt-2">
                          <FaCheckCircle className="me-1" /> Phone number available
                        </small>
                      )}
                      {phoneCheckStatus === 'exists' && existingCustomer && (
                        <div className="alert alert-warning d-flex align-items-start mt-2 py-2 px-3 border-0">
                          <FaExclamationTriangle className="me-2 mt-1 flex-shrink-0" />
                          <div>
                            <small>
                              <strong>Customer already exists:</strong> {existingCustomer.name}
                              {existingCustomer.email && ` (${existingCustomer.email})`}
                            </small>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Classification Card */}
              <div className="card border-0 shadow-sm mb-3">
               
                <div className="card-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label htmlFor="label_id" className="form-label fw-semibold">
                        <FaTag className="me-1 text-primary" />
                        Label <span className="text-muted small">(Optional)</span>
                      </label>
                      <select
                        className="form-select form-select-lg"
                        id="label_id"
                        name="label_id"
                        value={formData.label_id}
                        onChange={handleInputChange}
                      >
                        <option value="">No Label</option>
                        {labels?.map(label => (
                          <option key={label.id} value={label.id}>{label.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="group_id" className="form-label fw-semibold">
                        <FaUsers className="me-1 text-primary" />
                        Group <span className="text-muted small">(Optional)</span>
                      </label>
                      <select
                        className="form-select form-select-lg"
                        id="group_id"
                        name="group_id"
                        value={formData.group_id}
                        onChange={handleInputChange}
                      >
                        <option value="">No Group</option>
                        {groups?.map(group => (
                          <option key={group.id} value={group.id}>{group.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Notes Card */}
              <div className="card border-0 shadow-sm">
                <div className="card-body">
                  <label htmlFor="notes" className="form-label fw-semibold">
                    <FaStickyNote className="me-1 text-primary" />
                    Notes <span className="text-muted small">(Optional)</span>
                  </label>
                  <textarea
                    className="form-control form-control-lg"
                    id="notes"
                    name="notes"
                    rows="3"
                    value={formData.notes}
                    onChange={handleInputChange}
                    placeholder="Add any additional information about this customer..."
                    style={{ minHeight: '100px', resize: 'vertical' }}
                  ></textarea>
                  <small className="text-muted">
                    {formData.notes.length > 0 && `${formData.notes.length} characters`}
                  </small>
                </div>
              </div>
            </div>
            <div className="modal-footer border-0 bg-white p-3 d-flex justify-content-between">
              <button type="button" className="btn btn-lg btn-outline-secondary px-5" onClick={handleClose}>
                <i className="fas fa-times me-2"></i>
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-lg btn-primary px-5 d-flex align-items-center"
                disabled={phoneCheckStatus === 'exists' || phoneCheckStatus === 'checking'}
                style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', border: 'none' }}
              >
                <FaUser className="me-2" />
                Add Customer
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddCustomerModal;
