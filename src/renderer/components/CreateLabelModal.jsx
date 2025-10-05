import React, { useState } from 'react';
import { FaTag, FaPalette } from 'react-icons/fa';

const CreateLabelModal = ({ isOpen, onClose, onCreateLabel }) => {
  const [formData, setFormData] = useState({
    name: '',
    color: '#28a745'
  });
  const [errors, setErrors] = useState({});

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
      await onCreateLabel({
        name: formData.name.trim(),
        color: formData.color
      });

      // Reset form and close modal only after successful creation
      setFormData({
        name: '',
        color: '#28a745'
      });
      setErrors({});
      onClose();
    } catch (error) {
      console.error('Error in CreateLabelModal:', error);
      // Set specific error for duplicate name
      if (error.message && error.message.includes('already exists')) {
        setErrors({ name: error.message });
      } else {
        setErrors({ name: 'Failed to create label. Please try again.' });
      }
    }
  };

  const handleClose = () => {
    setFormData({
      name: '',
      color: '#28a745'
    });
    setErrors({});
    onClose();
  };

return (
  <div
    className="modal show d-block"
    tabIndex="-1"
    style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
  >
    <div className="modal-dialog modal-lg modal-dialog-centered">
      <div className="modal-content shadow-lg border-0 rounded-3">
        {/* Header */}
        <div className="modal-header bg-success text-white">
          <h5 className="modal-title d-flex align-items-center">
            <FaTag className="me-2" />
            Create New Label
          </h5>
          <button
            type="button"
            className="btn-close btn-close-white"
            onClick={handleClose}
          ></button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="modal-body p-4">
            {/* Label Name */}
            <div className="mb-4">
              <label htmlFor="name" className="form-label fw-semibold">
                <FaTag className="me-1 text-success" />
                Label Name <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                className={`form-control form-control-lg ${
                  errors.name ? 'is-invalid' : ''
                }`}
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Enter label name"
                maxLength="50"
              />
              {errors.name && (
                <div className="invalid-feedback">{errors.name}</div>
              )}
            </div>

            {/* Color Picker */}
            <div className="mb-4">
              <label className="form-label fw-semibold">
                <FaPalette className="me-1 text-success" />
                Choose Color <span className="text-danger">*</span>
              </label>
              <div className="d-flex flex-wrap gap-2">
                {predefinedColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`btn border-2 p-0 ${
                      formData.color === color
                        ? 'border-primary shadow'
                        : 'border-secondary'
                    }`}
                    style={{
                      backgroundColor: color,
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      cursor: 'pointer',
                    }}
                    onClick={() => handleColorSelect(color)}
                    title={color}
                  />
                ))}
              </div>
              {errors.color && (
                <div className="text-danger mt-2 small">{errors.color}</div>
              )}
              <small className="text-muted d-block mt-2">
                Selected color: {formData.color || 'None'}
              </small>
            </div>

            {/* Preview */}
            <div className="mb-3">
              <label className="form-label fw-semibold">Preview</label>
              <div className="d-flex align-items-center">
                <span
                  className="badge rounded-pill px-4 py-2 fs-6"
                  style={{
                    backgroundColor: formData.color || '#6c757d',
                    color: '#fff',
                  }}
                >
                  {formData.name || 'Label Name'}
                </span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="modal-footer border-0">
            <button
              type="button"
              className="btn btn-outline-secondary px-4"
              onClick={handleClose}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-success px-4">
              <FaTag className="me-1" />
              Create Label
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
);

};

export default CreateLabelModal;