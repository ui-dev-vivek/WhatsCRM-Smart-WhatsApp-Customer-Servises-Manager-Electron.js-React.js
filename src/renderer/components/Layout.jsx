
import React from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const Layout = ({ children, onLogout, onConnectWhatsApp, isWhatsAppAuthenticated, whatsAppUser }) => {
  return (
    <div className="app-container-modern">
      <Sidebar onConnectWhatsApp={onConnectWhatsApp} isWhatsAppAuthenticated={isWhatsAppAuthenticated} whatsAppUser={whatsAppUser} />
      <div className="main-area-modern">
        <Navbar onLogout={onLogout} />
        <main className="content-modern" >
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
