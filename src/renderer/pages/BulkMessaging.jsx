import React, { useState, useEffect } from 'react';
import { FaUsers, FaFileAlt, FaClock, FaPlay, FaPause, FaStop, FaPaperclip, FaSearch, FaRocket } from 'react-icons/fa';
import { toast } from 'react-toastify';

const BulkMessaging = () => {
  const [customers, setCustomers] = useState([]);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [delayMin, setDelayMin] = useState(3);
  const [delayMax, setDelayMax] = useState(7);
  const [attachments, setAttachments] = useState([]);
  const [isSending, setIsSending] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [settings, setSettings] = useState({});

  // Load initial data including settings from database
  useEffect(() => {
    loadInitialData();

    // Listen for bulk messaging status updates
    const handleBulkStatus = (event, data) => {
      if (data.number === 'FINAL' || data.status === 'completed') {
        setIsSending(false);
        setProgress({});
      } else if (data.number !== 'BATCH_START' && data.number !== 'RATE_LIMIT') {
        setProgress(prev => ({
          ...prev,
          [data.number]: { 
            status: data.status, 
            message: data.message,
            timestamp: Date.now()
          }
        }));
      }
    };

    const handleBulkComplete = () => {
      setIsSending(false);
      toast.success('Bulk messaging completed!');
    };

    // Add event listeners
    window.electron?.ipcRenderer?.on('bulk-message-status', handleBulkStatus);
    window.electron?.ipcRenderer?.on('bulk-messaging-complete', handleBulkComplete);

    // Cleanup
    return () => {
      window.electron?.ipcRenderer?.removeListener('bulk-message-status', handleBulkStatus);
      window.electron?.ipcRenderer?.removeListener('bulk-messaging-complete', handleBulkComplete);
    };
  }, []);

  const loadInitialData = async () => {
    try {
      const [customersData, templatesData, settingsData] = await Promise.all([
        window.electron?.ipcRenderer?.invoke('db-get-customers').catch(() => []),
        window.electron?.ipcRenderer?.invoke('db-get-templates').catch(() => []),
        window.electron?.ipcRenderer?.invoke('get-settings').catch(() => ({}))
      ]);

      setCustomers(Array.isArray(customersData) ? customersData : []);
      setTemplates(Array.isArray(templatesData) ? templatesData : []);
      setSettings(settingsData || {});

      // Update delay settings from database
      if (settingsData) {
        const minDelay = parseInt(settingsData.min_delay) || 3;
        const maxDelay = parseInt(settingsData.max_delay) || 7;
        setDelayMin(minDelay);
        setDelayMax(maxDelay);
        console.log(`Loaded delay settings from database: ${minDelay}-${maxDelay} seconds`);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data. Please refresh the page.');
    }
  };

  const filteredCustomers = customers.filter(customer => {
    const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customer.phone.includes(searchTerm);

    if (filterBy === 'all') return matchesSearch;
    return matchesSearch && customer.label === filterBy;
  });

  const handleCustomerSelect = (customerId) => {
    setSelectedCustomers(prev =>
      prev.includes(customerId)
        ? prev.filter(id => id !== customerId)
        : [...prev, customerId]
    );
  };

  const handleSelectAll = () => {
    if (selectedCustomers.length === filteredCustomers.length) {
      setSelectedCustomers([]);
    } else {
      setSelectedCustomers(filteredCustomers.map(c => c.id));
    }
  };

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    setAttachments(prev => [...prev, ...files]);
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const startBulkMessaging = async () => {
    if (selectedCustomers.length === 0) {
      toast.error('Please select at least one customer');
      return;
    }

    if (!selectedTemplate && !customMessage.trim()) {
      toast.error('Please select a template or enter a custom message');
      return;
    }

    setIsSending(true);
    setProgress({});

    try {
      // Get selected customer details
      const selectedCustomerDetails = customers.filter(c => selectedCustomers.includes(c.id));
      const phoneNumbers = selectedCustomerDetails.map(c => c.phone);

      // Prepare message
      let messageText = customMessage;
      if (selectedTemplate) {
        const template = templates.find(t => t.id.toString() === selectedTemplate);
        messageText = template?.content || customMessage;
      }

      // Send via enhanced bulk messaging system with anti-ban settings
      await window.electron?.ipcRenderer?.invoke('send-bulk-messages', {
        numbers: phoneNumbers,
        message: messageText,
        attachments: attachments,
        sourceType: 'bulk-messaging-page',
        settings: {
          message_delay_min: delayMin,
          message_delay_max: delayMax,
          typing_simulation: settings?.typing_simulation !== 'false',
          random_delay_variation: settings?.random_delay_variation !== 'false'
        }
      });

      toast.success('Bulk messaging started successfully!');
    } catch (error) {
      console.error('Error starting bulk messaging:', error);
      toast.error('Failed to start bulk messaging: ' + error.message);
      setIsSending(false);
    }
  };

  const pauseMessaging = () => {
    setIsPaused(true);
    window.electron?.ipcRenderer?.send('pause-bulk-messaging');
    toast.info('Bulk messaging paused');
  };

  const resumeMessaging = () => {
    setIsPaused(false);
    window.electron?.ipcRenderer?.send('resume-bulk-messaging');
    toast.info('Bulk messaging resumed');
  };

  const stopMessaging = () => {
    setIsSending(false);
    setIsPaused(false);
    setProgress({});
    window.electron?.ipcRenderer?.send('stop-bulk-messaging');
    toast.warning('Bulk messaging stopped');
  };

  const getProgressStats = () => {
    const total = selectedCustomers.length;
    const sent = Object.values(progress).filter(p => p.status === 'sent').length;
    const sending = Object.values(progress).filter(p => p.status === 'sending').length;
    return { total, sent, sending, remaining: total - sent - sending };
  };

  const stats = getProgressStats();

  return (
    <div className="bulk-messaging-container">
      <div className="row">
        {/* Customer Selection */}
        <div className="col-md-4">
          <div className="card">
            <div className="card-header">
              <h5><FaUsers className="me-2" />Select Customers</h5>
            </div>
            <div className="card-body">
              {/* Search and Filter */}
              <div className="mb-3">
                <div className="input-group">
                  <span className="input-group-text"><FaSearch /></span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search customers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <div className="mb-3">
                <select
                  className="form-select"
                  value={filterBy}
                  onChange={(e) => setFilterBy(e.target.value)}
                >
                  <option value="all">All Customers</option>
                  <option value="VIP">VIP Customers</option>
                  <option value="Regular">Regular Customers</option>
                </select>
              </div>

              {/* Select All */}
              <div className="mb-3">
                <div className="form-check">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    checked={selectedCustomers.length === filteredCustomers.length && filteredCustomers.length > 0}
                    onChange={handleSelectAll}
                  />
                  <label className="form-check-label">
                    Select All ({filteredCustomers.length} customers)
                  </label>
                </div>
              </div>

              {/* Customer List */}
              <div className="customer-list" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                {filteredCustomers.map(customer => (
                  <div key={customer.id} className="customer-item">
                    <div className="form-check">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={selectedCustomers.includes(customer.id)}
                        onChange={() => handleCustomerSelect(customer.id)}
                      />
                      <label className="form-check-label">
                        <div>
                          <strong>{customer.name}</strong>
                          <br />
                          <small className="text-muted">{customer.phone}</small>
                          <br />
                          <span className={`badge bg-${customer.label === 'VIP' ? 'success' : 'secondary'}`}>
                            {customer.label}
                          </span>
                        </div>
                      </label>
                    </div>
                    {progress[customer.id] && (
                      <div className={`progress-status ${progress[customer.id].status}`}>
                        {progress[customer.id].message}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Message Configuration */}
        <div className="col-md-8">
          <div className="card mb-3">
            <div className="card-header">
              <h5><FaFileAlt className="me-2" />Message Configuration</h5>
            </div>
            <div className="card-body">
              {/* Template Selection */}
              <div className="mb-3">
                <label className="form-label">Message Template</label>
                <select
                  className="form-select"
                  value={selectedTemplate}
                  onChange={(e) => setSelectedTemplate(e.target.value)}
                >
                  <option value="">Select a template...</option>
                  {templates.map(template => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom Message */}
              <div className="mb-3">
                <label className="form-label">Custom Message (optional)</label>
                <textarea
                  className="form-control"
                  rows="4"
                  placeholder="Enter custom message or use template above..."
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                />
              </div>

              {/* Preview */}
              {selectedTemplate && (
                <div className="mb-3">
                  <label className="form-label">Preview</label>
                  <div className="alert alert-info">
                    {templates.find(t => t.id.toString() === selectedTemplate)?.content}
                  </div>
                </div>
              )}

              {/* Attachments */}
              <div className="mb-3">
                <label className="form-label"><FaPaperclip className="me-2" />Attachments</label>
                <input
                  type="file"
                  className="form-control"
                  multiple
                  accept="image/*,application/*,text/*"
                  onChange={handleFileUpload}
                />
                {attachments.length > 0 && (
                  <div className="mt-2">
                    {attachments.map((file, index) => (
                      <div key={index} className="d-flex justify-content-between align-items-center bg-light p-2 rounded mb-1">
                        <span>{file.name}</span>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => removeAttachment(index)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Delay Configuration */}
              <div className="mb-3">
                <div className="card border-0" style={{ backgroundColor: '#FFF8E1' }}>
                  <div className="card-body py-3">
                    <h6 className="card-title mb-3 d-flex align-items-center" style={{ color: '#FF8F00' }}>
                      <FaClock className="me-2" />
                      Message Delay Settings
                    </h6>
                    <div className="row g-3">
                      <div className="col-6">
                        <label className="form-label small fw-semibold text-muted">Min Delay</label>
                        <div className="input-group input-group-sm">
                          <input
                            type="number"
                            className="form-control text-center fw-semibold"
                            min="1"
                            max="30"
                            value={delayMin}
                            onChange={(e) => {
                              const newMin = parseInt(e.target.value) || 1;
                              if (newMin >= 1 && newMin <= 30) {
                                setDelayMin(newMin);
                                if (newMin > delayMax) {
                                  setDelayMax(newMin);
                                }
                              }
                            }}
                            style={{ borderColor: '#FF8F00' }}
                          />
                          <span className="input-group-text" style={{ backgroundColor: '#FF8F00', color: 'white', fontSize: '0.8em' }}>
                            sec
                          </span>
                        </div>
                      </div>
                      <div className="col-6">
                        <label className="form-label small fw-semibold text-muted">Max Delay</label>
                        <div className="input-group input-group-sm">
                          <input
                            type="number"
                            className="form-control text-center fw-semibold"
                            min="1"
                            max="30"
                            value={delayMax}
                            onChange={(e) => {
                              const newMax = parseInt(e.target.value) || 1;
                              if (newMax >= 1 && newMax <= 30) {
                                setDelayMax(newMax);
                                if (newMax < delayMin) {
                                  setDelayMin(newMax);
                                }
                              }
                            }}
                            style={{ borderColor: '#FF8F00' }}
                          />
                          <span className="input-group-text" style={{ backgroundColor: '#FF8F00', color: 'white', fontSize: '0.8em' }}>
                            sec
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 p-2 rounded" style={{ backgroundColor: '#FFF3E0' }}>
                      <small className="text-muted">
                        <strong>Range:</strong> {delayMin}-{delayMax} seconds per message
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Progress and Controls */}
          <div className="card">
            <div className="card-header">
              <h5>Progress & Controls</h5>
            </div>
            <div className="card-body">
              {/* Stats */}
              <div className="row mb-3">
                <div className="col-3">
                  <div className="text-center">
                    <div className="h4 text-primary">{stats.total}</div>
                    <small className="text-muted">Total</small>
                  </div>
                </div>
                <div className="col-3">
                  <div className="text-center">
                    <div className="h4 text-success">{stats.sent}</div>
                    <small className="text-muted">Sent</small>
                  </div>
                </div>
                <div className="col-3">
                  <div className="text-center">
                    <div className="h4 text-warning">{stats.sending}</div>
                    <small className="text-muted">Sending</small>
                  </div>
                </div>
                <div className="col-3">
                  <div className="text-center">
                    <div className="h4 text-secondary">{stats.remaining}</div>
                    <small className="text-muted">Remaining</small>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="d-flex gap-2">
                {!isSending ? (
                  <button
                    className="btn btn-success"
                    onClick={startBulkMessaging}
                    disabled={selectedCustomers.length === 0}
                  >
                    <FaPlay className="me-2" />Start Sending
                  </button>
                ) : (
                  <>
                    {isPaused ? (
                      <button className="btn btn-info" onClick={resumeMessaging}>
                        <FaPlay className="me-2" />Resume
                      </button>
                    ) : (
                      <button className="btn btn-warning" onClick={pauseMessaging}>
                        <FaPause className="me-2" />Pause
                      </button>
                    )}
                    <button className="btn btn-danger" onClick={stopMessaging}>
                      <FaStop className="me-2" />Stop
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BulkMessaging;