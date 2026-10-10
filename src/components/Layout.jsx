import { useState, useEffect, useContext } from "react";
import api from "../api/axios";
import { Outlet, Link, useNavigate, useLocation } from "react-router-dom";
import * as Icons from "lucide-react";
import { User, LogOut, Bell, Search, ChevronRight } from "lucide-react";
import Select from "react-select";
import { AuthContext } from "../context/AuthContext";
import { AppContext } from "../context/AppContext";
import "./Layout.css";

const Layout = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, logout, setUser } = useContext(AuthContext);
  const { selectedGym, setSelectedGym, selectedBranch, setSelectedBranch } = useContext(AppContext);

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: user.fullName || "",
    email: user.email || "",
    phone: user.phone || "",
    role_id: user.role?.id || user.role_id || "",
    password: ""
  });

  const [roles, setRoles] = useState([]);
  const [sidebarConfig, setSidebarConfig] = useState([]);

  useEffect(() => {
    // Fetch sidebar from backend
    api.get('/settings/sidebar')
      .then(res => setSidebarConfig(res.data.data.menu_items))
      .catch(err => console.error("Failed to fetch sidebar", err));

    // Fetch notifications
    api.get('/notifications')
      .then(res => setNotifications(res.data.data.notifications || []))
      .catch(err => console.error("Failed to fetch notifications", err));

    // Fetch gyms (up to 100 for the dropdown)
    api.get('/gyms?limit=100')
      .then(res => {
        const activeGyms = (res.data.data.gyms || []).filter(g => g.is_active);
        setGyms(activeGyms);
      })
      .catch(err => console.error("Failed to fetch gyms", err));
  }, []);

  useEffect(() => {
    if (selectedGym) {
      api.get(`/branches?gymId=${selectedGym}&limit=100`)
        .then(res => {
          const activeBranches = (res.data.data.branches || []).filter(b => b.is_active);
          setBranches(activeBranches);
        })
        .catch(err => console.error("Failed to fetch branches", err));
    } else {
      setBranches([]);
      setSelectedBranch("");
    }
  }, [selectedGym]);

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, status: 'read' } : n));
    } catch (error) {
      console.error("Failed to mark notification as read", error);
    }
  };

  useEffect(() => {
    if (isProfileModalOpen && roles.length === 0) {
      api.get("/users/roles")
        .then(res => setRoles(res.data.data.roles))
        .catch(err => console.error("Failed to fetch roles", err));
    }
  }, [isProfileModalOpen]);

  const [billingPlans, setBillingPlans] = useState([]);

  useEffect(() => {
    if (user?.role?.name === "system-admin" || user?.role?.name === "super-admin") {
      api.get("/gyms/billing-plans")
        .then(res => setBillingPlans(res.data.data.billingPlans))
        .catch(err => console.error("Failed to fetch billing plans", err));
    }
  }, [user]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsQuickAddModalOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const planLevels = {
    Starter: 1,
    Growth: 2,
    Pro: 3,
    Enterprise: 4,
  };

  // Determine subscription level dynamically from the selected gym
  const currentGym = gyms.find(g => g.id === selectedGym);
  const currentPlanId = currentGym?.billing_plan_id;
  const currentPlan = billingPlans.find(bp => bp.id === currentPlanId);
  
  // Default to Starter (1) if not found or no gym selected
  const subscription_type = currentPlan ? planLevels[currentPlan.name] || 1 : 1;

  const planNames = {
    1: "Starter",
    2: "Growth",
    3: "Pro",
    4: "Enterprise"
  };

  const handleLogout = () => {
    logout();
  };

  // Filter sidebar items based on subscription level
  const filteredSidebar = sidebarConfig.reduce((acc, item) => {
    if (item.type === "heading") {
      acc.push(item);
    } else {
      const itemLevel = planLevels[item.plan] || 1;
      if (itemLevel <= subscription_type) {
        acc.push(item);
      }
    }
    return acc;
  }, []);

  // Remove trailing or back-to-back empty headings
  const visibleSidebar = filteredSidebar.filter((item, index, arr) => {

    if (item.type === "heading") {
      const nextItem = arr[index + 1];
      return nextItem && nextItem.type !== "heading";
    }
    return true;
  });

  return (
    <div className="dashboard-layout">
      {/* SIDEBAR */}
      <aside className={`sidebar ${sidebarOpen ? "" : "collapsed"}`}>
        <div className="logo">
          <div className="logo-icon">F</div>
          {sidebarOpen && (
            <div>
              <div className="logo-text">FitZone Gyms</div>
              <div className="logo-badge">{planNames[subscription_type]}</div>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          {visibleSidebar.map((item, index) => {
            if (item.type === "heading") {
              return (
                sidebarOpen && (
                  <div key={index} className="nav-label">
                    {item.text}
                  </div>
                )
              );
            }

            return (
              <button
                key={index}
                className={`nav-item ${location.pathname === item.path || location.pathname.startsWith(item.path + '/') ? "active" : ""
                  }`}
                onClick={() => navigate(item.path)}
              >
                {item.icon && (() => {
                  const IconComponent = Icons[item.icon] || Icons.Circle;
                  return <span className="nav-icon"><IconComponent size={16} strokeWidth={2} /></span>;
                })()}
                {sidebarOpen && <span>{item.text}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {sidebarOpen && subscription_type < 4 && (
            <div className="upgrade-box">
              <div className="upgrade-icon">🚀</div>
              <div className="upgrade-text">
                <strong>Upgrade Plan</strong>
                <span>Unlock more features</span>
              </div>
            </div>
          )}
          <button className="nav-item" onClick={handleLogout} style={{ width: "100%" }}>
            <span className="nav-icon"><LogOut size={16} strokeWidth={2} /></span>
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main className="dashboard-main">
        {/* TOPBAR */}
        <header className="dashboard-topbar">
          <div className="breadcrumb">
            FitZone &nbsp;›&nbsp; <span>{location.pathname === "/dashboard" ? "Dashboard" : location.pathname.split('/')[1].charAt(0).toUpperCase() + location.pathname.split('/')[1].slice(1).replace('-', ' ')}</span>
          </div>

          <div className="topbar-filters" style={{ display: 'flex', gap: '10px', marginLeft: '20px' }}>
            <Select
              options={[{ value: "", label: "All Gyms" }, ...gyms.map(gym => ({ value: gym.id, label: gym.name }))]}
              value={{ value: selectedGym, label: gyms.find(g => g.id === selectedGym)?.name || "All Gyms" }}
              onChange={(selectedOption) => {
                setSelectedGym(selectedOption.value);
                setSelectedBranch(""); // Reset branch when gym changes
              }}
              styles={{
                control: (base, state) => ({
                  ...base,
                  minHeight: '32px',
                  height: '32px',
                  borderRadius: '4px',
                  borderColor: state.isFocused ? '#5897fb' : '#aaa',
                  boxShadow: state.isFocused ? '0 0 0 1px #5897fb' : 'none',
                  backgroundColor: '#fff',
                  fontSize: '13px',
                  minWidth: '120px',
                  cursor: 'pointer',
                  '&:hover': {
                    borderColor: state.isFocused ? '#5897fb' : '#999'
                  }
                }),
                valueContainer: (base) => ({
                  ...base,
                  padding: '0 8px',
                  height: '30px',
                }),
                input: (base) => ({
                  ...base,
                  margin: '0px',
                  padding: '0px',
                }),
                indicatorSeparator: () => ({
                  display: 'none',
                }),
                indicatorsContainer: (base) => ({
                  ...base,
                  height: '30px',
                }),
                dropdownIndicator: (base) => ({
                  ...base,
                  padding: '4px 8px',
                  color: '#666',
                  '&:hover': {
                    color: '#333'
                  }
                }),
                menu: (base) => ({
                  ...base,
                  fontSize: '13px',
                  borderRadius: '4px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                  zIndex: 100,
                  marginTop: '4px',
                  border: '1px solid #aaa',
                }),
                option: (base, state) => ({
                  ...base,
                  backgroundColor: state.isSelected
                    ? '#5897fb'
                    : state.isFocused
                      ? '#e2e8f0'
                      : 'transparent',
                  color: state.isSelected ? 'white' : '#333',
                  cursor: 'pointer',
                  padding: '6px 12px',
                  '&:active': {
                    backgroundColor: '#5897fb',
                    color: 'white',
                  },
                }),
                singleValue: (base) => ({
                  ...base,
                  color: '#333',
                }),
              }}
              isSearchable={true}
              placeholder="Select Gym"
            />

            <Select
              options={[{ value: "", label: "All Branches" }, ...branches.map(branch => ({ value: branch.id, label: branch.name }))]}
              value={{ value: selectedBranch, label: branches.find(b => b.id === selectedBranch)?.name || "All Branches" }}
              onChange={(selectedOption) => setSelectedBranch(selectedOption.value)}
              isDisabled={!selectedGym}
              styles={{
                control: (base, state) => ({
                  ...base,
                  minHeight: '32px',
                  height: '32px',
                  borderRadius: '4px',
                  borderColor: state.isFocused ? '#5897fb' : '#aaa',
                  boxShadow: state.isFocused ? '0 0 0 1px #5897fb' : 'none',
                  backgroundColor: '#fff',
                  fontSize: '13px',
                  minWidth: '140px',
                  cursor: state.isDisabled ? 'not-allowed' : 'pointer',
                  '&:hover': {
                    borderColor: state.isDisabled ? '#aaa' : (state.isFocused ? '#5897fb' : '#999')
                  }
                }),
                valueContainer: (base) => ({
                  ...base,
                  padding: '0 8px',
                  height: '30px',
                }),
                input: (base) => ({
                  ...base,
                  margin: '0px',
                  padding: '0px',
                }),
                indicatorSeparator: () => ({
                  display: 'none',
                }),
                indicatorsContainer: (base) => ({
                  ...base,
                  height: '30px',
                }),
                dropdownIndicator: (base) => ({
                  ...base,
                  padding: '4px 8px',
                  color: '#666',
                  '&:hover': {
                    color: '#333'
                  }
                }),
                menu: (base) => ({
                  ...base,
                  fontSize: '13px',
                  borderRadius: '4px',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                  zIndex: 100,
                  marginTop: '4px',
                  border: '1px solid #aaa',
                }),
                option: (base, state) => ({
                  ...base,
                  backgroundColor: state.isSelected
                    ? '#5897fb'
                    : state.isFocused
                      ? '#e2e8f0'
                      : 'transparent',
                  color: state.isSelected ? 'white' : '#333',
                  cursor: 'pointer',
                  padding: '6px 12px',
                  '&:active': {
                    backgroundColor: '#5897fb',
                    color: 'white',
                  },
                }),
                singleValue: (base) => ({
                  ...base,
                  color: '#333',
                }),
              }}
              isSearchable={true}
              placeholder="Select Branch"
            />

            {(user?.role?.name === 'system-admin' || user?.role?.name === 'super-admin') && (
              <Select
                options={billingPlans.map(bp => ({ value: bp.id, label: bp.name }))}
                value={currentPlanId ? { value: currentPlanId, label: billingPlans.find(bp => bp.id === currentPlanId)?.name } : null}
                onChange={(selectedOption) => {
                  if (!selectedGym) return;
                  api.put(`/gyms/${selectedGym}`, { billingPlanId: selectedOption.value })
                    .then(res => {
                      setGyms(prevGyms => prevGyms.map(g => 
                        g.id === selectedGym ? { ...g, billing_plan_id: selectedOption.value } : g
                      ));
                    })
                    .catch(err => console.error("Failed to update billing plan", err));
                }}
                isDisabled={!selectedGym}
                styles={{
                  control: (base, state) => ({
                    ...base,
                    minHeight: '32px',
                    height: '32px',
                    borderRadius: '4px',
                    borderColor: state.isFocused ? '#5897fb' : '#aaa',
                    boxShadow: state.isFocused ? '0 0 0 1px #5897fb' : 'none',
                    backgroundColor: '#fff',
                    fontSize: '13px',
                    minWidth: '140px',
                    cursor: state.isDisabled ? 'not-allowed' : 'pointer',
                    '&:hover': {
                      borderColor: state.isDisabled ? '#aaa' : (state.isFocused ? '#5897fb' : '#999')
                    }
                  }),
                  valueContainer: (base) => ({
                    ...base,
                    padding: '0 8px',
                    height: '30px',
                  }),
                  input: (base) => ({
                    ...base,
                    margin: '0px',
                    padding: '0px',
                  }),
                  indicatorSeparator: () => ({
                    display: 'none',
                  }),
                  indicatorsContainer: (base) => ({
                    ...base,
                    height: '30px',
                  }),
                  dropdownIndicator: (base) => ({
                    ...base,
                    padding: '4px 8px',
                    color: '#666',
                    '&:hover': {
                      color: '#333'
                    }
                  }),
                  menu: (base) => ({
                    ...base,
                    fontSize: '13px',
                    borderRadius: '4px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                    zIndex: 100,
                    marginTop: '4px',
                    border: '1px solid #aaa',
                  }),
                  option: (base, state) => ({
                    ...base,
                    backgroundColor: state.isSelected
                      ? '#5897fb'
                      : state.isFocused
                        ? '#e2e8f0'
                        : 'transparent',
                    color: state.isSelected ? 'white' : '#333',
                    cursor: 'pointer',
                    padding: '6px 12px',
                    '&:active': {
                      backgroundColor: '#5897fb',
                      color: 'white',
                    },
                  }),
                  singleValue: (base) => ({
                    ...base,
                    color: '#333',
                  }),
                }}
                isSearchable={false}
                placeholder="Assign Plan"
              />
            )}
          </div>

          <div className="topbar-right">
            <button className="icon-btn" title="Quick Add" onClick={() => setIsQuickAddModalOpen(true)}>
              <i className="fa-solid fa-plus"></i>
            </button>

            <div className="profile-dropdown-container">
              <button className="icon-btn" onClick={() => setIsNotificationMenuOpen(!isNotificationMenuOpen)}>
                <i className="fa-solid fa-bell"></i>
                {notifications.filter(n => n.status === 'unread').length > 0 && (
                  <span className="notif-dot"></span>
                )}
              </button>
              {isNotificationMenuOpen && (
                <div className="profile-dropdown-menu notification-menu">
                  <div className="notification-header">
                    <h4>Notifications</h4>
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">No notifications</div>
                    ) : (
                      notifications.map(n => (
                        <div
                          key={n.id}
                          className={`notification-item ${n.status === 'unread' ? 'unread' : ''}`}
                          onClick={() => {
                            if (n.status === 'unread') handleMarkAsRead(n.id);
                          }}
                        >
                          <div className="notif-title">{n.title}</div>
                          <div className="notif-body">{n.body}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="avatar-btn profile-dropdown-container" onClick={() => setProfileMenuOpen(!profileMenuOpen)}>
              {user.fullName?.charAt(0) || "U"}
              {profileMenuOpen && (
                <div className="profile-dropdown-menu">
                  <button
                    className="profile-dropdown-item"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsProfileModalOpen(true);
                      setProfileMenuOpen(false);
                    }}
                  >
                    <User size={16} className="dropdown-icon" />
                    <span>Edit Profile</span>
                  </button>
                  <button
                    className="profile-dropdown-item logout"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleLogout();
                    }}
                  >
                    <LogOut size={16} className="dropdown-icon" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <div className="layout-content">
          <Outlet />
        </div>
      </main>
      {/* PROFILE EDIT MODAL */}
      {isProfileModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content legacy-modal">
            <h3>Edit Profile</h3>
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={profileForm.fullName}
                onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Mobile Number</label>
              <input
                type="text"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select
                value={profileForm.role_id}
                onChange={(e) => setProfileForm({ ...profileForm, role_id: e.target.value })}
              >
                <option value="">Select Role</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>New Password</label>
              <input
                type="password"
                placeholder="Leave blank to keep current"
                value={profileForm.password}
                onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
              />
            </div>
            <div className="modal-actions">
              <button
                className="btn-cancel"
                onClick={() => setIsProfileModalOpen(false)}
              >
                Cancel
              </button>
              <button
                className="btn-save"
                onClick={async () => {
                  try {
                    const response = await api.put("/users/profile", {
                      fullName: profileForm.fullName,
                      email: profileForm.email,
                      phone: profileForm.phone,
                      password: profileForm.password,
                      role_id: profileForm.role_id
                    });

                    const updatedUser = {
                      ...user,
                      ...response.data.data.user
                    };

                    if (profileForm.role_id && roles.length > 0) {
                      const selectedRole = roles.find(r => r.id === profileForm.role_id);
                      if (selectedRole) {
                        updatedUser.role = { ...(updatedUser.role || {}), id: selectedRole.id, name: selectedRole.name };
                        updatedUser.role_name = selectedRole.name;
                      }
                    }

                    setUser(updatedUser);
                    setIsProfileModalOpen(false);
                  } catch (error) {
                    console.error("Failed to update profile", error);
                    alert("Failed to update profile: " + (error.response?.data?.message || "Unknown error"));
                  }
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK ADD MODAL */}
      {isQuickAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsQuickAddModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <div className="modal-header-left">
                <div className="modal-header-icon">
                  <i className="fa-solid fa-bolt"></i>
                </div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '500', color: '#172B4D' }}>Quick Add</h3>
              </div>
              <div className="modal-header-right">
                <button onClick={() => setIsQuickAddModalOpen(false)}>
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>
            
            <div className="modal-body">
              <p style={{ color: "#6B778C", marginBottom: "16px", fontSize: "14px" }}>Add a description or type / for actions</p>
              
              <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                {visibleSidebar
                  .filter(item => {
                    const allowedPaths = ['/dashboard', '/gyms', '/branches', '/members', '/staff', '/leads-crm', '/membership-plans', '/payments', '/expenses', '/achievements', '/settings'];
                    return allowedPaths.includes(item.path);
                  })
                  .map((item, index) => {
                    return (
                      <button 
                        key={index}
                        style={{ 
                          width: "100%", textAlign: "left", padding: "10px 12px", 
                          fontSize: "14px", backgroundColor: "transparent", border: "none", 
                          borderRadius: "4px", color: "#172B4D", cursor: "pointer",
                          display: "flex", alignItems: "center", gap: "10px"
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(9, 30, 66, 0.04)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        onClick={() => { setIsQuickAddModalOpen(false); navigate(item.path); }}
                      >
                        <span style={{ color: "#0052CC", width: "16px", display: "flex", justifyContent: "center" }}>
                          <i className="fa-solid fa-arrow-right"></i>
                        </span>
                        {item.text}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="modal-footer">
              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "#42526E", cursor: "pointer" }}>
                <input type="checkbox" style={{ margin: 0, cursor: "pointer" }} />
                Create another
              </label>
              <button 
                style={{
                  backgroundColor: "#0052CC", color: "white", border: "none",
                  borderRadius: "3px", padding: "8px 16px", fontSize: "14px",
                  fontWeight: "500", cursor: "pointer"
                }}
                onClick={() => setIsQuickAddModalOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
