import React, { useState, useEffect } from 'react';
import { FaTag, FaPalette, FaEdit } from 'react-icons/fa';

const EditLabelModal = ({ isOpen, onClose, onEditLabel, label }) => {
  const [formData, setFormData] = useState({
    name: '',
    color: '#28a745'
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (label) {
      setFormData({
        name: label.name || '',
        color: label.color || '#28a745'
      });
    }
  }, [label]);

  if (!isOpen) return null;

  const predefinedColors = [
    '#28a745', // Green
    '#ffc107', // Yellow
    '#007bff', // Blue
    '#dc3545', // Red
    '#6c757d', // Gray
    '#17a2b8', // Teal
    '#fd7e14', // Orange
    '#e83e8c', // Pink
    '#6f42c1', // Purple
    '#20c997'  // Cyan
  ];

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

  const handleColorSelect = (color) => {
    setFormData(prev => ({
      ...prev,
      color
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Label name is required';
    }

    if (!formData.color) {
      newErrors.color = 'Please select a color';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      await onEditLabel({
        ...label,
        name: formData.name.trim(),
        color: formData.color
      });
    } catch (error) {
      console.error('Error in EditLabelModal:', error);
      // Set specific error for duplicate name
      if (error.message && error.message.includes('already exists')) {
        setErrors({ name: error.message });
      } else {
        setErrors({ name: 'Failed to update label. Please try again.' });
      }
    }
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
              Edit Label
            </h5>
            <button type="button" className="btn-close" onClick={handleClose}></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="mb-3">
                <label htmlFor="name" className="form-label">
                  <FaTag className="me-1" />
                  Label Name *
                </label>
                <input
                  type="text"
                  className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter label name"
                  maxLength="50"
                />
                {errors.name && <div className="invalid-feedback">{errors.name}</div>}
              </div>

              <div className="mb-3">
                <label className="form-label">
                  <FaPalette className="me-1" />
                  Color *
                </label>
                <div className="d-flex flex-wrap gap-2">
                  {predefinedColors.map(color => (
                    <button
                      key={color}
                      type="button"
                      className={`btn p-3 border-2 ${formData.color === color ? 'border-primary' : 'border-secondary'}`}
                      style={{
                        backgroundColor: color,
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        cursor: 'pointer'
                      }}
                      onClick={() => handleColorSelect(color)}
                      title={color}
                    />
                  ))}
                </div>
                {errors.color && <div className="text-danger mt-1">{errors.color}</div>}
                <small className="text-muted">Selected color: {formData.color}</small>
              </div>

              <div className="mb-3">
                <label className="form-label">Preview</label>
                <div className="d-flex align-items-center">
                  <span
                    className="badge me-2 px-3 py-2"
                    style={{
                      backgroundColor: formData.color,
                      color: '#fff',
                      fontSize: '0.9rem'
                    }}
                  >
                    {formData.name || 'Label Name'}
                  </span>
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

export default EditLabelModal;