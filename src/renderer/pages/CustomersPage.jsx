import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { FaPlus, FaEdit, FaTrash, FaDownload, FaUpload, FaSearch, FaUser, FaTag, FaUsers, FaCog, FaExclamationTriangle, FaCheckCircle, FaCalendarAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { customerService, labelService, groupService } from '../services/database';
import AddCustomerModal from '../components/AddCustomerModal';
import EditCustomerModal from '../components/EditCustomerModal';
import ImportModal from '../components/ImportModal';
import CreateLabelModal from '../components/CreateLabelModal';
import EditLabelModal from '../components/EditLabelModal';
import CreateGroupModal from '../components/CreateGroupModal';
import EditGroupModal from '../components/EditGroupModal';

const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [labels, setLabels] = useState([]);
  const [groups, setGroups] = useState([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isCreateLabelModalOpen, setIsCreateLabelModalOpen] = useState(false);
  const [isEditLabelModalOpen, setIsEditLabelModalOpen] = useState(false);
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
  const [isEditGroupModalOpen, setIsEditGroupModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedLabel, setSelectedLabel] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterLabel, setFilterLabel] = useState('');
  const [filterGroup, setFilterGroup] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(20);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [newCustomersThisMonth, setNewCustomersThisMonth] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [customersData, labelsData, groupsData] = await Promise.all([
        customerService.getAll(),
        labelService.getAll(),
        groupService.getAll()
      ]);
      // Sort customers by created_at DESC (latest first)
      const sortedCustomers = customersData.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      setCustomers(sortedCustomers);
      setLabels(labelsData);
      setGroups(groupsData);
      
      // Calculate new customers this month
      const now = new Date();
      const thisMonth = now.getMonth();
      const thisYear = now.getFullYear();
      const newCustomersThisMonth = customersData.filter(customer => {
        const custDate = new Date(customer.created_at);
        return custDate.getMonth() === thisMonth && custDate.getFullYear() === thisYear;
      }).length;
      setNewCustomersThisMonth(newCustomersThisMonth);
      
      // Reset to first page when data is reloaded
      setCurrentPage(1);
      // toast.success('Data loaded successfully');
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomer = async (newCustomer) => {
    try {
      await customerService.create(newCustomer);
      await loadData();
      setIsAddModalOpen(false);
      toast.success('Customer added successfully');
    } catch (error) {
      console.error('Error adding customer:', error);
      toast.error('Failed to add customer. Please try again.');
    }
  };

  const handleEditCustomer = async (updatedCustomer) => {
    try {
      await customerService.update(selectedCustomer.id, updatedCustomer);
      await loadData();
      setIsEditModalOpen(false);
      setSelectedCustomer(null);
      toast.success('Customer updated successfully');
    } catch (error) {
      console.error('Error updating customer:', error);
      toast.error('Failed to update customer. Please try again.');
    }
  };

  const handleDeleteCustomer = async (customerId) => {
    if (window.confirm('Are you sure you want to delete this customer? This action cannot be undone.')) {
      try {
        await customerService.delete(customerId);
        await loadData();
        toast.success('Customer deleted successfully');
      } catch (error) {
        console.error('Error deleting customer:', error);
        toast.error('Failed to delete customer. Please try again.');
      }
    }
  };

  const handleOpenEditModal = (customer) => {
    setSelectedCustomer(customer);
    setIsEditModalOpen(true);
  };

  const handleCloseAddModal = () => {
    setIsAddModalOpen(false);
  };

  const handleCloseEditModal = () => {
    setIsEditModalOpen(false);
  };

  const handleCloseImportModal = () => {
    setIsImportModalOpen(false);
  };

  // Label handlers
  const handleCreateLabel = async (newLabel) => {
    try {
      await labelService.create(newLabel.name, newLabel.color);
      await loadData();
      setIsCreateLabelModalOpen(false);
      toast.success(`Label "${newLabel.name}" created successfully`);
    } catch (error) {
      console.error('Error creating label:', error);
      toast.error(error.message || 'Failed to create label. Please try again.');
      throw error; // Re-throw to let modal handle the error display
    }
  };

  const handleEditLabel = async (updatedLabel) => {
    try {
      await labelService.update(updatedLabel.id, updatedLabel.name, updatedLabel.color);
      await loadData();
      setIsEditLabelModalOpen(false);
      setSelectedLabel(null);
      toast.success(`Label "${updatedLabel.name}" updated successfully`);
    } catch (error) {
      console.error('Error updating label:', error);
      toast.error(error.message || 'Failed to update label. Please try again.');
      throw error; // Re-throw to let modal handle the error display
    }
  };

  const handleDeleteLabel = async (labelId) => {
    const label = labels.find(l => l.id === labelId);
    const customersWithLabel = customers.filter(c => c.label_id === labelId);

    if (customersWithLabel.length > 0) {
      toast.error(`Cannot delete label "${label?.name}". It is assigned to ${customersWithLabel.length} customer(s). Please remove the label from all customers first.`);
      return;
    }

    if (window.confirm(`Are you sure you want to delete the label "${label?.name}"? This action cannot be undone.`)) {
      try {
        await labelService.delete(labelId);
        await loadData();
        toast.success(`Label "${label?.name}" deleted successfully`);
      } catch (error) {
        console.error('Error deleting label:', error);
        toast.error(`Failed to delete label: ${error.message || 'Please try again.'}`);
      }
    }
  };

  const handleOpenEditLabelModal = (label) => {
    setSelectedLabel(label);
    setIsEditLabelModalOpen(true);
  };

  const handleCloseCreateLabelModal = () => {
    setIsCreateLabelModalOpen(false);
  };

  const handleCloseEditLabelModal = () => {
    setIsEditLabelModalOpen(false);
    setSelectedLabel(null);
  };

  // Group handlers
  const handleCreateGroup = async (newGroup) => {
    try {
      await groupService.create(newGroup.name, newGroup.description);
      await loadData();
      setIsCreateGroupModalOpen(false);
      toast.success(`Group "${newGroup.name}" created successfully`);
    } catch (error) {
      console.error('Error creating group:', error);
      toast.error(`Failed to create group: ${error.message || 'Please try again.'}`);
    }
  };

  const handleEditGroup = async (updatedGroup) => {
    try {
      await groupService.update(updatedGroup.id, updatedGroup.name, updatedGroup.description);
      await loadData();
      setIsEditGroupModalOpen(false);
      setSelectedGroup(null);
      toast.success(`Group "${updatedGroup.name}" updated successfully`);
    } catch (error) {
      console.error('Error updating group:', error);
      toast.error('Failed to update group. Please try again.');
    }
  };

  const handleDeleteGroup = async (groupId) => {
    const group = groups.find(g => g.id === groupId);
    const customersWithGroup = customers.filter(c => c.group_id === groupId);

    if (customersWithGroup.length > 0) {
      toast.error(`Cannot delete group "${group?.name}". It is assigned to ${customersWithGroup.length} customer(s). Please remove the group from all customers first.`);
      return;
    }

    if (window.confirm(`Are you sure you want to delete the group "${group?.name}"? This action cannot be undone.`)) {
      try {
        await groupService.delete(groupId);
        await loadData();
        toast.success(`Group "${group?.name}" deleted successfully`);
      } catch (error) {
        console.error('Error deleting group:', error);
        toast.error(`Failed to delete group: ${error.message || 'Please try again.'}`);
      }
    }
  };

  const handleOpenEditGroupModal = (group) => {
    setSelectedGroup(group);
    setIsEditGroupModalOpen(true);
  };

  const handleCloseCreateGroupModal = () => {
    setIsCreateGroupModalOpen(false);
  };

  const handleCloseEditGroupModal = () => {
    setIsEditGroupModalOpen(false);
    setSelectedGroup(null);
  };

  const handleImport = async (importedCustomers) => {
    try {
      for (const customer of importedCustomers) {
        await customerService.create(customer);
      }
      await loadData();
      setIsImportModalOpen(false);
      toast.success(`${importedCustomers.length} customers imported successfully`);
    } catch (error) {
      console.error('Error importing customers:', error);
      toast.error('Failed to import customers. Please check your data and try again.');
    }
  };

  const handleExport = () => {
    const csv = Papa.unparse(customers.map(customer => ({
      name: customer.name,
      email: customer.email || '',
      phone: customer.phone,
      label: customer.label_name || '',
      group: customer.group_name || '',
      notes: customer.notes || ''
    })));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', 'customers.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredCustomers = customers.filter((customer) => {
    const matchesSearch = !searchQuery ||
      customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.phone.includes(searchQuery) ||
      customer.label_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.group_name?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesLabel = !filterLabel || customer.label_name === filterLabel;
    const matchesGroup = !filterGroup || customer.group_name === filterGroup;

    return matchesSearch && matchesLabel && matchesGroup;
  });

  // Pagination logic
  const totalPages = Math.ceil(filteredCustomers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCustomers = filteredCustomers.slice(startIndex, endIndex);

  // Reset to first page and clear selections when filters change
  useEffect(() => {
    setCurrentPage(1);
    setSelectedCustomers([]);
  }, [searchQuery, filterLabel, filterGroup]);

  // Reset to first page if current page is out of bounds
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [currentPage, totalPages]);

  // Pagination handlers
  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleSelectCustomer = (customerId) => {
    setSelectedCustomers(prevSelected => {
      if (prevSelected.includes(customerId)) {
        return prevSelected.filter(id => id !== customerId);
      } else {
        return [...prevSelected, customerId];
      }
    });
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const allCustomerIdsOnPage = paginatedCustomers.map(c => c.id);
      setSelectedCustomers(allCustomerIdsOnPage);
    } else {
      setSelectedCustomers([]);
    }
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Are you sure you want to delete ${selectedCustomers.length} customers? This action cannot be undone.`)) {
      try {
        for (const customerId of selectedCustomers) {
          await customerService.delete(customerId);
        }
        await loadData();
        const count = selectedCustomers.length;
        setSelectedCustomers([]);
        toast.success(`${count} customers deleted successfully`);
      } catch (error) {
        console.error('Error deleting customers:', error);
        toast.error('Failed to delete customers.');
      }
    }
  };

  const handleBulkUpdateLabel = async (labelId) => {
    const label = labels.find(l => l.id === labelId);
    const labelName = label ? `"${label.name}"` : 'no label';
    if (window.confirm(`Are you sure you want to set the label to ${labelName} for ${selectedCustomers.length} customers?`)) {
      try {
        const customersToUpdate = customers.filter(c => selectedCustomers.includes(c.id));
        for (const customer of customersToUpdate) {
          const updatedData = {
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            notes: customer.notes,
            group_id: customer.group_id,
            label_id: labelId,
          };
          await customerService.update(customer.id, updatedData);
        }
        await loadData();
        const count = selectedCustomers.length;
        setSelectedCustomers([]);
        toast.success(`Label updated for ${count} customers.`);
      } catch (error) {
        console.error('Error updating labels:', error);
        toast.error('Failed to update labels.');
      }
    }
  };

  const handleBulkUpdateGroup = async (groupId) => {
    const group = groups.find(g => g.id === groupId);
    const groupName = group ? `"${group.name}"` : 'no group';
    if (window.confirm(`Are you sure you want to set the group to ${groupName} for ${selectedCustomers.length} customers?`)) {
      try {
        const customersToUpdate = customers.filter(c => selectedCustomers.includes(c.id));
        for (const customer of customersToUpdate) {
          const updatedData = {
            name: customer.name,
            email: customer.email,
            phone: customer.phone,
            notes: customer.notes,
            label_id: customer.label_id,
            group_id: groupId,
          };
          await customerService.update(customer.id, updatedData);
        }
        await loadData();
        const count = selectedCustomers.length;
        setSelectedCustomers([]);
        toast.success(`Group updated for ${count} customers.`);
      } catch (error) {
        console.error('Error updating groups:', error);
        toast.error('Failed to update groups.');
      }
    }
  };

  if (loading) {
    return (
      <div className="container-fluid d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading customers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      {/* Header */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h2 mb-0">Customer Management</h1>
          <p className="text-muted mb-0">Manage your customers, labels, and groups</p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <small className="text-muted me-3">Total: {customers.length} customers</small>
          <div className="btn-group">
            <button className="btn btn-outline-primary btn-sm" onClick={() => setIsImportModalOpen(true)} title="Import Customers">
              <FaUpload className="me-1" />
              Import
            </button>
            <button className="btn btn-outline-secondary btn-sm" onClick={handleExport} title="Export Customers">
              <FaDownload className="me-1" />
              Export
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setIsAddModalOpen(true)}>
              <FaPlus className="me-1" />
              Add Customer
            </button>
          </div>
          <button className="btn btn-outline-primary btn-sm ms-2" onClick={loadData}>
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
                  <FaUser className="text-primary" size={20} />
                </div>
              </div>
              <div className="flex-grow-1">
                <h5 className="card-title mb-1 fw-bold text-primary">{customers.length}</h5>
                <p className="card-text small text-muted mb-1">Total Customers</p>
                <small className="text-success fw-semibold">
                  <i className="fas fa-arrow-up me-1"></i>Active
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
                  <FaTag className="text-success" size={20} />
                </div>
              </div>
              <div className="flex-grow-1">
                <h5 className="card-title mb-1 fw-bold text-success">{labels.length}</h5>
                <p className="card-text small text-muted mb-1">Labels</p>
                <small className="text-info fw-semibold">
                  <i className="fas fa-tags me-1"></i>Categories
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
                  <FaUsers className="text-info" size={20} />
                </div>
              </div>
              <div className="flex-grow-1">
                <h5 className="card-title mb-1 fw-bold text-info">{groups.length}</h5>
                <p className="card-text small text-muted mb-1">Groups</p>
                <small className="text-warning fw-semibold">
                  <i className="fas fa-users me-1"></i>Segments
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
                  <FaCalendarAlt className="text-warning" size={20} />
                </div>
              </div>
              <div className="flex-grow-1">
                <h5 className="card-title mb-1 fw-bold text-warning">{newCustomersThisMonth}</h5>
                <p className="card-text small text-muted mb-1">New This Month</p>
                <small className="text-primary fw-semibold">
                  <i className="fas fa-calendar-plus me-1"></i>This Month
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}

      {/* Filters */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-light border-0 py-3">
          <div className="d-flex align-items-center">
            <FaSearch className="text-primary me-2" />
            <h6 className="mb-0 fw-bold text-primary">Filters & Search</h6>
          </div>
        </div>
        <div className="card-body">
          <div className="row g-3">
            <div className="col-lg-4 col-md-6">
              <label className="form-label fw-semibold text-muted small mb-2">Search Customers</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0">
                  <FaSearch className="text-muted" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 ps-0"
                  placeholder="Search by name, email, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            <div className="col-lg-4 col-md-6">
              <label className="form-label fw-semibold text-muted small mb-2">Filter by Label</label>
              <select
                className="form-select"
                value={filterLabel}
                onChange={(e) => setFilterLabel(e.target.value)}
              >
                <option value="">All Labels</option>
                {labels.map(label => (
                  <option key={label.id} value={label.name}>{label.name}</option>
                ))}
              </select>
            </div>
            <div className="col-lg-4 col-md-12">
              <label className="form-label fw-semibold text-muted small mb-2">Filter by Group</label>
              <select
                className="form-select"
                value={filterGroup}
                onChange={(e) => setFilterGroup(e.target.value)}
              >
                <option value="">All Groups</option>
                {groups.map(group => (
                  <option key={group.id} value={group.name}>{group.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>



      {/* Bulk Actions Bar */}
      {selectedCustomers.length > 0 && (
        <div className="card border-0 shadow-sm mb-4 sticky-top" style={{ top: '10px', zIndex: 1020 }}>
          <div className="card-body d-flex flex-wrap justify-content-between align-items-center p-3">
            <div className="mb-2 mb-md-0">
              <span className="fw-bold text-primary">{selectedCustomers.length}</span> customer(s) selected
            </div>
            <div className="d-flex gap-2 flex-wrap">
              <div className="dropdown">
                <button className="btn btn-outline-secondary btn-sm dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                  <FaTag className="me-1" /> Change Label
                </button>
                <ul className="dropdown-menu">
                  {labels.map(label => (
                    <li key={label.id}><a className="dropdown-item" href="#" onClick={(e) => {e.preventDefault(); handleBulkUpdateLabel(label.id)}}>{label.name}</a></li>
                  ))}
                  {labels.length > 0 && <li><hr className="dropdown-divider" /></li>}
                  <li><a className="dropdown-item text-danger" href="#" onClick={(e) => {e.preventDefault(); handleBulkUpdateLabel(null)}}>Remove Label</a></li>
                </ul>
              </div>
              <div className="dropdown">
                <button className="btn btn-outline-secondary btn-sm dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                  <FaUsers className="me-1" /> Change Group
                </button>
                <ul className="dropdown-menu">
                  {groups.map(group => (
                    <li key={group.id}><a className="dropdown-item" href="#" onClick={(e) => {e.preventDefault(); handleBulkUpdateGroup(group.id)}}>{group.name}</a></li>
                  ))}
                  {groups.length > 0 && <li><hr className="dropdown-divider" /></li>}
                  <li><a className="dropdown-item text-danger" href="#" onClick={(e) => {e.preventDefault(); handleBulkUpdateGroup(null)}}>Remove Group</a></li>
                </ul>
              </div>
              <button className="btn btn-danger btn-sm" onClick={handleBulkDelete}>
                <FaTrash className="me-1" /> Delete ({selectedCustomers.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customers Table */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-header bg-white border-0 py-3">
          <div className="d-flex align-items-center justify-content-between">
            <div className="d-flex align-items-center">
              <FaUser className="text-primary me-2" />
              <h6 className="mb-0 fw-bold text-primary">Customers</h6>
              <span className="badge bg-primary ms-2 rounded-pill">{filteredCustomers.length}</span>
            </div>
          </div>
        </div>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover table-striped mb-0">
              <thead className="table-light">
                <tr>
                  <th className="border-0 py-3 px-3 text-center" style={{ width: '50px' }}>
                    <input
                      type="checkbox"
                      className="form-check-input"
                      onChange={handleSelectAll}
                      checked={paginatedCustomers.length > 0 && paginatedCustomers.every(c => selectedCustomers.includes(c.id))}
                      title="Select all on page"
                    />
                  </th>
                  <th className="border-0 fw-semibold text-muted small py-3 px-4">Name</th>
                  <th className="border-0 fw-semibold text-muted small py-3 px-4">Email</th>
                  <th className="border-0 fw-semibold text-muted small py-3 px-4">Phone</th>
                  <th className="border-0 fw-semibold text-muted small py-3 px-4">Label</th>
                  <th className="border-0 fw-semibold text-muted small py-3 px-4">Group</th>
                  <th className="border-0 fw-semibold text-muted small py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedCustomers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-5">
                      <div className="py-4">
                        <FaUser size={48} className="text-muted mb-3 opacity-50" />
                        <h5 className="text-muted mb-2">No customers found</h5>
                        <p className="text-muted small mb-3">Try adjusting your filters or add your first customer</p>
                        <button
                          className="btn btn-primary btn-sm px-4"
                          onClick={() => setIsAddModalOpen(true)}
                        >
                          <FaPlus className="me-2" />
                          Add Your First Customer
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedCustomers.map((customer) => (
                    <tr key={customer.id} className={`align-middle ${selectedCustomers.includes(customer.id) ? 'table-active' : ''}`}>
                      <td className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={selectedCustomers.includes(customer.id)}
                          onChange={() => handleSelectCustomer(customer.id)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="d-flex align-items-center">
                          <div
                            className="bg-primary bg-opacity-10 text-primary rounded-circle d-flex align-items-center justify-content-center fw-bold me-3 flex-shrink-0"
                            style={{ width: '36px', height: '36px', fontSize: '14px' }}
                          >
                            {customer.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="fw-semibold text-dark">{customer.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-muted small">{customer.email || '-'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="badge bg-light text-dark border">
                          +91 {customer.phone}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {customer.label_name ? (
                          <span
                            className="badge border-0"
                            style={{
                              backgroundColor: `${customer.label_color}20`,
                              color: customer.label_color,
                              border: `1px solid ${customer.label_color}40`
                            }}
                          >
                            {customer.label_name}
                          </span>
                        ) : (
                          <span className="text-muted small">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-muted small">{customer.group_name || '-'}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="btn-group btn-group-sm" role="group">
                          <button
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => handleOpenEditModal(customer)}
                            title="Edit Customer"
                          >
                            <FaEdit />
                          </button>
                          <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => handleDeleteCustomer(customer.id)}
                            title="Delete Customer"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body py-3">
            <div className="d-flex align-items-center justify-content-between">
              <div className="text-muted small">
                Showing {startIndex + 1}-{Math.min(endIndex, filteredCustomers.length)} of {filteredCustomers.length} customers
              </div>
              <nav aria-label="Customer pagination">
                <ul className="pagination pagination-sm mb-0">
                  <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                    <button
                      className="page-link"
                      onClick={handlePrevPage}
                      disabled={currentPage === 1}
                      aria-label="Previous"
                    >
                      <FaChevronLeft className="me-1" />
                      Previous
                    </button>
                  </li>

                  {/* Page numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <li key={pageNum} className={`page-item ${currentPage === pageNum ? 'active' : ''}`}>
                        <button
                          className="page-link"
                          onClick={() => handlePageChange(pageNum)}
                        >
                          {pageNum}
                        </button>
                      </li>
                    );
                  })}

                  <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                    <button
                      className="page-link"
                      onClick={handleNextPage}
                      disabled={currentPage === totalPages}
                      aria-label="Next"
                    >
                      Next
                      <FaChevronRight className="ms-1" />
                    </button>
                  </li>
                </ul>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* Labels & Groups Management */}
      <div className="card border-0 shadow-sm">
        <div className="card-header bg-white border-0 py-3">
          <div className="d-flex align-items-center">
            <FaCog className="text-primary me-2" />
            <h6 className="mb-0 fw-bold text-primary">Manage Labels & Groups</h6>
          </div>
        </div>
        <div className="card-body">
          <div className="row g-4">
            {/* Labels Section */}
            <div className="col-lg-6">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div className="d-flex align-items-center">
                  <FaTag className="text-success me-2" />
                  <h6 className="mb-0 fw-bold text-success">Labels</h6>
                  <span className="badge bg-success ms-2 rounded-pill small">{labels.length}</span>
                </div>
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => setIsCreateLabelModalOpen(true)}
                  title="Add New Label"
                >
                  <FaPlus className="me-1" />
                  Add Label
                </button>
              </div>
              <div className="row g-2">
                {labels.length === 0 ? (
                  <div className="col-12">
                    <div className="text-center py-4 border border-2 border-dashed rounded">
                      <FaTag className="text-muted mb-2" size={24} />
                      <p className="text-muted small mb-2">No labels created yet</p>
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => setIsCreateLabelModalOpen(true)}
                      >
                        <FaPlus className="me-1" />
                        Create First Label
                      </button>
                    </div>
                  </div>
                ) : (
                  labels.map(label => (
                    <div key={label.id} className="col-md-6">
                      <div className="card border h-100">
                        <div className="card-body p-3 d-flex align-items-center justify-content-between">
                          <div className="d-flex align-items-center flex-grow-1">
                            <span
                              className="badge border-0 me-2 flex-shrink-0"
                              style={{
                                backgroundColor: label.color,
                                color: '#fff',
                                minWidth: '60px',
                                fontSize: '12px'
                              }}
                            >
                              {label.name}
                            </span>
                          </div>
                          <div className="d-flex gap-1">
                            <button
                              className="btn btn-outline-warning btn-sm"
                              onClick={() => handleOpenEditLabelModal(label)}
                              title="Edit Label"
                            >
                              <FaEdit size={12} />
                            </button>
                            <button
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => handleDeleteLabel(label.id)}
                              title="Delete Label"
                            >
                              <FaTrash size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Groups Section */}
            <div className="col-lg-6">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <div className="d-flex align-items-center">
                  <FaUsers className="text-info me-2" />
                  <h6 className="mb-0 fw-bold text-info">Groups</h6>
                  <span className="badge bg-info ms-2 rounded-pill small">{groups.length}</span>
                </div>
                <button
                  className="btn btn-info btn-sm"
                  onClick={() => setIsCreateGroupModalOpen(true)}
                  title="Add New Group"
                >
                  <FaPlus className="me-1" />
                  Add Group
                </button>
              </div>
              <div className="row g-2">
                {groups.length === 0 ? (
                  <div className="col-12">
                    <div className="text-center py-4 border border-2 border-dashed rounded">
                      <FaUsers className="text-muted mb-2" size={24} />
                      <p className="text-muted small mb-2">No groups created yet</p>
                      <button
                        className="btn btn-info btn-sm"
                        onClick={() => setIsCreateGroupModalOpen(true)}
                      >
                        <FaPlus className="me-1" />
                        Create First Group
                      </button>
                    </div>
                  </div>
                ) : (
                  groups.map(group => (
                    <div key={group.id} className="col-md-6">
                      <div className="card border h-100">
                        <div className="card-body p-3">
                          <div className="d-flex align-items-start justify-content-between mb-2">
                            <div className="d-flex align-items-center flex-grow-1 me-2">
                              <FaUsers className="text-info me-2 flex-shrink-0" size={16} />
                              <div className="flex-grow-1 min-w-0">
                                <div className="fw-semibold text-dark small mb-1">{group.name}</div>
                                {group.description && (
                                  <div className="text-muted small text-truncate" title={group.description}>
                                    {group.description}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="d-flex gap-1 flex-shrink-0">
                              <button
                                className="btn btn-outline-warning btn-sm"
                                onClick={() => handleOpenEditGroupModal(group)}
                                title="Edit Group"
                              >
                                <FaEdit size={12} />
                              </button>
                              <button
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => handleDeleteGroup(group.id)}
                                title="Delete Group"
                              >
                                <FaTrash size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Modals */}
      <AddCustomerModal
        isOpen={isAddModalOpen}
        onClose={handleCloseAddModal}
        onAddCustomer={handleAddCustomer}
        labels={labels}
        groups={groups}
      />
      <EditCustomerModal
        isOpen={isEditModalOpen}
        onClose={handleCloseEditModal}
        onEditCustomer={handleEditCustomer}
        customer={selectedCustomer}
        labels={labels}
        groups={groups}
      />
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={handleCloseImportModal}
        onImport={handleImport}
        labels={labels}
        groups={groups}
      />
      <CreateLabelModal
        isOpen={isCreateLabelModalOpen}
        onClose={handleCloseCreateLabelModal}
        onCreateLabel={handleCreateLabel}
      />
      <EditLabelModal
        isOpen={isEditLabelModalOpen}
        onClose={handleCloseEditLabelModal}
        onEditLabel={handleEditLabel}
        label={selectedLabel}
      />
      <CreateGroupModal
        isOpen={isCreateGroupModalOpen}
        onClose={handleCloseCreateGroupModal}
        onCreateGroup={handleCreateGroup}
      />
      <EditGroupModal
        isOpen={isEditGroupModalOpen}
        onClose={handleCloseEditGroupModal}
        onEditGroup={handleEditGroup}
        group={selectedGroup}
      />
    </div>
  );
};

export default CustomersPage;
