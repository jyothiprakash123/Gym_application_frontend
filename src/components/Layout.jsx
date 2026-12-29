import { useState, useEffect, useContext, useRef } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import * as Icons from "lucide-react";
import { User, LogOut, ChevronRight, ChevronLeft, Menu, X, Moon, Sun, RotateCw, Lock, Eye, EyeOff } from "lucide-react";
import Select from "react-select";
import { AuthContext } from "../context/AuthContext";
import { AppContext } from "../context/AppContext";
import { usePermissions } from "../context/PermissionContext";
import defaultSidebarConfig from "../config/sidebar.json";
import placeholderItems from "../config/placeholderItems.json";
import { PATH_TO_PLAN_MODULE } from "../config/modulesConfig";
import useEscapeKey from "../hooks/useEscapeKey";
import "./Layout.css";

const Layout = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, logout, setUser } = useContext(AuthContext);
  const { isModuleEnabled, hasPermission, planPermissions, planSidebarVisibility, planFeatureControls } = usePermissions();
  const {
    selectedGym,
    setSelectedGym,
    selectedBranch,
    setSelectedBranch,
    gyms,
    branches,
    isGymFixed,
    isBranchFixed,
    theme,
    setTheme,
    masterConfigs
  } = useContext(AppContext);

  // Beta features visibility (controlled by system-admin in settings)
  const [showBetaFeatures, setShowBetaFeatures] = useState(() => {
    try {
      return localStorage.getItem("fitzone_show_beta") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const handleBetaSync = () => {
      try {
        setShowBetaFeatures(localStorage.getItem("fitzone_show_beta") === "true");
      } catch { }
    };
    window.addEventListener("fitzone-beta-toggle", handleBetaSync);
    window.addEventListener("storage", handleBetaSync);
    return () => {
      window.removeEventListener("fitzone-beta-toggle", handleBetaSync);
      window.removeEventListener("storage", handleBetaSync);
    };
  }, []);

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    try {
      if (typeof window !== "undefined" && window.innerWidth <= 1024) {
        return false;
      }
      const saved = localStorage.getItem("fitzone_sidebar_open");
      return saved !== null ? saved === "true" : true;
    } catch {
      return true;
    }
  });

  // Automatically close sidebar on mobile/tablet when navigating
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth <= 1024) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  // Close drawer on Escape key when open on mobile/tablet
  useEscapeKey(
    () => setSidebarOpen(false),
    sidebarOpen && typeof window !== "undefined" && window.innerWidth <= 1024
  );

  const toggleSidebar = () => {
    setSidebarOpen(prev => {
      const next = !prev;
      try {
        if (typeof window !== "undefined" && window.innerWidth > 1024) {
          localStorage.setItem("fitzone_sidebar_open", String(next));
        }
      } catch { }
      return next;
    });
  };
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [isThemeFlyoutOpen, setIsThemeFlyoutOpen] = useState(false);
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState(false);

  const notificationMenuRef = useRef(null);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationMenuRef.current && !notificationMenuRef.current.contains(event.target)) {
        setIsNotificationMenuOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
        setIsThemeFlyoutOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);
  const [notifications, setNotifications] = useState([]);
  const [notifPage, setNotifPage] = useState(1);
  const [notifTotalPages, setNotifTotalPages] = useState(1);
  const [notifTotalItems, setNotifTotalItems] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const [isRefreshingNotifs, setIsRefreshingNotifs] = useState(false);
  const notifListRef = useRef(null);
  const NOTIF_LIMIT = 25;

  const applyNotifResponse = (data, fallbackPage = 1) => {
    const list = data?.notifications || [];
    const pagination = data?.pagination;
    setNotifications(list);
    if (pagination) {
      setNotifPage(pagination.currentPage || fallbackPage);
      setNotifTotalPages(pagination.totalPages || 1);
      setNotifTotalItems(pagination.totalItems ?? list.length);
    } else {
      setNotifTotalItems(list.length);
      setNotifTotalPages(1);
    }
  };

  const fetchNotifications = async (page = 1) => {
    try {
      setNotifLoading(true);
      const res = await api.get(
        `/notifications?page=${page}&limit=${NOTIF_LIMIT}${selectedGym ? `&gymId=${selectedGym}` : ''}`
      );
      applyNotifResponse(res.data.data, page);
      notifListRef.current?.scrollTo({ top: 0 });
    } catch (err) {
      console.error("Failed to fetch notifications", err);
    } finally {
      setNotifLoading(false);
    }
  };

  const handleRefreshNotifications = async () => {
    try {
      setIsRefreshingNotifs(true);
      const res = await api.post('/notifications/refresh', {
        gymId: selectedGym || null,
        page: 1,
        limit: NOTIF_LIMIT,
      });
      applyNotifResponse(res.data.data, 1);
      notifListRef.current?.scrollTo({ top: 0 });
    } catch (err) {
      console.error("Failed to refresh notifications", err);
      await fetchNotifications(1);
    } finally {
      setIsRefreshingNotifs(false);
    }
  };
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [showProfilePassword, setShowProfilePassword] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || user?.full_name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    role_id: user?.role?.id || user?.role_id || "",
    password: ""
  });

  useEffect(() => {
    if (isProfileModalOpen && user) {
      setShowProfilePassword(false);
      setProfileForm({
        fullName: user.fullName || user.full_name || "",
        email: user.email || "",
        phone: user.phone || "",
        role_id: user.role?.id || user.role_id || "",
        password: ""
      });
    }
  }, [isProfileModalOpen, user]);

  const [roles, setRoles] = useState([]);
  const [sidebarConfig, setSidebarConfig] = useState(defaultSidebarConfig);

  useEffect(() => {
    // Fetch sidebar from backend (filtered by role and module config)
    api.get('/settings/sidebar')
      .then(res => {
        const items = res.data?.data?.menu_items;
        if (items && Array.isArray(items) && items.length > 0) {
          const clientItems = items.filter(i => !i.is_placeholder);
          if (clientItems.length > 0) {
            setSidebarConfig(clientItems);
          }
        }
      })
      .catch(err => console.error("Failed to fetch sidebar, using sidebar.json", err));

    // Fetch notifications (initial 25)
    fetchNotifications(1);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, status: 'read', is_read: 1 } : n));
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
  }, [isProfileModalOpen, roles.length]);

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
  const currentGym = gyms.find(g => g.id === selectedGym) || gyms[0];
  const currentPlanId = currentGym?.billing_plan_id;
  const currentPlan = billingPlans.find(bp => bp.id === currentPlanId) || (currentGym?.billing_plan_name ? { name: currentGym.billing_plan_name } : null);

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

  // Route to required roles mapping
  const ROUTE_REQUIRED_ROLES = {
    "/dashboard": ["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"],
    "/gyms": ["system-admin", "super-admin"],
    "/branches": ["system-admin", "super-admin"],
    "/members": ["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"],
    "/staff": ["system-admin", "super-admin", "admin"],
    "/leads-crm": ["system-admin", "super-admin", "admin", "front-desk"],
    "/attendance": ["system-admin", "super-admin", "admin", "front-desk", "trainer"],
    "/membership-plans": ["system-admin", "super-admin", "admin"],
    "/payments": ["system-admin", "super-admin", "admin", "front-desk", "accountant"],
    "/expenses": ["system-admin", "super-admin", "admin", "accountant"],
    "/settings": ["system-admin", "super-admin"],
    "/notifications": ["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"],
    "/users": ["system-admin", "super-admin", "admin"],
    "/billing-plans": ["system-admin"],
    "/workflow": ["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"]
  };

  // Route to permission matrix key mapping
  const ROUTE_PERMISSIONS = {
    "/members": "members:view",
    "/staff": "staff:view",
    "/leads-crm": "leads:view",
    "/attendance": "attendance:view",
    "/membership-plans": "plans:view",
    "/payments": "payments:view",
    "/expenses": "expenses:view",
    "/settings": "settings:general"
  };

  // Filter sidebar items based on subscription level, required role, and master settings
  const rawRole = user?.role?.name || user?.role_name || user?.roleName || user?.role || "";
  const userRoleName = String(rawRole).toLowerCase().trim().replace(/[\s_]+/g, "-");
  const isSystemAdmin = userRoleName === "system-admin";

  const isQuickNavEnabled =
    masterConfigs?.quick_navigation !== false &&
    (isSystemAdmin || planFeatureControls?.quick_navigation !== false);
  const isColorThemeEnabled =
    masterConfigs?.dark_theme !== false &&
    (isSystemAdmin || planFeatureControls?.color_theme !== false);

  useEffect(() => {
    if (!isColorThemeEnabled && theme !== "light") {
      setTheme("light");
    }
  }, [isColorThemeEnabled, theme, setTheme]);

  const filteredSidebar = sidebarConfig.reduce((acc, rawItem) => {
    let item = { ...rawItem };

    // Exclude placeholder items from client build
    if (item.is_placeholder || item.is_beta) {
      return acc;
    }

    if (item.type !== "heading") {
      // 1. Role-based check (supports required_roles array, required_role string, or route mapping)
      const allowedRoles = item.required_roles || (item.path ? ROUTE_REQUIRED_ROLES[item.path] : null);
      if (allowedRoles && Array.isArray(allowedRoles) && !isSystemAdmin) {
        const normalizedAllowed = allowedRoles.map((r) =>
          String(r).toLowerCase().trim().replace(/[\s_]+/g, "-")
        );
        if (!normalizedAllowed.includes(userRoleName)) {
          return acc;
        }
      } else if (item.required_role && !isSystemAdmin) {
        const normalizedRequired = String(item.required_role).toLowerCase().trim().replace(/[\s_]+/g, "-");
        if (normalizedRequired !== userRoleName) {
          return acc;
        }
      }

      // 2. Granular permission check from permission matrix
      const permKey = item.path ? ROUTE_PERMISSIONS[item.path] : null;
      if (permKey && !isSystemAdmin && typeof hasPermission === "function" && !hasPermission(permKey)) {
        return acc;
      }
    }

    if (item.type === "heading") {
      acc.push(item);
    } else {
      // Check if module is disabled by admin settings
      if (item.path && !isModuleEnabled(item.path)) {
        return acc;
      }

      const itemLevel = planLevels[item.plan] || 1;
      const isPlanFilterActive = masterConfigs?.plan_sidebar_visibility !== false;
      const planModKey = item.path ? PATH_TO_PLAN_MODULE[item.path] : null;
      const hasExplicitPlanPerm =
        planPermissions && planModKey && planPermissions[planModKey] !== undefined;

      // 1. Plan-Based Sidebar Visibility:
      // Prefer saved billing_plans.features.permissions; fall back to planLevels tier.
      const allowedByPlan = !isPlanFilterActive || isSystemAdmin
        ? true
        : hasExplicitPlanPerm
          ? Boolean(planPermissions[planModKey])
          : itemLevel <= subscription_type;

      const visibleInSidebar =
        isSystemAdmin || !planSidebarVisibility || !planModKey || planSidebarVisibility[planModKey] === undefined
          ? true
          : Boolean(planSidebarVisibility[planModKey]);

      if (allowedByPlan && visibleInSidebar) {
        acc.push(item);
      }
    }
    return acc;
  }, []);

  // Reveal Beta Features to System Admin when toggled on
  if (isSystemAdmin && showBetaFeatures) {
    filteredSidebar.push({ type: "heading", text: "Beta Features", id: "heading-beta" });
    placeholderItems.forEach((p) => {
      filteredSidebar.push({
        ...p,
        is_beta_revealed: true,
        required_role: "system-admin"
      });
    });
  }

  // Prune headings with no visible links under them
  const visibleSidebar = [];
  for (let i = 0; i < filteredSidebar.length; i++) {
    const item = filteredSidebar[i];
    if (item.type === "heading") {
      let hasLink = false;
      for (let j = i + 1; j < filteredSidebar.length; j++) {
        if (filteredSidebar[j].type === "heading") break;
        if (filteredSidebar[j].type !== "heading") {
          hasLink = true;
          break;
        }
      }
      if (hasLink) {
        visibleSidebar.push(item);
      }
    } else {
      visibleSidebar.push(item);
    }
  }

  return (
    <div className="dashboard-layout">
      {/* MOBILE BACKDROP OVERLAY */}
      {sidebarOpen && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR */}
      {(() => {
        const activeGym =
          gyms.find((g) => g.id === selectedGym) ||
          (user?.role_name !== "system-admin" && gyms.length === 1 ? gyms[0] : null);
        const brandName = activeGym?.name || user?.gym_name || "FlexAura";
        const brandLogoUrl =
          activeGym?.logo_url || user?.gym_logo_url || "/flexaura-mark.svg?v=3";

        return (
          <>
      <div className={`sidebar-wrapper ${sidebarOpen ? "open" : "collapsed"}`}>
        <aside className={`sidebar ${sidebarOpen ? "open" : "collapsed"}`}>
          <div className="logo-header">
            <div className="logo" onClick={() => !sidebarOpen && toggleSidebar()}>
              <div className="logo-icon" style={{ background: 'transparent', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <img
                  src={brandLogoUrl}
                  alt={brandName}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/flexaura-mark.svg?v=3";
                  }}
                  style={{ width: '36px', height: '36px', borderRadius: '9px', objectFit: 'cover', flexShrink: 0, boxShadow: '0 3px 12px rgba(0, 114, 255, 0.22)' }}
                />
              </div>
              <div className="logo-info">
                <div className="logo-text" style={{ fontWeight: 700, fontSize: '15px', letterSpacing: '0.4px' }}>{brandName}</div>
                {(user?.role?.name || user?.role_name || "").toLowerCase() !== "system-admin" && (
                  <div className="logo-badge">{planNames[subscription_type]}</div>
                )}
              </div>
            </div>
            <button
              className="sidebar-toggle-btn"
              onClick={(e) => {
                e.stopPropagation();
                toggleSidebar();
              }}
              title={sidebarOpen ? "Collapse sidebar" : "Pin sidebar"}
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
            <button
              className="sidebar-mobile-close-btn"
              onClick={(e) => {
                e.stopPropagation();
                setSidebarOpen(false);
              }}
              title="Close sidebar"
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="sidebar-nav">
            {visibleSidebar.map((item, index) => {
              if (item.type === "heading") {
                return (
                  <div key={index} className="nav-heading-wrapper">
                    <div className="nav-label">{item.text}</div>
                    <div className="nav-divider" />
                  </div>
                );
              }

              const isTabMasters = location.pathname === "/settings" && (location.search.includes("tab=masters") || location.search.includes("section=masters"));
              const isItemActive = item.path === "/settings?tab=masters"
                ? isTabMasters
                : item.path === "/settings"
                  ? (location.pathname === "/settings" && !isTabMasters)
                  : (location.pathname === item.path || (location.pathname.startsWith(item.path + '/') && item.path !== '/'));

              return (
                <button
                  key={index}
                  className={`nav-item ${isItemActive ? "active" : ""}`}
                  onClick={() => {
                    navigate(item.path);
                    if (typeof window !== "undefined" && window.innerWidth <= 1024) {
                      setSidebarOpen(false);
                    }
                  }}
                  title={!sidebarOpen ? item.text : ""}
                >
                  {item.icon && (() => {
                    const IconComponent = Icons[item.icon] || Icons.Circle;
                    return (
                      <span className="nav-icon">
                        <IconComponent size={18} strokeWidth={isItemActive ? 2.2 : 1.8} />
                      </span>
                    );
                  })()}
                  <span className="nav-text">{item.text}</span>
                  {(item.is_beta || item.is_beta_revealed) && sidebarOpen && (
                    <span className="nav-beta-badge">BETA</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="sidebar-footer">
            <button
              className="nav-item"
              onClick={handleLogout}
              style={{ width: "100%" }}
              title={!sidebarOpen ? "Logout" : ""}
            >
              <span className="nav-icon"><LogOut size={16} strokeWidth={2} /></span>
              <span className="nav-text">Logout</span>
            </button>
          </div>
        </aside>
      </div>

      {/* MAIN */}
      <main className="dashboard-main">
        {/* TOPBAR */}
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button
              className="topbar-toggle-btn"
              onClick={toggleSidebar}
              title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
              aria-label="Toggle sidebar"
            >
              <Menu size={18} />
            </button>

            <div className="breadcrumb">
              <span className="breadcrumb-prefix">{brandName} &nbsp;›&nbsp; </span>
              <span className="breadcrumb-current">{location.pathname === "/dashboard" ? "Dashboard" : location.pathname.split('/')[1].charAt(0).toUpperCase() + location.pathname.split('/')[1].slice(1).replace('-', ' ')}</span>
            </div>
          </div>

          {(() => {
            const userRoleName = user?.role?.name || user?.role_name || user?.role || "";
            const isSysAdmin = userRoleName === "system-admin";
            const showGymSelect = !isGymFixed && gyms.length > 1;
            const showBranchSelect = !isBranchFixed && branches.length > 1;

            if (!showGymSelect && !showBranchSelect) {
              return null;
            }

            const gymOptions = isSysAdmin
              ? [{ value: "", label: "All Gyms" }, ...gyms.map(gym => ({ value: gym.id, label: gym.name }))]
              : gyms.map(gym => ({ value: gym.id, label: gym.name }));
            const selectedGymObj = {
              value: selectedGym,
              label:
                gyms.find(g => g.id === selectedGym)?.name ||
                user?.gym_name ||
                (isSysAdmin ? "All Gyms" : gyms[0]?.name || "Select Gym")
            };

            const allowAllBranches = isSysAdmin || branches.length > 1;
            const branchOptions = allowAllBranches
              ? [
                  { value: "", label: "All Branches" },
                  ...branches.map(branch => ({
                    value: branch.id,
                    label:
                      isSysAdmin && !selectedGym && branch.gym_name
                        ? `${branch.name} (${branch.gym_name})`
                        : branch.name
                  }))
                ]
              : branches.map(branch => ({ value: branch.id, label: branch.name }));

            const selectedBranchObj =
              allowAllBranches && !selectedBranch
                ? { value: "", label: "All Branches" }
                : {
                    value: selectedBranch,
                    label:
                      branches.find(b => b.id === selectedBranch)?.name ||
                      user?.branch_name ||
                      branches[0]?.name ||
                      "Select Branch"
                  };

            return (
              <div className="topbar-filters">
                {showGymSelect && (
                  <Select
                    className="topbar-select-item gym-select"
                    classNamePrefix="react-select"
                    options={gymOptions}
                    value={selectedGymObj}
                    onChange={(selectedOption) => {
                      setSelectedGym(selectedOption?.value || "");
                      setSelectedBranch("");
                    }}
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        minHeight: '30px',
                        height: '30px',
                        borderRadius: '4px',
                        borderColor: state.isFocused ? 'var(--accent-blue)' : 'var(--border-subtle)',
                        boxShadow: state.isFocused ? '0 0 0 1px var(--accent-blue)' : 'none',
                        backgroundColor: 'var(--bg-surface)',
                        fontSize: '12px',
                        width: '100%',
                        cursor: 'pointer',
                        '&:hover': {
                          borderColor: state.isFocused ? 'var(--accent-blue)' : 'var(--border-subtle)'
                        }
                      }),
                      valueContainer: (base) => ({
                        ...base,
                        padding: '0 6px',
                        height: '28px',
                      }),
                      input: (base) => ({
                        ...base,
                        margin: '0px',
                        padding: '0px',
                        color: 'var(--text-primary)',
                      }),
                      indicatorSeparator: () => ({
                        display: 'none',
                      }),
                      indicatorsContainer: (base) => ({
                        ...base,
                        height: '28px',
                      }),
                      dropdownIndicator: (base) => ({
                        ...base,
                        padding: '2px 4px',
                        color: 'var(--text-muted)',
                        '&:hover': {
                          color: 'var(--text-primary)'
                        }
                      }),
                      menu: (base) => ({
                        ...base,
                        fontSize: '12.5px',
                        borderRadius: '4px',
                        boxShadow: 'var(--shadow-lg)',
                        zIndex: 100,
                        marginTop: '4px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                      }),
                      option: (base, state) => ({
                        ...base,
                        backgroundColor: state.isSelected
                          ? 'var(--accent-blue)'
                          : state.isFocused
                            ? 'var(--bg-subtle)'
                            : 'transparent',
                        color: state.isSelected ? '#ffffff' : 'var(--text-primary)',
                        cursor: 'pointer',
                        padding: '6px 12px',
                        '&:active': {
                          backgroundColor: 'var(--accent-blue)',
                          color: '#ffffff',
                        },
                      }),
                      singleValue: (base) => ({
                        ...base,
                        color: 'var(--text-primary)',
                      }),
                    }}
                    isSearchable={true}
                    placeholder="Select Gym"
                  />
                )}

                {showBranchSelect && (
                  <Select
                    className="topbar-select-item branch-select"
                    classNamePrefix="react-select"
                    options={branchOptions}
                    value={selectedBranchObj}
                    onChange={(selectedOption) => setSelectedBranch(selectedOption?.value || "")}
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        minHeight: '30px',
                        height: '30px',
                        borderRadius: '4px',
                        borderColor: state.isFocused ? 'var(--accent-blue)' : 'var(--border-subtle)',
                        boxShadow: state.isFocused ? '0 0 0 1px var(--accent-blue)' : 'none',
                        backgroundColor: 'var(--bg-surface)',
                        fontSize: '12px',
                        width: '100%',
                        cursor: 'pointer',
                        '&:hover': {
                          borderColor: state.isFocused ? 'var(--accent-blue)' : 'var(--border-subtle)'
                        }
                      }),
                      valueContainer: (base) => ({
                        ...base,
                        padding: '0 6px',
                        height: '28px',
                      }),
                      input: (base) => ({
                        ...base,
                        margin: '0px',
                        padding: '0px',
                        color: 'var(--text-primary)',
                      }),
                      indicatorSeparator: () => ({
                        display: 'none',
                      }),
                      indicatorsContainer: (base) => ({
                        ...base,
                        height: '28px',
                      }),
                      dropdownIndicator: (base) => ({
                        ...base,
                        padding: '2px 4px',
                        color: 'var(--text-muted)',
                        '&:hover': {
                          color: 'var(--text-primary)'
                        }
                      }),
                      menu: (base) => ({
                        ...base,
                        fontSize: '12.5px',
                        borderRadius: '4px',
                        boxShadow: 'var(--shadow-lg)',
                        zIndex: 100,
                        marginTop: '4px',
                        border: '1px solid var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface)',
                      }),
                      option: (base, state) => ({
                        ...base,
                        backgroundColor: state.isSelected
                          ? 'var(--accent-blue)'
                          : state.isFocused
                            ? 'var(--bg-subtle)'
                            : 'transparent',
                        color: state.isSelected ? '#ffffff' : 'var(--text-primary)',
                        cursor: 'pointer',
                        padding: '6px 12px',
                        '&:active': {
                          backgroundColor: 'var(--accent-blue)',
                          color: '#ffffff',
                        },
                      }),
                      singleValue: (base) => ({
                        ...base,
                        color: 'var(--text-primary)',
                      }),
                    }}
                    isSearchable={true}
                    placeholder="Select Branch"
                  />
                )}
              </div>
            );
          })()}

          <div className="topbar-right">
            {isQuickNavEnabled && (
              <button className="icon-btn" title="Quick Navigation" onClick={() => setIsQuickAddModalOpen(true)}>
                <i className="fa-solid fa-plus"></i>
              </button>
            )}

            <div className="profile-dropdown-container" ref={notificationMenuRef}>
              <button
                type="button"
                className="icon-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  const willOpen = !isNotificationMenuOpen;
                  setIsNotificationMenuOpen(willOpen);
                  setProfileMenuOpen(false);
                  setIsThemeFlyoutOpen(false);
                  if (willOpen) {
                    fetchNotifications(1);
                  }
                }}
              >
                <i className="fa-solid fa-bell"></i>
                {notifications.filter(n => n.status === 'unread').length > 0 && (
                  <span className="notif-dot"></span>
                )}
              </button>
              {isNotificationMenuOpen && (
                <div className="profile-dropdown-menu notification-menu">
                  <div className="notification-header">
                    <div className="notification-title-wrap">
                      <h4>Notifications</h4>
                      {notifTotalItems > 0 && (
                        <span className="notif-count-badge">{notifTotalItems}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="notif-refresh-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRefreshNotifications();
                      }}
                      title="Refresh expiring memberships (next 5 days)"
                      disabled={isRefreshingNotifs}
                      aria-label="Refresh expiring memberships"
                    >
                      <RotateCw size={13} className={isRefreshingNotifs ? "spin" : ""} />
                    </button>
                  </div>
                  <div className="notification-list" ref={notifListRef}>
                    {notifLoading && notifications.length === 0 ? (
                      <div className="notification-empty">Loading...</div>
                    ) : notifications.length === 0 ? (
                      <div className="notification-empty">No notifications</div>
                    ) : (
                      notifications.map(n => (
                        <div
                          key={n.id}
                          className={`notification-item ${n.status === 'unread' ? 'unread' : ''}`}
                          title={n.body}
                          onClick={() => {
                            if (n.status === 'unread') handleMarkAsRead(n.id);
                            if (n.type === 'expiring_membership' || n.member_id) {
                              navigate('/members');
                              setIsNotificationMenuOpen(false);
                            }
                          }}
                        >
                          <div className="notif-title">{n.title}</div>
                          <div className="notif-body">{n.body}</div>
                        </div>
                      ))
                    )}
                  </div>
                  {notifTotalPages > 1 && (
                    <div className="notif-pagination" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="notif-page-btn"
                        disabled={notifPage <= 1 || notifLoading}
                        onClick={() => fetchNotifications(notifPage - 1)}
                        aria-label="Previous page"
                      >
                        &lsaquo;
                      </button>
                      {(() => {
                        const pages = [];
                        if (notifTotalPages <= 5) {
                          for (let i = 1; i <= notifTotalPages; i++) pages.push(i);
                        } else if (notifPage <= 3) {
                          pages.push(1, 2, 3, '...', notifTotalPages);
                        } else if (notifPage >= notifTotalPages - 2) {
                          pages.push(1, '...', notifTotalPages - 2, notifTotalPages - 1, notifTotalPages);
                        } else {
                          pages.push(1, '...', notifPage - 1, notifPage, notifPage + 1, '...', notifTotalPages);
                        }
                        return pages.map((p, idx) =>
                          p === '...' ? (
                            <span key={`dots-${idx}`} className="notif-page-dots">...</span>
                          ) : (
                            <button
                              key={p}
                              type="button"
                              className={`notif-page-btn ${notifPage === p ? 'active' : ''}`}
                              disabled={notifLoading}
                              onClick={() => fetchNotifications(p)}
                            >
                              {p}
                            </button>
                          )
                        );
                      })()}
                      <button
                        type="button"
                        className="notif-page-btn"
                        disabled={notifPage >= notifTotalPages || notifLoading}
                        onClick={() => fetchNotifications(notifPage + 1)}
                        aria-label="Next page"
                      >
                        &rsaquo;
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="profile-dropdown-container" ref={profileMenuRef}>
              <button
                type="button"
                className="avatar-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setProfileMenuOpen(prev => !prev);
                  setIsNotificationMenuOpen(false);
                }}
                aria-label="User profile menu"
              >
                {user.fullName?.charAt(0) || "U"}
              </button>
              {profileMenuOpen && (
                <div className="profile-dropdown-menu" onClick={(e) => e.stopPropagation()}>
                  <div className="profile-user-summary">
                    <div className="user-name">{user.fullName || user.full_name || "User"}</div>
                    <div className="user-email">{user.email}</div>
                  </div>
                  <div className="dropdown-divider"></div>

                  <button
                    className="profile-dropdown-item"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (user) {
                        setProfileForm({
                          fullName: user.fullName || user.full_name || "",
                          email: user.email || "",
                          phone: user.phone || "",
                          role_id: user.role?.id || user.role_id || "",
                          password: ""
                        });
                      }
                      setIsProfileModalOpen(true);
                      setProfileMenuOpen(false);
                    }}
                  >
                    <User size={16} className="dropdown-icon" />
                    <span>Edit Profile</span>
                  </button>

                  {/* Jira-style Theme Option with flyout (hidden if disabled for plan) */}
                  {isColorThemeEnabled && (
                  <div
                    className="profile-theme-wrapper"
                    onMouseEnter={() => setIsThemeFlyoutOpen(true)}
                    onMouseLeave={() => setIsThemeFlyoutOpen(false)}
                  >
                    <button
                      type="button"
                      className={`profile-dropdown-item theme-nav-item ${isThemeFlyoutOpen ? 'active' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsThemeFlyoutOpen(prev => !prev);
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {theme === 'dark' ? <Moon size={16} className="dropdown-icon" /> : <Sun size={16} className="dropdown-icon" />}
                        <span>Theme</span>
                      </div>
                      <ChevronRight size={14} className="dropdown-chevron" />
                    </button>

                    {isThemeFlyoutOpen && (
                      <div className="jira-theme-flyout" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className={`theme-option ${theme === 'light' ? 'selected' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTheme('light');
                            setIsThemeFlyoutOpen(false);
                            setProfileMenuOpen(false);
                          }}
                        >
                          <div className="theme-radio">
                            <span className={`radio-dot ${theme === 'light' ? 'checked' : ''}`}></span>
                          </div>
                          <div className="theme-preview light-preview">
                            <div className="preview-header"></div>
                            <div className="preview-lines">
                              <span></span>
                              <span></span>
                            </div>
                          </div>
                          <span className="theme-label">Light</span>
                        </button>

                        <button
                          type="button"
                          className={`theme-option ${theme === 'brown' ? 'selected' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTheme('brown');
                            setIsThemeFlyoutOpen(false);
                            setProfileMenuOpen(false);
                          }}
                        >
                          <div className="theme-radio">
                            <span className={`radio-dot ${theme === 'brown' ? 'checked' : ''}`}></span>
                          </div>
                          <div className="theme-preview brown-preview">
                            <div className="preview-header"></div>
                            <div className="preview-lines">
                              <span></span>
                              <span></span>
                            </div>
                          </div>
                          <span className="theme-label">Brown</span>
                        </button>

                        {masterConfigs?.dark_theme !== false ? (
                          <>
                            <button
                              type="button"
                              className={`theme-option ${theme === 'dark' ? 'selected' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setTheme('dark');
                                setIsThemeFlyoutOpen(false);
                                setProfileMenuOpen(false);
                              }}
                            >
                              <div className="theme-radio">
                                <span className={`radio-dot ${theme === 'dark' ? 'checked' : ''}`}></span>
                              </div>
                              <div className="theme-preview dark-preview">
                                <div className="preview-header"></div>
                                <div className="preview-lines">
                                  <span></span>
                                  <span></span>
                                </div>
                              </div>
                              <span className="theme-label">Dark</span>
                            </button>

                            <button
                              type="button"
                              className={`theme-option ${theme === 'system' ? 'selected' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setTheme('system');
                                setIsThemeFlyoutOpen(false);
                                setProfileMenuOpen(false);
                              }}
                            >
                              <div className="theme-radio">
                                <span className={`radio-dot ${theme === 'system' ? 'checked' : ''}`}></span>
                              </div>
                              <div className="theme-preview match-browser-preview">
                                <div className="split-left"></div>
                                <div className="split-right"></div>
                              </div>
                              <span className="theme-label">Match browser</span>
                            </button>
                          </>
                        ) : (
                          <div style={{ padding: "8px 12px", fontSize: "11px", color: "#64748b", borderTop: "1px solid var(--border-subtle, #e2e8f0)", marginTop: "4px" }}>
                            <Lock size={11} style={{ display: "inline", marginRight: "4px", verticalAlign: "middle" }} />
                            <span>Dark theme disabled by System Admin</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  )}

                  <div className="dropdown-divider"></div>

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
        <div className="modal-overlay" onClick={() => setIsProfileModalOpen(false)}>
          <div className="modal-content profile-edit-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <div className="modal-header-left">
                <div className="modal-header-icon" style={{ background: 'var(--accent-blue-light)', color: 'var(--accent-blue)' }}>
                  <User size={16} />
                </div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: 'var(--text-primary)' }}>Edit Profile</h3>
              </div>
              <div className="modal-header-right">
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setIsProfileModalOpen(false)}
                  title="Close"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="modal-body" style={{ padding: '20px 24px', overflowY: 'auto' }}>
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  placeholder="Enter full name"
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  placeholder="Enter email address"
                />
              </div>
              <div className="form-group">
                <label>Mobile Number</label>
                <input
                  type="text"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="Enter phone number"
                />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select
                  value={profileForm.role_id}
                  disabled
                  onChange={(e) => setProfileForm({ ...profileForm, role_id: e.target.value })}
                >
                  <option value="">Select Role</option>
                  {(user?.role?.id || user?.role_id) &&
                    !roles.some(r => r.id === (user.role?.id || user.role_id)) && (
                      <option value={user.role?.id || user.role_id}>
                        {user.role?.name || user.role_name || "Current Role"}
                      </option>
                    )}
                  {roles
                    .filter(
                      (r) =>
                        r.id === (user?.role?.id || user?.role_id) ||
                        r.name?.toLowerCase() !== "system-admin"
                    )
                    .map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>New Password</label>
                <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  <input
                    type={showProfilePassword ? "text" : "password"}
                    placeholder="Leave blank to keep current"
                    value={profileForm.password}
                    onChange={(e) => setProfileForm({ ...profileForm, password: e.target.value })}
                    style={{ paddingRight: "38px" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowProfilePassword((prev) => !prev)}
                    aria-label={showProfilePassword ? "Hide password" : "Show password"}
                    title={showProfilePassword ? "Hide password" : "Show password"}
                    style={{
                      position: "absolute",
                      right: "10px",
                      background: "none",
                      border: "none",
                      padding: 0,
                      display: "inline-flex",
                      alignItems: "center",
                      color: "var(--text-muted, #64748b)",
                      cursor: "pointer",
                    }}
                  >
                    {showProfilePassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn-cancel"
                onClick={() => setIsProfileModalOpen(false)}
                disabled={isSavingProfile}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-save"
                disabled={isSavingProfile}
                onClick={async () => {
                  setIsSavingProfile(true);
                  try {
                    const response = await api.put("/users/profile", {
                      fullName: profileForm.fullName,
                      email: profileForm.email,
                      phone: profileForm.phone,
                      password: profileForm.password,
                      role_id: profileForm.role_id || null
                    });

                    const updatedUser = {
                      ...user,
                      ...response.data.data.user
                    };

                    if (response.data?.data?.user?.role) {
                      updatedUser.role = response.data.data.user.role;
                      updatedUser.role_name = response.data.data.user.role.name;
                    } else if (profileForm.role_id && roles.length > 0) {
                      const selectedRole = roles.find(r => r.id === profileForm.role_id);
                      if (selectedRole) {
                        updatedUser.role = { ...(updatedUser.role || {}), id: selectedRole.id, name: selectedRole.name };
                        updatedUser.role_name = selectedRole.name;
                      }
                    }

                    setUser(updatedUser);
                    setIsProfileModalOpen(false);
                    toast.success("Profile updated successfully");
                  } catch (error) {
                    console.error("Failed to update profile", error);
                    toast.error(error.response?.data?.message || "Failed to update profile");
                  } finally {
                    setIsSavingProfile(false);
                  }
                }}
              >
                {isSavingProfile ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK ADD MODAL */}
      {isQuickAddModalOpen && (
        <div className="modal-overlay" onClick={() => setIsQuickAddModalOpen(false)}>
          <div className="modal-content quick-add-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header quick-add-header">
              <div className="modal-header-left">
                <div className="modal-header-icon quick-add-icon">
                  <i className="fa-solid fa-bolt"></i>
                </div>
                <h3 className="quick-add-title">Quick Add</h3>
              </div>
              <div className="modal-header-right">
                <button
                  type="button"
                  className="quick-add-close"
                  onClick={() => setIsQuickAddModalOpen(false)}
                  title="Close"
                  aria-label="Close"
                >
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>
            </div>

            <div className="modal-body quick-add-body">
              <p className="quick-add-desc">Add a description or type / for actions</p>

              <div className="quick-add-list">
                {visibleSidebar
                  .filter(item => {
                    const allowedPaths = ['/dashboard', '/gyms', '/branches', '/members', '/staff', '/leads-crm', '/membership-plans', '/payments', '/expenses', '/achievements', '/settings'];
                    return allowedPaths.includes(item.path);
                  })
                  .map((item, index) => {
                    return (
                      <button
                        key={index}
                        type="button"
                        className="quick-add-item"
                        onClick={() => { setIsQuickAddModalOpen(false); navigate(item.path); }}
                      >
                        <span className="quick-add-arrow">
                          <i className="fa-solid fa-arrow-right"></i>
                        </span>
                        <span className="quick-add-text">{item.text}</span>
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="modal-footer quick-add-footer">
              <button
                type="button"
                className="quick-add-close-btn"
                onClick={() => setIsQuickAddModalOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
          </>
        );
      })()}
    </div>
  );
};

export default Layout;
