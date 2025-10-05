import React, { useState, useEffect } from 'react';
import { FaToolbox, FaPlus, FaEdit, FaTrash, FaEye, FaSearch, FaTh, FaList, FaImage } from 'react-icons/fa';
import { toast } from 'react-toastify';
import AddServiceModal from '../components/AddServiceModal';
import ViewServiceModal from '../components/ViewServiceModal';
import serviceService from '../services/serviceService';

const ServicesPage = () => {
  const [services, setServices] = useState([]);
  const [filteredServices, setFilteredServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'cards'

  useEffect(() => {
    loadServices();
  }, []);

  // Filter services based on search and category
  useEffect(() => {
    let filtered = services;
    
    if (searchTerm) {
      filtered = filtered.filter(service =>
        service.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (service.description && service.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (service.category && service.category.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    if (categoryFilter) {
      filtered = filtered.filter(service => service.category === categoryFilter);
    }
    
    setFilteredServices(filtered);
  }, [services, searchTerm, categoryFilter]);

  const loadServices = async () => {
    try {
      setLoading(true);
      const data = await serviceService.getAll();
      setServices(data);
    } catch (error) {
      console.error('Error loading services:', error);
      toast.error('Failed to load services.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveService = async (serviceData) => {
    try {
      if (serviceData.id) {
        await serviceService.update(serviceData.id, serviceData);
        toast.success('Service updated successfully');
      } else {
        await serviceService.create(serviceData);
        toast.success('Service created successfully');
      }
      loadServices();
    } catch (error) {
      console.error('Error saving service:', error);
      toast.error(`Failed to save service: ${error.message}`);
    }
  };

  const handleDeleteService = async (serviceId) => {
    if (window.confirm('Are you sure you want to delete this service?')) {
      try {
        await serviceService.delete(serviceId);
        toast.success('Service deleted successfully');
        loadServices();
      } catch (error) {
        console.error('Error deleting service:', error);
        toast.error(`Failed to delete service: ${error.message}`);
      }
    }
  };

  const openModal = (service = null) => {
    setSelectedService(service);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setSelectedService(null);
    setIsModalOpen(false);
  };

  const openViewModal = (service) => {
    setSelectedService(service);
    setIsViewModalOpen(true);
  };

  const closeViewModal = () => {
    setSelectedService(null);
    setIsViewModalOpen(false);
  };

  // Get unique categories for filter
  const getCategories = () => {
    const categories = services
      .map(service => service.category)
      .filter(category => category && category.trim())
      .filter((category, index, self) => self.indexOf(category) === index)
      .sort();
    return categories;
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
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h2 mb-0">Services & Products</h1>
          <p className="text-muted mb-0">Manage your services and products</p>
        </div>
        <div className="d-flex align-items-center">
          <button className="btn btn-primary" onClick={() => openModal()}>
            <FaPlus className="me-2" />
            Add Service
          </button>
          <small className="text-muted ms-3 me-3">Total: {services.length} services</small>
          <button className="btn btn-outline-secondary btn-sm" onClick={loadServices}>
            <i className="fas fa-sync-alt me-1"></i> Refresh
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="row g-3 mb-4">
        <div className="col-xl-3 col-lg-6 col-md-6">
          <div className="card h-100">
            <div className="card-body d-flex align-items-center">
              <div className="flex-shrink-0 me-3">
                <div className="bg-primary bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{width: '48px', height: '48px'}}>
                  <FaToolbox className="text-primary" size={20} />
                </div>
              </div>
              <div className="flex-grow-1">
                <h5 className="card-title mb-1 fw-bold text-primary">{services.length}</h5>
                <p className="card-text small text-muted mb-1">Total Services</p>
                <small className="text-success fw-semibold">
                  <i className="fas fa-check-circle me-1"></i>Active
                </small>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-3 col-lg-6 col-md-6">
          <div className="card h-100">
            <div className="card-body d-flex align-items-center">
              <div className="flex-shrink-0 me-3">
                <div className="bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{width: '48px', height: '48px'}}>
                  <FaTh className="text-success" size={20} />
                </div>
              </div>
              <div className="flex-grow-1">
                <h5 className="card-title mb-1 fw-bold text-success">{getCategories().length}</h5>
                <p className="card-text small text-muted mb-1">Categories</p>
                <small className="text-info fw-semibold">
                  <i className="fas fa-tags me-1"></i>Organized
                </small>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-3 col-lg-6 col-md-6">
          <div className="card h-100">
            <div className="card-body d-flex align-items-center">
              <div className="flex-shrink-0 me-3">
                <div className="bg-info bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{width: '48px', height: '48px'}}>
                  <FaImage className="text-info" size={20} />
                </div>
              </div>
              <div className="flex-grow-1">
                <h5 className="card-title mb-1 fw-bold text-info">
                  {services.filter(s => s.image).length}
                </h5>
                <p className="card-text small text-muted mb-1">With Images</p>
                <small className="text-warning fw-semibold">
                  <i className="fas fa-image me-1"></i>Visual
                </small>
              </div>
            </div>
          </div>
        </div>
        <div className="col-xl-3 col-lg-6 col-md-6">
          <div className="card h-100">
            <div className="card-body d-flex align-items-center">
              <div className="flex-shrink-0 me-3">
                <div className="bg-warning bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{width: '48px', height: '48px'}}>
                  <FaEye className="text-warning" size={20} />
                </div>
              </div>
              <div className="flex-grow-1">
                <h5 className="card-title mb-1 fw-bold text-warning">
                  {services.filter(s => {
                    if (!s.dynamic_fields) return false;
                    try {
                      const fields = typeof s.dynamic_fields === 'string' ? JSON.parse(s.dynamic_fields) : s.dynamic_fields;
                      return Array.isArray(fields) && fields.length > 0;
                    } catch (e) {
                      return false;
                    }
                  }).length}
                </h5>
                <p className="card-text small text-muted mb-1">With Fields</p>
                <small className="text-primary fw-semibold">
                  <i className="fas fa-list me-1"></i>Customizable
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card border-0 shadow-sm mb-4" style={{ borderRadius: '12px' }}>
        <div className="card-header bg-white border-0 py-3" style={{ borderRadius: '12px 12px 0 0' }}>
          <h6 className="mb-0 fw-semibold text-dark">
            <FaSearch className="me-2 text-primary" />
            Search & Filter
          </h6>
        </div>
        <div className="card-body">
          <div className="row align-items-center">
            <div className="col-md-4">
              <div className="input-group">
                <span className="input-group-text" style={{ borderRadius: '8px 0 0 8px' }}>
                  <FaSearch />
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search services..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ borderRadius: '0 8px 8px 0' }}
                />
              </div>
            </div>
            <div className="col-md-3">
              <select
                className="form-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                style={{ borderRadius: '8px' }}
              >
                <option value="">All Categories</option>
                {getCategories().map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <div className="text-muted">
                Showing {filteredServices.length} of {services.length} services
              </div>
            </div>
            <div className="col-md-2 text-end">
              <div className="btn-group" role="group">
                <button
                  type="button"
                  className={`btn btn-outline-secondary ${viewMode === 'table' ? 'active' : ''}`}
                  onClick={() => setViewMode('table')}
                  style={{ borderRadius: '8px 0 0 8px' }}
                >
                  <FaList />
                </button>
                <button
                  type="button"
                  className={`btn btn-outline-secondary ${viewMode === 'cards' ? 'active' : ''}`}
                  onClick={() => setViewMode('cards')}
                  style={{ borderRadius: '0 8px 8px 0' }}
                >
                  <FaTh />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      {filteredServices.length === 0 && services.length > 0 ? (
        <div className="text-center py-5">
          <FaSearch size={64} className="text-muted mb-3" />
          <h4 className="text-muted">No services found</h4>
          <p className="text-muted mb-4">Try adjusting your search or filter criteria</p>
          <button className="btn btn-outline-secondary" onClick={() => {
            setSearchTerm('');
            setCategoryFilter('');
          }}>
            Clear Filters
          </button>
        </div>
      ) : filteredServices.length === 0 ? (
        <div className="text-center py-5">
          <FaToolbox size={64} className="text-muted mb-3" />
          <h4 className="text-muted">No services yet</h4>
          <p className="text-muted mb-4">Add your first service or product to get started</p>
          <button className="btn btn-primary" onClick={() => openModal()}>
            <FaPlus className="me-2" />
            Add Your First Service
          </button>
        </div>
      ) : (
        <>
          {viewMode === 'table' ? (
            <div className="card shadow-sm">
              <div className="card-body p-0">
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead className="table-light">
                      <tr>
                        <th className="px-4 py-3">Service</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Dynamic Fields</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredServices.map((service) => {
                        let dynamicFields = [];
                        try {
                          if (service.dynamic_fields) {
                            let parsed = service.dynamic_fields;
                            for (let i = 0; i < 5; i++) {
                              if (typeof parsed === 'string' && parsed.trim()) {
                                parsed = JSON.parse(parsed);
                              } else {
                                break;
                              }
                            }
                            if (Array.isArray(parsed)) {
                              dynamicFields = parsed;
                            }
                          }
                        } catch (e) {
                          console.warn('Failed to parse dynamic_fields', e);
                        }
                        
                        return (
                          <tr key={service.id}>
                            <td className="px-4 py-3">
                              <div className="d-flex align-items-center">
                                {service.image ? (
                                  <img 
                                    src={service.image} 
                                    alt={service.name}
                                    className="rounded me-3"
                                    style={{ width: '40px', height: '40px', objectFit: 'cover' }}
                                  />
                                ) : (
                                  <div 
                                    className="bg-light rounded me-3 d-flex align-items-center justify-content-center"
                                    style={{ width: '40px', height: '40px' }}
                                  >
                                    <FaImage className="text-muted" />
                                  </div>
                                )}
                                <div>
                                  <strong>{service.name}</strong>
                                  {service.description && (
                                    <div className="text-muted small">{service.description}</div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">₹{service.price} {service.unit ? `/ ${service.unit}` : ''}</td>
                            <td className="px-4 py-3">
                              {service.category ? (
                                <span className="badge bg-secondary">{service.category}</span>
                              ) : (
                                <span className="text-muted">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {dynamicFields.length > 0 ? (
                                <span className="badge bg-info">
                                  {dynamicFields.length} field{dynamicFields.length !== 1 ? 's' : ''}
                                </span>
                              ) : (
                                <span className="text-muted">None</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <div className="btn-group">
                                <button className="btn btn-sm btn-outline-primary" title="View Details" onClick={() => openViewModal(service)}>
                                  <FaEye />
                                </button>
                                <button className="btn btn-sm btn-outline-secondary" title="Edit Service" onClick={() => openModal(service)}>
                                  <FaEdit />
                                </button>
                                <button className="btn btn-sm btn-outline-danger" title="Delete Service" onClick={() => handleDeleteService(service.id)}>
                                  <FaTrash />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="row">
              {filteredServices.map((service) => {
                let dynamicFields = [];
                try {
                  if (service.dynamic_fields) {
                    let parsed = service.dynamic_fields;
                    for (let i = 0; i < 5; i++) {
                      if (typeof parsed === 'string' && parsed.trim()) {
                        parsed = JSON.parse(parsed);
                      } else {
                        break;
                      }
                    }
                    if (Array.isArray(parsed)) {
                      dynamicFields = parsed;
                    }
                  }
                } catch (e) {
                  console.warn('Failed to parse dynamic_fields', e);
                }
                
                return (
                  <div key={service.id} className="col-md-6 col-lg-4 mb-4">
                    <div className="card h-100 shadow-sm">
                      <div className="position-relative">
                        {service.image ? (
                          <img 
                            src={service.image} 
                            alt={service.name}
                            className="card-img-top"
                            style={{ height: '200px', objectFit: 'cover' }}
                          />
                        ) : (
                          <div 
                            className="card-img-top bg-light d-flex align-items-center justify-content-center"
                            style={{ height: '200px' }}
                          >
                            <FaImage size={48} className="text-muted" />
                          </div>
                        )}
                        {service.category && (
                          <span className="badge bg-secondary position-absolute top-0 end-0 m-2">
                            {service.category}
                          </span>
                        )}
                      </div>
                      <div className="card-body d-flex flex-column">
                        <h5 className="card-title">{service.name}</h5>
                        {service.description && (
                          <p className="card-text text-muted small">{service.description}</p>
                        )}
                        <div className="mt-auto">
                          <div className="d-flex justify-content-between align-items-center mb-3">
                            <div className="h5 mb-0 text-success">
                              ₹{service.price}
                              {service.unit && <span className="text-muted fs-6"> / {service.unit}</span>}
                            </div>
                            {dynamicFields.length > 0 && (
                              <span className="badge bg-info">
                                {dynamicFields.length} field{dynamicFields.length !== 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                          <div className="btn-group w-100">
                            <button className="btn btn-outline-primary" onClick={() => openViewModal(service)}>
                              <FaEye className="me-1" /> View
                            </button>
                            <button className="btn btn-outline-secondary" onClick={() => openModal(service)}>
                              <FaEdit className="me-1" /> Edit
                            </button>
                            <button className="btn btn-outline-danger" onClick={() => handleDeleteService(service.id)}>
                              <FaTrash />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <AddServiceModal
        isOpen={isModalOpen}
        onClose={closeModal}
        onSave={handleSaveService}
        service={selectedService}
      />

      <ViewServiceModal
        isOpen={isViewModalOpen}
        onClose={closeViewModal}
        service={selectedService}
      />
    </div>
  );
};

export default ServicesPage;