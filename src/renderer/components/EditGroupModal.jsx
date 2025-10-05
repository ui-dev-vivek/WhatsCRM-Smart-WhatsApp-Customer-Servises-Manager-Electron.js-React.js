import React, { useState, useEffect } from 'react';
import { FaUsers, FaStickyNote, FaEdit } from 'react-icons/fa';

const EditGroupModal = ({ isOpen, onClose, onEditGroup, group }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (group) {
      setFormData({
        name: group.name || '',
        description: group.description || ''
      });
    }
  }, [group]);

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

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    onEditGroup({
      ...group,
      name: formData.name.trim(),
      description: formData.description.trim()
    });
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
              <FaEdit className="me-2" />
              Edit Group
            </h5>
            <button type="button" className="btn-close" onClick={handleClose}></button>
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
                <div className="card border-warning">
                  <div className="card-body">
                    <h6 className="card-title text-warning">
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
              <button type="submit" className="btn btn-warning">
                <FaEdit className="me-1" />
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditGroupModal;