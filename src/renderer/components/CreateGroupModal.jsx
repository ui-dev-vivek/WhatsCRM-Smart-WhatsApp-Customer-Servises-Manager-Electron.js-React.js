import React, { useState } from 'react';
import { FaUsers, FaStickyNote } from 'react-icons/fa';

const CreateGroupModal = ({ isOpen, onClose, onCreateGroup }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [errors, setErrors] = useState({});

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
      newErrors.name = 'Group name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      await onCreateGroup({
        name: formData.name.trim(),
        description: formData.description.trim()
      });

      // Reset form and close modal only after successful creation
      setFormData({
        name: '',
        description: ''
      });
      setErrors({});
      onClose();
    } catch (error) {
      // Error is handled by the parent component
      console.error('Error in CreateGroupModal:', error);
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      description: ''
    });
    setErrors({});
    onClose();
  };

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header bg-info text-white">
            <h5 className="modal-title">
              <FaUsers className="me-2" />
              Create New Group
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={handleClose}></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="mb-3">
                <label htmlFor="name" className="form-label">
                  <FaUsers className="me-1" />
                  Group Name *
                </label>
                <input
                  type="text"
                  className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter group name"
                  maxLength="100"
                />
                {errors.name && <div className="invalid-feedback">{errors.name}</div>}
              </div>

              <div className="mb-3">
                <label htmlFor="description" className="form-label">
                  <FaStickyNote className="me-1" />
                  Description
                </label>
                <textarea
                  className="form-control"
                  id="description"
                  name="description"
                  rows="3"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Enter group description (optional)"
                  maxLength="255"
                />
                <small className="text-muted">
                  {formData.description.length}/255 characters
                </small>
              </div>

              <div className="mb-3">
                <label className="form-label">Preview</label>
                <div className="card border-info">
                  <div className="card-body">
                    <h6 className="card-title text-info">
                      <FaUsers className="me-2" />
                      {formData.name || 'Group Name'}
                    </h6>
                    {formData.description && (
                      <p className="card-text text-muted mb-0">
                        {formData.description}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={handleClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-info">
                <FaUsers className="me-1" />
                Create Group
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateGroupModal;