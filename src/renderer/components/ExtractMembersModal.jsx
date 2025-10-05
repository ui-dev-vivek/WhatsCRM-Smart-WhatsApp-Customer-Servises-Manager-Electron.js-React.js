import React, { useState } from 'react';
import { FaUsers, FaUserPlus, FaCrown, FaCheck } from 'react-icons/fa';

const ExtractMembersModal = ({ isOpen, onClose, group, onExtract }) => {
  const [isExtracting, setIsExtracting] = useState(false);

  if (!isOpen || !group) return null;

  // Calculate member and admin counts from available data
  const totalMembers = group.participantCount || group.participants?.length || 0;
  const adminCount = group.adminCount !== undefined ? group.adminCount :
                    (group.participants?.filter(p => p.isAdmin)?.length || null);

  const handleExtract = async () => {
    setIsExtracting(true);
    try {
      await onExtract(group.id);
    } catch (error) {
      console.error('Error extracting members:', error);
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}>
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content border-0">
          <div className="modal-header bg-info text-white">
            <h5 className="modal-title d-flex align-items-center">
              <div className="bg-white bg-opacity-25 rounded-circle p-2 me-3 d-flex align-items-center justify-content-center" style={{width: '40px', height: '40px'}}>
                <FaUserPlus className="text-info" size={18} />
              </div>
              Extract Group Members
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          <div className="modal-body">
            <div className="text-center mb-4">
              <div className="bg-info bg-opacity-10 rounded-circle d-inline-flex align-items-center justify-content-center mb-3" style={{width: '80px', height: '80px'}}>
                <FaUsers size={32} className="text-info" />
              </div>
              <h5 className="mb-2">{group.name}</h5>
              {group.description && (
                <div className="mb-3">
                  <div className="card bg-light border-0">
                    <div className="card-body py-2">
                      <small className="text-muted d-block">
                        <strong>Description</strong>
                      </small>
                      <p className="mb-0 text-dark text-start">{group.description}</p>
                    </div>
                  </div>
                </div>
              )}
              <p className="text-muted mb-0">
                This group has {totalMembers} members
                {adminCount !== null && adminCount > 0 && 
                  ` with ${adminCount} admin(s)`
                }
              </p>
            </div>

            {/* <div className="alert alert-info">
              <div className="d-flex align-items-start">
                <FaUserPlus className="text-info me-2 mt-1" />
                <div>
                  <strong>What happens next?</strong>
                  <ul className="mb-0 mt-2">
                    <li>All group members will be extracted with their names and phone numbers</li>
                    <li>You can choose to export them to CSV or save them as customers</li>
                    <li>Admin members will be marked with a crown icon</li>
                    <li>This process may take a few moments depending on group size</li>
                  </ul>
                </div>
              </div>
            </div> */}

            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <div className="card h-100 border-primary">
                  <div className="card-body text-center">
                    <FaUsers className="text-primary mb-2" size={24} />
                    <h6 className="card-title">Total Members</h6>
                    <span className="badge bg-primary fs-5">
                      {totalMembers}
                    </span>
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="card h-100 border-warning">
                  <div className="card-body text-center">
                    <FaCrown className="text-warning mb-2" size={24} />
                    <h6 className="card-title">Admins</h6>
                    <span className={`badge fs-5 ${adminCount !== null ? 'bg-warning' : 'bg-secondary'}`}>
                      {adminCount !== null ? adminCount : 'Unknown'}
                    </span>
                    {adminCount === null && (
                      <div className="mt-1">
                        <small className="text-muted">Will be detected during extraction</small>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="text-center">
              <div className="alert alert-warning mb-0">
                <FaCheck className="text-warning me-2" />
                <small>
                  <strong>Note:</strong> This action will extract member information for processing.
                  No messages will be sent to the group members.
                </small>
              </div>
            </div>
          </div>
          <div className="modal-footer border-0 bg-light">
            <button type="button" className="btn btn-outline-secondary px-4" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-info px-4 d-flex align-items-center"
              onClick={handleExtract}
              disabled={isExtracting}
            >
              {isExtracting ? (
                <>
                  <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                  Extracting...
                </>
              ) : (
                <>
                  <FaUserPlus className="me-2" size={16} />
                  Extract Members
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExtractMembersModal;