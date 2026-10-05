import React, { useState, useEffect } from 'react';
import api from "../../api/axios";
import './Settings.css';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('permissions');
  
  // General Settings State
  const [settings, setSettings] = useState({
    currency: 'USD',
    taxRate: '0'
  });
  const [loadingGeneral, setLoadingGeneral] = useState(false);
  const [savingGeneral, setSavingGeneral] = useState(false);
  const [generalMessage, setGeneralMessage] = useState('');

  // Permissions State
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [permissions, setPermissions] = useState([]);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [permMessage, setPermMessage] = useState('');

  useEffect(() => {
    if (activeTab === 'general') {
      fetchSettings();
    } else if (activeTab === 'permissions') {
      fetchRoles();
    }
  }, [activeTab]);

  useEffect(() => {
    if (selectedRole) {
      fetchRolePermissions(selectedRole);
    }
  }, [selectedRole]);

  // ================= GENERAL SETTINGS =================

  const fetchSettings = async () => {
    try {
      setLoadingGeneral(true);
      const res = await api.get('/settings');
      
      const fetchedSettings = res.data.data.settings;
      const newSettings = { ...settings };
      
      fetchedSettings.forEach(setting => {
        if (setting.key === 'currency') newSettings.currency = setting.value;
        if (setting.key === 'taxRate') newSettings.taxRate = setting.value;
      });
      
      setSettings(newSettings);
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoadingGeneral(false);
    }
  };

  const handleGeneralChange = (e) => {
    const { name, value } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const saveSetting = async (key, value) => {
    await api.post('/settings', { key, value });
  };

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    try {
      setSavingGeneral(true);
      setGeneralMessage('');
      
      await saveSetting('currency', settings.currency);
      await saveSetting('taxRate', settings.taxRate);
      
      setGeneralMessage('Settings saved successfully!');
      setTimeout(() => setGeneralMessage(''), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
      setGeneralMessage('Failed to save settings.');
    } finally {
      setSavingGeneral(false);
    }
  };

  // ================= PERMISSIONS =================

  const fetchRoles = async () => {
    try {
      const res = await api.get('/users/roles');
      setRoles(res.data.data.roles);
      if (res.data.data.roles.length > 0 && !selectedRole) {
        setSelectedRole(res.data.data.roles[0].id);
      }
    } catch (error) {
      console.error('Failed to fetch roles', error);
    }
  };

  const fetchRolePermissions = async (roleId) => {
    try {
      setLoadingPermissions(true);
      const res = await api.get(`/settings/roles/${roleId}/permissions`);
      setPermissions(res.data.data.permissions);
    } catch (error) {
      console.error('Failed to fetch permissions', error);
    } finally {
      setLoadingPermissions(false);
    }
  };

  const togglePermission = (menuId) => {
    setPermissions(prev => prev.map(p => {
      if (p.id === menuId) {
        return { ...p, has_permission: !p.has_permission };
      }
      return p;
    }));
  };

  const handleSavePermissions = async () => {
    try {
      setSavingPermissions(true);
      setPermMessage('');
      const allowedIds = permissions.filter(p => p.has_permission).map(p => p.id);
      await api.put(`/settings/roles/${selectedRole}/permissions`, {
        menu_item_ids: allowedIds
      });
      setPermMessage('Permissions saved successfully!');
      setTimeout(() => setPermMessage(''), 3000);
    } catch (error) {
      console.error('Failed to save permissions', error);
      setPermMessage('Failed to save permissions.');
    } finally {
      setSavingPermissions(false);
    }
  };

  // ================= RENDER =================

  return (
    <div className="page-container settings-page">
      <div className="page-header">
        <div>
          <h2>Settings</h2>
          <p>Manage system configurations and permissions</p>
        </div>
      </div>

      <div className="settings-tabs">
        <button 
          className={`tab-btn ${activeTab === 'permissions' ? 'active' : ''}`}
          onClick={() => setActiveTab('permissions')}
        >
          Permissions
        </button>
        <button 
          className={`tab-btn ${activeTab === 'general' ? 'active' : ''}`}
          onClick={() => setActiveTab('general')}
        >
          General
        </button>
      </div>

      <div className="settings-content-card">
        
        {/* PERMISSIONS TAB */}
        {activeTab === 'permissions' && (
          <div className="permissions-tab">
            <h3>Role Permissions</h3>
            <p className="tab-description">Configure which modules (sidebar items) each role can access.</p>
            
            <div className="form-group role-selector">
              <label>Select Role to Edit</label>
              <select 
                value={selectedRole} 
                onChange={(e) => setSelectedRole(e.target.value)}
                className="settings-input"
              >
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name} {r.description ? `- ${r.description}` : ''}</option>
                ))}
              </select>
            </div>

            {permMessage && (
              <div className={`settings-alert ${permMessage.includes('success') ? 'success' : 'error'}`}>
                {permMessage}
              </div>
            )}

            {loadingPermissions ? (
              <div className="settings-loading">Loading permissions...</div>
            ) : (
              <div className="permissions-list">
                {permissions.map((perm) => (
                  <div key={perm.id} className={`permission-item ${perm.type === 'heading' ? 'is-heading' : ''}`}>
                    <div className="perm-info">
                      <strong>{perm.text}</strong>
                      {perm.path && <span className="perm-path">{perm.path}</span>}
                    </div>
                    <label className="toggle-switch">
                      <input 
                        type="checkbox" 
                        checked={perm.has_permission}
                        onChange={() => togglePermission(perm.id)}
                      />
                      <span className="slider round"></span>
                    </label>
                  </div>
                ))}
                
                <div className="settings-actions">
                  <button 
                    className="btn-primary" 
                    onClick={handleSavePermissions}
                    disabled={savingPermissions}
                  >
                    {savingPermissions ? 'Saving...' : 'Save Permissions'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* GENERAL TAB */}
        {activeTab === 'general' && (
          <div className="general-tab">
            <h3>General Settings</h3>
            <p className="tab-description">Manage your gym's global configurations.</p>
            
            {loadingGeneral ? (
              <div className="settings-loading">Loading settings...</div>
            ) : (
              <form className="settings-form" onSubmit={handleSaveGeneral}>
                {generalMessage && (
                  <div className={`settings-alert ${generalMessage.includes('success') ? 'success' : 'error'}`}>
                    {generalMessage}
                  </div>
                )}

                <div className="form-group">
                  <label>Currency</label>
                  <select 
                    name="currency" 
                    value={settings.currency} 
                    onChange={handleGeneralChange}
                    className="settings-input"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="INR">INR (₹)</option>
                    <option value="AUD">AUD (A$)</option>
                  </select>
                  <span className="form-hint">The currency used for memberships and billing.</span>
                </div>

                <div className="form-group">
                  <label>Default Tax Rate (%)</label>
                  <input 
                    type="number" 
                    name="taxRate" 
                    value={settings.taxRate} 
                    onChange={handleGeneralChange} 
                    min="0"
                    max="100"
                    step="0.01"
                    className="settings-input"
                  />
                  <span className="form-hint">Default tax percentage applied to payments.</span>
                </div>

                <div className="settings-actions">
                  <button type="submit" className="btn-primary" disabled={savingGeneral}>
                    {savingGeneral ? 'Saving...' : 'Save Settings'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
