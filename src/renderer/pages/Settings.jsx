import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Row, Col, Alert, Tabs, Tab } from 'react-bootstrap';
import { FaUser, FaClock, FaSync, FaShieldAlt, FaFileAlt, FaSave } from 'react-icons/fa';

const Settings = () => {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState('messaging');
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const result = await window.electron?.ipcRenderer?.invoke('get-settings');
      setSettings(result);
    } catch (error) {
      console.error('Error loading settings:', error);
      setMessage('Error loading settings');
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (key, value) => {
    try {
      // Convert boolean values to string for consistency with database
      const finalValue = typeof value === 'boolean' ? value.toString() : value;
      
      await window.electron?.ipcRenderer?.invoke('update-setting', { key, value: finalValue });
      setSettings(prev => ({ ...prev, [key]: finalValue }));
      setMessage(`✅ ${key.replace(/_/g, ' ')} updated successfully`);
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error updating setting:', error);
      setMessage(`❌ Error updating ${key.replace(/_/g, ' ')}`);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  // Helper function to check if a setting is enabled (handles both boolean and string values)
  const isSettingEnabled = (value) => {
    return value === 'true' || value === true;
  };

  // Helper function to validate and update delay settings
  const updateDelaySettings = async (key, value, min = 1, max = 30) => {
    const numValue = parseInt(value);
    if (isNaN(numValue) || numValue < min || numValue > max) {
      setMessage(`❌ ${key.replace(/_/g, ' ')} must be between ${min} and ${max} seconds`);
      setTimeout(() => setMessage(''), 5000);
      return;
    }
    
    await updateSetting(key, numValue.toString());
    
    // Auto-adjust other delay if needed
    if (key === 'min_delay' && numValue > parseInt(settings.max_delay || 7)) {
      await updateSetting('max_delay', numValue.toString());
    } else if (key === 'max_delay' && numValue < parseInt(settings.min_delay || 3)) {
      await updateSetting('min_delay', numValue.toString());
    }
  };

  const syncNow = async () => {
    setSyncing(true);
    try {
      const result = await window.electron?.ipcRenderer?.invoke('sync-now');
      setMessage(result.message || 'Sync completed successfully');
      // Reload settings to get updated last_sync_time
      await loadSettings();
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error during sync:', error);
      setMessage('Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="h2 mb-0">Settings</h1>
        {message && (
          <Alert variant={message.includes('Error') ? 'danger' : 'success'} className="mb-0">
            {message}
          </Alert>
        )}
      </div>

      <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-4">
        <Tab eventKey="messaging" title={<><FaClock className="me-1" />Messaging</>}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Message Delay Settings</h5>
            </Card.Header>
            <Card.Body>
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Minimum Delay (seconds)</Form.Label>
                    <Form.Control
                      type="number"
                      min="1"
                      max="60"
                      value={parseInt(settings.min_delay) || 3}
                      onChange={(e) => updateSetting('min_delay', e.target.value)}
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Maximum Delay (seconds)</Form.Label>
                    <Form.Control
                      type="number"
                      min="1"
                      max="120"
                      value={parseInt(settings.max_delay) || 7}
                      onChange={(e) => updateSetting('max_delay', e.target.value)}
                    />
                  </Form.Group>
                </Col>
              </Row>
              <Form.Check
                type="switch"
                id="typing-simulation"
                label="Typing Simulation"
                checked={isSettingEnabled(settings.typing_simulation)}
                onChange={(e) => updateSetting('typing_simulation', e.target.checked.toString())}
                className="mb-3"
              />
              <Form.Text className="text-muted">
                Configure delays between bulk messages to avoid being flagged as spam. 
                Typing simulation makes messages appear more natural.
              </Form.Text>
            </Card.Body>
          </Card>
        </Tab>

        <Tab eventKey="sync" title={<><FaSync className="me-1" />Sync</>}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Server Synchronization</h5>
            </Card.Header>
            <Card.Body>
              <Form.Check
                type="switch"
                id="auto-sync"
                label="Auto Sync Enabled"
                checked={settings.auto_sync_enabled || false}
                onChange={(e) => updateSetting('auto_sync_enabled', e.target.checked)}
                className="mb-3"
              />
              <Form.Group className="mb-3">
                <Form.Label>Sync Interval (seconds)</Form.Label>
                <Form.Control
                  type="number"
                  min="60"
                  max="3600"
                  value={settings.auto_sync_interval || 300}
                  onChange={(e) => updateSetting('auto_sync_interval', parseInt(e.target.value))}
                  disabled={!settings.auto_sync_enabled}
                />
                <Form.Text className="text-muted">
                  How often to sync data with the server (in seconds).
                </Form.Text>
              </Form.Group>
              <Button 
                variant="outline-primary" 
                className="mb-3"
                onClick={syncNow}
                disabled={syncing}
              >
                <FaSync className={`me-2 ${syncing ? 'fa-spin' : ''}`} />
                {syncing ? 'Syncing...' : 'Sync Now'}
              </Button>
              {settings.last_sync_time && (
                <p className="text-muted mb-0">
                  Last sync: {new Date(settings.last_sync_time).toLocaleString()}
                </p>
              )}
            </Card.Body>
          </Card>
        </Tab>

        <Tab eventKey="anti-ban" title={<><FaShieldAlt className="me-1" />Anti-Ban</>}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Anti-Ban Protection</h5>
            </Card.Header>
            <Card.Body>
              <Form.Check
                type="switch"
                id="anti-ban-enabled"
                label="Anti-Ban Protection Enabled"
                checked={isSettingEnabled(settings.anti_ban_enabled)}
                onChange={(e) => updateSetting('anti_ban_enabled', e.target.checked)}
                className="mb-3"
              />
              
              {/* Delay Settings Section */}
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Minimum Delay (seconds)</Form.Label>
                    <Form.Control
                      type="number"
                      min="1"
                      max="30"
                      value={parseInt(settings.min_delay) || 3}
                      onChange={(e) => updateDelaySettings('min_delay', e.target.value, 1, 30)}
                      disabled={!isSettingEnabled(settings.anti_ban_enabled)}
                    />
                    <Form.Text className="text-muted">Minimum time between messages</Form.Text>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Maximum Delay (seconds)</Form.Label>
                    <Form.Control
                      type="number"
                      min="1"
                      max="30"
                      value={parseInt(settings.max_delay) || 7}
                      onChange={(e) => updateDelaySettings('max_delay', e.target.value, 1, 30)}
                      disabled={!isSettingEnabled(settings.anti_ban_enabled)}
                    />
                    <Form.Text className="text-muted">Maximum time between messages</Form.Text>
                  </Form.Group>
                </Col>
              </Row>

              {/* Rate Limiting Section */}
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Max Messages per Hour</Form.Label>
                    <Form.Control
                      type="number"
                      min="10"
                      max="500"
                      value={parseInt(settings.max_messages_per_hour) || 100}
                      onChange={(e) => updateSetting('max_messages_per_hour', e.target.value)}
                      disabled={!isSettingEnabled(settings.anti_ban_enabled)}
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Max Messages per Day</Form.Label>
                    <Form.Control
                      type="number"
                      min="50"
                      max="2000"
                      value={parseInt(settings.max_messages_per_day) || 500}
                      onChange={(e) => updateSetting('max_messages_per_day', e.target.value)}
                      disabled={!isSettingEnabled(settings.anti_ban_enabled)}
                    />
                  </Form.Group>
                </Col>
              </Row>

              {/* Batch Settings Section */}
              <Row className="mb-3">
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Batch Size</Form.Label>
                    <Form.Control
                      type="number"
                      min="5"
                      max="50"
                      value={parseInt(settings.batch_size) || 10}
                      onChange={(e) => updateSetting('batch_size', e.target.value)}
                      disabled={!isSettingEnabled(settings.anti_ban_enabled)}
                    />
                    <Form.Text className="text-muted">Messages per batch</Form.Text>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Batch Delay (seconds)</Form.Label>
                    <Form.Control
                      type="number"
                      min="10"
                      max="300"
                      value={parseInt(settings.batch_delay) || 30}
                      onChange={(e) => updateSetting('batch_delay', e.target.value)}
                      disabled={!isSettingEnabled(settings.anti_ban_enabled)}
                    />
                    <Form.Text className="text-muted">Delay between batches</Form.Text>
                  </Form.Group>
                </Col>
              </Row>

              {/* Additional Protection Features */}
              <Form.Check
                type="switch"
                id="random-delay"
                label="Random Delay Variation"
                checked={isSettingEnabled(settings.random_delay_variation)}
                onChange={(e) => updateSetting('random_delay_variation', e.target.checked)}
                disabled={!isSettingEnabled(settings.anti_ban_enabled)}
                className="mb-3"
              />
              <Form.Check
                type="switch"
                id="typing-simulation-antiban"
                label="Typing Simulation"
                checked={isSettingEnabled(settings.typing_simulation)}
                onChange={(e) => updateSetting('typing_simulation', e.target.checked)}
                disabled={!isSettingEnabled(settings.anti_ban_enabled)}
                className="mb-3"
              />
              <Form.Text className="text-muted">
                Safe messaging practices to avoid WhatsApp bans and restrictions.
              </Form.Text>
            </Card.Body>
          </Card>
        </Tab>

        <Tab eventKey="profile" title={<><FaUser className="me-1" />Profile</>}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Profile & Subscription</h5>
            </Card.Header>
            <Card.Body>
              <Form.Group className="mb-3">
                <Form.Label>Display Name</Form.Label>
                <Form.Control
                  type="text"
                  value={settings.user_name || ''}
                  onChange={(e) => updateSetting('user_name', e.target.value)}
                  placeholder="Enter your display name"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Email Address</Form.Label>
                <Form.Control
                  type="email"
                  value={settings.user_email || ''}
                  onChange={(e) => updateSetting('user_email', e.target.value)}
                  placeholder="Enter your email"
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Subscription Plan</Form.Label>
                <Form.Select
                  value={settings.subscription_plan || 'free'}
                  onChange={(e) => updateSetting('subscription_plan', e.target.value)}
                >
                  <option value="free">Free Plan</option>
                  <option value="basic">Basic Plan</option>
                  <option value="premium">Premium Plan</option>
                  <option value="enterprise">Enterprise Plan</option>
                </Form.Select>
              </Form.Group>
              {settings.subscription_expiry && (
                <p className="text-muted">
                  Subscription expires: {new Date(settings.subscription_expiry).toLocaleDateString()}
                </p>
              )}
            </Card.Body>
          </Card>
        </Tab>

        <Tab eventKey="logging" title={<><FaFileAlt className="me-1" />Logging</>}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Logging & Error Reports</h5>
            </Card.Header>
            <Card.Body>
              <Form.Check
                type="switch"
                id="logging-enabled"
                label="Application Logging"
                checked={settings.logging_enabled || false}
                onChange={(e) => updateSetting('logging_enabled', e.target.checked)}
                className="mb-3"
              />
              <Form.Check
                type="switch"
                id="error-reporting"
                label="Error Reporting"
                checked={settings.error_reporting || false}
                onChange={(e) => updateSetting('error_reporting', e.target.checked)}
                className="mb-3"
              />
              <Form.Group className="mb-3">
                <Form.Label>Log Level</Form.Label>
                <Form.Select
                  value={settings.log_level || 'info'}
                  onChange={(e) => updateSetting('log_level', e.target.value)}
                  disabled={!settings.logging_enabled}
                >
                  <option value="debug">Debug</option>
                  <option value="info">Info</option>
                  <option value="warn">Warning</option>
                  <option value="error">Error</option>
                </Form.Select>
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Max Log Files</Form.Label>
                <Form.Control
                  type="number"
                  min="1"
                  max="100"
                  value={settings.max_log_files || 10}
                  onChange={(e) => updateSetting('max_log_files', parseInt(e.target.value))}
                  disabled={!settings.logging_enabled}
                />
              </Form.Group>
              <Form.Text className="text-muted">
                Configure logging preferences and error reporting settings.
              </Form.Text>
            </Card.Body>
          </Card>
        </Tab>
      </Tabs>
    </div>
  );
};

export default Settings;