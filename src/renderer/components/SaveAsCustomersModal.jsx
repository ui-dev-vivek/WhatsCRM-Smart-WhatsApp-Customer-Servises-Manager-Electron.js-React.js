import React, { useState, useEffect } from 'react';
import { 
  FaUserPlus, FaDownload, FaCheck, FaCrown, FaPlus, FaTag, FaUsers, 
  FaCheckCircle, FaTimesCircle, FaSearch, FaUserCheck, FaSave,
  FaFileExport, FaTimes, FaInfoCircle, FaExclamationTriangle,
  FaLayerGroup, FaUserCog, FaBolt
} from 'react-icons/fa';
import { toast } from 'react-toastify';

const SaveAsCustomersModal = ({ isOpen, onClose, members, groupName, onSave, onExportCSV }) => {
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [labels, setLabels] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selectedLabelId, setSelectedLabelId] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [newLabelName, setNewLabelName] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showNewLabelForm, setShowNewLabelForm] = useState(false);
  const [showNewGroupForm, setShowNewGroupForm] = useState(false);

  useEffect(() => {
    if (isOpen && members.length > 0) {
      loadLabelsAndGroups();
      // Auto-select all members by default
      setSelectedMembers(members.map(m => m.id));
      setSelectAll(true);
    }
  }, [isOpen, members]);

  const loadLabelsAndGroups = async () => {
    try {
      const [labelsData, groupsData] = await Promise.all([
        window.electron?.ipcRenderer?.invoke('db-get-labels'),
        window.electron?.ipcRenderer?.invoke('db-get-groups')
      ]);
      setLabels(labelsData || []);
      setGroups(groupsData || []);
    } catch (error) {
      console.error('Error loading labels and groups:', error);
      toast.error('Failed to load labels and groups');
    }
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedMembers([]);
    } else {
      setSelectedMembers(members.map(m => m.id));
    }
    setSelectAll(!selectAll);
  };

  const handleMemberToggle = (memberId) => {
    setSelectedMembers(prev => {
      const newSelected = prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId];

      setSelectAll(newSelected.length === members.length);
      return newSelected;
    });
  };

  const handleCreateLabel = async () => {
    if (!newLabelName.trim()) {
      toast.error('Please enter a label name');
      return;
    }

    try {
      const labelData = { name: newLabelName.trim(), color: '#28a745' };
      const result = await window.electron?.ipcRenderer?.invoke('db-create-label', labelData);
      await loadLabelsAndGroups();
      setSelectedLabelId(result.id.toString());
      setNewLabelName('');
      setShowNewLabelForm(false);
      toast.success('Label created successfully');
    } catch (error) {
      console.error('Error creating label:', error);
      toast.error('Failed to create label');
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) {
      toast.error('Please enter a group name');
      return;
    }

    try {
      const groupData = {
        name: newGroupName.trim(),
        description: newGroupDescription.trim() || null
      };
      const result = await window.electron?.ipcRenderer?.invoke('db-create-group', groupData);
      await loadLabelsAndGroups();
      setSelectedGroupId(result.id.toString());
      setNewGroupName('');
      setNewGroupDescription('');
      setShowNewGroupForm(false);
      toast.success('Group created successfully');
    } catch (error) {
      console.error('Error creating group:', error);
      toast.error('Failed to create group');
    }
  };

  const handleSave = async () => {
    if (selectedMembers.length === 0) {
      toast.error('Please select at least one member to save');
      return;
    }

    const selectedMembersData = members.filter(m => selectedMembers.includes(m.id));

    setIsSaving(true);
    try {
      await onSave(
        selectedMembersData,
        selectedLabelId ? parseInt(selectedLabelId) : null,
        selectedGroupId ? parseInt(selectedGroupId) : null
      );
      onClose();
    } catch (error) {
      console.error('Error saving customers:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = () => {
    const selectedMembersData = members.filter(m => selectedMembers.includes(m.id));
    onExportCSV(selectedMembersData);
  };

  if (!isOpen) return null;

  // Filter members based on search term
  const filteredMembers = members.filter(member => 
    member.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    member.number?.includes(searchTerm)
  );

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.7)' }}>
      <div className="modal-dialog modal-xl modal-dialog-centered">
        <div className="modal-content border-0 shadow-lg">
          {/* Enhanced Header */}
          <div className="modal-header" style={{ background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)' }}>
            <div className="d-flex align-items-center">
              <div className="bg-white bg-opacity-25 rounded-circle p-3 me-3 shadow-sm">
                <FaUserPlus size={24} className="text-white" />
              </div>
              <div>
                <h4 className="modal-title text-dark mb-1 fw-bold">Save Group Members as Customers</h4>
                <p className="text-dark-50 mb-0 small">
                  <FaLayerGroup className="me-1" />
                  Group: <span className="fw-semibold">{groupName}</span>
                </p>
              </div>
            </div>
            <button 
              type="button" 
              className="btn-close btn-close-white shadow-sm" 
              onClick={onClose}
              style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }}
            ></button>
          </div>

          <div className="modal-body p-4">
            {/* Stats Cards */}
            <div className="row mb-4">
              <div className="col-md-4">
                <div className="card border-0 bg-primary bg-opacity-10 h-100">
                  <div className="card-body text-center py-3">
                    <FaUsers className="text-primary mb-2" size={24} />
                    <div className="h4 text-primary mb-0">{members.length}</div>
                    <small className="text-muted">Total Members</small>
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card border-0 bg-success bg-opacity-10 h-100">
                  <div className="card-body text-center py-3">
                    <FaUserCheck className="text-success mb-2" size={24} />
                    <div className="h4 text-success mb-0">{selectedMembers.length}</div>
                    <small className="text-muted">Selected</small>
                  </div>
                </div>
              </div>
              <div className="col-md-4">
                <div className="card border-0 bg-warning bg-opacity-10 h-100">
                  <div className="card-body text-center py-3">
                    <FaCrown className="text-warning mb-2" size={24} />
                    <div className="h4 text-warning mb-0">{members.filter(m => m.isAdmin).length}</div>
                    <small className="text-muted">Admins</small>
                  </div>
                </div>
              </div>
            </div>

            {/* Member Selection Section */}
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-light border-0">
                <div className="d-flex justify-content-between align-items-center">
                  <h6 className="mb-0 fw-semibold text-dark">
                    <FaUserCog className="me-2 text-primary" />
                    Select Members ({selectedMembers.length} of {filteredMembers.length})
                  </h6>
                  <div className="d-flex gap-2 align-items-center">
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="selectAll"
                        checked={selectAll}
                        onChange={handleSelectAll}
                      />
                      <label className="form-check-label fw-semibold" htmlFor="selectAll">
                        Select All
                      </label>
                    </div>
                  </div>
                </div>
              </div>
              <div className="card-body">
                {/* Search Bar */}
                <div className="mb-3">
                  <div className="input-group">
                    <span className="input-group-text border-end-0 bg-transparent">
                      <FaSearch className="text-muted" />
                    </span>
                    <input
                      type="text"
                      className="form-control border-start-0 ps-0"
                      placeholder="Search members by name or number..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                </div>

                {/* Members List */}
                <div 
                  className="border rounded-3 p-3 bg-light" 
                  style={{ maxHeight: '320px', overflowY: 'auto' }}
                >
                  {filteredMembers.length === 0 ? (
                    <div className="text-center py-4 text-muted">
                      <FaExclamationTriangle className="mb-2" size={24} />
                      <div>No members found</div>
                      <small>Try adjusting your search criteria</small>
                    </div>
                  ) : (
                    filteredMembers.map((member) => (
                      <div key={member.id} className="d-flex align-items-center p-3 mb-2 bg-white rounded-3 shadow-sm border">
                        <div className="form-check me-3">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            id={`member-${member.id}`}
                            checked={selectedMembers.includes(member.id)}
                            onChange={() => handleMemberToggle(member.id)}
                          />
                        </div>
                        <div className="flex-grow-1">
                          <div className="d-flex align-items-center">
                            <div className="bg-primary bg-opacity-10 rounded-circle p-2 me-3">
                              {member.isAdmin ? (
                                <FaCrown className="text-warning" size={16} />
                              ) : (
                                <FaUserCheck className="text-primary" size={16} />
                              )}
                            </div>
                            <div>
                              <div className="fw-semibold text-dark">
                                {member.name || 'Unknown Member'}
                                {member.isAdmin && (
                                  <span className="badge bg-warning text-dark ms-2 small">
                                    <FaCrown className="me-1" size={10} />
                                    Admin
                                  </span>
                                )}
                              </div>
                              <small className="text-muted">
                                <FaBolt className="me-1" />
                                {member.number}
                              </small>
                            </div>
                          </div>
                        </div>
                        <div className="text-end">
                          {selectedMembers.includes(member.id) ? (
                            <FaCheckCircle className="text-success" size={20} />
                          ) : (
                            <FaTimesCircle className="text-muted opacity-50" size={20} />
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Assignment Section */}
            <div className="row g-4">
              {/* Label Assignment */}
              <div className="col-md-6">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-header bg-light border-0">
                    <h6 className="mb-0 fw-semibold text-dark">
                      <FaTag className="me-2 text-info" />
                      Assign Label
                    </h6>
                  </div>
                  <div className="card-body">
                    <select
                      className="form-select mb-3"
                      value={selectedLabelId}
                      onChange={(e) => setSelectedLabelId(e.target.value)}
                    >
                      <option value="">
                        <FaInfoCircle className="me-1" />
                        Choose a label (Optional)
                      </option>
                      {labels.map(label => (
                        <option key={label.id} value={label.id}>{label.name}</option>
                      ))}
                    </select>
                    
                    <button
                      type="button"
                      className={`btn btn-outline-info w-100 ${showNewLabelForm ? 'active' : ''}`}
                      onClick={() => setShowNewLabelForm(!showNewLabelForm)}
                    >
                      <FaPlus className="me-2" />
                      Create New Label
                    </button>

                    {showNewLabelForm && (
                      <div className="mt-3 p-3 border rounded-3 bg-info bg-opacity-5">
                        <div className="input-group">
                          <span className="input-group-text bg-info text-white">
                            <FaTag />
                          </span>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Enter label name..."
                            value={newLabelName}
                            onChange={(e) => setNewLabelName(e.target.value)}
                          />
                          <button
                            className="btn btn-info"
                            type="button"
                            onClick={handleCreateLabel}
                            disabled={!newLabelName.trim()}
                          >
                            <FaCheck className="me-1" />
                            Create
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Group Assignment */}
              <div className="col-md-6">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-header bg-light border-0">
                    <h6 className="mb-0 fw-semibold text-dark">
                      <FaUsers className="me-2 text-warning" />
                      Assign Group
                    </h6>
                  </div>
                  <div className="card-body">
                    <select
                      className="form-select mb-3"
                      value={selectedGroupId}
                      onChange={(e) => setSelectedGroupId(e.target.value)}
                    >
                      <option value="">
                        <FaInfoCircle className="me-1" />
                        Choose a group (Optional)
                      </option>
                      {groups.map(group => (
                        <option key={group.id} value={group.id}>{group.name}</option>
                      ))}
                    </select>
                    
                    <button
                      type="button"
                      className={`btn btn-outline-warning w-100 ${showNewGroupForm ? 'active' : ''}`}
                      onClick={() => setShowNewGroupForm(!showNewGroupForm)}
                    >
                      <FaPlus className="me-2" />
                      Create New Group
                    </button>

                    {showNewGroupForm && (
                      <div className="mt-3 p-3 border rounded-3 bg-warning bg-opacity-5">
                        <div className="input-group mb-2">
                          <span className="input-group-text bg-warning text-dark">
                            <FaUsers />
                          </span>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Group name..."
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                          />
                        </div>
                        <textarea
                          className="form-control mb-2"
                          placeholder="Group description (optional)..."
                          rows="2"
                          value={newGroupDescription}
                          onChange={(e) => setNewGroupDescription(e.target.value)}
                        />
                        <button
                          className="btn btn-warning w-100"
                          type="button"
                          onClick={handleCreateGroup}
                          disabled={!newGroupName.trim()}
                        >
                          <FaCheck className="me-1" />
                          Create Group
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Footer */}
          <div className="modal-footer border-0 bg-light p-4">
            <div className="d-flex justify-content-between w-100 align-items-center">
              <div className="text-muted small">
                <FaInfoCircle className="me-1" />
                {selectedMembers.length} member{selectedMembers.length !== 1 ? 's' : ''} selected
              </div>
              <div className="d-flex gap-2">
                <button 
                  type="button" 
                  className="btn btn-outline-secondary px-4 d-flex align-items-center" 
                  onClick={onClose}
                >
                  <FaTimes className="me-2" />
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-outline-primary px-4 d-flex align-items-center"
                  onClick={handleExport}
                  disabled={selectedMembers.length === 0}
                >
                  <FaFileExport className="me-2" />
                  Export CSV ({selectedMembers.length})
                </button>
                <button
                  type="button"
                  className="btn btn-success px-4 d-flex align-items-center shadow-sm"
                  onClick={handleSave}
                  disabled={selectedMembers.length === 0 || isSaving}
                  style={{ minWidth: '160px' }}
                >
                  {isSaving ? (
                    <>
                      <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <FaSave className="me-2" />
                      Save as Customers ({selectedMembers.length})
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SaveAsCustomersModal;