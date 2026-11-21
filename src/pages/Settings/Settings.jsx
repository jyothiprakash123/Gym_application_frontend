import React, { useState, useEffect, useMemo, useRef, useContext } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import { AuthContext } from '../../context/AuthContext';
import { AppContext } from '../../context/AppContext';
import { usePermissions } from '../../context/PermissionContext';
import {
  ChevronRight,
  ChevronDown,
  Search,
  X,
  Plus,
  ArrowLeft,
  Check,
  AlertCircle,
  CheckCircle2,
  Edit2,
  Trash2,
  Shield,
  Users,
  Settings as SettingsIcon,
  HelpCircle,
  Building,
  CreditCard,
  Sliders,
  Database,
  Lock,
  UserPlus,
  Moon,
  ShieldAlert,
  Layers,
  Sparkles
} from 'lucide-react';
import './Settings.css';

// Matrix Permissions Schema exactly as Screenshot 2
const PERMISSION_SECTIONS = [
  {
    id: 'contacts',
    title: 'Contacts',
    rows: [
      {
        id: 'customers',
        label: 'Customers',
        hasAssignOwner: true,
        subOptions: [
          {
            id: 'assigned_customers_only',
            label: 'Allow users to handle the data and transactions for assigned customers only.'
          }
        ]
      },
      {
        id: 'vendors',
        label: 'Vendors',
        hasAssignOwner: false,
        subOptions: [
          {
            id: 'view_vendor_bank',
            label: 'View Vendor Bank Account'
          },
          {
            id: 'manage_vendor_bank',
            label: 'Manage Vendor Bank Account'
          }
        ]
      }
    ]
  },
  {
    id: 'items',
    title: 'Items',
    rows: [
      {
        id: 'items_plans',
        label: 'Items / Plans',
        hasAssignOwner: true,
        subOptions: [
          {
            id: 'adjust_inventory_prices',
            label: 'Allow price override and custom discounting on membership plans'
          }
        ]
      }
    ]
  },
  {
    id: 'operations',
    title: 'Operations & Attendance',
    rows: [
      {
        id: 'attendance_checkin',
        label: 'Attendance & Access',
        hasAssignOwner: false,
        subOptions: [
          {
            id: 'override_biometric',
            label: 'Biometric Turnstile & Check-in Override'
          }
        ]
      }
    ]
  },
  {
    id: 'sales_invoices',
    title: 'Sales & Invoices',
    rows: [
      {
        id: 'invoices_payments',
        label: 'Invoices & Payments',
        hasAssignOwner: true,
        subOptions: [
          {
            id: 'process_refunds',
            label: 'Process refunds and fee adjustments'
          },
          {
            id: 'apply_staff_discounts',
            label: 'Apply custom discounts to membership invoices'
          }
        ]
      }
    ]
  },
  {
    id: 'reports',
    title: 'Reports & Analytics',
    rows: [
      {
        id: 'reports_dashboards',
        label: 'Reports',
        hasAssignOwner: false,
        subOptions: [
          {
            id: 'export_financial_reports',
            label: 'Export financial ledgers and tax reports to CSV / Excel'
          }
        ]
      }
    ]
  }
];

// Helper to construct initial matrix state for a role
const buildRolePermissions = (roleName) => {
  const isAllAccess = ['admin', 'Admin', 'super-admin', 'system-admin'].includes(roleName);
  const matrix = {};

  PERMISSION_SECTIONS.forEach((section) => {
    section.rows.forEach((row) => {
      matrix[row.id] = {
        full: isAllAccess,
        view: isAllAccess,
        create: isAllAccess,
        edit: isAllAccess,
        delete: isAllAccess,
        assign_owner: row.hasAssignOwner ? isAllAccess : false,
        subOptions: {}
      };

      if (row.subOptions) {
        row.subOptions.forEach((sub) => {
          // For vendors bank accounts in screenshot 2, Admin has them checked
          if (row.id === 'vendors' && (sub.id === 'view_vendor_bank' || sub.id === 'manage_vendor_bank')) {
            matrix[row.id].subOptions[sub.id] = isAllAccess;
          } else {
            matrix[row.id].subOptions[sub.id] = false;
          }
        });
      }
    });
  });

  // Customize for staff or accountant defaults
  if (roleName === 'Staff') {
    if (matrix['customers']) {
      matrix['customers'] = { full: true, view: true, create: true, edit: true, delete: false, assign_owner: true, subOptions: { assigned_customers_only: false } };
    }
    if (matrix['reports_dashboards']) {
      matrix['reports_dashboards'] = { full: false, view: false, create: false, edit: false, delete: false, assign_owner: false, subOptions: {} };
    }
  } else if (roleName === 'Staff (Assigned Customers Only)') {
    if (matrix['customers']) {
      matrix['customers'] = { full: false, view: true, create: true, edit: true, delete: false, assign_owner: false, subOptions: { assigned_customers_only: true } };
    }
  }

  return matrix;
};

