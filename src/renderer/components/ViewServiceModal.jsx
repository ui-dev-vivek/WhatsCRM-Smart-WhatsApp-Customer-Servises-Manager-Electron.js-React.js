import React from 'react';
import { FaTimes, FaImage, FaCalculator, FaTag, FaRupeeSign, FaInfoCircle, FaCheckCircle, FaList, FaEdit } from 'react-icons/fa';

const ViewServiceModal = ({ isOpen, onClose, service, onEdit }) => {
  if (!isOpen || !service) return null;

  const dynamicFields = service.dynamic_fields
    ? (typeof service.dynamic_fields === 'string'
      ? JSON.parse(service.dynamic_fields)
      : service.dynamic_fields)
    : [];

  const getFieldTypeIcon = (type) => {
    switch (type) {
      case 'number': return '🔢';
      case 'text': return '📝';
      case 'boolean': return '☑️';
      case 'date': return '📅';
      case 'dropdown': return '📋';
      default: return '📄';
    }
  };

  const getFieldTypeName = (type) => {
    switch (type) {
      case 'number': return 'Number';
      case 'text': return 'Text';
      case 'boolean': return 'Checkbox';
      case 'date': return 'Date';
      case 'dropdown': return 'Dropdown';
      default: return 'Unknown';
    }
  };

  const priceFields = dynamicFields.filter(f => f.add_to_total);

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content shadow-lg">
          {/* Header */}
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title d-flex align-items-center mb-0">
              <FaTag className="me-2" />
              {service.name}
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>

          <div className="modal-body">
            {/* Service Image - Centered */}
            <div className="text-center mb-4">
              <div className="position-relative d-inline-block">
                {service.image ? (
                  <img
                    src={service.image}
                    alt={service.name}
                    className="rounded-circle border"
                    style={{ width: '120px', height: '120px', objectFit: 'cover' }}
                  />
                ) : (
                  <div className="bg-light rounded-circle d-flex align-items-center justify-content-center border" style={{ width: '120px', height: '120px' }}>
                    <FaImage size={40} className="text-muted" />
                  </div>
                )}
                <div className="position-absolute bottom-0 end-0 bg-success rounded-circle p-1">
                  <FaCheckCircle className="text-white" size={12} />
                </div>
              </div>
              <div className="mt-2">
                <span className="badge bg-primary">Active Service</span>
              </div>
            </div>

            {/* Service Details - Left and Right */}
            <div className="row g-3 mb-4">
              {/* Left Side Details */}
              <div className="col-md-6">
                <div className="border rounded p-3">
                  <div className="d-flex align-items-center mb-2">
                    <FaTag className="text-primary me-2" size={16} />
                    <h6 className="mb-0 fw-bold">Service ID</h6>
                  </div>
                  <p className="mb-0 fs-5 fw-bold font-monospace">#{service.id}</p>
                </div>
              </div>

              {/* Right Side Details */}
              <div className="col-md-6">
                <div className="border rounded p-3">
                  <div className="d-flex align-items-center mb-2">
                    <FaRupeeSign className="text-success me-2" size={16} />
                    <h6 className="mb-0 fw-bold">Base Price</h6>
                  </div>
                  <p className="mb-0 fs-4 fw-bold text-success">
                    ₹{service.price}
                    {service.unit && <span className="text-muted fs-6 ms-1">/ {service.unit}</span>}
                  </p>
                </div>
              </div>

              {/* Category if exists */}
              {service.category && (
                <div className="col-md-6">
                  <div className="border rounded p-3">
                    <div className="d-flex align-items-center mb-2">
                      <FaInfoCircle className="text-info me-2" size={16} />
                      <h6 className="mb-0 fw-bold">Category</h6>
                    </div>
                    <span className="badge bg-info">{service.category}</span>
                  </div>
                </div>
              )}

              {/* Dynamic Fields Count */}
              <div className="col-md-6">
                <div className="border rounded p-3">
                  <div className="d-flex align-items-center mb-2">
                    <FaList className="text-warning me-2" size={16} />
                    <h6 className="mb-0 fw-bold">Dynamic Fields</h6>
                  </div>
                  <p className="mb-0 fs-5 fw-bold">
                    {dynamicFields.length}
                    {priceFields.length > 0 && (
                      <span className="badge bg-success ms-2 small">
                        {priceFields.length} pricing
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Description at Bottom */}
            {service.description && (
              <div className="border rounded p-3 mb-4">
                <div className="d-flex align-items-center mb-2">
                  <FaInfoCircle className="text-secondary me-2" size={16} />
                  <h6 className="mb-0 fw-bold">Description</h6>
                </div>
                <p className="mb-0 text-muted">{service.description}</p>
              </div>
            )}

            {/* Dynamic Fields */}
            {dynamicFields.length > 0 && (
              <div className="mb-4">
                <h6 className="d-flex align-items-center mb-3">
                  <FaList className="me-2 text-primary" />
                  Dynamic Fields ({dynamicFields.length})
                  {priceFields.length > 0 && (
                    <span className="badge bg-success ms-2">
                      <FaCalculator className="me-1" />
                      {priceFields.length} affect price
                    </span>
                  )}
                </h6>

                <div className="table-responsive">
                  <table className="table table-striped table-hover">
                    <thead className="table-dark">
                      <tr>
                        <th scope="col" className="text-center" style={{ width: '50px' }}>#</th>
                        <th scope="col">Field Name</th>
                        <th scope="col" className="text-center" style={{ width: '120px' }}>Type</th>
                        <th scope="col" className="text-center" style={{ width: '100px' }}>Price</th>
                        <th scope="col">Options/Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dynamicFields.map((field, index) => (
                        <tr key={index}>
                          <td className="text-center fw-bold">{index + 1}</td>
                          <td>
                            <div className="d-flex align-items-center">
                              <span className="me-2 fs-5">{getFieldTypeIcon(field.type)}</span>
                              <strong>{field.name}</strong>
                            </div>
                          </td>
                          <td className="text-center">
                            <span className="badge bg-primary">{getFieldTypeName(field.type)}</span>
                          </td>
                          <td className="text-center">
                            {field.add_to_total ? (
                              <span className="badge bg-success">
                                <FaCalculator className="me-1" />
                                Yes
                              </span>
                            ) : (
                              <span className="badge bg-secondary">No</span>
                            )}
                          </td>
                          <td>
                            {field.type === 'dropdown' && field.options && field.options.length > 0 ? (
                              <div>
                                <small className="text-muted d-block mb-1">
                                  {field.options.length} options:
                                </small>
                                <div className="d-flex flex-wrap gap-1">
                                  {field.options.map((option, optIndex) => (
                                    <span key={optIndex} className="badge bg-light text-dark">
                                      {option}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ) : field.type === 'number' && field.add_to_total ? (
                              <small className="text-success fw-bold">
                                <FaCalculator className="me-1" />
                                Adds to total price
                              </small>
                            ) : (
                              <small className="text-muted">—</small>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Usage Information */}
            <div className="alert alert-light border">
              <h6 className="alert-heading mb-2">
                <FaInfoCircle className="me-2" />
                How to use this service
              </h6>
              <ul className="mb-0 small">
                <li>Select this service when creating invoices</li>
                <li>Base price: ₹{service.price}{service.unit ? ` / ${service.unit}` : ''}</li>
                {dynamicFields.length > 0 && (
                  <li>Fill in the {dynamicFields.length} dynamic field{dynamicFields.length !== 1 ? 's' : ''} for customization</li>
                )}
                {priceFields.length > 0 && (
                  <li>{priceFields.length} field{priceFields.length !== 1 ? 's' : ''} will be added to the total price</li>
                )}
                <li>The final amount will be calculated automatically</li>
              </ul>
            </div>
          </div>

          <div className="modal-footer border-0 bg-light">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
            {onEdit && (
              <button type="button" className="btn btn-primary" onClick={onEdit}>
                <FaEdit className="me-1" />
                Edit Service
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewServiceModal;