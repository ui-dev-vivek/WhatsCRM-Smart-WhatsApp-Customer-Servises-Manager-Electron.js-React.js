import React, { useState, useEffect } from 'react';
import { FaFileAlt, FaTag, FaAlignLeft } from 'react-icons/fa';

const EditTemplateModal = ({ isOpen, onClose, onEditTemplate, template }) => {
  const [formData, setFormData] = useState({
    name: '',
    category: 'Promotional',
    content: ''
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (template && isOpen) {
      setFormData({
        name: template.name || '',
        category: template.category || 'Promotional',
        content: template.content || ''
      });
      setErrors({});
    }
  }, [template, isOpen]);

  if (!isOpen || !template) return null;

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
      newErrors.name = 'Template name is required';
    }

    if (!formData.content.trim()) {
      newErrors.content = 'Template content is required';
    }

    // Check for invalid variables - only {name} is allowed
    const variableRegex = /\{([^}]+)\}/g;
    const matches = formData.content.match(variableRegex);
    if (matches) {
      const invalidVars = matches.filter(match => match !== '{name}');
      if (invalidVars.length > 0) {
        newErrors.content = `Only {name} variable is allowed. Found: ${invalidVars.join(', ')}`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    const templateData = {
      id: template.id,
      name: formData.name.trim(),
      category: formData.category,
      content: formData.content.trim()
    };

    onEditTemplate(templateData);

    // Reset form
    setFormData({
      name: '',
      category: 'Promotional',
      content: ''
    });
    setErrors({});
  };

  const handleClose = () => {
    setFormData({
      name: '',
      category: 'Promotional',
      content: ''
    });
    setErrors({});
    onClose();
  };

  const insertVariable = () => {
    const textarea = document.getElementById('edit-content');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = formData.content;
    const before = text.substring(0, start);
    const after = text.substring(end, text.length);
    const newText = before + '{name}' + after;

    setFormData(prev => ({
      ...prev,
      content: newText
    }));

    // Set cursor position after the inserted variable
    setTimeout(() => {
      textarea.selectionStart = textarea.selectionEnd = start + 6;
      textarea.focus();
    }, 0);
  };

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content border-0">
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title d-flex align-items-center">
              <div className="bg-white bg-opacity-20 rounded-circle p-2 me-3">
                <FaFileAlt />
              </div>
              Edit Template
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={handleClose}></button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="mb-3">
                <small className="text-muted">
                  Edit your message template. Use {'{name}'} to personalize messages with customer names.
                </small>
              </div>

              <div className="row g-3">
                <div className="col-md-8">
                  <div className="form-floating">
                    <input
                      type="text"
                      className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                      id="edit-name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter template name"
                    />
                    <label htmlFor="edit-name">
                      <FaTag className="me-1" />
                      Template Name *
                    </label>
                    {errors.name && <div className="invalid-feedback d-block">{errors.name}</div>}
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="form-floating">
                    <select
                      className="form-select"
                      id="edit-category"
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                    >
                      <option value="Promotional">Promotional</option>
                      <option value="Transactional">Transactional</option>
                      <option value="Informational">Informational</option>
                    </select>
                    <label htmlFor="edit-category">Category</label>
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <label htmlFor="edit-content" className="form-label d-flex align-items-center">
                    <FaAlignLeft className="me-1" />
                    Message Content *
                  </label>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={insertVariable}
                    title="Insert {name} variable"
                  >
                    Insert {'{name}'}
                  </button>
                </div>
                <textarea
                  className={`form-control ${errors.content ? 'is-invalid' : ''}`}
                  id="edit-content"
                  name="content"
                  rows="6"
                  value={formData.content}
                  onChange={handleInputChange}
                  placeholder="Enter your message template. Use {name} to insert customer names."
                  style={{ resize: 'vertical', minHeight: '120px' }}
                ></textarea>
                {errors.content && <div className="invalid-feedback d-block">{errors.content}</div>}
                <div className="form-text">
                  <strong>Available variables:</strong> {'{name}'} - Will be replaced with the customer's name
                </div>
              </div>

              {/* Preview */}
              {formData.content && (
                <div className="mt-3">
                  <label className="form-label">Preview:</label>
                  <div className="border rounded p-3 bg-light">
                    <div dangerouslySetInnerHTML={{
                      __html: formData.content.replace(/{name}/g, '<strong>[Customer Name]</strong>')
                    }} />
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer border-0 bg-light">
              <button type="button" className="btn btn-outline-secondary px-4" onClick={handleClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary px-4 d-flex align-items-center">
                <FaFileAlt className="me-2" />
                Update Template
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditTemplateModal;