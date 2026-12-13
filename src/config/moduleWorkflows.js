// Centralized workflow definitions for each FlexAura module
// Used both in empty states (when no data/filters exist) and in the on-demand "How it works" drawer.

export const MODULE_WORKFLOWS = {
  members: {
    moduleName: "Members",
    lifecycleTitle: "Life cycle of a Member",
    subtitle: "From initial registration and plan assignment to renewals or temporary fee holds.",
    steps: [
      { id: "register", label: "Register Member", icon: "UserPlus", tone: "purple" },
      { id: "assign", label: "Assign Plan & Pay", icon: "CreditCard", tone: "blue" },
      {
        id: "status",
        type: "branch",
        items: [
          { id: "active", label: "Active Membership", icon: "CheckCircle2", tone: "green" },
          { id: "hold", label: "Hold / Freeze Fees", icon: "PauseCircle", tone: "amber" },
        ],
      },
      { id: "renew", label: "Auto-Expire / Renew", icon: "RefreshCw", tone: "blue" },
    ],
    capabilities: [
      "Register new members or import existing rosters in bulk via CSV.",
      "Assign membership plans and collect fees with instant GST receipts.",
      "Freeze (hold) memberships for travel or medical reasons with automatic expiry extension.",
    ],
  },

  attendance: {
    moduleName: "Attendance",
    lifecycleTitle: "Life cycle of Attendance",
    subtitle: "Daily check-ins validate active memberships and block expired or frozen accounts.",
    steps: [
      { id: "verify", label: "Verify Active Plan", icon: "ShieldCheck", tone: "purple" },
      { id: "checkin", label: "Single / Bulk Check-In", icon: "CalendarCheck", tone: "blue" },
      {
        id: "result",
        type: "branch",
        items: [
          { id: "present", label: "Present & Check-Out", icon: "CheckCircle2", tone: "green" },
          { id: "blocked", label: "Blocked if Expired / Hold", icon: "Ban", tone: "red" },
        ],
      },
      { id: "kpi", label: "Live Dashboard KPIs", icon: "BarChart3", tone: "blue" },
    ],
    capabilities: [
      "Mark attendance in bulk for an entire branch or backfill previous dates.",
      "Automatically block check-ins for expired or on-hold (frozen) memberships.",
      "Export daily branch attendance summaries to formatted Excel (.xlsx) files.",
    ],
  },

  payments: {
    moduleName: "Payments",
    lifecycleTitle: "Life cycle of a Payment",
    subtitle: "Every payment atomically activates a membership and generates a sequential GST invoice.",
    steps: [
      { id: "select", label: "Select Member & Plan", icon: "Users", tone: "purple" },
      { id: "collect", label: "Collect Fee (Cash/UPI/Card)", icon: "Wallet", tone: "blue" },
      { id: "activate", label: "Activate Membership", icon: "CheckCircle2", tone: "green" },
      { id: "invoice", label: "Generate GST Invoice", icon: "Receipt", tone: "blue" },
    ],
    capabilities: [
      "Record fees via Cash, UPI, Card, Bank Transfer, or Cheque in one transaction.",
      "Automatically calculate membership start and end dates on assignment or renewal.",
      "Generate sequential INV-YYYYMM-XXXX invoices and print A4 or 80mm receipts.",
    ],
  },

  plans: {
    moduleName: "Membership Plans",
    lifecycleTitle: "Life cycle of a Membership Plan",
    subtitle: "Define reusable packages with durations, pricing, and freeze allowances.",
    steps: [
      { id: "create", label: "Create Package", icon: "ClipboardList", tone: "purple" },
      { id: "freeze", label: "Set Freeze Policy", icon: "PauseCircle", tone: "amber" },
      { id: "assign", label: "Assign to Members", icon: "UserCheck", tone: "blue" },
      { id: "track", label: "Track Revenue & Renewals", icon: "TrendingUp", tone: "green" },
    ],
    capabilities: [
      "Configure monthly, quarterly, half-yearly, or yearly membership packages.",
      "Set maximum freeze days and optional freeze fees per plan.",
      "Assign plans seamlessly during member registration, payment, or renewal.",
    ],
  },

  leads: {
    moduleName: "Leads / CRM",
    lifecycleTitle: "Life cycle of a Lead",
    subtitle: "Capture walk-in and phone inquiries, track follow-ups, and convert them into members.",
    steps: [
      { id: "capture", label: "New Inquiry", icon: "Target", tone: "purple" },
      { id: "followup", label: "Follow-Up & Trial", icon: "PhoneCall", tone: "blue" },
      {
        id: "outcome",
        type: "branch",
        items: [
          { id: "converted", label: "Convert to Member", icon: "UserPlus", tone: "green" },
          { id: "lost", label: "Mark Lost", icon: "XCircle", tone: "red" },
        ],
      },
      { id: "onboard", label: "Assign Plan & Pay", icon: "CreditCard", tone: "blue" },
    ],
    capabilities: [
      "Log prospective walk-ins, referrals, and trial requests with follow-up dates.",
      "Maintain a timestamped interaction timeline for every inquiry.",
      "Convert qualified leads into full members with pre-filled details in one click.",
    ],
  },

  branches: {
    moduleName: "Branches",
    lifecycleTitle: "Life cycle of a Branch",
    subtitle: "Scale your gym across multiple locations with isolated branch operations.",
    steps: [
      { id: "create", label: "Create Branch", icon: "Building2", tone: "purple" },
      { id: "staff", label: "Assign Manager & Staff", icon: "Briefcase", tone: "blue" },
      { id: "ops", label: "Run Branch Operations", icon: "CalendarCheck", tone: "green" },
      { id: "hq", label: "Consolidated HQ View", icon: "LayoutDashboard", tone: "blue" },
    ],
    capabilities: [
      "Set branch addresses, contact details, and daily operating hours.",
      "Scope branch managers, front-desk staff, and trainers strictly to their assigned branch.",
      "Compare member growth, check-ins, and revenue across all branches from the Dashboard.",
    ],
  },

  staff: {
    moduleName: "Staff",
    lifecycleTitle: "Life cycle of Staff",
    subtitle: "Onboard branch teams with role-based access control and branch scoping.",
    steps: [
      { id: "add", label: "Add Staff Profile", icon: "UserPlus", tone: "purple" },
      { id: "role", label: "Assign Role & Branch", icon: "Shield", tone: "blue" },
      { id: "login", label: "Role-Scoped Access", icon: "KeyRound", tone: "green" },
      { id: "manage", label: "Active / Inactive Control", icon: "UserCog", tone: "amber" },
    ],
    capabilities: [
      "Assign Admin, Front-Desk, Trainer, or Accountant roles with tailored permissions.",
      "Lock staff accounts to specific branches to protect multi-branch data.",
      "Instantly deactivate staff logins when an employee leaves.",
    ],
  },

  expenses: {
    moduleName: "Expenses",
    lifecycleTitle: "Life cycle of an Expense",
    subtitle: "Track branch operating costs and monitor monthly net profit or loss.",
    steps: [
      { id: "log", label: "Log Expense", icon: "ReceiptText", tone: "purple" },
      { id: "categorize", label: "Categorize & Tag Branch", icon: "Tags", tone: "blue" },
      { id: "analyze", label: "Category Breakdown", icon: "PieChart", tone: "amber" },
      { id: "pnl", label: "Net Profit / Loss", icon: "TrendingUp", tone: "green" },
    ],
    capabilities: [
      "Record Rent, Electricity, Maintenance, Salaries, and miscellaneous costs.",
      "Filter spending by branch and month to spot cost trends early.",
      "Compare Monthly Revenue against Monthly Expenses for real-time Net P&L.",
    ],
  },
};
