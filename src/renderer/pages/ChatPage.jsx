import React, { useState, useEffect } from 'react';
import { FaComments, FaUser, FaSearch } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { customerService } from '../services/database';

const ChatPage = () => {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const customersData = await customerService.getAll();
      setCustomers(customersData);
    } catch (error) {
      console.error('Error loading customers:', error);
      toast.error('Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    customer.phone.includes(searchQuery)
  );

  return (
    <div className="container-fluid py-4">
      <div className="row">
        <div className="col-md-4">
          <div className="card">
            <div className="card-header">
              <h5 className="mb-0">
                <FaComments className="me-2" />
                Customers
              </h5>
            </div>
            <div className="card-body p-0">
              <div className="p-3 border-bottom">
                <div className="input-group">
                  <span className="input-group-text">
                    <FaSearch />
                  </span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search customers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              <div className="list-group list-group-flush" style={{ maxHeight: '600px', overflowY: 'auto' }}>
                {loading ? (
                  <div className="text-center py-4">
                    <div className="spinner-border spinner-border-sm" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                ) : filteredCustomers.length === 0 ? (
                  <div className="text-center py-4 text-muted">
                    No customers found
                  </div>
                ) : (
                  filteredCustomers.map(customer => (
                    <button
                      key={customer.id}
                      className={`list-group-item list-group-item-action d-flex align-items-center ${
                        selectedCustomer?.id === customer.id ? 'active' : ''
                      }`}
                      onClick={() => setSelectedCustomer(customer)}
                    >
                      <FaUser className="me-3" />
                      <div className="flex-grow-1">
                        <div className="fw-bold">{customer.name}</div>
                        <small className="text-muted">{customer.phone}</small>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-8">
          <div className="card h-100">
            <div className="card-header">
              <h5 className="mb-0">
                {selectedCustomer ? `${selectedCustomer.name} (${selectedCustomer.phone})` : 'Select a customer to start chatting'}
              </h5>
            </div>
            <div className="card-body d-flex flex-column">
              {selectedCustomer ? (
                <div className="flex-grow-1 d-flex align-items-center justify-content-center">
                  <div className="text-center text-muted">
                    <FaComments size={48} className="mb-3" />
                    <h6>Chat functionality coming soon</h6>
                    <p>Individual chat with {selectedCustomer.name} will be implemented here.</p>
                  </div>
                </div>
              ) : (
                <div className="flex-grow-1 d-flex align-items-center justify-content-center">
                  <div className="text-center text-muted">
                    <FaComments size={48} className="mb-3" />
                    <h6>Select a customer</h6>
                    <p>Choose a customer from the list to start a conversation.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;