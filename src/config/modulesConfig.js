/**
 * Central Frontend Configuration for Modules, Routes, Plans, Capabilities & Masters.
 * Update module labels, paths, groups, or plan defaults here so Settings, Layout, and Module Management stay in sync.
 */

export const PLAN_ORDER = ["Starter", "Growth", "Pro", "Enterprise"];

export const PLAN_MODULE_GROUPS = [
  {
    id: "core",
    title: "Core",
    modules: [
      { key: "dashboard", label: "Dashboard", path: "/dashboard" },
      { key: "gym", label: "Gym", path: "/gyms" },
      { key: "branches", label: "Branches", path: "/branches" },
    ],
  },
  {
    id: "people",
    title: "People & CRM",
    modules: [
      { key: "members", label: "Members", path: "/members" },
      { key: "staff", label: "Staff", path: "/staff" },
      { key: "users", label: "Manage Users", path: "/users" },
      { key: "leads_crm", label: "Leads CRM", path: "/leads-crm" },
    ],
  },
  {
    id: "operations",
    title: "Operations & Finance",
    modules: [
      { key: "attendance", label: "Attendance", path: "/attendance" },
      { key: "membership_plans", label: "Membership Plans", path: "/membership-plans" },
      { key: "payments", label: "Payments", path: "/payments" },
      { key: "expenses", label: "Expenses", path: "/expenses" },
    ],
  },
  {
    id: "system",
    title: "System",
    modules: [
      { key: "notifications", label: "Notifications", path: "/notifications" },
      { key: "settings", label: "Settings", path: "/settings" },
      { key: "workflow", label: "Workflow", path: "/workflow" },
    ],
  },
];

export const PLAN_MODULES = PLAN_MODULE_GROUPS.flatMap((g) => g.modules);

export const PATH_TO_PLAN_MODULE = PLAN_MODULES.reduce((acc, mod) => {
  if (mod.path) acc[mod.path] = mod.key;
  return acc;
}, {});

export const PLAN_OPERATIONAL_CONTROLS = [
  { key: "export_data", label: "Data Export" },
  { key: "import_data", label: "Data Import" },
];

export const PLAN_UI_PREFERENCES = [
  { key: "quick_navigation", label: "Quick Navigation" },
  { key: "color_theme", label: "Color Theme" },
];

export const PLAN_FEATURE_CONTROLS = [
  ...PLAN_OPERATIONAL_CONTROLS,
  ...PLAN_UI_PREFERENCES,
];

export const MASTER_ITEMS = [
  {
    key: "plan_sidebar_visibility",
    name: "Plan-Based Sidebar Visibility",
    description: "Restrict sidebar modules based on each tenant gym's active subscription plan.",
  },
  {
    key: "quick_navigation",
    name: "Quick Navigation",
    description: "Global '+' quick-add launcher in the topbar across plans.",
  },
  {
    key: "dark_theme",
    name: "Color Theme",
    description: "Allow light/dark theme switching globally across the platform.",
  },
];

export const DEFAULT_PLAN_META = {
  Starter: {
    description: "Essential gym operations for single-location fitness studios.",
    features: [
      "1 Branch Location",
      "Up to 200 Active Members",
      "Attendance & Check-in Tracking",
      "Membership Plans & GST Payments",
    ],
    defaultModules: ["dashboard", "members", "attendance", "membership_plans", "payments", "notifications", "settings"],
    defaultControls: { quick_navigation: true, export_data: false, import_data: false, color_theme: false },
  },
  Growth: {
    description: "Multi-branch management with staff roles, leads CRM, and expense tracking.",
    features: [
      "Up to 5 Branch Locations",
      "Up to 1,000 Active Members",
      "Staff Management & Leads CRM",
      "Expenses & Net Profit Analytics",
    ],
    defaultModules: ["dashboard", "members", "attendance", "membership_plans", "payments", "gym", "branches", "staff", "users", "leads_crm", "expenses", "notifications", "settings"],
    defaultControls: { quick_navigation: true, export_data: true, import_data: false, color_theme: true },
  },
  Pro: {
    description: "High-capacity multi-branch operations with advanced reporting and controls.",
    features: [
      "Up to 10 Branch Locations",
      "Up to 5,000 Active Members",
      "Full Role & Permission Matrix",
      "Priority Support & Exports",
    ],
    defaultModules: ["dashboard", "members", "attendance", "membership_plans", "payments", "gym", "branches", "staff", "users", "leads_crm", "expenses", "notifications", "settings"],
    defaultControls: { quick_navigation: true, export_data: true, import_data: true, color_theme: true },
  },
  Enterprise: {
    description: "Unlimited scale with custom governance and dedicated platform controls.",
    features: [
      "Unlimited Branches & Locations",
      "Unlimited Active Members",
      "Custom Governance & Access Controls",
      "Dedicated Account Support",
    ],
    defaultModules: ["dashboard", "members", "attendance", "membership_plans", "payments", "gym", "branches", "staff", "users", "leads_crm", "expenses", "notifications", "settings"],
    defaultControls: { quick_navigation: true, export_data: true, import_data: true, color_theme: true },
  },
};
