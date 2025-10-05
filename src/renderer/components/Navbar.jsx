
import React, { useState, useEffect, useRef } from 'react';
import { FaUserCircle, FaSearch, FaClock, FaChevronDown, FaBolt } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import QuickMessageModal from './QuickMessageModal';

const Navbar = ({ onLogout }) => {
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [isQuickMessageModalOpen, setIsQuickMessageModalOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    onLogout();
    navigate('/login');
    setIsDropdownOpen(false);
  };

  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };

  return (
    <nav className="navbar-modern">
      <div className="navbar-content-modern">
        <div className={`search-container-modern ${searchFocused ? 'focused' : ''}`}>
          <FaSearch className="search-icon-modern" />
          <input
            type="search"
            className="search-input-modern"
            placeholder="Search chats, contacts..."
            aria-label="Search"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
          />
        </div>
        <div className="navbar-right-modern">
          <button
            className="btn btn-primary py-2 px-3 rounded-pill  me-3 p-0"
            onClick={() => setIsQuickMessageModalOpen(true)}
            title="Quick Message"
          >
            <FaBolt size={20} />Quick Message
          </button>
          <div className="time-display-modern">
            <FaClock className="time-icon-modern" />
            <span className="time-text-modern">
              {time.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
              })}
            </span>

          </div>
          <div className="user-menu-modern" ref={dropdownRef}>
            <button className="user-button-modern" onClick={toggleDropdown}>
              <FaUserCircle size={28} className="user-icon-modern" />
              <span className="user-name-modern">User Name</span>
              <FaChevronDown className={`dropdown-arrow-modern ${isDropdownOpen ? 'rotated' : ''}`} />
            </button>
            {isDropdownOpen && (
              <div className="user-dropdown-modern">
                <a href="#" className="dropdown-item-modern" onClick={() => setIsDropdownOpen(false)}>Profile</a>
                <button className="dropdown-item-modern" onClick={handleLogout}>Logout</button>
              </div>
            )}
          </div>
        </div>
      </div>
      <QuickMessageModal
        isOpen={isQuickMessageModalOpen}
        onClose={() => setIsQuickMessageModalOpen(false)}
      />
    </nav>
  );
};

export default Navbar;
