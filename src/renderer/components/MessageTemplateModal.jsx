import React, { useState, useEffect } from 'react';
import { FaEdit, FaSave, FaTimes, FaEye, FaBold, FaItalic } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { messageTemplateService } from '../services/database';

const MessageTemplateModal = ({ isOpen, onClose, onSave }) => {
  const [template, setTemplate] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    name: 'Default Invoice Template',
    header: '',
    footer: '',
    is_default: true
  });

  const [previewData] = useState({
    user: {
      name: 'John Doe',
      phone: '+1234567890',
      email: 'john@example.com'
    },
    invoice: {
      id: '123',
      total: 1500.00,
      status: 'Pending',
      due_date: new Date().toLocaleDateString()
    },
    services: [
      { name: 'Web Development', quantity: 1, price: 1000, unit: 'project' },
      { name: 'SEO Optimization', quantity: 3, price: 166.67, unit: 'hour' }
    ]
  });

  useEffect(() => {
    if (isOpen) {
      loadTemplate();
    }
  }, [isOpen]);

  const loadTemplate = async () => {
    try {
      setLoading(true);
      // Try to get the default template
      let defaultTemplate = await messageTemplateService.getDefault();
      
      // If no default template exists, create one
      if (!defaultTemplate) {
        const newTemplate = {
          name: 'Default Invoice Template',
          header: 'Hello *{user.name}*,\n\nThank you for choosing our services!',
          footer: '*Thank you for your business!*\n\nFor any queries, please contact us.',
          is_default: 1 // Use integer instead of boolean
        };
        defaultTemplate = await messageTemplateService.create(newTemplate);
      }
      
      setTemplate(defaultTemplate);
      setFormData({
        name: defaultTemplate.name,
        header: defaultTemplate.header,
        footer: defaultTemplate.footer,
        is_default: Boolean(defaultTemplate.is_default)
      });
    } catch (error) {
      console.error('Error loading template:', error);
      toast.error('Failed to load template');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const insertBoldText = (fieldName) => {
    const textarea = document.getElementsByName(fieldName)[0];
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    const boldText = selectedText ? `*${selectedText}*` : '*bold text*';
    
    const newValue = textarea.value.substring(0, start) + boldText + textarea.value.substring(end);
    setFormData(prev => ({
      ...prev,
      [fieldName]: newValue
    }));
    
    // Set cursor position after insertion
    setTimeout(() => {
      const newPosition = selectedText ? end + 2 : start + boldText.length;
      textarea.setSelectionRange(newPosition, newPosition);
      textarea.focus();
    }, 0);
  };

  const handleSave = async () => {
    try {
      if (!formData.header.trim() && !formData.footer.trim()) {
        toast.error('Please provide at least a header or footer message');
        return;
      }

      // Ensure proper data types for SQLite3 binding
      const templateData = {
        name: String(formData.name || 'Default Invoice Template'),
        header: String(formData.header || ''),
        footer: String(formData.footer || ''),
        is_default: formData.is_default ? 1 : 0 // Convert boolean to integer
      };

      if (template && template.id) {
        await messageTemplateService.update(template.id, templateData);
        toast.success('Template updated successfully');
      } else {
        const newTemplate = await messageTemplateService.create(templateData);
        setTemplate(newTemplate);
        toast.success('Template created successfully');
      }
      
      await loadTemplate();
      setIsEditing(false);
      onSave && onSave();
    } catch (error) {
      console.error('Error saving template:', error);
      toast.error(error.message || 'Failed to save template');
    }
  };

  const generatePreview = () => {
    let message = formData.header || '';
    
    // Replace user placeholders in header
    message = message.replace(/{user\.name}/g, previewData.user.name);
    message = message.replace(/{user\.phone}/g, previewData.user.phone);
    message = message.replace(/{user\.email}/g, previewData.user.email);
    
    // Add invoice details section with bold formatting
    message += `\n\n*Invoice #${previewData.invoice.id}*`;
    message += `\n*Status:* ${previewData.invoice.status}`;
    message += `\n*Due Date:* ${previewData.invoice.due_date}`;
    
    // Add services section
    message += '\n\n*Services:*\n';
    previewData.services.forEach((service, index) => {
      message += `${index + 1}. *${service.name}* (x${service.quantity}) @ ₹${service.price.toFixed(2)}`;
      if (service.unit) message += `/${service.unit}`;
      message += `: ₹${(service.quantity * service.price).toFixed(2)}\n`;
    });
    
    // Add total with bold formatting
    const total = previewData.services.reduce((sum, service) => sum + (service.quantity * service.price), 0);
    message += `\n─────────────────────────`;
    message += `\n*💰 Total Amount: ₹${total.toFixed(2)}*`;
    
    // Add footer
    if (formData.footer) {
      message += '\n\n' + formData.footer;
    }
    
    return message;
  };

  if (!isOpen) return null;

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
      <div className="modal-dialog modal-xl modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title d-flex align-items-center">
              <FaEdit className="me-2" />
              WhatsApp Message Template
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          
          <div className="modal-body p-0">
            <div className="row g-0" style={{ height: '70vh' }}>
              {/* Template Editor */}
              <div className="col-md-7 border-end">
                <div className="p-3 border-bottom bg-light d-flex justify-content-between align-items-center">
                  <h6 className="mb-0">Single Editable Template</h6>
                  <div>
                    {!isEditing ? (
                      <button
                        className="btn btn-outline-primary btn-sm"
                        onClick={() => setIsEditing(true)}
                        disabled={loading}
                      >
                        <FaEdit className="me-1" />
                        Edit Template
                      </button>
                    ) : (
                      <>
                        <button
                          className="btn btn-success btn-sm me-2"
                          onClick={handleSave}
                        >
                          <FaSave className="me-1" />
                          Save Changes
                        </button>
                        <button
                          className="btn btn-outline-secondary btn-sm"
                          onClick={() => {
                            setIsEditing(false);
                            if (template) {
                              setFormData({
                                name: template.name,
                                header: template.header,
                                footer: template.footer,
                                is_default: Boolean(template.is_default)
                              });
                            }
                          }}
                        >
                          <FaTimes className="me-1" />
                          Cancel
                        </button>
                      </>
                    )}
                  </div>
                </div>
                
                <div className="p-3" style={{ height: 'calc(70vh - 60px)', overflowY: 'auto' }}>
                  {loading ? (
                    <div className="text-center py-5">
                      <div className="spinner-border" role="status"></div>
                      <p className="mt-2">Loading template...</p>
                    </div>
                  ) : (
                    <form>
                      <div className="mb-3">
                        <label className="form-label">Template Name</label>
                        <input
                          type="text"
                          className="form-control"
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                          placeholder="Enter template name"
                        />
                      </div>
                      
                      <div className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <label className="form-label mb-0">Header Message</label>
                          {isEditing && (
                            <div className="btn-group btn-group-sm">
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => insertBoldText('header')}
                                title="Make text bold"
                              >
                                <FaBold />
                              </button>
                            </div>
                          )}
                        </div>
                        <textarea
                          className="form-control"
                          name="header"
                          rows="4"
                          value={formData.header}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                          placeholder="Hello *{user.name}*,&#10;&#10;Thank you for choosing our services!"
                        />
                        <small className="text-muted">
                          Available placeholders: <code>{'{user.name}'}</code>, <code>{'{user.phone}'}</code>, <code>{'{user.email}'}</code><br/>
                          Use <code>*text*</code> for <strong>bold</strong> formatting in WhatsApp
                        </small>
                      </div>
                      
                      <div className="mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-2">
                          <label className="form-label mb-0">Footer Message</label>
                          {isEditing && (
                            <div className="btn-group btn-group-sm">
                              <button
                                type="button"
                                className="btn btn-outline-secondary"
                                onClick={() => insertBoldText('footer')}
                                title="Make text bold"
                              >
                                <FaBold />
                              </button>
                            </div>
                          )}
                        </div>
                        <textarea
                          className="form-control"
                          name="footer"
                          rows="3"
                          value={formData.footer}
                          onChange={handleInputChange}
                          disabled={!isEditing}
                          placeholder="*Thank you for your business!*&#10;&#10;For any queries, please contact us."
                        />
                        <small className="text-muted">
                          Use <code>*text*</code> for <strong>bold</strong> formatting
                        </small>
                      </div>
                      
                      <div className="alert alert-info">
                        <small>
                          <strong>Note:</strong> Invoice details (services, totals, dates) are automatically generated and inserted between the header and footer.
                        </small>
                      </div>
                    </form>
                  )}
                </div>
              </div>

              {/* Preview */}
              <div className="col-md-5">
                <div className="p-3 border-bottom bg-light">
                  <h6 className="mb-0 d-flex align-items-center">
                    <FaEye className="me-2" />
                    WhatsApp Preview
                  </h6>
                </div>
                <div className="p-3" style={{ height: 'calc(70vh - 60px)', overflowY: 'auto' }}>
                  <div className="card">
                    <div className="card-header bg-success text-white">
                      <small>📱 WhatsApp Message Preview</small>
                    </div>
                    <div className="card-body">
                      <div style={{ 
                        whiteSpace: 'pre-wrap', 
                        fontSize: '14px', 
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                        lineHeight: '1.4',
                        backgroundColor: '#f8f9fa',
                        padding: '12px',
                        borderRadius: '8px',
                        border: '1px solid #e9ecef'
                      }}>
                        {generatePreview()}
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-3">
                    <div className="alert alert-success">
                      <small>
                        <strong>💡 Formatting Tips:</strong><br/>
                        • Use <code>*text*</code> for <strong>bold text</strong><br/>
                        • Bold text will appear emphasized in WhatsApp<br/>
                        • Invoice details are auto-formatted with bold headers
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MessageTemplateModal;