import React, { useState, useEffect } from 'react';
import { FaUser, FaPhone, FaEnvelope, FaTag, FaUsers, FaStickyNote } from 'react-icons/fa';

const EditCustomerModal = ({ isOpen, onClose, onEditCustomer, customer, labels, groups }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    label_id: '',
    group_id: '',
    notes: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || '',
        email: customer.email || '',
        phone: customer.phone || '',
        label_id: customer.label_id || '',
        group_id: customer.group_id || '',
        notes: customer.notes || ''
      });
    }
  }, [customer]);

  if (!isOpen) return null;

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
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
    }

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else {
      // Remove any non-numeric characters and check length
      const cleanPhone = formData.phone.replace(/\D/g, '');
      if (cleanPhone.length !== 10) {
        newErrors.phone = 'Phone number must be 10 digits';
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
      ...customer,
      name: formData.name.trim(),
      email: formData.email.trim() || null,
      phone: cleanPhone,
      label_id: formData.label_id ? parseInt(formData.label_id) : null,
      group_id: formData.group_id ? parseInt(formData.group_id) : null,
      notes: formData.notes.trim() || null
    };

    onEditCustomer(customerData);
  };

  const handleClose = () => {
    setErrors({});
    onClose();
  };

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header bg-warning text-dark">
            <h5 className="modal-title">
              <FaUser className="me-2" />
              Edit Customer
            </h5>
            <button type="button" className="btn-close" onClick={handleClose}></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="row">
                <div className="col-md-6">
                  <div className="mb-3">
                    <label htmlFor="name" className="form-label">
                      <FaUser className="me-1" />
                      Name *
                    </label>
                    <input
                      type="text"
                      className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter customer name"
                    />
                    {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="mb-3">
                    <label htmlFor="email" className="form-label">
                      <FaEnvelope className="me-1" />
                      Email
                    </label>
                    <input
                      type="email"
                      className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Enter email address"
                    />
                    {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                  </div>
                </div>
              </div>

              <div className="row">
                <div className="col-md-6">
                  <div className="mb-3">
                    <label htmlFor="phone" className="form-label">
                      <FaPhone className="me-1" />
                      Phone Number *
                    </label>
                    <div className="input-group">
                      <span className="input-group-text">+91</span>
                      <input
                        type="text"
                        className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="Enter 10-digit number"
                        maxLength="10"
                      />
                      {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
                    </div>
                  </div>
                </div>
                <div className="col-md-3">
                  <div className="mb-3">
                    <label htmlFor="label_id" className="form-label">
                      <FaTag className="me-1" />
                      Label
                    </label>
                    <select
                      className="form-select"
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
                </div>
                <div className="col-md-3">
                  <div className="mb-3">
                    <label htmlFor="group_id" className="form-label">
                      <FaUsers className="me-1" />
                      Group
                    </label>
                    <select
                      className="form-select"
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

              <div className="mb-3">
                <label htmlFor="notes" className="form-label">
                  <FaStickyNote className="me-1" />
                  Notes
                </label>
                <textarea
                  className="form-control"
                  id="notes"
                  name="notes"
                  rows="3"
                  value={formData.notes}
                  onChange={handleInputChange}
                  placeholder="Add any additional notes about this customer"
                ></textarea>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={handleClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-warning">
                <FaUser className="me-1" />
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditCustomerModal;