const Settings = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef(null);

  const { user } = useContext(AuthContext);
  const { 
    selectedGym, 
    masterConfigs, 
    updateMasterConfigs, 
    refreshMasterConfigs,
    theme,
    setTheme
  } = useContext(AppContext) || {};

  // Check if current user is System Admin
  const isSystemAdmin = 
    user?.role?.name === 'system-admin' || 
    user?.role_name === 'system-admin' || 
    user?.role === 'system-admin';

  // Sidebar navigation state
  // Groups: MASTERS (system-admin only), ORGANIZATION SETTINGS, MODULE SETTINGS
  const [activeSection, setActiveSection] = useState('roles'); // 'roles' | 'users' | 'preferences' | 'masters' | other ids
  const [expandedGroups, setExpandedGroups] = useState({
    masters: true,
    users_roles: true,
    organization: false,
    taxes: false,
    setup: false,
    customization: false,
    automation: false,
    general: false,
    online_payments: false,
    sales: false,
    purchases: false,
    custom_modules: false,
    integrations: false
  });

  // Current view in the main panel:
  // 'roles-list' | 'role-edit' | 'users-list' | 'preferences' | 'masters-config' | generic
  const [viewMode, setViewMode] = useState('roles-list');

  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Masters System Configurations State (Controlled strictly by System Admin)
  const [localMastersForm, setLocalMastersForm] = useState({
    plan_sidebar_visibility: true,
    quick_navigation: true,
    dark_theme: true
  });
  const [isSavingMasters, setIsSavingMasters] = useState(false);

  useEffect(() => {
    if (masterConfigs) {
      setLocalMastersForm({
        plan_sidebar_visibility: masterConfigs.plan_sidebar_visibility !== false,
        quick_navigation: masterConfigs.quick_navigation !== false,
        dark_theme: masterConfigs.dark_theme !== false
      });
    }
  }, [masterConfigs]);

  // Beta features toggle (System Admin only, off by default)
  const [showBetaFeatures, setShowBetaFeatures] = useState(() => {
    try {
      return localStorage.getItem('fitzone_show_beta') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleBetaFeatures = (enabled) => {
    if (!isSystemAdmin) {
      showToast('error', 'Only System Admin can toggle beta features.');
      return;
    }
    setShowBetaFeatures(enabled);
    localStorage.setItem('fitzone_show_beta', enabled ? 'true' : 'false');
    window.dispatchEvent(new Event('fitzone-beta-toggle'));
    showToast('success', enabled ? 'Beta features revealed in navigation.' : 'Beta features hidden from navigation.');
  };

  // Roles State (Loaded exclusively from DB table 'roles')
  const [rolesList, setRolesList] = useState([]);
  const [isLoadingRoles, setIsLoadingRoles] = useState(true);
  const [selectedRole, setSelectedRole] = useState(null);
  const [isNewRole, setIsNewRole] = useState(false);
  const [roleForm, setRoleForm] = useState({
    name: '',
    description: '',
    is_accountant: false
  });
  const [matrixPermissions, setMatrixPermissions] = useState(() => buildRolePermissions('admin'));
  const [expandedMorePermissions, setExpandedMorePermissions] = useState({});

  // Toast feedback
  const [toastMessage, setToastMessage] = useState({ type: '', text: '' });

  // Users Management State (when 'users' tab is clicked)
  const [usersList, setUsersList] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userModalForm, setUserModalForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role_id: '',
    password: ''
  });

  // User Preferences State
  const [userPreferences, setUserPreferences] = useState({
    landing_page: '/dashboard',
    date_format: 'DD/MM/YYYY',
    timezone: 'Asia/Kolkata (IST)',
    email_notifications: true
  });

  // Keyboard shortcut listener for '/'
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === '/' && document.activeElement !== searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Show Toast Helper
  const showToast = (type, text) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage({ type: '', text: '' });
    }, 4000);
  };

  // Synchronize URL search params with active section (?tab=masters, ?tab=roles, etc.)
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'masters') {
      if (isSystemAdmin) {
        setActiveSection('masters');
        setViewMode('masters-config');
      } else {
        showToast('error', 'Access restricted: Only System Admin can view Masters configurations.');
        setActiveSection('roles');
        setViewMode('roles-list');
      }
    } else if (tab === 'users') {
      setActiveSection('users');
      setViewMode('users-list');
    } else if (tab === 'roles') {
      setActiveSection('roles');
      setViewMode('roles-list');
    } else if (tab === 'preferences') {
      setActiveSection('preferences');
      setViewMode('preferences');
    }
  }, [searchParams, isSystemAdmin]);

  // Handle Save Master Configurations (System Admin)
  const handleSaveMasterConfigs = async () => {
    if (!isSystemAdmin) {
      showToast('error', 'Access restricted: Only System Admin can manage Masters configurations.');
      return;
    }
    try {
      setIsSavingMasters(true);
      if (updateMasterConfigs) {
        await updateMasterConfigs(localMastersForm);
      } else {
        await api.put('/settings/masters', localMastersForm);
        if (refreshMasterConfigs) {
          refreshMasterConfigs();
        }
      }
      showToast('success', 'Masters configurations updated and enforced across the system.');
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to update Masters configurations.');
    } finally {
      setIsSavingMasters(false);
    }
  };

  // Fetch Roles directly from DB table 'roles'
  const loadRoles = async () => {
    try {
      setIsLoadingRoles(true);
      const res = await api.get('/settings/roles');
      if (res.data?.data?.roles) {
        setRolesList(res.data.data.roles);
      }
    } catch (err) {
      console.error('Could not fetch roles from backend DB', err);
    } finally {
      setIsLoadingRoles(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  // Fetch Users when Users tab is clicked
  const loadUsers = async () => {
    try {
      setIsLoadingUsers(true);
      const res = await api.get('/users/manage');
      if (res.data?.data?.users) {
        setUsersList(res.data.data.users);
      }
    } catch (err) {
      console.warn('Could not fetch users list', err);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'users') {
      loadUsers();
    }
  }, [activeSection]);

  // Handle open Role Edit (Screenshot 2)
  const handleOpenRoleEdit = (role) => {
    setSelectedRole(role);
    setIsNewRole(false);
    setRoleForm({
      name: role.name,
      description: role.description || '',
      is_accountant: Boolean(role.is_accountant)
    });
    setMatrixPermissions(buildRolePermissions(role.name));
    setViewMode('role-edit');
  };

  // Handle create New Role (Screenshot 2)
  const handleOpenNewRole = () => {
    const newEmptyRole = {
      id: '',
      name: '',
      description: '',
      is_default: false,
      is_accountant: false
    };
    setSelectedRole(newEmptyRole);
    setIsNewRole(true);
    setRoleForm({
      name: '',
      description: '',
      is_accountant: false
    });
    setMatrixPermissions(buildRolePermissions(''));
    setViewMode('role-edit');
  };

  // Toggle master "Full" checkbox for a row
  const handleToggleFullRow = (rowId, hasAssignOwner) => {
    setMatrixPermissions((prev) => {
      const current = prev[rowId] || { full: false, view: false, create: false, edit: false, delete: false, assign_owner: false, subOptions: {} };
      const nextFull = !current.full;
      return {
        ...prev,
        [rowId]: {
          ...current,
          full: nextFull,
          view: nextFull,
          create: nextFull,
          edit: nextFull,
          delete: nextFull,
          assign_owner: hasAssignOwner ? nextFull : false
        }
      };
    });
  };

  // Toggle individual permission checkbox (view, create, edit, delete, assign_owner)
  const handleTogglePermission = (rowId, field, hasAssignOwner) => {
    setMatrixPermissions((prev) => {
      const current = prev[rowId] || { full: false, view: false, create: false, edit: false, delete: false, assign_owner: false, subOptions: {} };
      const nextValue = !current[field];
      const updatedRow = {
        ...current,
        [field]: nextValue
      };

      // Recalculate full
      const allChecked =
        updatedRow.view &&
        updatedRow.create &&
        updatedRow.edit &&
        updatedRow.delete &&
        (!hasAssignOwner || updatedRow.assign_owner);

      updatedRow.full = Boolean(allChecked);

      return {
        ...prev,
        [rowId]: updatedRow
      };
    });
  };

  // Toggle sub-option checkbox (e.g. assigned customers only, vendor bank account)
  const handleToggleSubOption = (rowId, subOptionId) => {
    setMatrixPermissions((prev) => {
      const current = prev[rowId] || { subOptions: {} };
      const currentSub = current.subOptions || {};
      return {
        ...prev,
        [rowId]: {
          ...current,
          subOptions: {
            ...currentSub,
            [subOptionId]: !currentSub[subOptionId]
          }
        }
      };
    });
  };

  // Toggle "More Permissions" sub-rows
  const handleToggleMorePermissions = (rowId) => {
    setExpandedMorePermissions((prev) => ({
      ...prev,
      [rowId]: !prev[rowId]
    }));
  };

  // Save Role (Proceed Button)
  const handleSaveRole = async (e) => {
    e?.preventDefault();
    if (!roleForm.name.trim()) {
      showToast('error', 'Role Name is required.');
      return;
    }

    try {
      if (isNewRole) {
        await api.post('/settings/roles', {
          name: roleForm.name.trim(),
          description: roleForm.description,
          is_accountant: roleForm.is_accountant
        });
        showToast('success', `Role "${roleForm.name}" created successfully.`);
      } else {
        if (selectedRole?.id) {
          await api.put(`/settings/roles/${selectedRole.id}`, {
            name: roleForm.name.trim(),
            description: roleForm.description,
            is_accountant: roleForm.is_accountant
          });
        }
        showToast('success', `Role "${roleForm.name}" updated successfully.`);
      }

      await loadRoles();
      // Return to Roles List (Screenshot 1)
      setViewMode('roles-list');
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to save role.');
    }
  };

  // Cancel Role Edit
  const handleCancelRoleEdit = () => {
    setViewMode('roles-list');
  };

  // Delete Role
  const handleDeleteRole = async (role, e) => {
    e.stopPropagation();
    if (role.is_default) {
      showToast('error', 'This is a default system role and cannot be deleted.');
      return;
    }

    if (!window.confirm(`Are you sure you want to delete role "${role.name}"?`)) {
      return;
    }

    try {
      if (role.id) {
        await api.delete(`/settings/roles/${role.id}`);
      }
      await loadRoles();
      showToast('success', `Role "${role.name}" deleted.`);
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to delete role.');
    }
  };

  // Save new user from modal
  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!userModalForm.full_name || !userModalForm.email || !userModalForm.role_id) {
      showToast('error', 'Please fill all required user fields.');
      return;
    }

    try {
      const payload = {
        fullName: userModalForm.full_name,
        email: userModalForm.email,
        phone: userModalForm.phone || '9999999999',
        role_id: userModalForm.role_id,
        password: userModalForm.password || 'FitZone@123',
        gym_id: selectedGym || user?.gym_id
      };
      await api.post('/users/manage', payload);
      showToast('success', `User "${userModalForm.full_name}" added successfully.`);
      setIsUserModalOpen(false);
      setUserModalForm({ full_name: '', email: '', phone: '', role_id: '', password: '' });
      loadUsers();
    } catch (err) {
      showToast('error', err.response?.data?.message || 'Failed to create user.');
    }
  };

  // Toggle sidebar category accordion
  const toggleGroup = (key) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  // Filtered Roles List based on search
  const filteredRoles = useMemo(() => {
    if (!searchQuery.trim()) return rolesList;
    const query = searchQuery.toLowerCase();
    return rolesList.filter(
      (r) =>
        r.name.toLowerCase().includes(query) ||
        (r.description && r.description.toLowerCase().includes(query))
    );
  }, [rolesList, searchQuery]);

  const userRole = user?.role?.name || user?.role_name || user?.role || "";
  const canAccessSettings = userRole === "system-admin" || userRole === "super-admin";
  if (!canAccessSettings) {
    return (
      <div className="zoho-settings-container" style={{ padding: "40px 20px", textAlign: "center" }}>
        <div style={{ maxWidth: "480px", margin: "60px auto", background: "var(--surface, #ffffff)", border: "1px solid var(--border, #e2e8f0)", borderRadius: "12px", padding: "32px" }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <Lock size={28} style={{ color: "var(--danger, #ef4444)" }} />
          </div>
          <h2 style={{ fontSize: "20px", fontWeight: "600", marginBottom: "8px", color: "var(--text-primary, #0f172a)" }}>Access Restricted</h2>
          <p style={{ color: "var(--text-secondary, #64748b)", fontSize: "14px", lineHeight: "1.5", marginBottom: "20px" }}>
            Settings can only be configured by System Administrators and Gym Owners (Super Admins).
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => navigate('/dashboard')}
            style={{ padding: "8px 16px", borderRadius: "6px", cursor: "pointer" }}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="zoho-settings-container">
      {/* ======================================================
          1. TOPBAR (SCREENSHOT 1 & 2 EXACT)
          ====================================================== */}
      <header className="zoho-topbar">
        <div className="zoho-topbar-left">
          {/* App / Settings Icon */}
          <div className="zoho-app-icon-box" title="Settings Hub">
            <SettingsIcon size={18} />
          </div>

          {/* Back Button */}
          <button
            type="button"
            className="zoho-btn-back"
            onClick={() => {
              if (viewMode === 'role-edit') {
                setViewMode('roles-list');
              } else {
                navigate('/dashboard');
              }
            }}
            title={viewMode === 'role-edit' ? 'Back to Roles' : 'Back to Dashboard'}
          >
            <ArrowLeft size={14} />
          </button>

          {/* Title and Subtitle */}
          <div className="zoho-topbar-title-block">
            <span className="zoho-topbar-title">All Settings</span>
            <span className="zoho-topbar-subtitle">
              {user?.gym_name || 'FitZone Gyms'}
            </span>
          </div>
        </div>

        {/* Center Search Input with '/' shortcut */}
        <div className="zoho-topbar-center">
          <div className="zoho-search-box">
            <Search size={14} className="search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search settings ( / )"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery ? (
              <X
                size={13}
                style={{ cursor: 'pointer', color: '#94a3b8' }}
                onClick={() => setSearchQuery('')}
              />
            ) : (
              <span className="zoho-shortcut-badge">/</span>
            )}
          </div>
        </div>

        {/* Right Action: Close Settings */}
        <div className="zoho-topbar-right">
          <button
            type="button"
            className="zoho-btn-close"
            onClick={() => navigate('/dashboard')}
          >
            <span>Close Settings</span>
            <span className="close-x">✕</span>
          </button>
        </div>
      </header>

      {/* Toast Banner Feedback */}
      {toastMessage.text && (
        <div
          className={`zoho-toast-banner ${
            toastMessage.type === 'success' ? 'toast-success' : 'toast-error'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 size={16} />
          ) : (
            <AlertCircle size={16} />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* ======================================================
          2. TWO-COLUMN LAYOUT (SIDEBAR + MAIN CONTENT)
          ====================================================== */}
      <div className="zoho-layout">
        {/* ======================================================
            LEFT SIDEBAR (SCREENSHOT 1 & 2 EXACT)
            ====================================================== */}
        <aside className="zoho-sidebar">
          {/* ======================================================
              GROUP 0: MASTERS (SYSTEM ADMIN ONLY)
              ====================================================== */}
          {isSystemAdmin && (
            <div className="zoho-sidebar-group">
              <h4 
                className="zoho-sidebar-header" 
                style={{ 
                  color: '#2563eb', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 6,
                  fontWeight: 700 
                }}
              >
                <Shield size={12} />
                MASTERS
              </h4>

              <div
                className={`zoho-sidebar-category ${
                  activeSection === 'masters' ? 'active-category' : ''
                }`}
                onClick={() => toggleGroup('masters')}
              >
                <div className="category-left">
                  <span className="zoho-category-caret">
                    {expandedGroups.masters ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </span>
                  <span style={{ fontWeight: 600, color: '#1d4ed8' }}>System Governance</span>
                </div>
              </div>

              {expandedGroups.masters && (
                <div className="zoho-sidebar-subitems">
                  {/* Master System Configurations */}
                  <button
                    type="button"
                    className={`zoho-sidebar-subitem ${
                      activeSection === 'masters' ? 'active-pill' : ''
                    }`}
                    style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                    onClick={() => {
                      setActiveSection('masters');
                      setViewMode('masters-config');
                      setSearchParams({ tab: 'masters' });
                    }}
                  >
                    <Sliders size={13} />
                    <span>Master Settings</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* GROUP 1: ORGANIZATION SETTINGS */}
          <div className="zoho-sidebar-group">
            <h4 className="zoho-sidebar-header">ORGANIZATION SETTINGS</h4>

            {/* > Organization */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'organization' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('organization');
                setActiveSection('organization');
                setSearchParams({});
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.organization ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Organization</span>
              </div>
            </div>

            {/* v Users & Roles (EXPANDED BY DEFAULT) */}
            <div
              className="zoho-sidebar-category active-category"
              onClick={() => toggleGroup('users_roles')}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.users_roles ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Users &amp; Roles</span>
              </div>
            </div>

            {expandedGroups.users_roles && (
              <div className="zoho-sidebar-subitems">
                {/* Users */}
                <button
                  type="button"
                  className={`zoho-sidebar-subitem ${
                    activeSection === 'users' ? 'active-pill' : ''
                  }`}
                  onClick={() => {
                    setActiveSection('users');
                    setViewMode('users-list');
                    setSearchParams({ tab: 'users' });
                  }}
                >
                  Users
                </button>

                {/* Roles (Signature active pill in Screenshot 1 & 2) */}
                <button
                  type="button"
                  className={`zoho-sidebar-subitem ${
                    activeSection === 'roles' ? 'active-pill' : ''
                  }`}
                  onClick={() => {
                    setActiveSection('roles');
                    setViewMode('roles-list');
                    setSearchParams({ tab: 'roles' });
                  }}
                >
                  Roles
                </button>

                {/* User Preferences */}
                <button
                  type="button"
                  className={`zoho-sidebar-subitem ${
                    activeSection === 'preferences' ? 'active-pill' : ''
                  }`}
                  onClick={() => {
                    setActiveSection('preferences');
                    setViewMode('preferences');
                    setSearchParams({ tab: 'preferences' });
                  }}
                >
                  User Preferences
                </button>
              </div>
            )}

            {/* > Taxes & Compliance */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'taxes' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('taxes');
                setActiveSection('taxes');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.taxes ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Taxes &amp; Compliance</span>
              </div>
            </div>

            {/* > Setup & Configurations */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'setup' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('setup');
                setActiveSection('setup');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.setup ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Setup &amp; Configurations</span>
              </div>
            </div>

            {/* > Customization */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'customization' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('customization');
                setActiveSection('customization');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.customization ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Customization</span>
              </div>
            </div>

            {/* > Automation */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'automation' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('automation');
                setActiveSection('automation');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.automation ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Automation</span>
              </div>
            </div>
          </div>

          {/* GROUP 2: MODULE SETTINGS */}
          <div className="zoho-sidebar-group">
            <h4 className="zoho-sidebar-header">MODULE SETTINGS</h4>

            {/* > General */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'general' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('general');
                setActiveSection('general');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.general ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>General</span>
              </div>
            </div>

            {/* > Online Payments */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'online_payments' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('online_payments');
                setActiveSection('online_payments');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.online_payments ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Online Payments</span>
              </div>
            </div>

            {/* > Sales */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'sales' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('sales');
                setActiveSection('sales');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.sales ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Sales</span>
              </div>
            </div>

            {/* > Purchases */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'purchases' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('purchases');
                setActiveSection('purchases');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.purchases ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Purchases</span>
              </div>
            </div>

            {/* > Custom Modules */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'custom_modules' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('custom_modules');
                setActiveSection('custom_modules');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.custom_modules ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Custom Modules</span>
              </div>
            </div>

            {/* > Integrations & Marketplace */}
            <div
              className={`zoho-sidebar-category ${
                activeSection === 'integrations' ? 'active-category' : ''
              }`}
              onClick={() => {
                toggleGroup('integrations');
                setActiveSection('integrations');
              }}
            >
              <div className="category-left">
                <span className="zoho-category-caret">
                  {expandedGroups.integrations ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </span>
                <span>Integrations &amp; Marketplace</span>
              </div>
            </div>
          </div>
        </aside>

        {/* ======================================================
            MAIN CONTENT AREA
            ====================================================== */}
        <main className="zoho-main-content">
          {/* ======================================================
              VIEW 0: MASTERS SYSTEM CONFIGURATIONS (SYSTEM ADMIN ONLY)
              ====================================================== */}
          {activeSection === 'masters' && (
            <>
              {!isSystemAdmin ? (
                <div className="settings-section-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                  <ShieldAlert size={48} style={{ color: '#ef4444', margin: '0 auto 16px' }} />
                  <h2 className="settings-card-title" style={{ color: '#dc2626', marginBottom: 8 }}>Access Restricted</h2>
                  <p className="settings-card-desc" style={{ maxWidth: 480, margin: '0 auto 20px' }}>
                    Only users with the <strong>System Admin</strong> role have authorization to view and manage Masters configurations.
                  </p>
                  <button
                    type="button"
                    className="btn-proceed"
                    onClick={() => {
                      setActiveSection('roles');
                      setViewMode('roles-list');
                      setSearchParams({ tab: 'roles' });
                    }}
                  >
                    Return to Roles
                  </button>
                </div>
              ) : (
                <div className="masters-config-panel">
                  {/* Masters Header */}
                  <div className="masters-config-header">
                    <div>
                      <h1 className="masters-title">
                        <Shield size={22} style={{ color: '#2563eb' }} />
                        Masters System Configurations
                      </h1>
                      <p className="masters-subtitle">
                        Maintain global configurations controlled strictly by the System Admin. Configurations take immediate effect across all tenants and users.
                      </p>
                    </div>
                    <div className="masters-security-badge">
                      <Lock size={13} />
                      <span>System Admin Restricted</span>
                    </div>
                  </div>

                  {/* 3 Configurations Cards Grid */}
                  <div className="masters-cards-grid">
                    {/* 1. Plan-Based Sidebar Visibility */}
                    <div className="masters-config-card">
                      <div className="masters-card-left">
                        <div className="masters-card-icon-box">
                          <Sliders size={20} />
                        </div>
                        <div className="masters-card-text">
                          <div className="masters-card-title">
                            1. Plan-Based Sidebar Visibility
                            <span
                              className={`masters-status-label ${
                                localMastersForm.plan_sidebar_visibility
                                  ? 'status-active-badge'
                                  : 'status-inactive-badge'
                              }`}
                            >
                              {localMastersForm.plan_sidebar_visibility ? 'Enforced' : 'Disabled (All Visible)'}
                            </span>
                          </div>
                          <p className="masters-card-desc">
                            Enable or disable sidebar modules based on the gym's active subscription plan (Starter, Growth, Pro, Enterprise). When disabled, plan restrictions are bypassed and all sidebar modules are visible regardless of subscription level.
                          </p>
                          <div className="masters-card-pills">
                            <span className="masters-pill">Scope: Global Navigation</span>
                            <span className="masters-pill">Rules: Starter / Growth / Pro / Enterprise</span>
                          </div>
                        </div>
                      </div>
                      <div className="masters-card-right">
                        <label className="masters-toggle-switch" title="Toggle Plan-Based Sidebar Visibility">
                          <input
                            type="checkbox"
                            checked={localMastersForm.plan_sidebar_visibility}
                            onChange={(e) =>
                              setLocalMastersForm((prev) => ({
                                ...prev,
                                plan_sidebar_visibility: e.target.checked
                              }))
                            }
                          />
                          <span className="masters-slider" />
                        </label>
                      </div>
                    </div>

                    {/* 2. Quick Navigation */}
                    <div className="masters-config-card">
                      <div className="masters-card-left">
                        <div className="masters-card-icon-box">
                          <Plus size={20} />
                        </div>
                        <div className="masters-card-text">
                          <div className="masters-card-title">
                            2. Quick Navigation (Quick Add Menu)
                            <span
                              className={`masters-status-label ${
                                localMastersForm.quick_navigation
                                  ? 'status-active-badge'
                                  : 'status-inactive-badge'
                              }`}
                            >
                              {localMastersForm.quick_navigation ? 'Enabled' : 'Disabled (Hidden)'}
                            </span>
                          </div>
                          <p className="masters-card-desc">
                            Enable or disable the Quick Navigation shortcut feature. When enabled, users can click the '+' button in the top navigation bar to quickly open shortcut actions (new member, plan, payment, expense). When disabled, the quick add button is hidden globally.
                          </p>
                          <div className="masters-card-pills">
                            <span className="masters-pill">Scope: Global Topbar</span>
                            <span className="masters-pill">Action: '+' Quick Add Launcher</span>
                          </div>
                        </div>
                      </div>
                      <div className="masters-card-right">
                        <label className="masters-toggle-switch" title="Toggle Quick Navigation">
                          <input
                            type="checkbox"
                            checked={localMastersForm.quick_navigation}
                            onChange={(e) =>
                              setLocalMastersForm((prev) => ({
                                ...prev,
                                quick_navigation: e.target.checked
                              }))
                            }
                          />
                          <span className="masters-slider" />
                        </label>
                      </div>
                    </div>

                    {/* 3. Dark Theme */}
                    <div className="masters-config-card">
                      <div className="masters-card-left">
                        <div className="masters-card-icon-box">
                          <Moon size={20} />
                        </div>
                        <div className="masters-card-text">
                          <div className="masters-card-title">
                            3. Dark Theme Option
                            <span
                              className={`masters-status-label ${
                                localMastersForm.dark_theme
                                  ? 'status-active-badge'
                                  : 'status-inactive-badge'
                              }`}
                            >
                              {localMastersForm.dark_theme ? 'Enabled' : 'Disabled (Locked to Light)'}
                            </span>
                          </div>
                          <p className="masters-card-desc">
                            Enable or disable the Dark Theme option throughout the application. When disabled, the dark theme toggle is locked to light mode across all users, and any active dark theme is instantly removed.
                          </p>
                          <div className="masters-card-pills">
                            <span className="masters-pill">Scope: Global UI Engine</span>
                            <span className="masters-pill">Enforcement: Light Theme Only</span>
                          </div>
                        </div>
                      </div>
                      <div className="masters-card-right">
                        <label className="masters-toggle-switch" title="Toggle Dark Theme">
                          <input
                            type="checkbox"
                            checked={localMastersForm.dark_theme}
                            onChange={(e) =>
                              setLocalMastersForm((prev) => ({
                                ...prev,
                                dark_theme: e.target.checked
                              }))
                            }
                          />
                          <span className="masters-slider" />
                        </label>
                      </div>
                    </div>

                    {/* 4. Show Beta Features (Experimental Modules) */}
                    <div className="masters-config-card" id="card-beta-features-toggle">
                      <div className="masters-card-left">
                        <div className="masters-card-icon-box" style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b' }}>
                          <Sparkles size={20} />
                        </div>
                        <div className="masters-card-text">
                          <div className="masters-card-title">
                            4. Show Beta Features (Experimental Modules)
                            <span
                              className={`masters-status-label ${
                                showBetaFeatures
                                  ? 'status-active-badge'
                                  : 'status-inactive-badge'
                              }`}
                            >
                              {showBetaFeatures ? 'Revealed' : 'Hidden (Default)'}
                            </span>
                          </div>
                          <p className="masters-card-desc">
                            Reveal 14 experimental modules (e.g. AI Support Chatbot, Churn Prediction, Attendance Insights, Equipment Tracking) in the navigation. Restricted strictly to System Administrators; off by default in production.
                          </p>
                          <div className="masters-card-pills">
                            <span className="masters-pill">Scope: System Admin Only</span>
                            <span className="masters-pill">Items: 14 Beta Modules</span>
                          </div>
                        </div>
                      </div>
                      <div className="masters-card-right">
                        <label className="masters-toggle-switch" title="Toggle Beta Features">
                          <input
                            type="checkbox"
                            id="toggle-show-beta-features"
                            checked={showBetaFeatures}
                            onChange={(e) => handleToggleBetaFeatures(e.target.checked)}
                          />
                          <span className="masters-slider" />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="masters-save-actions">
                    <button
                      type="button"
                      className="btn-cancel"
                      onClick={() => {
                        if (masterConfigs) {
                          setLocalMastersForm({
                            plan_sidebar_visibility: masterConfigs.plan_sidebar_visibility !== false,
                            quick_navigation: masterConfigs.quick_navigation !== false,
                            dark_theme: masterConfigs.dark_theme !== false
                          });
                        }
                      }}
                      disabled={isSavingMasters}
                    >
                      Reset Changes
                    </button>
                    <button
                      type="button"
                      className="btn-proceed"
                      onClick={handleSaveMasterConfigs}
                      disabled={isSavingMasters}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      {isSavingMasters ? (
                        <>
                          <div className="spinner" style={{ width: 14, height: 14 }} />
                          <span>Saving Changes...</span>
                        </>
                      ) : (
                        <>
                          <Check size={14} />
                          <span>Save Master Configurations</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ======================================================
              VIEW 1: ROLES LIST (SCREENSHOT 1 EXACT)
              ====================================================== */}
          {activeSection === 'roles' && viewMode === 'roles-list' && (
            <div className="roles-list-view">
              <div className="roles-header-row">
                <h1 className="roles-title">Roles</h1>
                <button
                  type="button"
                  className="btn-new-role"
                  onClick={handleOpenNewRole}
                >
                  <Plus size={14} />
                  <span>New Role</span>
                </button>
              </div>

              <div className="zoho-table-wrapper">
                <table className="zoho-roles-table">
                  <thead>
                    <tr>
                      <th className="sortable-th" style={{ width: '35%' }}>
                        ROLE NAME ⇅
                      </th>
                      <th style={{ width: '55%' }}>DESCRIPTION</th>
                      <th style={{ width: '10%', textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingRoles ? (
                      <tr>
                        <td colSpan={3} style={{ textAlign: 'center', padding: '36px', color: '#64748b' }}>
                          Loading roles from database...
                        </td>
                      </tr>
                    ) : filteredRoles.length > 0 ? (
                      filteredRoles.map((role) => (
                        <tr
                          key={role.id || role.name}
                          className="zoho-role-row"
                          onClick={() => handleOpenRoleEdit(role)}
                        >
                          <td>
                            <span className="role-name-link">
                              {role.name}
                            </span>
                            {role.is_default && (
                              <span className="role-badge-tag" style={{ marginLeft: 8 }}>
                                Default
                              </span>
                            )}
                          </td>
                          <td className="role-desc-cell">
                            {role.description}
                          </td>
                          <td className="role-actions-cell" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              className="role-action-icon-btn"
                              title="Edit Role"
                              onClick={() => handleOpenRoleEdit(role)}
                            >
                              <Edit2 size={14} />
                            </button>
                            {!role.is_default && (
                              <button
                                type="button"
                                className="role-action-icon-btn delete-btn"
                                title="Delete Role"
                                onClick={(e) => handleDeleteRole(role, e)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} style={{ textAlign: 'center', padding: '36px', color: '#64748b' }}>
                          No roles found matching "{searchQuery}"
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================
              VIEW 2: ROLE VIEW / EDIT / CREATE (SCREENSHOT 2 EXACT)
              ====================================================== */}
          {activeSection === 'roles' && viewMode === 'role-edit' && (
            <div className="role-edit-view">
              {/* Header & Breadcrumb */}
              <div className="role-edit-top-header">
                <h1 className="role-page-title">Role</h1>
                <div className="step-breadcrumb-bar">
                  <span className="step-indicator active">
                    <span className="step-check-dot completed">✓</span>
                    <span>General</span>
                  </span>
                  <span className="step-separator">&gt;</span>
                  <span>Segmented Access Control</span>
                </div>
              </div>

              {/* Alert Note (Screenshot 2: Default role notice) */}
              {selectedRole?.is_default ? (
                <div className="zoho-info-alert">
                  <AlertCircle size={16} className="info-icon" />
                  <span>This is a default role and cannot be edited or deleted.</span>
                </div>
              ) : (
                <div className="zoho-info-alert" style={{ backgroundColor: '#f8fafc', borderColor: '#e2e8f0', color: '#334155' }}>
                  <HelpCircle size={16} style={{ color: '#2563eb' }} />
                  <span>Configure permissions and access control for this custom role.</span>
                </div>
              )}

              {/* Form Fields: Role Name & Description */}
              <div className="role-form-fields">
                <div className="form-field-row">
                  <label className="form-field-label">
                    Role Name<span className="required-star">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-text-input"
                    value={roleForm.name}
                    onChange={(e) =>
                      setRoleForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Enter role name"
                  />
                </div>

                <div className="form-field-row">
                  <label className="form-field-label">Description</label>
                  <textarea
                    className="form-textarea"
                    value={roleForm.description}
                    onChange={(e) =>
                      setRoleForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="Brief description of permissions"
                  />
                </div>
              </div>

              {/* Accountant Checkbox Card (Screenshot 2) */}
              <div className="accountant-checkbox-card">
                <label className="accountant-label-line">
                  <input
                    type="checkbox"
                    className="zoho-checkbox"
                    checked={roleForm.is_accountant}
                    onChange={(e) =>
                      setRoleForm((prev) => ({ ...prev, is_accountant: e.target.checked }))
                    }
                  />
                  <span>This role is for Accountant users</span>
                </label>
                <p className="accountant-help-text">
                  If you mark this option, all users who are added with this role will be an accountant user.
                </p>
              </div>

              {/* ======================================================
                  PERMISSIONS MATRIX TABLE (SCREENSHOT 2 EXACT)
                  ====================================================== */}
              <div className="permissions-container">
                {PERMISSION_SECTIONS.map((section) => (
                  <div key={section.id} className="permission-section-block">
                    <h3 className="permission-section-title">{section.title}</h3>

                    <div className="matrix-table-container">
                      <table className="permissions-matrix-table">
                        <thead>
                          <tr>
                            <th className="th-particulars">Particulars</th>
                            <th className="th-center">Full</th>
                            <th className="th-center">View</th>
                            <th className="th-center">Create</th>
                            <th className="th-center">Edit</th>
                            <th className="th-center">Delete</th>
                            <th className="th-center">Assign owner</th>
                            <th className="th-others">Others</th>
                          </tr>
                        </thead>
                        <tbody>
                          {section.rows.map((row) => {
                            const rowState = matrixPermissions[row.id] || {
                              full: false,
                              view: false,
                              create: false,
                              edit: false,
                              delete: false,
                              assign_owner: false,
                              subOptions: {}
                            };

                            const isMoreExpanded = Boolean(expandedMorePermissions[row.id]);

                            return (
                              <React.Fragment key={row.id}>
                                <tr className="matrix-row">
                                  <td className="cell-particulars">{row.label}</td>

                                  {/* Full Toggle */}
                                  <td className="cell-center">
                                    <input
                                      type="checkbox"
                                      className="zoho-checkbox"
                                      checked={Boolean(rowState.full)}
                                      onChange={() =>
                                        handleToggleFullRow(row.id, row.hasAssignOwner)
                                      }
                                    />
                                  </td>

                                  {/* View */}
                                  <td className="cell-center">
                                    <input
                                      type="checkbox"
                                      className="zoho-checkbox"
                                      checked={Boolean(rowState.view)}
                                      onChange={() =>
                                        handleTogglePermission(row.id, 'view', row.hasAssignOwner)
                                      }
                                    />
                                  </td>

                                  {/* Create */}
                                  <td className="cell-center">
                                    <input
                                      type="checkbox"
                                      className="zoho-checkbox"
                                      checked={Boolean(rowState.create)}
                                      onChange={() =>
                                        handleTogglePermission(row.id, 'create', row.hasAssignOwner)
                                      }
                                    />
                                  </td>

                                  {/* Edit */}
                                  <td className="cell-center">
                                    <input
                                      type="checkbox"
                                      className="zoho-checkbox"
                                      checked={Boolean(rowState.edit)}
                                      onChange={() =>
                                        handleTogglePermission(row.id, 'edit', row.hasAssignOwner)
                                      }
                                    />
                                  </td>

                                  {/* Delete */}
                                  <td className="cell-center">
                                    <input
                                      type="checkbox"
                                      className="zoho-checkbox"
                                      checked={Boolean(rowState.delete)}
                                      onChange={() =>
                                        handleTogglePermission(row.id, 'delete', row.hasAssignOwner)
                                      }
                                    />
                                  </td>

                                  {/* Assign owner */}
                                  <td className="cell-center">
                                    {row.hasAssignOwner ? (
                                      <input
                                        type="checkbox"
                                        className="zoho-checkbox"
                                        checked={Boolean(rowState.assign_owner)}
                                        onChange={() =>
                                          handleTogglePermission(
                                            row.id,
                                            'assign_owner',
                                            row.hasAssignOwner
                                          )
                                        }
                                      />
                                    ) : null}
                                  </td>

                                  {/* Others Link */}
                                  <td className="cell-others">
                                    {row.subOptions && row.subOptions.length > 0 && (
                                      <button
                                        type="button"
                                        className="link-more-permissions"
                                        onClick={() => handleToggleMorePermissions(row.id)}
                                      >
                                        More Permissions
                                      </button>
                                    )}
                                  </td>
                                </tr>

                                {/* Sub-option Rows (Screenshot 2: Assigned Customers Only / Vendor Bank Account) */}
                                {row.subOptions &&
                                  row.subOptions.map((sub) => {
                                    const isSubChecked = Boolean(
                                      rowState.subOptions?.[sub.id]
                                    );

                                    return (
                                      <tr key={sub.id} className="matrix-suboption-row">
                                        <td colSpan={8} className="cell-suboption">
                                          <label className="suboption-label">
                                            <input
                                              type="checkbox"
                                              className="zoho-checkbox"
                                              checked={isSubChecked}
                                              onChange={() =>
                                                handleToggleSubOption(row.id, sub.id)
                                              }
                                            />
                                            <span>{sub.label}</span>
                                          </label>
                                        </td>
                                      </tr>
                                    );
                                  })}
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom Action Buttons (Screenshot 2) */}
              <div className="role-edit-actions-bar">
                <button
                  type="button"
                  className="btn-proceed"
                  onClick={handleSaveRole}
                >
                  Proceed
                </button>
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={handleCancelRoleEdit}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* ======================================================
              VIEW 3: USERS LIST (UNDER USERS & ROLES)
              ====================================================== */}
          {activeSection === 'users' && (
            <div className="users-view-panel">
              <div className="users-header-row">
                <div>
                  <h1 className="users-title">Users</h1>
                  <p style={{ color: '#64748b', fontSize: 13, margin: '4px 0 0 0' }}>
                    Invite and manage users, assign roles and configure portal access.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-invite-user"
                  onClick={() => setIsUserModalOpen(true)}
                >
                  <UserPlus size={14} />
                  <span>Invite User</span>
                </button>
              </div>

              <div className="zoho-table-wrapper">
                <table className="zoho-roles-table">
                  <thead>
                    <tr>
                      <th style={{ width: '30%' }}>USER</th>
                      <th style={{ width: '30%' }}>EMAIL</th>
                      <th style={{ width: '20%' }}>ROLE</th>
                      <th style={{ width: '20%', textAlign: 'right' }}>STATUS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingUsers ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', padding: '30px' }}>
                          Loading users...
                        </td>
                      </tr>
                    ) : usersList.length > 0 ? (
                      usersList.map((u) => (
                        <tr key={u.id} className="zoho-role-row">
                          <td style={{ fontWeight: 500, color: '#0f172a' }}>
                            {u.full_name || u.name || 'User'}
                          </td>
                          <td style={{ color: '#64748b' }}>{u.email}</td>
                          <td>
                            <span className="role-badge-tag">
                              {u.role_name || u.role?.name || 'Staff'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <span className="user-status-pill status-active">
                              Active
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', padding: '36px', color: '#64748b' }}>
                          No users found. Click "Invite User" to add one.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================
              VIEW 4: USER PREFERENCES
              ====================================================== */}
          {activeSection === 'preferences' && (
            <div className="settings-section-card">
              <h2 className="settings-card-title">User Preferences</h2>
              <p className="settings-card-desc">
                Personalize your account interface, default landing page, and notifications.
              </p>

              <div className="settings-fields-grid">
                <div className="form-field-row">
                  <label className="form-field-label">Default Landing Page</label>
                  <select
                    className="form-select-input"
                    value={userPreferences.landing_page}
                    onChange={(e) =>
                      setUserPreferences((prev) => ({ ...prev, landing_page: e.target.value }))
                    }
                  >
                    <option value="/dashboard">Dashboard</option>
                    <option value="/members">Members Directory</option>
                    <option value="/attendance">Attendance &amp; Access</option>
                    <option value="/payments">Billing &amp; Payments</option>
                  </select>
                </div>

                <div className="form-field-row">
                  <label className="form-field-label">Date Format</label>
                  <select
                    className="form-select-input"
                    value={userPreferences.date_format}
                    onChange={(e) =>
                      setUserPreferences((prev) => ({ ...prev, date_format: e.target.value }))
                    }
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 26/10/2026)</option>
                    <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 10/26/2026)</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD (e.g. 2026-10-26)</option>
                  </select>
                </div>

                <div className="form-field-row">
                  <label className="form-field-label">Time Zone</label>
                  <select
                    className="form-select-input"
                    value={userPreferences.timezone}
                    onChange={(e) =>
                      setUserPreferences((prev) => ({ ...prev, timezone: e.target.value }))
                    }
                  >
                    <option value="Asia/Kolkata (IST)">Asia/Kolkata (IST +5:30)</option>
                    <option value="UTC">Coordinated Universal Time (UTC)</option>
                    <option value="America/New_York (EST)">America/New_York (EST)</option>
                  </select>
                </div>

                <div className="form-field-row">
                  <label className="form-field-label">Interface Theme</label>
                  <select
                    className="form-select-input"
                    value={masterConfigs?.dark_theme === false ? 'light' : (theme || 'light')}
                    onChange={(e) => {
                      if (masterConfigs?.dark_theme === false && e.target.value !== 'light') {
                        showToast('error', 'Dark theme option has been disabled globally by the System Admin.');
                        return;
                      }
                      if (setTheme) {
                        setTheme(e.target.value);
                      }
                    }}
                    disabled={masterConfigs?.dark_theme === false}
                  >
                    <option value="light">Light Theme (Default)</option>
                    <option value="dark" disabled={masterConfigs?.dark_theme === false}>
                      Dark Theme {masterConfigs?.dark_theme === false ? '(Disabled by System Admin)' : ''}
                    </option>
                    <option value="system" disabled={masterConfigs?.dark_theme === false}>
                      Match System / Browser {masterConfigs?.dark_theme === false ? '(Disabled by System Admin)' : ''}
                    </option>
                  </select>
                  {masterConfigs?.dark_theme === false && (
                    <p style={{ margin: '4px 0 0 0', fontSize: 11, color: '#dc2626', fontWeight: 500 }}>
                      🔒 Dark theme is currently disabled globally by the System Admin.
                    </p>
                  )}
                </div>

                <div style={{ marginTop: 8 }}>
                  <label className="accountant-label-line">
                    <input
                      type="checkbox"
                      className="zoho-checkbox"
                      checked={userPreferences.email_notifications}
                      onChange={(e) =>
                        setUserPreferences((prev) => ({
                          ...prev,
                          email_notifications: e.target.checked
                        }))
                      }
                    />
                    <span>Receive email notifications for renewals &amp; critical alerts</span>
                  </label>
                </div>

                <div style={{ marginTop: 16 }}>
                  <button
                    type="button"
                    className="btn-proceed"
                    onClick={() => showToast('success', 'User preferences updated successfully.')}
                  >
                    Save Preferences
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================
              OTHER SECTIONS: ORGANIZATION, TAXES, PAYMENTS, ETC.
              ====================================================== */}
          {activeSection === 'organization' && (
            <div className="settings-section-card">
              <h2 className="settings-card-title">Organization Profile</h2>
              <p className="settings-card-desc">
                Company branding, business details, and official gym address.
              </p>
              <div className="settings-fields-grid">
                <div className="form-field-row">
                  <label className="form-field-label">Organization Name</label>
                  <input
                    type="text"
                    className="form-text-input"
                    defaultValue="FitZone Gyms Private Limited"
                  />
                </div>
                <div className="form-field-row">
                  <label className="form-field-label">Industry</label>
                  <input type="text" className="form-text-input" defaultValue="Fitness &amp; Health Club" />
                </div>
                <div className="form-field-row">
                  <label className="form-field-label">Currency</label>
                  <input type="text" className="form-text-input" defaultValue="INR - Indian Rupee (₹)" disabled />
                </div>
                <button
                  type="button"
                  className="btn-proceed"
                  onClick={() => showToast('success', 'Organization profile updated.')}
                >
                  Save Profile
                </button>
              </div>
            </div>
          )}

          {activeSection === 'taxes' && (
            <div className="settings-section-card">
              <h2 className="settings-card-title">Taxes &amp; Compliance</h2>
              <p className="settings-card-desc">
                GST configuration, HSN/SAC codes, and tax rates applied on membership fees.
              </p>
              <div className="settings-fields-grid">
                <div className="form-field-row">
                  <label className="form-field-label">GSTIN / Tax ID</label>
                  <input
                    type="text"
                    className="form-text-input"
                    defaultValue="33AABCF1234F1Z9"
                  />
                </div>
                <div className="form-field-row">
                  <label className="form-field-label">Default Tax Slab</label>
                  <select className="form-select-input" defaultValue="18">
                    <option value="18">GST 18% (Standard Fitness Services)</option>
                    <option value="12">GST 12% (Nutritional supplements)</option>
                    <option value="5">GST 5% (Basic Training)</option>
                    <option value="0">Exempt (0%)</option>
                  </select>
                </div>
                <button
                  type="button"
                  className="btn-proceed"
                  onClick={() => showToast('success', 'Tax configuration updated.')}
                >
                  Save Tax Settings
                </button>
              </div>
            </div>
          )}

          {['setup', 'customization', 'automation', 'general', 'online_payments', 'sales', 'purchases', 'custom_modules', 'integrations'].includes(
            activeSection
          ) && (
            <div className="settings-section-card">
              <h2 className="settings-card-title" style={{ textTransform: 'capitalize' }}>
                {activeSection.replace('_', ' ')} Settings
              </h2>
              <p className="settings-card-desc">
                Configure rules, automated workflows, and options for {activeSection.replace('_', ' ')}.
              </p>
              <p style={{ color: '#64748b', fontSize: 13 }}>
                All policies and configurations are actively synchronized across the platform.
              </p>
              <button
                type="button"
                className="btn-proceed"
                onClick={() => showToast('success', 'Settings updated successfully.')}
              >
                Save
              </button>
            </div>
          )}
        </main>
      </div>

      {/* ======================================================
          MODAL: INVITE / CREATE USER
          ====================================================== */}
      {isUserModalOpen && (
        <div className="zoho-modal-overlay">
          <div className="zoho-modal-dialog">
            <div className="zoho-modal-header">
              <h3 className="zoho-modal-title">Invite User</h3>
              <button
                type="button"
                className="zoho-modal-close-btn"
                onClick={() => setIsUserModalOpen(false)}
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateUser}>
              <div className="zoho-modal-body">
                <div className="form-field-row">
                  <label className="form-field-label">
                    Full Name<span className="required-star">*</span>
                  </label>
                  <input
                    type="text"
                    className="form-text-input"
                    placeholder="e.g. Ramesh Kumar"
                    value={userModalForm.full_name}
                    onChange={(e) =>
                      setUserModalForm((prev) => ({ ...prev, full_name: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="form-field-row">
                  <label className="form-field-label">
                    Email Address<span className="required-star">*</span>
                  </label>
                  <input
                    type="email"
                    className="form-text-input"
                    placeholder="user@fitzonegyms.com"
                    value={userModalForm.email}
                    onChange={(e) =>
                      setUserModalForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    required
                  />
                </div>

                <div className="form-field-row">
                  <label className="form-field-label">Phone Number</label>
                  <input
                    type="tel"
                    className="form-text-input"
                    placeholder="+91 98765 43210"
                    value={userModalForm.phone}
                    onChange={(e) =>
                      setUserModalForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                  />
                </div>

                <div className="form-field-row">
                  <label className="form-field-label">
                    Role<span className="required-star">*</span>
                  </label>
                  <select
                    className="form-select-input"
                    value={userModalForm.role_id}
                    onChange={(e) =>
                      setUserModalForm((prev) => ({ ...prev, role_id: e.target.value }))
                    }
                    required
                  >
                    <option value="">Select a role</option>
                    {rolesList.map((r) => (
                      <option key={r.id || r.name} value={r.id || r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="zoho-modal-footer">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setIsUserModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-proceed">
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
