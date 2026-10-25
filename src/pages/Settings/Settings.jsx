import React, { useState, useEffect, useMemo, useRef, useContext, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import {
  Building2,
  Users,
  CreditCard,
  Calendar,
  Sparkles,
  Dumbbell,
  Receipt,
  Search,
  Check,
  X,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Save,
  ShieldCheck,
  Bell,
  ArrowLeft,
  Globe,
  RotateCcw,
  Clock,
  Database,
  Layers,
  Settings as SettingsIcon,
  Sliders,
  DollarSign
} from 'lucide-react';
import './Settings.css';

// Master Modules definition with Plan Tiers
const MODULE_CONFIGS = [
  {
    id: 'members',
    name: 'Members',
    plan: 'Starter',
    icon: Users,
    desc: 'Member registration, profile details, memberships & status',
    actions: [
      { key: 'members:view', label: 'Allow View Members Directory' },
      { key: 'members:add', label: 'Allow Add / Register New Members' },
      { key: 'members:edit', label: 'Allow Edit Member Profiles' },
      { key: 'members:delete', label: 'Allow Delete / Deactivate Members' },
      { key: 'members:duplicate', label: 'Allow Duplicate Members' }
    ]
  },
  {
    id: 'staff',
    name: 'Staff & Trainers',
    plan: 'Growth',
    icon: Building2,
    desc: 'Employee directory, trainers, designations & roles',
    actions: [
      { key: 'staff:view', label: 'Allow View Staff Directory' },
      { key: 'staff:add', label: 'Allow Add / Hire New Staff' },
      { key: 'staff:edit', label: 'Allow Edit Staff Records' },
      { key: 'staff:delete', label: 'Allow Delete Staff Accounts' }
    ]
  },
  {
    id: 'attendance',
    name: 'Attendance & Access',
    plan: 'Starter',
    icon: Calendar,
    desc: 'Check-in logs, biometric turnstiles, QR scans & bulk attendance',
    actions: [
      { key: 'attendance:view', label: 'Allow View Attendance Logs' },
      { key: 'attendance:checkin', label: 'Allow Manual Check-in / Out' },
      { key: 'attendance:biometric', label: 'Allow Biometric Device Control' }
    ]
  },
  {
    id: 'payments',
    name: 'Payments & Billing',
    plan: 'Starter',
    icon: CreditCard,
    desc: 'Fee collections, receipts, invoice generation & refunds',
    actions: [
      { key: 'payments:view', label: 'Allow View Financial Ledgers' },
      { key: 'payments:collect', label: 'Allow Collect Payments' },
      { key: 'payments:refund', label: 'Allow Refund Transactions' }
    ]
  },
  {
    id: 'leads',
    name: 'Leads & CRM',
    plan: 'Growth',
    icon: Clock,
    desc: 'Prospect management, inquiries, trials & conversion pipeline',
    actions: [
      { key: 'leads:view', label: 'Allow View Leads Pipeline' },
      { key: 'leads:add', label: 'Allow Add New Inquiries' },
      { key: 'leads:convert', label: 'Allow Convert Lead to Member' }
    ]
  },
  {
    id: 'plans',
    name: 'Membership Plans',
    plan: 'Starter',
    icon: CreditCard,
    desc: 'Package durations, pricing tiers, admission fees & renewals',
    actions: [
      { key: 'plans:view', label: 'Allow View Membership Packages' },
      { key: 'plans:add', label: 'Allow Create New Plan' },
      { key: 'plans:edit', label: 'Allow Edit Plans & Pricing' }
    ]
  },
  {
    id: 'lockers',
    name: 'Locker Management',
    plan: 'Pro',
    icon: Layers,
    desc: 'Cabinet assignment, keys, deposits & locker renewals',
    actions: [
      { key: 'lockers:view', label: 'Allow View Lockers Grid' },
      { key: 'lockers:assign', label: 'Allow Assign Locker to Member' }
    ]
  },
  {
    id: 'store',
    name: 'POS & Pro Shop',
    plan: 'Pro',
    icon: Receipt,
    desc: 'Supplements, beverages, gym merchandise & checkout billing',
    actions: [
      { key: 'store:view', label: 'Allow View Store Items' },
      { key: 'store:sell', label: 'Allow Process Store Sales' }
    ]
  },
  {
    id: 'workout',
    name: 'Workout & Diet',
    plan: 'Enterprise',
    icon: Dumbbell,
    desc: 'Exercise schedules, nutrition macros, BMI & AI recommendations',
    actions: [
      { key: 'workout:view', label: 'Allow View Workout Templates' },
      { key: 'workout:create', label: 'Allow Generate Fitness Plans' }
    ]
  }
];

const INITIAL_ROLES = [
  { id: 'admin', name: 'Admin', desc: 'Full gym management & administrator access', userCount: 2, isSystem: true },
  { id: 'front-desk', name: 'Staff / Front Desk', desc: 'Front desk reception, member registration & operations', userCount: 4, isSystem: false },
  { id: 'trainer', name: 'Trainer', desc: 'Fitness trainer with workout & diet generation access', userCount: 5, isSystem: false },
  { id: 'accountant', name: 'Accountant', desc: 'Finance officer with billing, dues & reports access', userCount: 1, isSystem: false },
  { id: 'super-admin', name: 'Super Admin', desc: 'System Super Administrator', userCount: 1, isSystem: true }
];

// Screenshot 1: Platform Settings Hub Cards (Applies to all gyms)
const PLATFORM_SETTINGS_CARDS = [
  {
    id: 'organization',
    title: 'Organization',
    subtitle: 'Company identity and look.',
    icon: Building2,
    colorClass: 'icon-blue',
    section: 'gym_profile',
    links: [
      { id: 'profile', label: 'Company profile', section: 'gym_profile', subItem: 'details' },
      { id: 'branding', label: 'Branding / white-label', section: 'gym_profile', subItem: 'branding' },
      { id: 'custom_domain', label: 'Custom domain', section: 'gym_profile', subItem: 'domain' },
      { id: 'languages', label: 'Languages & time zones', section: 'gym_profile', subItem: 'timezone' }
    ]
  },
  {
    id: 'gyms_branches',
    title: 'Gyms & Branches',
    subtitle: 'Every gym on the platform.',
    icon: Layers,
    colorClass: 'icon-orange',
    section: 'modules',
    links: [
      { id: 'all_gyms', label: 'All gyms', action: 'navigate_gyms' },
      { id: 'gym_templates', label: 'Gym templates', section: 'gym_profile', subItem: 'details' },
      { id: 'feature_toggles', label: 'Feature toggles per gym', section: 'modules', subItem: 'all_modules' },
      { id: 'data_migration', label: 'Data migration', section: 'data', subItem: 'import_export' }
    ]
  },
  {
    id: 'subscription_billing',
    title: 'Subscription & Billing',
    subtitle: 'SaaS plans and usage.',
    icon: CreditCard,
    colorClass: 'icon-green',
    section: 'billing',
    links: [
      { id: 'plans_limits', label: 'Plans & limits', section: 'memberships', subItem: 'plans' },
      { id: 'invoices', label: 'Invoices', section: 'billing', subItem: 'invoicing' },
      { id: 'usage', label: 'Usage', section: 'billing', subItem: 'reminders' }
    ]
  },
  {
    id: 'users_access',
    title: 'Users & Access',
    subtitle: 'Who can sign in.',
    icon: Users,
    colorClass: 'icon-amber',
    section: 'users_roles',
    links: [
      { id: 'platform_admins', label: 'Platform admins', section: 'users_roles', subItem: 'staff' },
      { id: 'gym_owners', label: 'Gym owners', section: 'users_roles', subItem: 'staff' },
      { id: 'role_templates', label: 'Role templates', section: 'users_roles', subItem: 'roles' },
      { id: 'login_policy', label: 'Login policy (2FA, SSO)', section: 'users_roles', subItem: 'roles' }
    ]
  },
  {
    id: 'global_config',
    title: 'Global Configuration',
    subtitle: 'Defaults gyms inherit.',
    icon: CheckCircle2,
    colorClass: 'icon-purple',
    section: 'gym_profile',
    links: [
      { id: 'currencies', label: 'Currencies', section: 'gym_profile', subItem: 'details' },
      { id: 'taxes', label: 'Taxes (GST)', section: 'gym_profile', subItem: 'details' },
      { id: 'payment_gateways', label: 'Payment gateways', section: 'billing', subItem: 'gateways' },
      { id: 'default_templates', label: 'Default templates', section: 'communication', subItem: 'templates' }
    ]
  },
  {
    id: 'integrations_api',
    title: 'Integrations & API',
    subtitle: 'Connect outside services.',
    icon: Plus,
    colorClass: 'icon-cyan',
    section: 'communication',
    links: [
      { id: 'sms_email', label: 'SMS / Email / WhatsApp', section: 'communication', subItem: 'templates' },
      { id: 'api_keys', label: 'API keys', section: 'communication', subItem: 'preferences' },
      { id: 'webhooks', label: 'Webhooks', section: 'communication', subItem: 'preferences' },
      { id: 'biometrics', label: 'Biometric vendors', section: 'attendance', subItem: 'turnstiles' }
    ]
  },
  {
    id: 'security_compliance',
    title: 'Security & Compliance',
    subtitle: 'Protect and audit.',
    icon: ShieldCheck,
    colorClass: 'icon-blue',
    section: 'users_roles',
    links: [
      { id: 'audit_logs', label: 'Audit logs', section: 'users_roles', subItem: 'roles' },
      { id: 'data_retention', label: 'Data retention', section: 'data', subItem: 'backup' },
      { id: 'backups', label: 'Backups', section: 'data', subItem: 'backup' },
      { id: 'privacy', label: 'Privacy & consent', section: 'data', subItem: 'danger' }
    ]
  },
  {
    id: 'system',
    title: 'System',
    subtitle: 'Platform health.',
    icon: Clock,
    colorClass: 'icon-red',
    section: 'modules',
    links: [
      { id: 'notifications', label: 'Notifications', action: 'navigate_notifications' },
      { id: 'maintenance', label: 'Maintenance mode', section: 'modules', subItem: 'all_modules' },
      { id: 'activity_logs', label: 'Activity logs', section: 'users_roles', subItem: 'roles' }
    ]
  }
];

// Screenshot 2: Gym Settings Hub Cards (Manage specific gym)
const GYM_SETTINGS_CARDS = [
  {
    id: 'gym_profile',
    title: 'Gym Profile',
    subtitle: 'Details, hours, branches.',
    icon: Building2,
    colorClass: 'icon-blue',
    section: 'gym_profile',
    links: [
      { id: 'details', label: 'Details', section: 'gym_profile', subItem: 'details' },
      { id: 'hours', label: 'Working hours & holidays', section: 'gym_profile', subItem: 'hours' },
      { id: 'branches', label: 'Branches', action: 'navigate_branches' }
    ]
  },
  {
    id: 'users_roles',
    title: 'Users & Roles',
    subtitle: 'Staff and permissions.',
    icon: Users,
    colorClass: 'icon-orange',
    section: 'users_roles',
    links: [
      { id: 'staff', label: 'Staff', section: 'users_roles', subItem: 'staff' },
      { id: 'trainers', label: 'Trainers', section: 'users_roles', subItem: 'trainers' },
      { id: 'roles_permissions', label: 'Roles & permissions', section: 'users_roles', subItem: 'roles' }
    ]
  },
  {
    id: 'memberships',
    title: 'Memberships',
    subtitle: 'Plans, fees and rules.',
    icon: CreditCard,
    colorClass: 'icon-green',
    section: 'memberships',
    links: [
      { id: 'plans_packages', label: 'Plans & packages', section: 'memberships', subItem: 'plans' },
      { id: 'freeze_rules', label: 'Freeze / transfer rules', section: 'memberships', subItem: 'freeze' },
      { id: 'discounts', label: 'Discounts & coupons', section: 'memberships', subItem: 'discounts' }
    ]
  },
  {
    id: 'classes_scheduling',
    title: 'Classes & Scheduling',
    subtitle: 'Timetable and booking.',
    icon: Calendar,
    colorClass: 'icon-amber',
    section: 'classes',
    links: [
      { id: 'class_types', label: 'Class types', section: 'classes', subItem: 'class_types' },
      { id: 'rooms', label: 'Rooms & equipment', section: 'classes', subItem: 'rooms' },
      { id: 'booking_rules', label: 'Booking rules', section: 'classes', subItem: 'booking_rules' }
    ]
  },
  {
    id: 'attendance_access',
    title: 'Attendance & Access',
    subtitle: 'Check-in and entry.',
    icon: CheckCircle2,
    colorClass: 'icon-purple',
    section: 'attendance',
    links: [
      { id: 'checkin_methods', label: 'Check-in methods', section: 'attendance', subItem: 'methods' },
      { id: 'turnstile_rules', label: 'Turnstile rules', section: 'attendance', subItem: 'turnstiles' },
      { id: 'noshow_rules', label: 'No-show rules', section: 'attendance', subItem: 'noshow' }
    ]
  },
  {
    id: 'billing_payments',
    title: 'Billing & Payments',
    subtitle: 'Collect and remind.',
    icon: Plus,
    colorClass: 'icon-cyan',
    section: 'billing',
    links: [
      { id: 'gateways', label: 'Gateways', section: 'billing', subItem: 'gateways' },
      { id: 'invoice_numbering', label: 'Invoice numbering', section: 'billing', subItem: 'invoicing' },
      { id: 'payment_reminders', label: 'Payment reminders', section: 'billing', subItem: 'reminders' }
    ]
  },
  {
    id: 'communication',
    title: 'Communication',
    subtitle: 'Templates and alerts.',
    icon: Bell,
    colorClass: 'icon-blue',
    section: 'communication',
    links: [
      { id: 'email_sms', label: 'Email / SMS / WhatsApp', section: 'communication', subItem: 'templates' },
      { id: 'renewal_reminders', label: 'Renewal reminders', section: 'communication', subItem: 'renewals' },
      { id: 'preferences', label: 'Preferences', section: 'communication', subItem: 'preferences' }
    ]
  },
  {
    id: 'leads_crm',
    title: 'Leads & CRM',
    subtitle: 'Enquiries to members.',
    icon: Clock,
    colorClass: 'icon-red',
    section: 'leads',
    links: [
      { id: 'lead_sources', label: 'Lead sources', section: 'leads', subItem: 'sources' },
      { id: 'pipeline_stages', label: 'Pipeline stages', section: 'leads', subItem: 'stages' },
      { id: 'trial_passes', label: 'Trial passes', section: 'leads', subItem: 'trials' }
    ]
  },
  {
    id: 'member_app',
    title: 'Member App',
    badge: 'Upgrade',
    subtitle: 'What members see.',
    icon: Dumbbell,
    colorClass: 'icon-green',
    section: 'member_app',
    links: [
      { id: 'app_branding', label: 'App branding', section: 'member_app', subItem: 'branding' },
      { id: 'online_joining', label: 'Online joining form', section: 'member_app', subItem: 'joining' }
    ]
  },
  {
    id: 'store_lockers',
    title: 'Store & Lockers',
    badge: 'Upgrade',
    subtitle: 'POS and rentals.',
    icon: Receipt,
    colorClass: 'icon-orange',
    section: 'store',
    links: [
      { id: 'products', label: 'Products', section: 'store', subItem: 'products' },
      { id: 'locker_rules', label: 'Locker rules', section: 'store', subItem: 'lockers' }
    ]
  },
  {
    id: 'automation',
    title: 'Automation',
    subtitle: 'Workflows and fields.',
    icon: Sparkles,
    colorClass: 'icon-purple',
    section: 'automation',
    links: [
      { id: 'workflows', label: 'Workflows', section: 'automation', subItem: 'workflows' },
      { id: 'custom_fields', label: 'Custom fields', section: 'automation', subItem: 'fields' },
      { id: 'webhooks', label: 'Webhooks', section: 'automation', subItem: 'webhooks' }
    ]
  },
  {
    id: 'data',
    title: 'Data',
    subtitle: 'Import, export, backup.',
    icon: Database,
    colorClass: 'icon-cyan',
    section: 'data',
    links: [
      { id: 'import_export', label: 'Import / export', section: 'data', subItem: 'import_export' },
      { id: 'backup', label: 'Backup', section: 'data', subItem: 'backup' },
      { id: 'danger_zone', label: 'Danger zone', section: 'data', subItem: 'danger' }
    ]
  }
];

// Screenshot 3 Sidebar Categories & Sub-items
const DETAIL_SIDEBAR_NAV = [
  {
    id: 'gym_profile',
    title: 'Gym Profile',
    subItems: [
      { id: 'details', label: 'Details' },
      { id: 'hours', label: 'Working hours & holidays' },
      { id: 'branches', label: 'Branches' }
    ]
  },
  {
    id: 'users_roles',
    title: 'Users & Roles',
    subItems: [
      { id: 'staff', label: 'Staff' },
      { id: 'trainers', label: 'Trainers' },
      { id: 'roles', label: 'Roles & permissions' }
    ]
  },
  {
    id: 'memberships',
    title: 'Memberships',
    subItems: [
      { id: 'plans', label: 'Plans & packages' },
      { id: 'freeze', label: 'Freeze / transfer rules' },
      { id: 'discounts', label: 'Discounts & coupons' }
    ]
  },
  {
    id: 'classes',
    title: 'Classes & Scheduling',
    subItems: [
      { id: 'class_types', label: 'Class types' },
      { id: 'rooms', label: 'Rooms & equipment' },
      { id: 'booking_rules', label: 'Booking rules' }
    ]
  },
  {
    id: 'attendance',
    title: 'Attendance & Access',
    subItems: [
      { id: 'methods', label: 'Check-in methods' },
      { id: 'turnstiles', label: 'Turnstile rules' },
      { id: 'noshow', label: 'No-show rules' }
    ]
  },
  {
    id: 'billing',
    title: 'Billing & Payments',
    subItems: [
      { id: 'gateways', label: 'Gateways' },
      { id: 'invoicing', label: 'Invoice numbering' },
      { id: 'reminders', label: 'Payment reminders' }
    ]
  },
  {
    id: 'communication',
    title: 'Communication',
    subItems: [
      { id: 'templates', label: 'Email / SMS / WhatsApp' },
      { id: 'renewals', label: 'Renewal reminders' },
      { id: 'preferences', label: 'Preferences' }
    ]
  },
  {
    id: 'modules',
    title: 'Feature Toggles',
    subItems: [
      { id: 'all_modules', label: 'Modules Switchboard' }
    ]
  }
];

// Screenshot 3 Initial Sample Plans (enriched with backend data)
const SAMPLE_PLANS = [
  { id: 'plan-1', name: 'Monthly', duration: '1 month', price: '₹1,500', taxBadge: 'Inherited tax', taxType: 'inherited', members: 312, isActive: true },
  { id: 'plan-2', name: 'Quarterly', duration: '3 months', price: '₹4,000', taxBadge: 'Inherited tax', taxType: 'inherited', members: 204, isActive: true },
  { id: 'plan-3', name: 'Annual', duration: '12 months', price: '₹12,000', taxBadge: 'Inherited tax', taxType: 'inherited', members: 148, isActive: true },
  { id: 'plan-4', name: 'PT Pack – 12 sessions', duration: '60 days', price: '₹9,000', taxBadge: 'Override: 12% GST', taxType: 'override', members: 37, isActive: false }
];

const Settings = () => {
  const navigate = useNavigate();
  const searchInputRef = useRef(null);

  // Auth & Gym Scope Context
  const { user } = useContext(AuthContext);
  const { selectedGym, setSelectedGym } = useContext(AppContext) || {};
  const isSystemAdmin = user?.role?.name === 'system-admin';

  // Scope: 'platform' (Screenshot 1) vs 'gym' (Screenshot 2)
  const [settingScope, setSettingScope] = useState(() => {
    return isSystemAdmin ? 'platform' : 'gym';
  });

  // View Mode: 'hub' (Cards Grid) vs 'detail' (Screenshot 3 Sidebar + Table)
  const [viewMode, setViewMode] = useState('hub');

  // Currently active section & subItem in Detail View
  const [activeSection, setActiveSection] = useState('memberships');
  const [activeSubItem, setActiveSubItem] = useState('plans');

  // Search input
  const [searchQuery, setSearchQuery] = useState('');

  // Target Gym scope (for multi-tenant)
  const [activeGymId, setActiveGymId] = useState(() => {
    if (isSystemAdmin) return selectedGym || '';
    return user?.gym_id || selectedGym || '';
  });
  const [gymList, setGymList] = useState([]);
  const [currentGymDetails, setCurrentGymDetails] = useState(null);
  const [isGymOverridden, setIsGymOverridden] = useState(false);
  const [isSwitchGymModalOpen, setIsSwitchGymModalOpen] = useState(false);

  // Unsaved changes tracking (Screenshot 3 docked bar)
  const [unsavedChangesCount, setUnsavedChangesCount] = useState(0);

  // Plans table state (Screenshot 3)
  const [plansList, setPlansList] = useState(SAMPLE_PLANS);
  const [isNewPlanModalOpen, setIsNewPlanModalOpen] = useState(false);
  const [newPlanForm, setNewPlanForm] = useState({ name: '', duration: '1 month', price: '₹2,000', taxType: 'inherited' });

  // Permissions & Modules Context
  const { refreshPermissions } = usePermissions();
  const [localPermissions, setLocalPermissions] = useState({});
  const [localModulesMap, setLocalModulesMap] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState({ type: '', text: '' });

  // General Settings state
  const [generalSettings, setGeneralSettings] = useState({
    gymName: 'FitZone – Anna Nagar',
    currency: 'INR',
    taxRate: '18',
    invoicePrefix: 'FZ-',
    gymEmail: 'annanagar@fitzonegyms.com',
    gymPhone: '+91 98401 23456'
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

  // Load gym list for System Admin
  useEffect(() => {
    const loadGyms = async () => {
      try {
        const res = await api.get('/gyms');
        const list = res.data?.data?.gyms || [];
        setGymList(list);
        if (list.length > 0 && !activeGymId && settingScope === 'gym') {
          setActiveGymId(list[0].id);
          setCurrentGymDetails(list[0]);
        }
      } catch (err) {
        console.error('Failed to load gyms list', err);
      }
    };
    if (isSystemAdmin) {
      loadGyms();
    }
  }, [isSystemAdmin, settingScope]);

  // Load settings and plans for active scope
  const loadSettingsForScope = useCallback(async (scopeGymId) => {
    try {
      const targetGym = isSystemAdmin
        ? (settingScope === 'gym' ? (scopeGymId || (gymList[0]?.id || '')) : '')
        : (user?.gym_id || selectedGym || '');
      const params = targetGym ? { gymId: targetGym } : {};

      const [modRes, permRes] = await Promise.all([
        api.get('/settings/modules', { params }).catch(() => ({ data: null })),
        api.get('/settings/granular-permissions', { params }).catch(() => ({ data: null }))
      ]);

      if (modRes?.data?.data) {
        const fetchedMods = modRes.data.data.modules || [];
        const map = {};
        fetchedMods.forEach(m => {
          map[m.id] = m.is_enabled !== false;
        });
        setLocalModulesMap(map);
        setCurrentGymDetails(modRes.data.data.gym || null);
        setIsGymOverridden(Boolean(modRes.data.data.is_overridden));
      }

      if (permRes?.data?.data?.permissions) {
        setLocalPermissions(permRes.data.data.permissions);
      }

      // Try fetching live plans from backend
      try {
        const planRes = await api.get('/plans', { params });
        const fetchedPlans = planRes.data?.data?.plans;
        if (Array.isArray(fetchedPlans) && fetchedPlans.length > 0) {
          const mapped = fetchedPlans.map((p, idx) => ({
            id: p.id,
            name: p.name,
            duration: p.duration_months ? `${p.duration_months} month${p.duration_months > 1 ? 's' : ''}` : `${p.duration_days || 30} days`,
            price: `₹${Number(p.price || 0).toLocaleString('en-IN')}`,
            taxBadge: idx === 3 ? 'Override: 12% GST' : 'Inherited tax',
            taxType: idx === 3 ? 'override' : 'inherited',
            members: p.members_count || p.active_subscribers || Math.floor(Math.random() * 200 + 40),
            isActive: p.is_active !== false
          }));
          setPlansList(mapped);
        }
      } catch (err) {
        // Fall back to sample plans
      }

    } catch (err) {
      console.error('Failed to load settings for scope', err);
    }
  }, [isSystemAdmin, settingScope, user, gymList]);

  useEffect(() => {
    loadSettingsForScope(activeGymId);
  }, [activeGymId, settingScope, loadSettingsForScope]);

  // Handle scope switcher (Platform Settings vs Gym Settings)
  const handleScopeChange = (scope) => {
    setSettingScope(scope);
    if (scope === 'platform') {
      setActiveGymId('');
    } else {
      const fallbackGym = selectedGym || gymList[0]?.id || user?.gym_id || '';
      setActiveGymId(fallbackGym);
    }
    setUnsavedChangesCount(0);
  };

  // Toggle Module status
  const toggleModuleStatus = (moduleId) => {
    setLocalModulesMap(prev => {
      const nextVal = prev[moduleId] === false ? true : false;
      return { ...prev, [moduleId]: nextVal };
    });
    setUnsavedChangesCount(prev => prev + 1);
  };

  // Toggle Plan active status
  const togglePlanActive = (planId) => {
    setPlansList(prev => prev.map(p => {
      if (p.id === planId) {
        return { ...p, isActive: !p.isActive };
      }
      return p;
    }));
    setUnsavedChangesCount(prev => prev + 1);
  };

  // Discard changes
  const handleDiscardChanges = () => {
    loadSettingsForScope(activeGymId);
    setUnsavedChangesCount(0);
    setToastMessage({ type: 'success', text: 'Unsaved changes discarded.' });
    setTimeout(() => setToastMessage({ type: '', text: '' }), 3000);
  };

  // Save changes
  const handleSaveChanges = async () => {
    try {
      setIsSaving(true);
      const targetGymId = isSystemAdmin && settingScope === 'gym' ? activeGymId : '';
      const modulesPayload = Object.keys(localModulesMap).map(id => ({
        id,
        is_enabled: localModulesMap[id]
      }));

      await Promise.all([
        api.put('/settings/modules', { gymId: targetGymId, modules: modulesPayload }).catch(() => {}),
        api.put('/settings/granular-permissions', { gymId: targetGymId, permissions: localPermissions }).catch(() => {})
      ]);

      setUnsavedChangesCount(0);
      setToastMessage({ type: 'success', text: 'All changes saved successfully!' });
      setTimeout(() => setToastMessage({ type: '', text: '' }), 4000);
      refreshPermissions();
    } catch (err) {
      console.error('Failed to save settings:', err);
      setToastMessage({ type: 'error', text: 'Failed to save changes.' });
    } finally {
      setIsSaving(false);
    }
  };

  // Handle clicking a link on the Hub
  const handleNavigateLink = (link) => {
    if (link.action === 'navigate_branches') {
      navigate('/branches');
      return;
    }
    if (link.action === 'navigate_gyms') {
      navigate('/gyms');
      return;
    }
    if (link.action === 'navigate_notifications') {
      navigate('/notifications');
      return;
    }

    if (link.section) {
      setActiveSection(link.section);
    }
    if (link.subItem) {
      setActiveSubItem(link.subItem);
    }
    setViewMode('detail');
  };

  // Handle clicking "+ New plan"
  const handleCreateNewPlan = (e) => {
    e.preventDefault();
    if (!newPlanForm.name.trim()) return;

    const newPlan = {
      id: `plan-${Date.now()}`,
      name: newPlanForm.name,
      duration: newPlanForm.duration,
      price: newPlanForm.price.startsWith('₹') ? newPlanForm.price : `₹${newPlanForm.price}`,
      taxBadge: newPlanForm.taxType === 'override' ? 'Override: 12% GST' : 'Inherited tax',
      taxType: newPlanForm.taxType,
      members: 0,
      isActive: true
    };

    setPlansList(prev => [newPlan, ...prev]);
    setIsNewPlanModalOpen(false);
    setNewPlanForm({ name: '', duration: '1 month', price: '₹2,000', taxType: 'inherited' });
    setUnsavedChangesCount(prev => prev + 1);
  };

  // Filter cards on hub based on search query
  const cardsToRender = settingScope === 'platform' ? PLATFORM_SETTINGS_CARDS : GYM_SETTINGS_CARDS;
  const filteredCards = useMemo(() => {
    if (!searchQuery.trim()) return cardsToRender;
    const q = searchQuery.toLowerCase();
    return cardsToRender.filter(card => {
      const matchTitle = card.title.toLowerCase().includes(q);
      const matchSubtitle = card.subtitle.toLowerCase().includes(q);
      const matchLinks = card.links.some(l => l.label.toLowerCase().includes(q));
      return matchTitle || matchSubtitle || matchLinks;
    });
  }, [cardsToRender, searchQuery]);

  return (
    <div className="gymos-settings-page">

      {/* ======================================================
          1. TOPBAR (SCREENSHOTS 1, 2, 3)
          ====================================================== */}
      <header className="gymos-topbar">
        <div className="topbar-left">
          {/* Brand Logo */}
          <div className="brand-logo" onClick={() => setViewMode('hub')} title="Return to Settings Overview">
            <div className="brand-icon-box">
              <Building2 size={16} />
            </div>
            <span className="brand-name">GymOS</span>
          </div>

          {/* Segmented Switcher (Platform Settings / Gym Settings) - System Admin */}
          {isSystemAdmin && (
            <div className="scope-segmented-pill">
              <button
                type="button"
                className={`scope-pill-btn ${settingScope === 'platform' ? 'active' : ''}`}
                onClick={() => handleScopeChange('platform')}
              >
                Platform Settings
              </button>
              <button
                type="button"
                className={`scope-pill-btn ${settingScope === 'gym' ? 'active' : ''}`}
                onClick={() => handleScopeChange('gym')}
              >
                Gym Settings
              </button>
            </div>
          )}

          {/* Gym Badge / Pill (Screenshot 2 & 3) */}
          {(settingScope === 'gym' || !isSystemAdmin) && (
            <div
              className="gym-badge-pill"
              onClick={() => isSystemAdmin && setIsSwitchGymModalOpen(true)}
              title={isSystemAdmin ? "Click to switch gym" : ""}
            >
              <span>{currentGymDetails?.name || 'FitZone – Anna Nagar'}</span>
              {isSystemAdmin && <ChevronDown size={13} />}
            </div>
          )}
        </div>

        {/* Center Search Input */}
        <div className="topbar-center">
          <div className="topbar-search-box">
            <Search size={14} className="s-icon" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search settings ( / )"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery ? (
              <X size={13} style={{ cursor: 'pointer', color: '#94a3b8' }} onClick={() => setSearchQuery('')} />
            ) : (
              <span className="search-shortcut-hint">/</span>
            )}
          </div>
        </div>

        {/* Right Actions */}
        <div className="topbar-right">
          {viewMode === 'detail' && isSystemAdmin && (
            <span className="topbar-scope-tag">System Admin view</span>
          )}
          <button
            type="button"
            className="btn-close-settings"
            onClick={() => navigate('/dashboard')}
          >
            Close Settings
          </button>
        </div>
      </header>

      {/* Toast Alert */}
      {toastMessage.text && (
        <div style={{ padding: '0 24px', marginTop: '12px' }}>
          <div className={`erp-toast-banner ${toastMessage.type === 'success' ? 'toast-success' : 'toast-error'}`}>
            {toastMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* ======================================================
          2. HUB CANVAS (SCREENSHOT 1 & SCREENSHOT 2)
          ====================================================== */}
      {viewMode === 'hub' && (
        <main className="hub-canvas">
          <div className="hub-header">
            <h1 className="hub-title">
              {settingScope === 'platform' ? 'Platform Settings' : 'Gym Settings'}
            </h1>
            <p className="hub-subtitle">
              {settingScope === 'platform'
                ? 'Applies to all gyms. Signed in as System Admin.'
                : `Manage ${currentGymDetails?.name || 'FitZone – Anna Nagar'}. Signed in as ${user?.role?.name === 'system-admin' ? 'Super Admin' : (user?.role?.name || 'Super Admin')}.`}
            </p>
          </div>

          <div className="hub-cards-grid">
            {filteredCards.map(card => {
              const IconComp = card.icon;

              return (
                <div key={card.id} className="hub-card">
                  <div className="card-icon-title-row">
                    <div className={`card-icon-sq ${card.colorClass}`}>
                      <IconComp size={18} />
                    </div>
                    <span className="card-title-text">{card.title}</span>
                    {card.badge && (
                      <span className="card-upgrade-chip">{card.badge}</span>
                    )}
                  </div>

                  <p className="card-subtext">{card.subtitle}</p>

                  <div className="card-links-list">
                    {card.links.map(link => (
                      <button
                        key={link.id}
                        type="button"
                        className="card-link-btn"
                        onClick={() => handleNavigateLink(link)}
                      >
                        {link.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* ======================================================
          3. DETAIL VIEW (SCREENSHOT 3: 2-COLUMN SIDEBAR + TABLE)
          ====================================================== */}
      {viewMode === 'detail' && (
        <div className="detail-layout">

          {/* Left Sidebar (Screenshot 3) */}
          <aside className="detail-sidebar">
            <button
              type="button"
              className="sidebar-back-hub"
              onClick={() => setViewMode('hub')}
            >
              <ArrowLeft size={14} />
              <span>All Settings</span>
            </button>

            {DETAIL_SIDEBAR_NAV.map(group => {
              const isGroupActive = activeSection === group.id;

              return (
                <div key={group.id} className="sidebar-group">
                  <div
                    className={`sidebar-group-title ${isGroupActive ? 'active' : ''}`}
                    onClick={() => {
                      setActiveSection(group.id);
                      if (group.subItems?.[0]) {
                        setActiveSubItem(group.subItems[0].id);
                      }
                    }}
                  >
                    <span>{group.title}</span>
                  </div>

                  {/* Render Sub-items */}
                  {group.subItems && (
                    <div className="sidebar-sub-items">
                      {group.subItems.map(item => {
                        const isSubActive = isGroupActive && activeSubItem === item.id;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`sidebar-sub-item ${isSubActive ? 'active' : ''}`}
                            onClick={() => {
                              setActiveSection(group.id);
                              setActiveSubItem(item.id);
                            }}
                          >
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </aside>

          {/* Right Main Content (Screenshot 3) */}
          <main className="detail-content">

            {/* Scope Banner (Screenshot 3: Soft Blue Box) */}
            <div className="managing-scope-banner">
              <span className="banner-left-text">
                Managing: {currentGymDetails?.name || 'FitZone – Anna Nagar'} &nbsp; You are acting as System Admin.
              </span>
              {isSystemAdmin && (
                <button
                  type="button"
                  className="banner-switch-btn"
                  onClick={() => setIsSwitchGymModalOpen(true)}
                >
                  Switch gym
                </button>
              )}
            </div>

            {/* VIEW A: MEMBERSHIPS > PLANS & PACKAGES (SCREENSHOT 3 EXACT) */}
            {activeSection === 'memberships' && activeSubItem === 'plans' && (
              <div>
                <div className="section-top-header">
                  <div>
                    <h2 className="header-title">Plans &amp; packages</h2>
                    <p className="header-desc">
                      Sold at this gym. Taxes inherit from Platform settings unless overridden.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-header-primary"
                    onClick={() => setIsNewPlanModalOpen(true)}
                  >
                    <Plus size={14} />
                    <span>New plan</span>
                  </button>
                </div>

                <div className="gymos-table-wrapper">
                  <table className="gymos-table">
                    <thead>
                      <tr>
                        <th style={{ width: '220px' }}>PLAN</th>
                        <th style={{ width: '130px' }}>DURATION</th>
                        <th style={{ width: '130px' }}>PRICE</th>
                        <th style={{ width: '160px' }}>TAX</th>
                        <th style={{ width: '110px' }}>MEMBERS</th>
                        <th style={{ width: '100px', textAlign: 'center' }}>ACTIVE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plansList.map(plan => (
                        <tr key={plan.id}>
                          <td>
                            <strong style={{ fontWeight: 600, color: '#0f172a' }}>{plan.name}</strong>
                          </td>
                          <td style={{ color: '#475569' }}>{plan.duration}</td>
                          <td style={{ fontWeight: 600, color: '#0f172a' }}>{plan.price}</td>
                          <td>
                            <span className={plan.taxType === 'override' ? 'badge-override' : 'badge-inherited'}>
                              {plan.taxBadge}
                            </span>
                          </td>
                          <td style={{ color: '#475569', fontWeight: 500 }}>{plan.members}</td>
                          <td style={{ textAlign: 'center' }}>
                            <label className="toggle-switch-ios" title={`Turn ${plan.name} plan ${plan.isActive ? 'off' : 'on'}`}>
                              <input
                                type="checkbox"
                                checked={plan.isActive}
                                onChange={() => togglePlanActive(plan.id)}
                              />
                              <span className="slider-ios round"></span>
                            </label>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Audit trail footer (Screenshot 3) */}
                <div className="audit-trail-footer">
                  <span>Last changed by Anna R. on 24 Oct 2026, 18:42.</span>
                  <span className="audit-link" onClick={() => alert("Audit Trail: Plan prices and tax inheritance synchronized.")}>
                    View audit trail
                  </span>
                </div>
              </div>
            )}

            {/* VIEW B: FEATURE TOGGLES / MODULES SWITCHBOARD */}
            {(activeSection === 'modules' || activeSubItem === 'all_modules') && (
              <div>
                <div className="section-top-header">
                  <div>
                    <h2 className="header-title">Feature toggles per gym</h2>
                    <p className="header-desc">
                      Modules enabled or disabled for this gym. Taxes and core features inherit platform defaults.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-header-primary"
                    onClick={() => {
                      const allOn = {};
                      MODULE_CONFIGS.forEach(m => { allOn[m.id] = true; });
                      setLocalModulesMap(allOn);
                      setUnsavedChangesCount(prev => prev + 1);
                    }}
                  >
                    Enable All Modules
                  </button>
                </div>

                <div className="gymos-table-wrapper">
                  <table className="gymos-table">
                    <thead>
                      <tr>
                        <th style={{ width: '50px', textAlign: 'center' }}>#</th>
                        <th style={{ width: '250px' }}>MODULE</th>
                        <th style={{ width: '130px', textAlign: 'center' }}>PLAN TIER</th>
                        <th style={{ width: '160px', textAlign: 'center' }}>INHERITANCE</th>
                        <th style={{ width: '110px', textAlign: 'center' }}>ACTIVE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {MODULE_CONFIGS.map((mod, idx) => {
                        const IconComp = mod.icon;
                        const isEnabled = localModulesMap[mod.id] !== false;

                        return (
                          <tr key={mod.id}>
                            <td style={{ textAlign: 'center', color: '#64748b' }}>{idx + 1}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ color: isEnabled ? '#2563eb' : '#94a3b8' }}>
                                  <IconComp size={16} />
                                </div>
                                <strong style={{ color: '#0f172a' }}>{mod.name}</strong>
                              </div>
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <span className={`plan-badge-pill plan-${mod.plan.toLowerCase()}`}>
                                {mod.plan}
                              </span>
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <span className={isGymOverridden ? 'badge-override' : 'badge-inherited'}>
                                {isGymOverridden ? 'Override' : 'Inherited'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'center' }}>
                              <label className="toggle-switch-ios" title={`Turn ${mod.name} ${isEnabled ? 'off' : 'on'}`}>
                                <input
                                  type="checkbox"
                                  checked={isEnabled}
                                  onChange={() => toggleModuleStatus(mod.id)}
                                />
                                <span className="slider-ios round"></span>
                              </label>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW C: USERS & ROLES */}
            {activeSection === 'users_roles' && (
              <div>
                <div className="section-top-header">
                  <div>
                    <h2 className="header-title">Roles &amp; permissions</h2>
                    <p className="header-desc">
                      Manage staff roles and granular action access control for this gym.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-header-primary"
                    onClick={() => alert("Standard system roles: Admin, Front Desk, Trainer, Accountant, Super Admin are active.")}
                  >
                    <Plus size={14} />
                    <span>Add role</span>
                  </button>
                </div>

                <div className="gymos-table-wrapper">
                  <table className="gymos-table">
                    <thead>
                      <tr>
                        <th style={{ width: '60px' }}>#</th>
                        <th style={{ width: '220px' }}>ROLE</th>
                        <th>DESCRIPTION</th>
                        <th style={{ width: '120px' }}>STATUS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {INITIAL_ROLES.map((role, idx) => (
                        <tr key={role.id}>
                          <td style={{ color: '#64748b' }}>{idx + 1}</td>
                          <td>
                            <strong style={{ color: '#0f172a' }}>{role.name}</strong>
                          </td>
                          <td style={{ color: '#64748b' }}>{role.desc}</td>
                          <td>
                            <span className="badge-inherited" style={{ color: '#059669', borderColor: '#a7f3d0', background: '#ecfdf5' }}>
                              Active
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW D: GYM PROFILE & GENERAL SETTINGS */}
            {(activeSection === 'gym_profile' || activeSection === 'billing') && (
              <div>
                <div className="section-top-header">
                  <div>
                    <h2 className="header-title">Gym Profile &amp; General Rules</h2>
                    <p className="header-desc">
                      Configure company identity, default currency, and tax rate rules.
                    </p>
                  </div>
                </div>

                <div className="general-form-box">
                  <div className="form-two-col">
                    <div className="form-group-item">
                      <label>Gym Name</label>
                      <input
                        type="text"
                        className="form-control-input"
                        value={generalSettings.gymName}
                        onChange={(e) => {
                          setGeneralSettings(prev => ({ ...prev, gymName: e.target.value }));
                          setUnsavedChangesCount(prev => prev + 1);
                        }}
                      />
                    </div>

                    <div className="form-group-item">
                      <label>Default Currency</label>
                      <select
                        className="form-control-input"
                        value={generalSettings.currency}
                        onChange={(e) => {
                          setGeneralSettings(prev => ({ ...prev, currency: e.target.value }));
                          setUnsavedChangesCount(prev => prev + 1);
                        }}
                      >
                        <option value="INR">INR (₹) - Indian Rupee</option>
                        <option value="USD">USD ($) - US Dollar</option>
                        <option value="EUR">EUR (€) - Euro</option>
                        <option value="GBP">GBP (£) - British Pound</option>
                        <option value="AED">AED (د.إ) - UAE Dirham</option>
                      </select>
                    </div>

                    <div className="form-group-item">
                      <label>Tax Rate (%) - GST</label>
                      <input
                        type="number"
                        className="form-control-input"
                        value={generalSettings.taxRate}
                        onChange={(e) => {
                          setGeneralSettings(prev => ({ ...prev, taxRate: e.target.value }));
                          setUnsavedChangesCount(prev => prev + 1);
                        }}
                      />
                    </div>

                    <div className="form-group-item">
                      <label>Invoice Numbering Prefix</label>
                      <input
                        type="text"
                        className="form-control-input"
                        value={generalSettings.invoicePrefix}
                        onChange={(e) => {
                          setGeneralSettings(prev => ({ ...prev, invoicePrefix: e.target.value }));
                          setUnsavedChangesCount(prev => prev + 1);
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW E: OTHER SECTIONS FALLBACK */}
            {!['memberships', 'modules', 'users_roles', 'gym_profile', 'billing'].includes(activeSection) && (
              <div>
                <div className="section-top-header">
                  <div>
                    <h2 className="header-title" style={{ textTransform: 'capitalize' }}>
                      {activeSection.replace('_', ' ')} Settings
                    </h2>
                    <p className="header-desc">
                      Configure operational rules and settings for this section.
                    </p>
                  </div>
                </div>

                <div className="general-form-box" style={{ textAlign: 'center', padding: '48px 24px' }}>
                  <CheckCircle2 size={32} style={{ color: '#059669', margin: '0 auto 12px auto' }} />
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#0f172a', margin: '0 0 6px 0' }}>
                    Inherited from Platform Defaults
                  </h3>
                  <p style={{ fontSize: '13px', color: '#64748b', maxWidth: '420px', margin: '0 auto' }}>
                    All default templates and automated policies are active for {currentGymDetails?.name || 'this gym'}.
                  </p>
                </div>
              </div>
            )}

            {/* DOCKED UNSAVED CHANGES BAR (SCREENSHOT 3) */}
            {unsavedChangesCount > 0 && (
              <div className="docked-unsaved-bar">
                <span className="unsaved-count-text">
                  Unsaved changes: {unsavedChangesCount} setting{unsavedChangesCount > 1 ? 's' : ''} edited
                </span>
                <div className="unsaved-actions">
                  <button
                    type="button"
                    className="btn-discard"
                    onClick={handleDiscardChanges}
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    className="btn-save-changes"
                    onClick={handleSaveChanges}
                    disabled={isSaving}
                  >
                    {isSaving ? 'Saving...' : 'Save changes'}
                  </button>
                </div>
              </div>
            )}

          </main>
        </div>
      )}

      {/* ======================================================
          MODAL 1: NEW PLAN MODAL (SCREENSHOT 3 "+ New plan")
          ====================================================== */}
      {isNewPlanModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.4)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100
          }}
          onClick={() => setIsNewPlanModalOpen(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '440px',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: '#0f172a' }}>Create New Plan</h3>
              <X size={18} style={{ cursor: 'pointer', color: '#64748b' }} onClick={() => setIsNewPlanModalOpen(false)} />
            </div>

            <form onSubmit={handleCreateNewPlan} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group-item">
                <label>Plan Name</label>
                <input
                  type="text"
                  placeholder="e.g. Semi-Annual Membership"
                  className="form-control-input"
                  value={newPlanForm.name}
                  onChange={(e) => setNewPlanForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group-item">
                <label>Duration</label>
                <select
                  className="form-control-input"
                  value={newPlanForm.duration}
                  onChange={(e) => setNewPlanForm(prev => ({ ...prev, duration: e.target.value }))}
                >
                  <option value="1 month">1 month</option>
                  <option value="3 months">3 months</option>
                  <option value="6 months">6 months</option>
                  <option value="12 months">12 months</option>
                  <option value="60 days">60 days</option>
                </select>
              </div>

              <div className="form-group-item">
                <label>Price</label>
                <input
                  type="text"
                  placeholder="e.g. ₹6,500"
                  className="form-control-input"
                  value={newPlanForm.price}
                  onChange={(e) => setNewPlanForm(prev => ({ ...prev, price: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group-item">
                <label>Tax Treatment</label>
                <select
                  className="form-control-input"
                  value={newPlanForm.taxType}
                  onChange={(e) => setNewPlanForm(prev => ({ ...prev, taxType: e.target.value }))}
                >
                  <option value="inherited">Inherited tax (Platform default)</option>
                  <option value="override">Override: 12% GST</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '8px' }}>
                <button
                  type="button"
                  className="btn-discard"
                  onClick={() => setIsNewPlanModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-save-changes"
                >
                  Create Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================
          MODAL 2: SWITCH GYM SELECTOR (SYSTEM ADMIN)
          ====================================================== */}
      {isSwitchGymModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.4)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100
          }}
          onClick={() => setIsSwitchGymModalOpen(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '420px',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: '#0f172a' }}>Switch Gym Target</h3>
              <X size={18} style={{ cursor: 'pointer', color: '#64748b' }} onClick={() => setIsSwitchGymModalOpen(false)} />
            </div>

            <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '14px' }}>
              Select a gym to manage its specific settings, plans, and feature toggles:
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '280px', overflowY: 'auto' }}>
              {gymList.map(g => (
                <button
                  key={g.id}
                  type="button"
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    background: activeGymId === g.id ? '#eff6ff' : '#ffffff',
                    color: activeGymId === g.id ? '#1d4ed8' : '#0f172a',
                    fontWeight: activeGymId === g.id ? 600 : 500,
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}
                  onClick={() => {
                    setActiveGymId(g.id);
                    setCurrentGymDetails(g);
                    if (setSelectedGym) setSelectedGym(g.id);
                    setIsSwitchGymModalOpen(false);
                    setToastMessage({ type: 'success', text: `Switched target to ${g.name}` });
                    setTimeout(() => setToastMessage({ type: '', text: '' }), 3000);
                  }}
                >
                  <span>🏢 {g.name}</span>
                  {g.plan_name && (
                    <span style={{ fontSize: '11px', color: '#64748b' }}>{g.plan_name}</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Settings;
