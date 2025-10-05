
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  FaUsers, FaFileAlt, FaClock, FaPlay, FaPause, FaStop, FaPaperclip,
  FaSearch, FaCheckCircle, FaTimesCircle, FaSpinner, FaPlus, FaMinus,
  FaCopy, FaTrash, FaImage, FaTag, FaUsersCog, FaKeyboard, FaListUl,
  FaExclamationTriangle, FaInfoCircle, FaRocket, FaCog, FaEye
} from 'react-icons/fa';
import { toast } from 'react-toastify';

const BulkMessagingPage = () => {
  // Core state
  const [customers, setCustomers] = useState([]);
  const [labels, setLabels] = useState([]);
  const [groups, setGroups] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [settings, setSettings] = useState({});

  // Selection state
  const [selectedNumbers, setSelectedNumbers] = useState(new Set());
  const [manualNumbers, setManualNumbers] = useState('');
  const [numberSource, setNumberSource] = useState('customers'); // 'customers', 'manual', 'labels', 'groups'

  // Message state
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [customMessage, setCustomMessage] = useState('');
  const [attachments, setAttachments] = useState([]);

  // Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLabels, setSelectedLabels] = useState(new Set());
  const [selectedGroups, setSelectedGroups] = useState(new Set());

  // Messaging state
  const [isSending, setIsSending] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [messageStatuses, setMessageStatuses] = useState(new Map());
  const [currentSendingIndex, setCurrentSendingIndex] = useState(-1);
  const [totalToSend, setTotalToSend] = useState(0);
  const [delayMin, setDelayMin] = useState(3);
  const [delayMax, setDelayMax] = useState(7);

  // UI state
  const [loading, setLoading] = useState(true);
  const isMountedRef = useRef(true);

  // Campaign completion state
  const [lastCampaignSummary, setLastCampaignSummary] = useState(null);

  // Load initial data & last campaign summary
  useEffect(() => {
    loadInitialData();
    const savedSummary = localStorage.getItem('lastCampaignSummary');
    if (savedSummary) {
      setLastCampaignSummary(JSON.parse(savedSummary));
    }
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Save summary to local storage
  useEffect(() => {
    if (lastCampaignSummary) {
      localStorage.setItem('lastCampaignSummary', JSON.stringify(lastCampaignSummary));
    }
  }, [lastCampaignSummary]);

  // Update delay settings when database settings change
  useEffect(() => {
    if (settings && typeof settings === 'object') {
      const minDelay = parseInt(settings.min_delay) || 3;
      const maxDelay = parseInt(settings.max_delay) || 7;
      
      setDelayMin(minDelay);
      setDelayMax(maxDelay);
      
      console.log(`Updated delay settings from database: ${minDelay}-${maxDelay} seconds`);
    }
  }, [settings]);

  // Helper function to update delay settings in database
  const updateDelaySettingInDB = async (key, value) => {
    try {
      await window.electron?.ipcRenderer?.invoke('update-setting', { key, value: value.toString() });
      console.log(`Updated ${key} in database: ${value}`);
    } catch (error) {
      console.error(`Error updating ${key} in database:`, error);
    }
  };

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [customersData, labelsData, groupsData, templatesData, settingsData] = await Promise.all([
        window.electron?.ipcRenderer?.invoke('db-get-customers').catch(() => []),
        window.electron?.ipcRenderer?.invoke('db-get-labels').catch(() => []),
        window.electron?.ipcRenderer?.invoke('db-get-groups').catch(() => []),
        window.electron?.ipcRenderer?.invoke('db-get-templates').catch(() => []),
        window.electron?.ipcRenderer?.invoke('get-settings').catch(() => ({}))
      ]);

      if (!isMountedRef.current) return;

      setCustomers(Array.isArray(customersData) ? customersData : []);
      setLabels(Array.isArray(labelsData) ? labelsData : []);
      setGroups(Array.isArray(groupsData) ? groupsData : []);
      setTemplates(Array.isArray(templatesData) ? templatesData : []);
      setSettings(settingsData || {});
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data. Please refresh the page.');
      // Set empty arrays/objects as fallback
      if (isMountedRef.current) {
        setCustomers([]);
        setLabels([]);
        setGroups([]);
        setTemplates([]);
        setSettings({});
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  };

  // Get filtered customers based on search and filters
  const getFilteredCustomers = useCallback(() => {
    if (!customers || !Array.isArray(customers)) return [];

    return customers.filter(customer => {
      if (!customer) return false;

      const matchesSearch = !searchTerm ||
        (customer.name && customer.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (customer.phone && customer.phone.includes(searchTerm)) ||
        (customer.email && customer.email.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesLabels = selectedLabels.size === 0 || selectedLabels.has(customer.label_id);
      const matchesGroups = selectedGroups.size === 0 || selectedGroups.has(customer.group_id);

      return matchesSearch && matchesLabels && matchesGroups;
    });
  }, [customers, searchTerm, selectedLabels, selectedGroups]);

  // Get all selected numbers
  const getAllSelectedNumbers = useCallback(() => {
    const numbers = new Set();

    // Add numbers from customers
    if (numberSource === 'customers') {
      selectedNumbers.forEach(customerId => {
        const customer = customers.find(c => c.id === customerId);
        if (customer) {
          numbers.add(customer.phone);
        }
      });
    }

    // Add numbers from labels
    if (numberSource === 'labels') {
      selectedLabels.forEach(labelId => {
        customers.filter(c => c.label_id === labelId).forEach(customer => {
          numbers.add(customer.phone);
        });
      });
    }

    // Add numbers from groups
    if (numberSource === 'groups') {
      selectedGroups.forEach(groupId => {
        customers.filter(c => c.group_id === groupId).forEach(customer => {
          numbers.add(customer.phone);
        });
      });
    }

    // Add manual numbers
    if (numberSource === 'manual' && manualNumbers.trim()) {
      manualNumbers.split('\n').forEach(line => {
        const number = line.trim();
        if (number) {
          // Ensure number starts with 91
          const cleanNumber = number.startsWith('91') ? number : `91${number}`;
          numbers.add(cleanNumber);
        }
      });
    }

    return Array.from(numbers);
  }, [numberSource, selectedNumbers, customers, selectedLabels, selectedGroups, manualNumbers]);

  // Handle customer selection
  const handleCustomerToggle = (customerId) => {
    setSelectedNumbers(prev => {
      const newSet = new Set(prev);
      if (newSet.has(customerId)) {
        newSet.delete(customerId);
      } else {
        newSet.add(customerId);
      }
      return newSet;
    });
  };

  const handleSelectAllCustomers = () => {
    const filtered = getFilteredCustomers();
    const allSelected = filtered.every(c => selectedNumbers.has(c.id));

    if (allSelected) {
      // Deselect all filtered customers
      setSelectedNumbers(prev => {
        const newSet = new Set(prev);
        filtered.forEach(c => newSet.delete(c.id));
        return newSet;
      });
    } else {
      // Select all filtered customers
      setSelectedNumbers(prev => {
        const newSet = new Set(prev);
        filtered.forEach(c => newSet.add(c.id));
        return newSet;
      });
    }
  };

  // Handle label/group selection
  const handleLabelToggle = (labelId) => {
    setSelectedLabels(prev => {
      const newSet = new Set(prev);
      if (newSet.has(labelId)) {
        newSet.delete(labelId);
      } else {
        newSet.add(labelId);
      }
      return newSet;
    });
  };

  const handleGroupToggle = (groupId) => {
    setSelectedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(groupId)) {
        newSet.delete(groupId);
      } else {
        newSet.add(groupId);
      }
      return newSet;
    });
  };

  // Handle template selection and preview
  const handleTemplateChange = (templateId) => {
    setSelectedTemplate(templateId);
    if (templateId) {
      const template = templates.find(t => t.id.toString() === templateId);
      if (template) {
        setCustomMessage(template.content);
      }
    }
  };

  const handleMessageChange = (message) => {
    setCustomMessage(message);
  };

  // Handle file attachments
  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    const imageFiles = files.filter(file => file.type.startsWith('image/'));

    if (imageFiles.length !== files.length) {
      toast.warning('Only image files are allowed for attachments');
    }

    // Convert files to base64 data URLs
    const filePromises = imageFiles.map(file => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({
          name: file.name,
          type: file.type,
          data: reader.result // This will be a data URL like "data:image/jpeg;base64,..."
        });
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });

    Promise.all(filePromises).then(processedFiles => {
      setAttachments(prev => [...prev, ...processedFiles]);
    }).catch(error => {
      console.error('Error processing files:', error);
      toast.error('Failed to process image files');
    });
  };

  const removeAttachment = (index) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  // Validate and prepare message
  const validateAndPrepareMessage = () => {
    const selectedNumbers = getAllSelectedNumbers();

    if (selectedNumbers.length === 0) {
      toast.error('Please select at least one number to send messages to');
      return null;
    }

    if (selectedNumbers.length > (settings?.max_messages_per_hour || 100)) {
      toast.error(`Cannot send to more than ${settings?.max_messages_per_hour || 100} numbers per hour`);
      return null;
    }

    const message = customMessage.trim();
    if (!message) {
      toast.error('Please enter a message to send');
      return null;
    }

    return { numbers: selectedNumbers, message, attachments };
  };

  // Start bulk messaging
  const startBulkMessaging = async () => {
    const messageData = validateAndPrepareMessage();
    if (!messageData) return;

    try {
      setIsSending(true);
      setTotalToSend(messageData.numbers.length);
      setCurrentSendingIndex(0);
      setMessageStatuses(new Map());

      // Initialize status for all numbers
      const initialStatuses = new Map();
      messageData.numbers.forEach(number => {
        initialStatuses.set(number, { status: 'pending', message: 'Waiting to send...' });
      });
      setMessageStatuses(initialStatuses);

      // Send via IPC with settings
      await window.electron?.ipcRenderer?.invoke('send-bulk-messages', {
        ...messageData,
        sourceType: numberSource,
        settings: {
          message_delay_min: delayMin,
          message_delay_max: delayMax,
          typing_simulation: settings?.typing_simulation !== false,
          random_delay_variation: settings?.random_delay_variation !== false
        }
      });

      // Clear the form after sending starts successfully
      setSelectedTemplate('');
      setCustomMessage('');
      setAttachments([]);
      setSelectedNumbers(new Set());
      setManualNumbers('');
      setNumberSource('customers');
      setSelectedLabels(new Set());
      setSelectedGroups(new Set());

      toast.success('Bulk messaging started successfully!');
    } catch (error) {
      console.error('Error starting bulk messaging:', error);
      const errorMessage = error.message || 'Failed to start bulk messaging';
      toast.error(errorMessage);
      setIsSending(false);
      // Reset message statuses on error
      setMessageStatuses(new Map());
    }
  };

  // Stop messaging
  const stopMessaging = () => {
    setIsSending(false);
    setIsPaused(false);
    window.electron?.ipcRenderer?.send('stop-bulk-messaging');
    toast.info('Bulk messaging stopped');
  };

  // Pause messaging
  const pauseMessaging = () => {
    setIsPaused(true);
    window.electron?.ipcRenderer?.send('pause-bulk-messaging');
    toast.info('Bulk messaging paused');
  };

  // Resume messaging
  const resumeMessaging = () => {
    setIsPaused(false);
    window.electron?.ipcRenderer?.send('resume-bulk-messaging');
    toast.info('Bulk messaging resumed');
  };

  // Calculate progress stats
  const getProgressStats = React.useCallback(() => {
    const statuses = Array.from(messageStatuses.values());
    const sent = statuses.filter(s => s.status === 'sent').length;
    const failed = statuses.filter(s => s.status === 'failed').length;
    const pending = statuses.filter(s => s.status === 'pending').length;
    const sending = statuses.filter(s => s.status === 'sending').length;
    return { sent, failed, pending, sending, total: statuses.length };
  }, [messageStatuses]);

  // Listen for message status updates
  useEffect(() => {
    if (window.electron?.ipcRenderer) {
      const handleMessageStatus = (event, data) => {
        if (!isMountedRef.current || !data || !data.number) return;
        setMessageStatuses(prev => {
          const newMap = new Map(prev);
          newMap.set(data.number, {
            status: data.status,
            message: data.message,
            timestamp: new Date().toLocaleTimeString(),
            delay: data.delay
          });
          return newMap;
        });

        if (data.status === 'sent') {
          setCurrentSendingIndex(prev => prev + 1);
        }
      };

      const handleBulkComplete = () => {
        if (!isMountedRef.current) return;
        setIsSending(false);
        setCurrentSendingIndex(-1);
        
        const finalStats = getProgressStats();
        const totalNumbers = finalStats.total > 0 ? finalStats.total : getAllSelectedNumbers().length;
        const summary = {
          ...finalStats,
          completedAt: new Date().toISOString(),
          totalNumbers: totalNumbers,
          message: customMessage,
        };
        setLastCampaignSummary(summary);
        
        toast.success(`Campaign completed! Sent: ${finalStats.sent}, Failed: ${finalStats.failed}`);
      };

      window.electron.ipcRenderer.on('bulk-message-status', handleMessageStatus);
      window.electron.ipcRenderer.on('bulk-messaging-complete', handleBulkComplete);

      return () => {
        window.electron.ipcRenderer.removeAllListeners('bulk-message-status');
        window.electron.ipcRenderer.removeAllListeners('bulk-messaging-complete');
      };
    }
  }, [customMessage, getProgressStats, getAllSelectedNumbers]);

  const stats = getProgressStats();
  const filteredCustomers = getFilteredCustomers();
  const allSelectedNumbers = getAllSelectedNumbers();

  // Generate live preview of message with variables replaced
  const getMessagePreview = useCallback(() => {
    let preview = customMessage;
    // Sample data for preview
    const sampleData = {
      name: 'John Doe',
      phone: '9876543210',
      email: 'john@example.com',
      // Add more sample variables as needed
    };
    
    // Replace {{variable}} with sample data
    Object.keys(sampleData).forEach(key => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      preview = preview.replace(regex, sampleData[key]);
    });
    
    return preview;
  }, [customMessage]);

  // Calculate estimated completion time
  const getEstimatedTime = useCallback(() => {
    const recipientCount = allSelectedNumbers.length;
    if (recipientCount === 0) return null;
    
    const avgDelay = (delayMin + delayMax) / 2;
    const totalTimeSeconds = recipientCount * avgDelay;
    
    const hours = Math.floor(totalTimeSeconds / 3600);
    const minutes = Math.floor((totalTimeSeconds % 3600) / 60);
    const seconds = Math.floor(totalTimeSeconds % 60);
    
    if (hours > 0) {
      return `~${hours}h ${minutes}m`;
    } else if (minutes > 0) {
      return `~${minutes}m ${seconds}s`;
    } else {
      return `~${seconds}s`;
    }
  }, [allSelectedNumbers.length, delayMin, delayMax]);

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="text-center">
          <FaSpinner className="fa-spin mb-3" size={32} />
          <div>Loading bulk messaging...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid py-4">
      {/* Header */}
      <div className="row mb-4">
        <div className="col-12">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <h1 className="h3 mb-0 text-dark fw-bold">
                <FaRocket className="me-2 text-primary" />
                Bulk Messaging
              </h1>
              <p className="text-muted mb-0">Send personalized messages to multiple customers at once</p>
            </div>
            <div className="d-flex gap-2">
              <button
                className="btn btn-outline-secondary"
                onClick={() => window.location.href = '#/settings'}
                title="Configure messaging settings"
              >
                <FaCog className="me-2" />
                Settings
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="row g-4">
        {/* Left Column - Audience Selection */}
        <div className="col-lg-4">
          <div className="card h-100 border-0 shadow-sm">
            <div className="card-header text-white border-0" style={{ background: 'linear-gradient(135deg, #128C7E 0%, #075E54 100%)' }}>
              <h5 className="mb-0 fw-semibold">
                <FaUsers className="me-2" />
                1. Select Audience ({allSelectedNumbers.length})
              </h5>
            </div>
            <div className="card-body">
              {/* Number Selection Tabs */}
              <ul className="nav nav-pills mb-3" role="tablist">
                <li className="nav-item" role="presentation">
                  <button
                    className={`nav-link btn-sm ${numberSource === 'customers' ? 'active' : ''}`}
                    onClick={() => setNumberSource('customers')}
                    style={numberSource === 'customers' ? { backgroundColor: '#128C7E', borderColor: '#128C7E' } : { color: '#128C7E' }}
                  >
                    <FaUsers className="me-1" />
                    Customers
                  </button>
                </li>
                <li className="nav-item" role="presentation">
                  <button
                    className={`nav-link btn-sm ${numberSource === 'labels' ? 'active' : ''}`}
                    onClick={() => setNumberSource('labels')}
                    style={numberSource === 'labels' ? { backgroundColor: '#128C7E', borderColor: '#128C7E' } : { color: '#128C7E' }}
                  >
                    <FaTag className="me-1" />
                    Labels
                  </button>
                </li>
                <li className="nav-item" role="presentation">
                  <button
                    className={`nav-link btn-sm ${numberSource === 'groups' ? 'active' : ''}`}
                    onClick={() => setNumberSource('groups')}
                    style={numberSource === 'groups' ? { backgroundColor: '#128C7E', borderColor: '#128C7E' } : { color: '#128C7E' }}
                  >
                    <FaUsersCog className="me-1" />
                    Groups
                  </button>
                </li>
                <li className="nav-item" role="presentation">
                  <button
                    className={`nav-link btn-sm ${numberSource === 'manual' ? 'active' : ''}`}
                    onClick={() => setNumberSource('manual')}
                    style={numberSource === 'manual' ? { backgroundColor: '#128C7E', borderColor: '#128C7E' } : { color: '#128C7E' }}
                  >
                    <FaKeyboard className="me-1" />
                    Manual
                  </button>
                </li>
              </ul>

              {/* Audience Summary */}
              <div className="alert mb-3 border-0" style={{ backgroundColor: '#E3F2FD', color: '#128C7E' }}>
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <strong>{allSelectedNumbers.length}</strong> recipients selected
                  </div>
                  {allSelectedNumbers.length > 0 && (
                    <small className="text-muted">
                      {numberSource === 'customers' && `${selectedNumbers.size} customers`}
                      {numberSource === 'labels' && `${selectedLabels.size} labels`}
                      {numberSource === 'groups' && `${selectedGroups.size} groups`}
                      {numberSource === 'manual' && 'manual input'}
                    </small>
                  )}
                </div>
              </div>

              {/* Customers Selection */}
              {numberSource === 'customers' && (
                <div>
                  {/* Search and Controls */}
                  <div className="row g-2 mb-3">
                    <div className="col-8">
                      <div className="input-group input-group-sm">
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
                    <div className="col-4">
                      <button
                        className="btn btn-sm w-100"
                        style={{ backgroundColor: '#25D366', borderColor: '#25D366', color: 'white' }}
                        onClick={handleSelectAllCustomers}
                      >
                        {filteredCustomers.every(c => selectedNumbers.has(c.id)) ? 'Deselect' : 'Select'} All
                      </button>
                    </div>
                  </div>

                  {/* Label Filters */}
                  {labels && labels.length > 0 && (
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Filter by Labels:</label>
                      <div className="d-flex flex-wrap gap-1">
                        {labels.map(label => (
                          <button
                            key={label.id}
                            className={`btn btn-sm ${selectedLabels.has(label.id) ? '' : 'btn-outline-secondary'}`}
                            style={selectedLabels.has(label.id) ? 
                              { backgroundColor: '#128C7E', borderColor: '#128C7E', color: 'white' } : 
                              { color: '#128C7E', borderColor: '#128C7E' }
                            }
                            onClick={() => handleLabelToggle(label.id)}
                          >
                            {label.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Customer List */}
                  <div className="customer-list" style={{ maxHeight: '350px', overflowY: 'auto' }}>
                    {filteredCustomers.map(customer => (
                      <div key={customer.id} className="d-flex align-items-center p-2 border-bottom">
                        <input
                          type="checkbox"
                          className="form-check-input me-2"
                          checked={selectedNumbers.has(customer.id)}
                          onChange={() => handleCustomerToggle(customer.id)}
                        />
                        <div className="flex-grow-1">
                          <div className="fw-semibold small">{customer.name}</div>
                          <small className="text-muted">+91 {customer.phone}</small>
                        </div>
                        {customer.label_name && (
                          <span className="badge bg-light text-dark ms-1" style={{ fontSize: '0.7em' }}>
                            {customer.label_name}
                          </span>
                        )}
                      </div>
                    ))}
                    {filteredCustomers.length === 0 && (
                      <div className="text-center text-muted p-3">
                        <FaExclamationTriangle className="mb-2" />
                        <div>No customers found</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Labels Selection */}
              {numberSource === 'labels' && (
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {labels && labels.map(label => (
                    <div key={label.id} className="form-check mb-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id={`label-${label.id}`}
                        checked={selectedLabels.has(label.id)}
                        onChange={() => handleLabelToggle(label.id)}
                      />
                      <label className="form-check-label d-flex justify-content-between align-items-center" htmlFor={`label-${label.id}`}>
                        <span>
                          <span
                            className="badge me-2"
                            style={{ backgroundColor: label.color }}
                          >
                            {label.name}
                          </span>
                        </span>
                        <small className="text-muted">
                          {customers.filter(c => c.label_id === label.id).length} customers
                        </small>
                      </label>
                    </div>
                  ))}
                </div>
              )}

              {/* Groups Selection */}
              {numberSource === 'groups' && (
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {groups && groups.map(group => (
                    <div key={group.id} className="form-check mb-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id={`group-${group.id}`}
                        checked={selectedGroups.has(group.id)}
                        onChange={() => handleGroupToggle(group.id)}
                      />
                      <label className="form-check-label d-flex justify-content-between align-items-center" htmlFor={`group-${group.id}`}>
                        <span>
                          <FaUsers className="me-2" />
                          {group.name}
                        </span>
                        <small className="text-muted">
                          {customers.filter(c => c.group_id === group.id).length} customers
                        </small>
                      </label>
                    </div>
                  ))}
                </div>
              )}

              {/* Manual Input */}
              {numberSource === 'manual' && (
                <div>
                  <label className="form-label small">
                    Enter Phone Numbers (one per line):
                  </label>
                  <textarea
                    className="form-control"
                    rows={6}
                    placeholder="919876543210&#10;9876543210&#10;918765432109"
                    value={manualNumbers}
                    onChange={(e) => setManualNumbers(e.target.value)}
                  />
                  <div className="form-text small">
                    Numbers will be automatically formatted with 91 prefix if missing.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Middle Column - Message Composition */}
        <div className="col-lg-4">
          <div className="card h-100 border-0 shadow-sm">
            <div className="card-header text-white border-0" style={{ background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)' }}>
              <h5 className="mb-0 fw-semibold">
                <FaFileAlt className="me-2" />
                2. Compose Message
              </h5>
            </div>
            <div className="card-body">
              {/* Template Selection */}
              <div className="mb-3">
                <label className="form-label small fw-semibold">Use Template:</label>
                <select
                  className="form-select form-select-sm"
                  value={selectedTemplate}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                >
                  <option value="">Select a template...</option>
                  {templates && templates.map(template => (
                    <option key={template.id} value={template.id}>
                      {template.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message Input */}
              <div className="mb-3">
                <label className="form-label small fw-semibold">Message:</label>
                <textarea
                  className="form-control"
                  rows={8}
                  placeholder="Enter your message here...&#10;&#10;Use {{name}} for personalization"
                  value={customMessage}
                  onChange={(e) => handleMessageChange(e.target.value)}
                />
                <div className="form-text small">
                  {customMessage.length} characters
                </div>
              </div>

              {/* Attachments */}
              <div className="mb-3">
                <label className="form-label small fw-semibold">Attachments:</label>
                <input
                  type="file"
                  className="form-control form-control-sm"
                  multiple
                  accept="image/*"
                  onChange={handleFileUpload}
                />
                {attachments.length > 0 && (
                  <div className="mt-2">
                    {attachments.map((file, index) => (
                      <div key={index} className="d-flex align-items-center justify-content-between bg-light p-2 rounded mb-1">
                        <div className="d-flex align-items-center">
                          <FaImage className="me-2 text-primary" />
                          <small className="text-truncate" style={{ maxWidth: '120px' }}>
                            {file.name}
                          </small>
                        </div>
                        <button
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => removeAttachment(index)}
                        >
                          <FaTrash />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Preview */}
              <div className="card bg-light">
                <div className="card-header small py-2">
                  <FaEye className="me-2" />
                  Live Preview
                </div>
                <div className="card-body py-2">
                  <div className="mb-2">
                    <small className="text-muted">To: John Doe (+91 9876543210)</small>
                  </div>
                  <div className="border p-2 bg-white rounded small">
                    {getMessagePreview().split('\n').map((line, idx) => (
                      <div key={idx}>{line || <br />}</div>
                    ))}
                  </div>
                  {attachments.length > 0 && (
                    <div className="mt-2">
                      <small className="text-muted">
                        <FaImage className="me-1" />
                        {attachments.length} image{attachments.length > 1 ? 's' : ''} attached
                      </small>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Send & Monitor */}
        <div className="col-lg-4">
          <div className="card h-100 border-0 shadow-sm">
            <div className="card-header text-dark border-0" style={{ background: 'linear-gradient(135deg, #FFC107 0%, #FF8F00 100%)' }}>
              <h5 className="mb-0 fw-semibold">
                <FaRocket className="me-2" />
                3. Send & Monitor
              </h5>
            </div>
            <div className="card-body">
              {/* Campaign Summary */}
              <div className="card mb-3 border-0" style={{ backgroundColor: '#F0F8F5' }}>
                <div className="card-body py-2">
                  <h6 className="card-title mb-2" style={{ color: '#128C7E' }}>Campaign Summary</h6>
                  <div className="row g-2 text-center">
                    <div className="col-6">
                      <div className="h5 mb-0" style={{ color: '#128C7E' }}>{allSelectedNumbers.length}</div>
                      <small className="text-muted">Recipients</small>
                    </div>
                    <div className="col-6">
                      <div className="h5 mb-0" style={{ color: '#25D366' }}>{customMessage.length}</div>
                      <small className="text-muted">Characters</small>
                    </div>
                  </div>
                  <div className="row g-2 text-center mt-2">
                    <div className="col-6">
                      <div className="h5 mb-0" style={{ color: '#FFC107' }}>{attachments.length}</div>
                      <small className="text-muted">Attachments</small>
                    </div>
                    <div className="col-6">
                      <div className="h5 text-secondary mb-0">
                        {selectedTemplate ? 'Template' : 'Custom'}
                      </div>
                      <small className="text-muted">Message Type</small>
                    </div>
                  </div>
                </div>
              </div>

              {/* Delay Settings */}
              <div className="card mb-3 border-0" style={{ backgroundColor: '#FFF8E1' }}>
                <div className="card-body py-1">
                 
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
                              updateDelaySettingInDB('min_delay', newMin);
                              if (newMin > delayMax) {
                                setDelayMax(newMin);
                                updateDelaySettingInDB('max_delay', newMin);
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
                              updateDelaySettingInDB('max_delay', newMax);
                              if (newMax < delayMin) {
                                setDelayMin(newMax);
                                updateDelaySettingInDB('min_delay', newMax);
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
  <div>
    <small className="text-muted d-block mb-1">
      <strong>Range:</strong> {delayMin}-{delayMax} seconds per message
    </small>
    {allSelectedNumbers.length > 0 && getEstimatedTime() && (
      <small className="fw-semibold d-block" style={{ color: '#FF8F00' }}>
        <FaClock className="me-1" />
        Est: {getEstimatedTime()}
      </small>
    )}
  </div>
</div>

                </div>
              </div>

          

              {/* Send Button */}
              <div className="mb-3">
                <button
                  className="btn w-100 text-white fw-semibold"
                  style={{ backgroundColor: '#25D366', borderColor: '#25D366' }}
                  onClick={startBulkMessaging}
                  disabled={isSending || allSelectedNumbers.length === 0 || !customMessage.trim()}
                >
                  {isSending ? (
                    <>
                      <FaSpinner className="fa-spin me-2" />
                      Sending... ({currentSendingIndex + 1}/{totalToSend})
                    </>
                  ) : (
                    <>
                      <FaRocket className="me-2" />
                      Start Campaign
                    </>
                  )}
                </button>
                {allSelectedNumbers.length === 0 && (
                  <small className="text-danger d-block mt-1">Select recipients first</small>
                )}
                {!customMessage.trim() && allSelectedNumbers.length > 0 && (
                  <small className="text-danger d-block mt-1">Enter a message</small>
                )}
              </div>

              {/* Progress Stats (when sending) */}
              {isSending && (
                <div className="card mb-3 border-0" style={{ borderLeft: '4px solid #128C7E' }}>
                  <div className="card-body py-2">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <h6 className="mb-0" style={{ color: '#128C7E' }}>
                        {isPaused ? (
                          <FaPause className="me-2 text-warning" />
                        ) : (
                          <FaSpinner className="fa-spin me-2" style={{ color: '#128C7E' }} />
                        )}
                        {isPaused ? 'Paused' : 'Sending'}
                      </h6>
                      <div className="d-flex gap-1">
                        {isPaused ? (
                          <button className="btn btn-sm text-white" style={{ backgroundColor: '#25D366' }} onClick={resumeMessaging}>
                            <FaPlay />
                          </button>
                        ) : (
                          <button className="btn btn-warning btn-sm" onClick={pauseMessaging}>
                            <FaPause />
                          </button>
                        )}
                        <button className="btn btn-danger btn-sm" onClick={stopMessaging}>
                          <FaStop />
                        </button>
                      </div>
                    </div>
                    <div className="row g-2 text-center">
                      <div className="col-3">
                        <div className="h6 mb-0" style={{ color: '#25D366' }}>{stats.sent}</div>
                        <small className="text-muted">Sent</small>
                      </div>
                      <div className="col-3">
                        <div className="h6 text-danger mb-0">{stats.failed}</div>
                        <small className="text-muted">Failed</small>
                      </div>
                      <div className="col-3">
                        <div className="h6 mb-0" style={{ color: '#FFC107' }}>{stats.sending}</div>
                        <small className="text-muted">Sending</small>
                      </div>
                      <div className="col-3">
                        <div className="h6 text-muted mb-0">{stats.pending}</div>
                        <small className="text-muted">Pending</small>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Status List */}
              {allSelectedNumbers.length > 0 && (
                <div className="card">
                  <div className="card-header py-2">
                    <h6 className="mb-0">
                      <FaListUl className="me-2" />
                      Status ({allSelectedNumbers.length})
                    </h6>
                  </div>
                  <div className="card-body p-0" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                    {allSelectedNumbers.map(number => {
                      const status = messageStatuses.get(number);
                      return (
                        <div key={number} className="d-flex align-items-center justify-content-between p-2 border-bottom">
                          <div className="flex-grow-1">
                            <small className="fw-semibold">+{number}</small>
                            <div>
                              <small className={`text-${status?.status === 'sent' ? '' : status?.status === 'failed' ? 'danger' : 'warning'}`}
                                     style={status?.status === 'sent' ? { color: '#25D366' } : {}}>
                                {status?.status === 'sent' && <FaCheckCircle className="me-1" />}
                                {status?.status === 'failed' && <FaTimesCircle className="me-1" />}
                                {status?.status === 'sending' && <FaSpinner className="fa-spin me-1" />}
                                {status?.message || 'Waiting...'}
                              </small>
                            </div>
                          </div>
                          {status?.delay && (
                            <small className="text-muted">
                              <FaClock className="me-1" />
                              {status.delay}s
                            </small>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Last Campaign Summary */}
      {lastCampaignSummary && (
        <div className="row mt-4">
          <div className="col-12">
            <div className="card border-0 shadow-sm" style={{ borderLeft: '4px solid #128C7E' }}>
              <div className="card-header border-0" style={{ backgroundColor: '#F0F8F5' }}>
                <h6 className="mb-0" style={{ color: '#128C7E' }}>
                  <FaInfoCircle className="me-2" />
                  Last Campaign Results
                </h6>
              </div>
              <div className="card-body py-2">
                <div className="row g-3 text-center">
                  <div className="col-md-2">
                    <div className="h6 mb-0" style={{ color: '#25D366' }}>
                      {lastCampaignSummary.sent || 0}
                    </div>
                    <small className="text-muted">Sent</small>
                  </div>
                  <div className="col-md-2">
                    <div className="h6 text-danger mb-0">
                      {lastCampaignSummary.failed || 0}
                    </div>
                    <small className="text-muted">Failed</small>
                  </div>
                  <div className="col-md-2">
                    <div className="h6 mb-0" style={{ color: '#128C7E' }}>
                      {lastCampaignSummary.totalNumbers || 0}
                    </div>
                    <small className="text-muted">Total</small>
                  </div>
                  <div className="col-md-2">
                    <div className="h6 mb-0" style={{ color: '#FFC107' }}>
                      {lastCampaignSummary.totalNumbers > 0 ? 
                        Math.round((lastCampaignSummary.sent / lastCampaignSummary.totalNumbers) * 100) : 0}%
                    </div>
                    <small className="text-muted">Success Rate</small>
                  </div>
                  <div className="col-md-4">
                    <small className="text-muted">
                      Completed: {new Date(lastCampaignSummary.completedAt).toLocaleString()}
                    </small>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkMessagingPage;
