import React, { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaFileAlt, FaEye } from 'react-icons/fa';
import { toast } from 'react-toastify';
import CreateTemplateModal from '../components/CreateTemplateModal';
import EditTemplateModal from '../components/EditTemplateModal';
import DashboardCard from '../components/DashboardCard';
import templateService from '../services/templateService';

const TemplatesPage = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [previewTemplate, setPreviewTemplate] = useState(null);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const data = await templateService.getAll();
      setTemplates(data);
    } catch (error) {
      console.error('Error loading templates:', error);
      toast.error('Failed to load templates. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = async (templateData) => {
    try {
      await templateService.create(templateData);
      await loadTemplates();
      setIsCreateModalOpen(false);
      toast.success('Template created successfully');
    } catch (error) {
      console.error('Error creating template:', error);
      toast.error(`Failed to create template: ${error.message || 'Please try again.'}`);
    }
  };

  const handleEditTemplate = async (templateData) => {
    try {
      await templateService.update(templateData.id, templateData);
      await loadTemplates();
      setIsEditModalOpen(false);
      setSelectedTemplate(null);
      toast.success('Template updated successfully');
    } catch (error) {
      console.error('Error updating template:', error);
      toast.error(`Failed to update template: ${error.message || 'Please try again.'}`);
    }
  };

  const handleDeleteTemplate = async (templateId) => {
    const template = templates.find(t => t.id === templateId);
    if (window.confirm(`Are you sure you want to delete the template "${template?.name}"? This action cannot be undone.`)) {
      try {
        await templateService.delete(templateId);
        await loadTemplates();
        toast.success('Template deleted successfully');
      } catch (error) {
        console.error('Error deleting template:', error);
        toast.error(`Failed to delete template: ${error.message || 'Please try again.'}`);
      }
    }
  };

  const handlePreviewTemplate = (template) => {
    setPreviewTemplate(template);
  };

  const closePreview = () => {
    setPreviewTemplate(null);
  };

  const formatTemplateContent = (content) => {
    return content.replace(/{name}/g, '<strong>[Customer Name]</strong>');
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
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h2 mb-0">Message Templates</h1>
        <button
          className="btn btn-primary d-flex align-items-center"
          onClick={() => setIsCreateModalOpen(true)}
        >
          <FaPlus className="me-2" />
          Create Template
        </button>
      </div>

      {/* Template Statistics */}
      <div className="row g-3 mb-4">
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaFileAlt size={24} />} 
            title="Total Templates" 
            value={templates.length.toString()} 
            color="primary"
            subtitle="All message templates"
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaFileAlt size={24} />} 
            title="Promotional" 
            value={templates.filter(t => t.category === 'Promotional').length.toString()} 
            color="success"
            subtitle="Marketing templates"
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaFileAlt size={24} />} 
            title="Transactional" 
            value={templates.filter(t => t.category === 'Transactional').length.toString()} 
            color="info"
            subtitle="Business transaction templates"
          />
        </div>
        <div className="col-xl-3 col-md-6">
          <DashboardCard 
            icon={<FaFileAlt size={24} />} 
            title="Informational" 
            value={templates.filter(t => t.category === 'Informational').length.toString()} 
            color="warning"
            subtitle="Information templates"
          />
        </div>
      </div>

      {templates.length === 0 ? (
        <div className="card">
          <div className="card-body text-center py-5">
            <FaFileAlt size={64} className="text-muted mb-3" />
            <h4 className="text-muted">No templates yet</h4>
            <p className="text-muted mb-4">Create your first message template to get started</p>
            <button
              className="btn btn-primary"
              onClick={() => setIsCreateModalOpen(true)}
            >
              <FaPlus className="me-2" />
              Create Your First Template
            </button>
          </div>
        </div>
      ) : (
        <div className="card shadow-sm rounded-3">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr>
                    <th className="border-0 fw-semibold px-4 py-3">Name</th>
                    <th className="border-0 fw-semibold px-4 py-3">Category</th>
                    <th className="border-0 fw-semibold px-4 py-3">Content Preview</th>
                    <th className="border-0 fw-semibold px-4 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {templates.map((template) => (
                    <tr key={template.id}>
                      <td className="px-4 py-3">
                        <div className="d-flex align-items-center">
                          <div className="d-flex align-items-center justify-content-center bg-primary text-white rounded me-3" style={{ width: '40px', height: '40px' }}>
                            <FaFileAlt />
                          </div>
                          <div>
                            <div className="fw-semibold">{template.name}</div>
                            <small className="text-muted">ID: {template.id}</small>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`badge ${template.category === 'Promotional' ? 'bg-success' :
                          template.category === 'Transactional' ? 'bg-info' :
                          template.category === 'Informational' ? 'bg-warning' : 'bg-secondary'}`}>
                          {template.category}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-truncate" style={{ maxWidth: '300px' }}>
                          <small dangerouslySetInnerHTML={{
                            __html: formatTemplateContent(template.content.substring(0, 100))
                          }} />
                          {template.content.length > 100 && '...'}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="btn-group" role="group">
                          <button
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handlePreviewTemplate(template)}
                            title="Preview Template"
                          >
                            <FaEye />
                          </button>
                          <button
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => {
                              setSelectedTemplate(template);
                              setIsEditModalOpen(true);
                            }}
                            title="Edit Template"
                          >
                            <FaEdit />
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteTemplate(template.id)}
                            title="Delete Template"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Template Preview Modal */}
      {previewTemplate && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content border-0">
              <div className="modal-header bg-primary text-white">
                <h5 className="modal-title d-flex align-items-center">
                  <FaEye className="me-2" />
                  Template Preview: {previewTemplate.name}
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={closePreview}></button>
              </div>
              <div className="modal-body p-4">
                <div className="mb-3">
                  <strong>Category:</strong>
                  <span className={`badge ms-2 ${previewTemplate.category === 'Promotional' ? 'bg-success' :
                    previewTemplate.category === 'Transactional' ? 'bg-info' :
                    previewTemplate.category === 'Informational' ? 'bg-warning' : 'bg-secondary'}`}>
                    {previewTemplate.category}
                  </span>
                </div>
                <div className="mb-2">
                  <strong>Message Preview:</strong>
                </div>
                <div className="p-4 rounded" style={{ backgroundColor: '#E5DDD5' }}>
                  <div className="d-flex justify-content-end">
                    <div className="p-2 px-3 rounded-3 shadow-sm" style={{ backgroundColor: '#DCF8C6', maxWidth: '80%' }}>
                      <div dangerouslySetInnerHTML={{
                        __html: formatTemplateContent(previewTemplate.content)
                      }} />
                    </div>
                  </div>
                </div>
                <div className="mt-3">
                  <small className="text-muted">
                    <strong>Note:</strong> {`{name}`} will be replaced with the customer's actual name when sending messages.
                  </small>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={closePreview}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <CreateTemplateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreateTemplate={handleCreateTemplate}
      />

      <EditTemplateModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedTemplate(null);
        }}
        onEditTemplate={handleEditTemplate}
        template={selectedTemplate}
      />
    </div>
  );
};

export default TemplatesPage;
