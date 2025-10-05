
import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { FaTachometerAlt, FaUsers, FaFileAlt, FaPaperPlane, FaUsersCog, FaCog, FaWhatsapp, FaLink, FaChevronRight, FaComments, FaToolbox, FaFileInvoiceDollar } from 'react-icons/fa';

const Sidebar = ({ onConnectWhatsApp, isWhatsAppAuthenticated, whatsAppUser }) => {
  const [hoveredItem, setHoveredItem] = useState(null);

  const handleConnectClick = async () => {
    if (onConnectWhatsApp) {
      await onConnectWhatsApp();
    }
  };

  const navItems = [
    { to: '/', icon: FaTachometerAlt, text: 'Dashboard', end: true },
    { to: '/chat', icon: FaComments, text: 'Chat' },
    { to: '/customers', icon: FaUsers, text: 'Customers' },
    { to: '/services', icon: FaToolbox, text: 'Services' },
    { to: '/invoices', icon: FaFileInvoiceDollar, text: 'Invoices' },
    { to: '/templates', icon: FaFileAlt, text: 'Templates' },
    { to: '/bulk-messaging', icon: FaPaperPlane, text: 'Bulk Messaging' },
    { to: '/group-management', icon: FaUsersCog, text: 'Group Management' },
    { to: '/settings', icon: FaCog, text: 'Settings' },
  ];

  return (
    <>
      <aside className="sidebar-modern">
        <div className="sidebar-header-modern">
          <div className="brand-modern">
            <FaWhatsapp size={32} className="brand-icon-modern" />
            <span className="brand-text-modern">WhatsApp CRM</span>
          </div>
        </div>
        <nav className="sidebar-nav-modern">
          <ul className="nav-list-modern">
            {navItems.map((item, index) => (
              <li
                key={item.to}
                className="nav-item-modern"
                onMouseEnter={() => setHoveredItem(index)}
                onMouseLeave={() => setHoveredItem(null)}
              >
                <NavLink to={item.to} className="nav-link-modern" end={item.end}>
                  <item.icon className="nav-icon-modern" />
                  <span className="nav-text-modern">{item.text}</span>
                  {hoveredItem === index && <FaChevronRight className="nav-arrow-modern" />}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="sidebar-footer-modern">
          <div className="whatsapp-status-modern">
            {isWhatsAppAuthenticated ? (
              <div className="status-indicator-modern connected">
                <div className="status-dot-modern connected animate-pulse"></div>
                <span className="status-text-modern">
                  <strong>WhatsApp Connected</strong><br />
                  {whatsAppUser?.name ? whatsAppUser.name : 'Connected'}
                </span>
              </div>
            ) : (
              <button
                className="connect-btn-modern"
                onClick={handleConnectClick}
                onMouseEnter={(e) => e.target.style.transform = 'scale(1.05)'}
                onMouseLeave={(e) => e.target.style.transform = 'scale(1)'}
              >
                <FaLink className="connect-icon-modern" />
                Connect to WhatsApp
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
