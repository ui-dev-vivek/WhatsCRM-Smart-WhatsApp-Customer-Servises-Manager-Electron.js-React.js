import React, { useState } from 'react';
import Papa from 'papaparse';
import { FaUpload, FaPlus, FaTag, FaUsers } from 'react-icons/fa';

const ImportModal = ({ isOpen, onClose, onImport, labels, groups }) => {
  const [file, setFile] = useState(null);
  const [selectedLabel, setSelectedLabel] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('');
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState('#28a745');
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [showNewLabelForm, setShowNewLabelForm] = useState(false);
  const [showNewGroupForm, setShowNewGroupForm] = useState(false);
  const [previewData, setPreviewData] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      // Preview the CSV data
      Papa.parse(selectedFile, {
        header: true,
        preview: 5, // Show first 5 rows
        complete: (results) => {
          setPreviewData(results.data);
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          alert('Error reading CSV file. Please check the format.');
        }
      });
    }
  };

  const handleImport = async () => {
    if (!file) {
      alert('Please select a file to import.');
      return;
    }

    setLoading(true);
    try {
      Papa.parse(file, {
        header: true,
        complete: async (results) => {
          const customers = [];
          const errors = [];

          for (let i = 0; i < results.data.length; i++) {
            const row = results.data[i];

            // Skip empty rows
            if (!row.name && !row.phone) continue;

            // Validate required fields
            if (!row.name || !row.name.trim()) {
              errors.push(`Row ${i + 1}: Name is required`);
              continue;
            }

            if (!row.phone || !row.phone.trim()) {
              errors.push(`Row ${i + 1}: Phone is required`);
              continue;
            }

            // Clean phone number (remove +91 if present, ensure it's numeric)
            let phone = row.phone.toString().replace(/^\+91/, '').replace(/\D/g, '');
            if (phone.length !== 10) {
              errors.push(`Row ${i + 1}: Phone number must be 10 digits`);
              continue;
            }

            // Find label and group IDs
            let labelId = null;
            let groupId = null;

            if (selectedLabel) {
              const label = labels.find(l => l.name === selectedLabel);
              if (label) labelId = label.id;
            }

            if (selectedGroup) {
              const group = groups.find(g => g.name === selectedGroup);
              if (group) groupId = group.id;
            }

            customers.push({
              name: row.name.trim(),
              email: row.email ? row.email.trim() : null,
              phone: phone,
              label_id: labelId,
              group_id: groupId,
              notes: row.notes ? row.notes.trim() : null
            });
          }

          if (errors.length > 0) {
            alert(`Import errors:\n${errors.join('\n')}`);
            return;
          }

          if (customers.length === 0) {
            alert('No valid customers found in the file.');
            return;
          }

          await onImport(customers);
          alert(`Successfully imported ${customers.length} customers!`);
          handleClose();
        },
        error: (error) => {
          console.error('Error parsing CSV:', error);
          alert('Error reading CSV file. Please check the format.');
        }
      });
    } catch (error) {
      console.error('Import error:', error);
      alert('Error importing customers: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setSelectedLabel('');
    setSelectedGroup('');
    setNewLabelName('');
    setNewLabelColor('#28a745');
    setNewGroupName('');
    setNewGroupDescription('');
    setShowNewLabelForm(false);
    setShowNewGroupForm(false);
    setPreviewData([]);
    setLoading(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
      <div className="modal-dialog modal-xl">
        <div className="modal-content">
          <div className="modal-header bg-primary text-white">
            <h5 className="modal-title">
              <FaUpload className="me-2" />
              Import Customers
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={handleClose}></button>
          </div>
          <div className="modal-body">
            <div className="row">
              {/* File Selection */}
              <div className="col-md-6">
                <div className="card h-100">
                  <div className="card-header">
                    <h6 className="mb-0">File Selection</h6>
                  </div>
                  <div className="card-body">
                    <div className="mb-3">
                      <label className="form-label">Select CSV File</label>
                      <input
                        type="file"
                        className="form-control"
                        accept=".csv"
                        onChange={handleFileChange}
                      />
                      <small className="text-muted">
                        CSV should have columns: name, phone, email (optional), notes (optional)
                      </small>
                    </div>

                    {/* Label Selection */}
                    <div className="mb-3">
                      <label className="form-label d-flex align-items-center">
                        <FaTag className="me-1" />
                        Assign Label (Optional)
                      </label>
                      <div className="d-flex gap-2">
                        <select
                          className="form-select"
                          value={selectedLabel}
                          onChange={(e) => setSelectedLabel(e.target.value)}
                        >
                          <option value="">No Label</option>
                          {labels.map(label => (
                            <option key={label.id} value={label.name}>{label.name}</option>
                          ))}
                        </select>
                        <button
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => setShowNewLabelForm(!showNewLabelForm)}
                          title="Create New Label"
                        >
                          <FaPlus />
                        </button>
                      </div>
                    </div>

                    {/* New Label Form */}
                    {showNewLabelForm && (
                      <div className="mb-3 p-3 border rounded bg-light">
                        <h6>Create New Label</h6>
                        <div className="row">
                          <div className="col-8">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Label name"
                              value={newLabelName}
                              onChange={(e) => setNewLabelName(e.target.value)}
                            />
                          </div>
                          <div className="col-4">
                            <input
                              type="color"
                              className="form-control form-control-sm"
                              value={newLabelColor}
                              onChange={(e) => setNewLabelColor(e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Group Selection */}
                    <div className="mb-3">
                      <label className="form-label d-flex align-items-center">
                        <FaUsers className="me-1" />
                        Assign Group (Optional)
                      </label>
                      <div className="d-flex gap-2">
                        <select
                          className="form-select"
                          value={selectedGroup}
                          onChange={(e) => setSelectedGroup(e.target.value)}
                        >
                          <option value="">No Group</option>
                          {groups.map(group => (
                            <option key={group.id} value={group.name}>{group.name}</option>
                          ))}
                        </select>
                        <button
                          className="btn btn-outline-primary btn-sm"
                          onClick={() => setShowNewGroupForm(!showNewGroupForm)}
                          title="Create New Group"
                        >
                          <FaPlus />
                        </button>
                      </div>
                    </div>

                    {/* New Group Form */}
                    {showNewGroupForm && (
                      <div className="mb-3 p-3 border rounded bg-light">
                        <h6>Create New Group</h6>
                        <div className="mb-2">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Group name"
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                          />
                        </div>
                        <div>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Description (optional)"
                            value={newGroupDescription}
                            onChange={(e) => setNewGroupDescription(e.target.value)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Preview */}
              <div className="col-md-6">
                <div className="card h-100">
                  <div className="card-header">
                    <h6 className="mb-0">Preview</h6>
                  </div>
                  <div className="card-body">
                    {file ? (
                      <>
                        <p className="text-success mb-3">
                          <i className="fas fa-check-circle me-1"></i>
                          File selected: {file.name}
                        </p>
                        {previewData.length > 0 && (
                          <div className="table-responsive">
                            <table className="table table-sm table-bordered">
                              <thead className="table-light">
                                <tr>
                                  <th>Name</th>
                                  <th>Phone</th>
                                  <th>Email</th>
                                </tr>
                              </thead>
                              <tbody>
                                {previewData.slice(0, 3).map((row, index) => (
                                  <tr key={index}>
                                    <td>{row.name || '-'}</td>
                                    <td>{row.phone || '-'}</td>
                                    <td>{row.email || '-'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            {previewData.length > 3 && (
                              <p className="text-muted small mt-2">
                                ... and {previewData.length - 3} more rows
                              </p>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-center text-muted py-4">
                        <FaUpload size={48} className="mb-3 opacity-50" />
                        <p>Select a CSV file to preview</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleImport}
              disabled={!file || loading}
            >
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                  Importing...
                </>
              ) : (
                <>
                  <FaUpload className="me-1" />
                  Import Customers
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImportModal;