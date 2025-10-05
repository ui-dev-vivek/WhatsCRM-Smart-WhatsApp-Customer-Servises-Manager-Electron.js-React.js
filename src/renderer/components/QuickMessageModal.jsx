import React, { useState, useEffect } from 'react';
import { FaBolt, FaTimes, FaSearch, FaPaperPlane, FaImage } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { customerService } from '../services/database';

const QuickMessageModal = ({ isOpen, onClose }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [message, setMessage] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadCustomers();
    }
  }, [isOpen]);

  useEffect(() => {
    if (phoneNumber.length > 0) {
      const filtered = customers.filter(customer =>
        customer.phone.includes(phoneNumber) ||
        customer.name.toLowerCase().includes(phoneNumber.toLowerCase())
      );
      setFilteredCustomers(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setShowSuggestions(false);
    }
  }, [phoneNumber, customers]);

  const loadCustomers = async () => {
    try {
      const customersData = await customerService.getAll();
      setCustomers(customersData);
    } catch (error) {
      console.error('Error loading customers:', error);
    }
  };

  const handleCustomerSelect = (customer) => {
    setPhoneNumber(customer.phone);
    setShowSuggestions(false);
  };

  const handleImageSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedImage(file);
    }
  };

  const removeImage = () => {
    setSelectedImage(null);
  };

  const handleSend = async () => {
    if (!phoneNumber.trim()) {
      toast.error('Please enter a phone number');
      return;
    }

    if (!message.trim() && !selectedImage) {
      toast.error('Please enter a message or select an image');
      return;
    }

    setSending(true);
    try {
      let attachments = [];
      
      if (selectedImage) {
        // Convert file to data URL
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(selectedImage);
        });
        attachments = [{ data: dataUrl }];
      }

      const result = await window.electron.ipcRenderer.invoke('send-whatsapp-message', {
        number: phoneNumber,
        message: message.trim(),
        attachments: attachments
      });

      if (result.success) {
        toast.success('Message sent successfully!');
        // Reset form
        setPhoneNumber('');
        setMessage('');
        setSelectedImage(null);
        onClose();
      } else {
        toast.error(result.error || 'Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
      <div className="modal-dialog modal-lg">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              <FaBolt className="me-2 text-warning" />
              Quick Message
            </h5>
            <button type="button" className="btn-close" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            <div className="mb-3">
              <label className="form-label">Phone Number</label>
              <div className="position-relative">
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter phone number or search customer..."
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  onFocus={() => phoneNumber && setShowSuggestions(true)}
                />
                {showSuggestions && (
                  <div className="position-absolute w-100 bg-white border rounded shadow-sm" style={{ zIndex: 1000, maxHeight: '200px', overflowY: 'auto' }}>
                    {filteredCustomers.map(customer => (
                      <div
                        key={customer.id}
                        className="p-2 border-bottom cursor-pointer hover-bg-light"
                        onClick={() => handleCustomerSelect(customer)}
                        style={{ cursor: 'pointer' }}
                      >
                        <div className="fw-bold">{customer.name}</div>
                        <small className="text-muted">{customer.phone}</small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label">Message</label>
              <textarea
                className="form-control"
                rows="4"
                placeholder="Type your message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              ></textarea>
            </div>

            <div className="mb-3">
              <label className="form-label">Image (Optional)</label>
              <div className="d-flex align-items-center gap-2">
                <input
                  type="file"
                  className="form-control"
                  accept="image/*"
                  onChange={handleImageSelect}
                  style={{ display: 'none' }}
                  id="imageInput"
                />
                <label htmlFor="imageInput" className="btn btn-outline-secondary">
                  <FaImage className="me-2" />
                  Select Image
                </label>
                {selectedImage && (
                  <div className="d-flex align-items-center gap-2">
                    <span className="text-muted small">{selectedImage.name}</span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={removeImage}
                    >
                      <FaTimes />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-success"
              onClick={handleSend}
              disabled={sending}
            >
              {sending ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                  Sending...
                </>
              ) : (
                <>
                  <FaPaperPlane className="me-2" />
                  Send Message
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickMessageModal;