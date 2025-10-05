import React, { useState, useEffect, useCallback } from 'react';
import { FaUsers, FaDownload, FaUserPlus, FaCrown, FaUsersCog, FaSpinner, FaSync, FaClock, FaExclamationTriangle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import ExtractMembersModal from '../components/ExtractMembersModal';
import SaveAsCustomersModal from '../components/SaveAsCustomersModal';

const GroupManagementPage = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isExtractModalOpen, setIsExtractModalOpen] = useState(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [extractedMembers, setExtractedMembers] = useState([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [loadTime, setLoadTime] = useState(null);
  
  // Enhanced caching configuration
  const CACHE_CONFIG = {
    MEMORY_DURATION: 5 * 60 * 1000,      // 5 minutes in memory cache
    STORAGE_DURATION: 30 * 60 * 1000,    // 30 minutes in localStorage
    STORAGE_KEY: 'whatsapp_groups_cache',
    VERSION: '1.0'                        // Cache version for invalidation
  };
  
  // Cache state
  const [cacheInfo, setCacheInfo] = useState({
    memoryCache: null,
    memoryTimestamp: null,
    storageTimestamp: null,
    isFromStorage: false,
    isFromMemory: false
  });

  // Enhanced cache utilities
  const getCacheFromStorage = useCallback(() => {
    try {
      const cached = localStorage.getItem(CACHE_CONFIG.STORAGE_KEY);
      if (!cached) return null;

      const { data, timestamp, version } = JSON.parse(cached);
      
      // Check version compatibility
      if (version !== CACHE_CONFIG.VERSION) {
        localStorage.removeItem(CACHE_CONFIG.STORAGE_KEY);
        return null;
      }

      const now = Date.now();
      const isExpired = now - timestamp > CACHE_CONFIG.STORAGE_DURATION;
      
      if (isExpired) {
        localStorage.removeItem(CACHE_CONFIG.STORAGE_KEY);
        return null;
      }

      return { data, timestamp };
    } catch (error) {
      console.warn('Failed to parse cache from localStorage:', error);
      localStorage.removeItem(CACHE_CONFIG.STORAGE_KEY);
      return null;
    }
  }, [CACHE_CONFIG.STORAGE_KEY, CACHE_CONFIG.STORAGE_DURATION, CACHE_CONFIG.VERSION]);

  const saveCacheToStorage = useCallback((data) => {
    try {
      const cacheData = {
        data,
        timestamp: Date.now(),
        version: CACHE_CONFIG.VERSION
      };
      localStorage.setItem(CACHE_CONFIG.STORAGE_KEY, JSON.stringify(cacheData));
    } catch (error) {
      console.warn('Failed to save cache to localStorage:', error);
    }
  }, [CACHE_CONFIG.STORAGE_KEY, CACHE_CONFIG.VERSION]);

  const updateCacheInfo = useCallback((data, isFromMemory = false, isFromStorage = false) => {
    const now = Date.now();
    setCacheInfo(prev => ({
      ...prev,
      memoryCache: data,
      memoryTimestamp: now,
      isFromMemory,
      isFromStorage
    }));
  }, []);

  // Enhanced loading with multi-level cache
  const loadGroups = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(true);
      setError(null);
      setLoadingProgress(0);

      const now = Date.now();

      // Level 1: Check memory cache first (fastest)
      if (!forceRefresh && cacheInfo.memoryCache && cacheInfo.memoryTimestamp && 
          (now - cacheInfo.memoryTimestamp) < CACHE_CONFIG.MEMORY_DURATION) {
        console.log('✓ Using memory cache');
        setGroups(cacheInfo.memoryCache);
        setLoadingProgress(100);
        setLoading(false);
        return;
      }

      setLoadingProgress(10);

      // Level 2: Check localStorage cache (medium speed)
      if (!forceRefresh) {
        const storageCache = getCacheFromStorage();
        if (storageCache && storageCache.data) {
          console.log('✓ Using localStorage cache');
          setGroups(storageCache.data);
          updateCacheInfo(storageCache.data, false, true);
          setLoadingProgress(100);
          setLoading(false);
          return;
        }
      }

      setLoadingProgress(20);
      console.log('→ Fetching fresh groups data from WhatsApp...');
      
      // Level 3: Fetch from WhatsApp API (slowest)
      const startTime = Date.now();
      const result = await window.electron?.ipcRenderer?.invoke('get-whatsapp-groups');
      
      setLoadingProgress(60);

      if (result && result.groups) {
        const { groups: groupsData, totalCount, loadTime: backendLoadTime } = result;
        
        setGroups(groupsData);
        // Update both memory and storage cache
        updateCacheInfo(groupsData, true, false);
        saveCacheToStorage(groupsData);
        setLoadTime(backendLoadTime);
        setRetryCount(0);
        
        console.log(`✓ Loaded ${totalCount} groups in ${Date.now() - startTime}ms (backend: ${backendLoadTime}ms)`);
        toast.success(`Loaded ${totalCount} groups successfully`);
      } else {
        // Fallback for old response format
        const groupsData = result || [];
        setGroups(groupsData);
        updateCacheInfo(groupsData, true, false);
        saveCacheToStorage(groupsData);
      }

      setLoadingProgress(100);
    } catch (error) {
      console.error('Error loading groups:', error);
      setError(error.message || 'Failed to load WhatsApp groups');
      
      // Show more helpful error messages
      if (error.message?.includes('not initialized')) {
        toast.error('WhatsApp client not connected. Please check your connection.');
      } else if (error.message?.includes('timeout')) {
        toast.error('Request timed out. WhatsApp servers may be slow.');
      } else {
        toast.error(`Failed to load groups: ${error.message}`);
      }
      
      setRetryCount(prev => prev + 1);
    } finally {
      setLoading(false);
      setLoadingProgress(0);
    }
  }, [cacheInfo.memoryCache, cacheInfo.memoryTimestamp, CACHE_CONFIG.MEMORY_DURATION, getCacheFromStorage, updateCacheInfo, saveCacheToStorage]);

  const checkWhatsAppAuth = useCallback(async () => {
    try {
      let result = await window.electron?.ipcRenderer?.invoke('check-whatsapp-auth');
      console.log('WhatsApp auth check result:', result);

      // If not authenticated, try to initialize WhatsApp (for saved sessions)
      if (!result?.authenticated) {
        console.log('WhatsApp not authenticated, trying to initialize...');
        try {
          await window.electron?.ipcRenderer?.invoke('initialize-whatsapp');
          // Wait a bit for initialization
          await new Promise(resolve => setTimeout(resolve, 5000));
          // Check again
          result = await window.electron?.ipcRenderer?.invoke('check-whatsapp-auth');
          console.log('WhatsApp auth check after init:', result);
        } catch (initError) {
          console.log('Failed to initialize WhatsApp:', initError);
        }
      }

      setIsAuthenticated(result?.authenticated || false);
      if (result?.authenticated) {
        loadGroups();
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error('Error checking WhatsApp auth:', error);
      setLoading(false);
    }
  }, [loadGroups]);

  useEffect(() => {
    checkWhatsAppAuth();
  }, [checkWhatsAppAuth]);

  // Initialize with cached data on component mount
  useEffect(() => {
    const initializeWithCache = async () => {
      // Try to load from storage immediately on mount for faster initial display
      const storageCache = getCacheFromStorage();
      if (storageCache && storageCache.data) {
        console.log('🚀 Initializing with localStorage cache for instant display');
        setGroups(storageCache.data);
        setCacheInfo(prev => ({
          ...prev,
          memoryCache: storageCache.data,
          memoryTimestamp: storageCache.timestamp,
          storageTimestamp: storageCache.timestamp,
          isFromStorage: true,
          isFromMemory: false
        }));
        setLoading(false);
      }
    };

    initializeWithCache();
  }, [getCacheFromStorage]);

  const handleExtractMembers = async (group) => {
    setSelectedGroup(group);
    setIsExtractModalOpen(true);
  };

  const handleExtractConfirmed = async (groupId) => {
    try {
      toast.info('Extracting group members... This may take a moment.');
      const startTime = Date.now();
      
      // Use the enhanced extraction endpoint
      const result = await window.electron?.ipcRenderer?.invoke('extract-group-members', groupId);

      if (result && result.members && result.members.length > 0) {
        const { members, totalMembers, admins, extractionMethod } = result;
        setExtractedMembers(members);
        setIsExtractModalOpen(false);
        setIsSaveModalOpen(true);
        
        const extractTime = Date.now() - startTime;
        toast.success(`Extracted ${totalMembers} members (${admins} admins) in ${extractTime}ms using ${extractionMethod || 'unknown'} method`);
      } else {
        // Show diagnostic information if available
        if (result && result.diagnostic) {
          const { diagnostic } = result;
          console.log('Group diagnostic info:', diagnostic);
          
          let message = `No members found in this group.`;
          if (diagnostic.isReadOnly) {
            message += ` Group is read-only.`;
          }
          if (!diagnostic.hasParticipants) {
            message += ` No participant data available.`;
          }
          if (diagnostic.restrict) {
            message += ` Group has restricted access.`;
          }
          if (diagnostic.allAttemptsFailed) {
            message += ` All ${diagnostic.extractionMethod || 5} extraction methods failed.`;
          }
          
          toast.warning(message + ` Check console for detailed diagnostic info.`);
        } else {
          toast.warning('No members found in this group or access is restricted');
        }
      }
    } catch (error) {
      console.error('Error extracting members:', error);
      
      // Show more specific error messages
      if (error.message?.includes('not found')) {
        toast.error('Group not found. It may have been deleted or you may have been removed.');
      } else if (error.message?.includes('permission') || error.message?.includes('access')) {
        toast.error('No permission to access this group. You may not be a member anymore.');
      } else {
        toast.error(`Failed to extract group members: ${error.message}`);
      }
    }
  };

  const handleExportCSV = async (members) => {
    try {
      const csvContent = generateCSV(members);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');

      if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', `group_members_${selectedGroup?.name || 'export'}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success('CSV exported successfully');
      }
    } catch (error) {
      console.error('Error exporting CSV:', error);
      toast.error('Failed to export CSV. Please try again.');
    }
  };

  const generateCSV = (members) => {
    const headers = ['Name', 'Phone Number', 'Is Admin'];
    const rows = members.map(member => [
      member.name || '',
      member.number || '',
      member.isAdmin ? 'Yes' : 'No'
    ]);

    const csvContent = [headers, ...rows]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    return csvContent;
  };

    const handleSaveAsCustomers = async (selectedMembers, labelId, groupId) => {
    try {
      toast.info('Checking for existing customers...');

      const customersData = selectedMembers.map(member => {
        // Validate member data
        if (!member || !member.number) {
          console.warn('Invalid member data:', member);
          return null;
        }

        // Clean and format phone number
        let phone = member.number;
        if (phone.startsWith('+91')) {
          phone = phone.substring(3);
        }
        // Remove any non-numeric characters except digits
        phone = phone.replace(/\D/g, '');

        if (!phone || phone.length < 10) {
          console.warn('Invalid phone number:', member.number, '->', phone);
          return null;
        }

        return {
          name: member.name || `WhatsApp User ${phone}`,
          phone: phone,
          email: null,
          label_id: labelId,
          group_id: groupId,
          notes: `Added from WhatsApp group: ${selectedGroup?.name || 'Unknown Group'}`
        };
      }).filter(customer => customer !== null); // Remove invalid entries

      if (customersData.length === 0) {
        toast.error('No valid customers to save');
        return;
      }

      // Extract phone numbers to check for duplicates
      const phoneNumbers = customersData.map(customer => customer.phone);

      // Check which phone numbers already exist
      const existingPhones = await window.electron?.ipcRenderer?.invoke('db-check-phone-exists', phoneNumbers);

      // Filter out customers with existing phone numbers
      const newCustomers = customersData.filter(customer => !existingPhones.includes(customer.phone));
      const skippedCount = customersData.length - newCustomers.length;

      if (newCustomers.length === 0) {
        toast.warning('All selected phone numbers already exist in the database');
        setIsSaveModalOpen(false);
        setExtractedMembers([]);
        setSelectedGroup(null);
        return;
      }

      toast.info(`Saving ${newCustomers.length} new customers...`);

      // Save new customers only
      let savedCount = 0;
      let duplicateCount = 0;

      for (const customer of newCustomers) {
        try {
          await window.electron?.ipcRenderer?.invoke('db-create-customer', customer);
          savedCount++;
          // Add small delay to prevent overwhelming the database
          await new Promise(resolve => setTimeout(resolve, 100));
        } catch (saveError) {
          console.warn('Failed to save customer:', customer, saveError);
          // Check if it's a duplicate error
          if (saveError.message && saveError.message.includes('UNIQUE constraint failed')) {
            duplicateCount++;
            console.log('Duplicate phone number detected during save:', customer.phone);
          } else {
            // Re-throw non-duplicate errors
            throw saveError;
          }
        }
      }

      setIsSaveModalOpen(false);
      setExtractedMembers([]);
      setSelectedGroup(null);

      const totalSkipped = skippedCount + duplicateCount;
      if (totalSkipped > 0) {
        toast.success(`Saved ${savedCount} customers. Skipped ${totalSkipped} existing phone numbers.`);
      } else {
        toast.success(`Saved ${savedCount} customers successfully`);
      }
    } catch (error) {
      console.error('Error saving customers:', error);
      toast.error(`Failed to save customers: ${error.message || 'Unknown error'}`);
    }
  };

  if (loading) {
    return (
      <div className="container-fluid p-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="mb-1 d-flex align-items-center">
              <FaUsersCog className="me-2 text-primary" />
              Group Management
            </h2>
            <p className="text-muted mb-0">Loading WhatsApp groups...</p>
          </div>
        </div>
        
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
          <div className="text-center">
            <FaSpinner className="fa-spin mb-3 text-primary" size={32} />
            <div className="mb-2">Loading WhatsApp groups...</div>
            {loadingProgress > 0 && (
              <div className="progress mb-2" style={{ width: '200px' }}>
                <div 
                  className="progress-bar" 
                  role="progressbar" 
                  style={{ width: `${loadingProgress}%` }}
                >
                  {loadingProgress}%
                </div>
              </div>
            )}
            <small className="text-muted">
              {retryCount > 0 && `Retry attempt ${retryCount}`}
              {loadTime && ` • Last load: ${loadTime}ms`}
            </small>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-fluid p-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="mb-1 d-flex align-items-center">
              <FaUsersCog className="me-2 text-primary" />
              Group Management
            </h2>
            <p className="text-muted mb-0">Extract and manage WhatsApp group members</p>
          </div>
        </div>
        
        <div className="text-center py-5">
          <FaExclamationTriangle size={64} className="text-warning mb-3" />
          <h4 className="text-warning">Failed to Load Groups</h4>
          <p className="text-muted mb-4">{error}</p>
          <div className="d-flex justify-content-center gap-2">
            <button
              className="btn btn-primary"
              onClick={() => loadGroups(true)}
              disabled={loading}
            >
              <FaSync className="me-2" />
              Retry
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => window.location.href = '/'}
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="container-fluid p-4">
        <div className="text-center py-5">
          <FaUsers size={64} className="text-muted mb-3" />
          <h4 className="text-muted">WhatsApp Not Connected</h4>
          <p className="text-muted mb-4">
            Please connect to WhatsApp first to access group management features.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => window.location.href = '/'}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h2 mb-0">Group Management</h1>
        <div className="d-flex gap-2">
          <button
            className="btn btn-outline-warning btn-sm"
            onClick={() => {
              // Clear all caches and reload
              setCacheInfo({
                memoryCache: null,
                memoryTimestamp: null,
                storageTimestamp: null,
                isFromStorage: false,
                isFromMemory: false
              });
              localStorage.removeItem(CACHE_CONFIG.STORAGE_KEY);
              toast.info('Cache cleared');
              loadGroups(true);
            }}
            disabled={loading}
            title="Clear all caches and reload fresh data"
          >
            Clear Cache
          </button>
          
          <button
            className="btn btn-primary"
            onClick={() => loadGroups(true)}
            disabled={loading}
            title="Force refresh from WhatsApp (ignores all caches)"
          >
            <FaSpinner className={`me-2 ${loading ? 'fa-spin' : ''}`} />
            {loading ? 'Loading...' : 'Reload Groups'}
          </button>
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-5">
          <FaUsers size={64} className="text-muted mb-3" />
          <h4 className="text-muted">No Groups Found</h4>
          <p className="text-muted mb-4">
            You don't have any WhatsApp groups or they couldn't be loaded.
          </p>
          <button
            className="btn btn-primary"
            onClick={loadGroups}
          >
            Try Again
          </button>
        </div>
      ) : (
        <div className="card">
          <div className="card-body p-0">
            <div className="table-responsive">
              <table className="table table-hover mb-0">
                <thead className="table-light">
                  <tr>
                    <th scope="col" className="ps-3">Group Name</th>
                    <th scope="col">Members</th>
                    <th scope="col">Admins</th>
                    <th scope="col">Status</th>
                    <th scope="col">Last Activity</th>
                    <th scope="col" className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {groups.map((group) => (
                    <tr key={group.id} className={group.error ? 'table-warning' : ''}>
                      <td className="ps-3">
                        <div className="d-flex align-items-center">
                          <div>
                            <div className="fw-medium text-truncate" style={{maxWidth: '200px'}} title={group.name}>
                              {group.name}
                            </div>
                            <small className="text-muted">
                              ID: {group.id.split('@')[0]}
                            </small>
                            {group.description && (
                              <div className="mt-1">
                                <small className="text-muted" title={group.description}>
                                  {group.description.length > 40 
                                    ? `${group.description.substring(0, 40)}...` 
                                    : group.description}
                                </small>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge bg-primary">
                          <FaUsers className="me-1" />
                          {group.participantCount || group.participants?.length || 0}
                        </span>
                      </td>
                      <td>
                        <span className="badge bg-warning">
                          <FaCrown className="me-1" />
                          {group.adminCount !== undefined ? group.adminCount : 
                           (group.participants?.filter(p => p.isAdmin)?.length || '?')}
                        </span>
                      </td>
                      <td>
                        <div className="d-flex gap-1">
                          {group.error && (
                            <span className="badge bg-danger" title="Group has errors">
                              <FaExclamationTriangle className="me-1" />
                              Error
                            </span>
                          )}
                          {group.isMuted && (
                            <span className="badge bg-secondary" title="Muted">
                              <FaClock className="me-1" />
                              Muted
                            </span>
                          )}
                          {group.isRestricted && (
                            <span className="badge bg-warning" title="Restricted Access">
                              <FaExclamationTriangle className="me-1" />
                              Restricted
                            </span>
                          )}
                          {!group.error && !group.isMuted && !group.isRestricted && (
                            <span className="badge bg-success">Active</span>
                          )}
                        </div>
                      </td>
                      <td>
                        {group.lastActivity ? (
                          <small className="text-muted">
                            {new Date(group.lastActivity).toLocaleDateString()}
                          </small>
                        ) : (
                          <small className="text-muted">-</small>
                        )}
                      </td>
                      <td className="text-center">
                        <button
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => handleExtractMembers(group)}
                          disabled={group.error}
                          title={group.error ? "Group has errors" : "Extract group members"}
                        >
                          <FaUserPlus className="me-1" />
                          Extract
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ExtractMembersModal
        isOpen={isExtractModalOpen}
        onClose={() => {
          setIsExtractModalOpen(false);
          setSelectedGroup(null);
        }}
        group={selectedGroup}
        onExtract={handleExtractConfirmed}
      />

      <SaveAsCustomersModal
        isOpen={isSaveModalOpen}
        onClose={() => {
          setIsSaveModalOpen(false);
          setExtractedMembers([]);
          setSelectedGroup(null);
        }}
        members={extractedMembers}
        groupName={selectedGroup?.name}
        onSave={handleSaveAsCustomers}
        onExportCSV={handleExportCSV}
      />
    </div>
  );
};

export default GroupManagementPage;