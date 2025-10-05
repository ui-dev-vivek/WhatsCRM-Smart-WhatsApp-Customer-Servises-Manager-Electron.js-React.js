
import React, { useEffect } from 'react';
import QRCode from 'react-qr-code';

const QRCodeModal = ({ qr, onClose, isAuthenticated, userName }) => {
  useEffect(() => {
    console.log('QRCodeModal received QR:', qr ? 'present' : 'empty');
    console.log('QR Code length:', qr ? qr.length : 0);
    if (qr && qr.length > 0) {
      console.log('QR Code preview:', qr.substring(0, 50) + '...');
    }
  }, [qr]);

  if (isAuthenticated) {
    return (
      <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <div className="modal-header bg-success text-white">
              <h5 className="modal-title">
                <i className="fab fa-whatsapp me-2"></i>
                WhatsApp Connected
              </h5>
              <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
            </div>
            <div className="modal-body text-center">
              <div className="mb-4">
                <div className="text-success" style={{ fontSize: '4rem' }}>
                  <i className="fab fa-whatsapp"></i>
                </div>
              </div>
              <div className="alert alert-success">
                <h6><i className="fas fa-check-circle me-2"></i>Successfully Connected</h6>
                <p className="mb-0">
                  {userName ? `Connected as: ${userName}` : 'WhatsApp is connected and ready to use.'}
                </p>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-success" onClick={onClose}>
                Continue
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header bg-success text-white">
            <h5 className="modal-title">
              <i className="fab fa-whatsapp me-2"></i>
              Connect to WhatsApp
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose}></button>
          </div>
          <div className="modal-body text-center">
            {!qr ? (
              <div className="mb-4">
                <div className="mb-4">
                  <div className="text-muted" style={{ fontSize: '3rem' }}>
                    <i className="fab fa-whatsapp"></i>
                  </div>
                </div>
                <div className="alert alert-info">
                  <h6><i className="fas fa-spinner fa-spin me-2"></i>Please wait...</h6>
                  <p className="mb-0">Connecting to WhatsApp</p>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-4">
                  <QRCode key={qr} value={qr} size={256} />
                </div>
                <div className="alert alert-info">
                  <h6><i className="fas fa-mobile-alt me-2"></i>Scan QR Code</h6>
                  <p className="mb-0">Open WhatsApp on your phone and scan this QR code to connect your account.</p>
                </div>
                <div className="text-muted small">
                  <p><i className="fas fa-info-circle me-1"></i>This QR code will expire in a few minutes. If it doesn't work, close this modal and try again.</p>
                </div>
              </>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRCodeModal;
