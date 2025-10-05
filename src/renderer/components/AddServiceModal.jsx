import React, { useState, useEffect } from 'react';
import { FaTimes, FaPlus, FaTrash, FaImage, FaCalculator, FaTag, FaRupeeSign, FaList, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';

const AddServiceModal = ({ isOpen, onClose, onSave, service }) => {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [unit, setUnit] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [dynamicFields, setDynamicFields] = useState([]);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (service) {
        console.log('Editing service:', service.name, 'has image:', !!service.image);
        setName(service.name || '');
        setPrice(service.price || '');
        setUnit(service.unit || '');
        setCategory(service.category || '');
        setDescription(service.description || '');
        setImage(service.image || '');
        setImagePreview(service.image || '');
        setDynamicFields(service.dynamic_fields ? (typeof service.dynamic_fields === 'string' ? JSON.parse(service.dynamic_fields) : service.dynamic_fields) : []);
      } else {
        console.log('Creating new service - clearing all fields');
        setName('');
        setPrice('');
        setUnit('');
        setCategory('');
        setDescription('');
        setImage('');
        setImagePreview('');
        setDynamicFields([]);
        setErrors({});
        
        // Clear file input if it exists
        setTimeout(() => {
          const fileInput = document.getElementById('imageUpload');
          if (fileInput) {
            fileInput.value = '';
          }
        }, 100);
      }
    }
  }, [service, isOpen]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!name || !name.trim()) {
      newErrors.name = 'Service name is required';
    }
    if (!price || parseFloat(price) <= 0) {
      newErrors.price = 'Please enter a valid price greater than 0';
    }
    
    // Validate dynamic fields
    for (let i = 0; i < dynamicFields.length; i++) {
      const field = dynamicFields[i];
      if (!field.name || !field.name.trim()) {
        newErrors[`field_${i}_name`] = `Field name is required`;
      }
      if (field.type === 'dropdown' && (!field.options || field.options.length === 0 || field.options.every(opt => !opt || !opt.trim()))) {
        newErrors[`field_${i}_options`] = `At least one option is required for dropdown fields`;
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateForm()) {
      return;
    }
    
    const serviceData = {
      name: name.trim(),
      price: parseFloat(price),
      unit: unit.trim(),
      category: category.trim(),
      description: description.trim(),
      image: image, // Don't trim Base64 strings
      dynamic_fields: dynamicFields.length > 0 ? dynamicFields : [],
    };
    
    console.log('Saving service with image:', {
      name: serviceData.name,
      hasImage: !!serviceData.image,
      imageLength: serviceData.image ? serviceData.image.length : 0
    });
    
    if (service && service.id) {
      serviceData.id = service.id;
    }
    onSave(serviceData);
    onClose();
  };

  const addDynamicField = () => {
    setDynamicFields([...dynamicFields, { name: '', type: 'text', options: [], add_to_total: false }]);
  };

  const handleDynamicFieldChange = (index, field, value) => {
    const newFields = [...dynamicFields];
    newFields[index][field] = value;
    if (field === 'type' && value !== 'dropdown') {
      newFields[index].options = [];
    }
    if (field === 'type' && value !== 'number') {
      newFields[index].add_to_total = false;
    }
    setDynamicFields(newFields);
    
    // Clear related errors
    if (field === 'name' && errors[`field_${index}_name`]) {
      setErrors(prev => ({ ...prev, [`field_${index}_name`]: undefined }));
    }
  };

  const handleImageUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      console.log('File selected:', file.name, file.size, file.type);
      
      // Validate file type
      if (!file.type.startsWith('image/')) {
        setErrors(prev => ({ ...prev, image: 'Please select a valid image file' }));
        event.target.value = ''; // Clear the input
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrors(prev => ({ ...prev, image: 'Image size should be less than 5MB' }));
        event.target.value = ''; // Clear the input
        return;
      }

      setErrors(prev => ({ ...prev, image: undefined }));

      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const base64String = e.target.result;
          console.log('Image converted to base64, length:', base64String.length);
          setImage(base64String);
          setImagePreview(base64String);
        } catch (error) {
          console.error('Error processing image:', error);
          setErrors(prev => ({ ...prev, image: 'Error processing image. Please try again.' }));
        }
      };
      reader.onerror = (error) => {
        console.error('FileReader error:', error);
        setErrors(prev => ({ ...prev, image: 'Error reading file. Please try again.' }));
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImage('');
    setImagePreview('');
    setErrors(prev => ({ ...prev, image: undefined }));
    // Clear the file input
    const fileInput = document.getElementById('imageUpload');
    if (fileInput) {
      fileInput.value = '';
    }
    console.log('Image removed');
  };
  
  const handleOptionChange = (fieldIndex, optionIndex, value) => {
    const newFields = [...dynamicFields];
    newFields[fieldIndex].options[optionIndex] = value;
    setDynamicFields(newFields);
    
    // Clear options error if fixed
    if (errors[`field_${fieldIndex}_options`] && value.trim()) {
      setErrors(prev => ({ ...prev, [`field_${fieldIndex}_options`]: undefined }));
    }
  };

  const addOption = (fieldIndex) => {
    const newFields = [...dynamicFields];
    if (!newFields[fieldIndex].options) {
      newFields[fieldIndex].options = [];
    }
    newFields[fieldIndex].options.push('');
    setDynamicFields(newFields);
  };

  const removeOption = (fieldIndex, optionIndex) => {
    const newFields = [...dynamicFields];
    newFields[fieldIndex].options.splice(optionIndex, 1);
    setDynamicFields(newFields);
  };

  const removeDynamicField = (index) => {
    const newFields = [...dynamicFields];
    newFields.splice(index, 1);
    setDynamicFields(newFields);
    
    // Clear related errors
    const errorKeys = Object.keys(errors).filter(key => key.startsWith(`field_${index}_`));
    if (errorKeys.length > 0) {
      setErrors(prev => {
        const newErrors = { ...prev };
        errorKeys.forEach(key => delete newErrors[key]);
        return newErrors;
      });
    }
  };

  const getFieldTypeIcon = (type) => {
    switch (type) {
      case 'text': return '📝';
      case 'number': return '🔢';
      case 'boolean': return '☑️';
      case 'date': return '📅';
      case 'dropdown': return '📋';
      default: return '📄';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content shadow-lg">
          <div className="modal-header bg-gradient-primary text-white">
            <h5 className="modal-title d-flex align-items-center mb-0">
              <FaTag className="me-2" />
              {service ? 'Edit Service' : 'Add New Service'}
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          
          <div className="modal-body p-0">
            <div className="row g-0">
              {/* Left Panel - Basic Information */}
              <div className="col-md-5 border-end">
                <div className="p-4">
                  <h6 className="text-primary mb-4 d-flex align-items-center">
                    <FaTag className="me-2" />
                    Basic Information
                  </h6>
                  
                  {/* Service Name */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Service/Product Name *</label>
                    <input 
                      type="text" 
                      className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                      value={name} 
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter service name"
                    />
                    {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                  </div>
                  
                  {/* Price and Unit */}
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Price *</label>
                      <div className="input-group">
                        <span className="input-group-text"><FaRupeeSign /></span>
                        <input 
                          type="number" 
                          className={`form-control ${errors.price ? 'is-invalid' : ''}`}
                          value={price} 
                          onChange={(e) => setPrice(e.target.value)}
                          placeholder="0.00"
                          min="0"
                          step="0.01"
                        />
                        {errors.price && <div className="invalid-feedback">{errors.price}</div>}
                      </div>
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label fw-bold">Unit</label>
                      <input 
                        type="text" 
                        className="form-control"
                        value={unit} 
                        onChange={(e) => setUnit(e.target.value)}
                        placeholder="piece, month, hour"
                      />
                    </div>
                  </div>
                  
                  {/* Category */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Category</label>
                    <input 
                      type="text" 
                      className="form-control"
                      value={category} 
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="e.g., Digital Services, Products"
                    />
                  </div>
                  
                  {/* Description */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Description</label>
                    <textarea 
                      className="form-control" 
                      rows="3" 
                      value={description} 
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Describe your service..."
                    ></textarea>
                  </div>
                  
                  {/* Image Upload */}
                  <div className="mb-3">
                    <label className="form-label fw-bold">Product Image</label>
                    <div className="card border-dashed">
                      <div className="card-body text-center p-3">
                        {imagePreview ? (
                          <div className="position-relative">
                            <img 
                              src={imagePreview} 
                              alt="Preview" 
                              className="img-fluid rounded mb-2"
                              style={{ maxHeight: '120px', objectFit: 'cover' }}
                            />
                            <button 
                              type="button"
                              className="btn btn-sm btn-danger position-absolute top-0 end-0"
                              onClick={removeImage}
                            >
                              <FaTimes />
                            </button>
                          </div>
                        ) : (
                          <div className="text-muted mb-2">
                            <FaImage size={32} className="mb-2" />
                            <p className="mb-1">No image selected</p>
                          </div>
                        )}
                        <input 
                          id="imageUpload"
                          type="file" 
                          className="d-none"
                          accept="image/*"
                          onChange={handleImageUpload}
                        />
                        <button 
                          type="button"
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => document.getElementById('imageUpload').click()}
                        >
                          {imagePreview ? 'Change Image' : 'Upload Image'}
                        </button>
                        {errors.image && <div className="text-danger small mt-1">{errors.image}</div>}
                        <div className="text-muted small mt-1">Max: 5MB • JPG, PNG, GIF</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Right Panel - Dynamic Fields */}
              <div className="col-md-7">
                <div className="p-4">
                  <div className="d-flex justify-content-between align-items-center mb-4">
                    <h6 className="text-primary mb-0 d-flex align-items-center">
                      <FaList className="me-2" />
                      Dynamic Fields ({dynamicFields.length})
                    </h6>
                    <button 
                      className="btn btn-primary btn-sm" 
                      onClick={addDynamicField}
                    >
                      <FaPlus className="me-1" />
                      Add Field
                    </button>
                  </div>
                  
                  {dynamicFields.length === 0 ? (
                    <div className="text-center py-5 text-muted">
                      <FaList size={48} className="mb-3 opacity-50" />
                      <h6>No Dynamic Fields</h6>
                      <p className="mb-3">Add custom fields to make your service more flexible</p>
                      <button 
                        className="btn btn-outline-primary" 
                        onClick={addDynamicField}
                      >
                        <FaPlus className="me-1" />
                        Add Your First Field
                      </button>
                    </div>
                  ) : (
                    <div className="dynamic-fields-container" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                      {dynamicFields.map((field, index) => (
                        <div key={index} className="card mb-3 shadow-sm border-start border-4 border-primary">
                          <div className="card-header bg-light d-flex justify-content-between align-items-center py-2">
                            <div className="d-flex align-items-center">
                              <span className="me-2 fs-5">{getFieldTypeIcon(field.type)}</span>
                              <span className="fw-bold">Field #{index + 1}</span>
                              {field.add_to_total && (
                                <span className="badge bg-success ms-2">
                                  <FaCalculator className="me-1" />
                                  Affects Total
                                </span>
                              )}
                            </div>
                            <button 
                              className="btn btn-sm btn-outline-danger" 
                              onClick={() => removeDynamicField(index)}
                              title="Remove Field"
                            >
                              <FaTrash />
                            </button>
                          </div>
                          
                          <div className="card-body">
                            <div className="row">
                              <div className="col-md-6 mb-3">
                                <label className="form-label fw-bold">Field Name *</label>
                                <input
                                  type="text"
                                  className={`form-control ${errors[`field_${index}_name`] ? 'is-invalid' : ''}`}
                                  value={field.name}
                                  onChange={(e) => handleDynamicFieldChange(index, 'name', e.target.value)}
                                  placeholder="e.g., Size, Quantity, Color"
                                />
                                {errors[`field_${index}_name`] && (
                                  <div className="invalid-feedback">{errors[`field_${index}_name`]}</div>
                                )}
                              </div>
                              
                              <div className="col-md-6 mb-3">
                                <label className="form-label fw-bold">Field Type</label>
                                <select
                                  className="form-select"
                                  value={field.type}
                                  onChange={(e) => handleDynamicFieldChange(index, 'type', e.target.value)}
                                >
                                  <option value="text">📝 Text</option>
                                  <option value="number">🔢 Number</option>
                                  <option value="boolean">☑️ Checkbox (Yes/No)</option>
                                  <option value="date">📅 Date</option>
                                  <option value="dropdown">📋 Dropdown</option>
                                </select>
                              </div>
                            </div>
                            
                            {field.type === 'number' && (
                              <div className="mb-3">
                                <div className="form-check">
                                  <input
                                    className="form-check-input"
                                    type="checkbox"
                                    checked={field.add_to_total || false}
                                    onChange={(e) => handleDynamicFieldChange(index, 'add_to_total', e.target.checked)}
                                    id={`addToTotal-${index}`}
                                  />
                                  <label className="form-check-label fw-bold" htmlFor={`addToTotal-${index}`}>
                                    <FaCalculator className="me-1 text-success" />
                                    Add this field's value to the total price
                                  </label>
                                </div>
                              </div>
                            )}
                            
                            {field.type === 'dropdown' && (
                              <div className="mb-3">
                                <label className="form-label fw-bold">Dropdown Options *</label>
                                {errors[`field_${index}_options`] && (
                                  <div className="text-danger small mb-2">{errors[`field_${index}_options`]}</div>
                                )}
                                {field.options && field.options.map((option, optIndex) => (
                                  <div key={optIndex} className="input-group mb-2">
                                    <input
                                      type="text"
                                      className="form-control"
                                      value={option}
                                      onChange={(e) => handleOptionChange(index, optIndex, e.target.value)}
                                      placeholder={`Option ${optIndex + 1}`}
                                    />
                                    <button 
                                      className="btn btn-outline-danger" 
                                      onClick={() => removeOption(index, optIndex)}
                                      title="Remove Option"
                                    >
                                      <FaTimes />
                                    </button>
                                  </div>
                                ))}
                                <button 
                                  className="btn btn-sm btn-outline-primary" 
                                  onClick={() => addOption(index)}
                                >
                                  <FaPlus className="me-1" />
                                  Add Option
                                </button>
                              </div>
                            )}
                            
                            <div className="text-muted small">
                              <FaCheckCircle className="me-1 text-success" />
                              This field will be available when creating invoices for this service
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="modal-footer bg-light">
            <div className="d-flex justify-content-between align-items-center w-100">
              <div className="text-muted small">
                {dynamicFields.length > 0 && (
                  <span>
                    <FaCalculator className="me-1" />
                    {dynamicFields.filter(f => f.add_to_total).length} field{dynamicFields.filter(f => f.add_to_total).length !== 1 ? 's' : ''} affect total price
                  </span>
                )}
              </div>
              <div>
                <button type="button" className="btn btn-secondary me-2" onClick={onClose}>
                  Cancel
                </button>
                <button type="button" className="btn btn-primary" onClick={handleSave}>
                  <FaCheckCircle className="me-1" />
                  {service ? 'Update Service' : 'Create Service'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddServiceModal;
