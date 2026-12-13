import { useState, useEffect, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Users,
  CalendarCheck,
  CreditCard,
  Building2,
  TrendingUp,
  ShieldCheck,
  PhoneCall,
  Sparkles,
  ArrowRight,
  Globe,
  FileSpreadsheet,
  Clock,
  QrCode,
  Layers,
  Star,
  Award,
  Zap,
  HelpCircle
} from "lucide-react";
import RequestAccessModal from "./RequestAccessModal";
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_HREF } from "../../config/supportConfig";
import "./LandingPage.css";

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  // Billing interval toggle: 'yearly' (default) or 'monthly'
  const [isYearly, setIsYearly] = useState(true);

  // Request Access Modal State
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [modalSelectedPlan, setModalSelectedPlan] = useState(null);
  const [submittedTrial, setSubmittedTrial] = useState(() => {
    try {
      const raw = localStorage.getItem("flexaura_trial_request_submitted");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const handleOpenRequestModal = (plan = null) => {
    if (submittedTrial) return;
    setModalSelectedPlan(plan);
    setIsRequestModalOpen(true);
  };

  // FAQ Accordion State
  const [expandedFaq, setExpandedFaq] = useState(0);

  // Comparison Table Toggle
  const [showComparison, setShowComparison] = useState(false);

  // Top scroll progress indicator
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const totalHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (totalHeight > 0) {
        const progress = (window.scrollY / totalHeight) * 100;
        setScrollProgress(progress);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const toggleFaq = (index) => {
    setExpandedFaq(expandedFaq === index ? -1 : index);
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Pricing Data: Starter ₹899, Growth ₹1,799, Pro ₹2,499, Enterprise ₹4,999
  // In Year: Save ₹100/mo on Starter, ₹200/mo on Growth, ₹300/mo on Pro, ₹500/mo on Enterprise
  const plans = [
    {
      id: "starter",
      name: "STARTER",
      description: "Efficiently organize your gym members, front-desk attendance, plans, and receipts",
      originalPrice: isYearly ? "₹899" : null,
      price: isYearly ? "799" : "899",
      billingPeriod: "/month",
      billingSub: isYearly ? "Billed annually at ₹9,588/yr" : "Billed monthly — Cancel anytime",
      billingSpec: isYearly
        ? "Yearly Specification: ₹799/mo (₹100/mo discount) • Billed as ₹9,588/yr • Save ₹1,200"
        : "Monthly Specification: Regular ₹899/mo • Month-to-month billing • Zero lock-in",
      savingsBadge: isYearly ? "Save ₹100/mo (₹1,200/yr)" : null,
      isPopular: false,
      badge: null,
      ctaText: "Start my free trial",
      featuresHeader: "Core essentials included:",
      features: [
        "1 Gym Location",
        "Up to 250 Active Members",
        "QR Code & Manual Attendance",
        "Membership Plans & Expiry Alerts",
        "Automated Fee Reminder Notifications",
        "Basic Financial Ledger & GST Receipts",
        "Single Staff Front-Desk Login",
        "Standard Email & Chat Support",
      ],
    },
    {
      id: "growth",
      name: "GROWTH",
      description: "Confidently scale multiple branches, manage leads CRM pipeline, and handle fee freezes",
      originalPrice: isYearly ? "₹1,799" : null,
      price: isYearly ? "1,599" : "1,799",
      billingPeriod: "/month",
      billingSub: isYearly ? "Billed annually at ₹19,188/yr" : "Billed monthly — Cancel anytime",
      billingSpec: isYearly
        ? "Yearly Specification: ₹1,599/mo (₹200/mo discount) • Billed as ₹19,188/yr • Save ₹2,400"
        : "Monthly Specification: Regular ₹1,799/mo • Month-to-month billing • Multi-branch growth",
      savingsBadge: isYearly ? "Save ₹200/mo (₹2,400/yr)" : null,
      isPopular: true,
      badge: "MOST POPULAR",
      ctaText: "Start my free trial",
      featuresHeader: "Everything in Starter, plus:",
      features: [
        "Up to 3 Branches Included",
        "Up to 1,000 Active Members",
        "Fee Hold / Freezing Engine (Auto-Extension)",
        "Complete Leads CRM & Conversion Pipeline",
        "Expense Tracking & Category Analytics",
        "Multi-Role Staff (Manager, Front-Desk, Trainer)",
        "Biometric & RFID Device Integration Ready",
        "Executive Excel (.xlsx) & CSV Data Export",
        "Priority WhatsApp & Phone VIP Support",
      ],
    },
    {
      id: "pro",
      name: "PRO",
      description: "Enhanced customization, deep business intelligence, and multi-branch automation",
      originalPrice: isYearly ? "₹2,499" : null,
      price: isYearly ? "2,199" : "2,499",
      billingPeriod: "/month",
      billingSub: isYearly ? "Billed annually at ₹26,388/yr" : "Billed monthly — Cancel anytime",
      billingSpec: isYearly
        ? "Yearly Specification: ₹2,199/mo (₹300/mo discount) • Billed as ₹26,388/yr • Save ₹3,600"
        : "Monthly Specification: Regular ₹2,499/mo • Month-to-month billing • Advanced automation",
      savingsBadge: isYearly ? "Save ₹300/mo (₹3,600/yr)" : null,
      isPopular: false,
      badge: null,
      ctaText: "Start my free trial",
      featuresHeader: "Everything in Growth, plus:",
      features: [
        "Up to 10 Branches Included",
        "Unlimited Active Members",
        "Automated WhatsApp, SMS & Email Notifications",
        "Comprehensive P&L and Tax-Ready Reports",
        "Trainer Performance & Client Allocation",
        "Audit Trail & Suspicious Activity Alerts",
        "Bulk Attendance & Rapid Member Import",
        "Dedicated Account Manager (24/7 SLA)",
      ],
    },
    {
      id: "enterprise",
      name: "ENTERPRISE",
      description: "Unify your entire multi-city franchise business operations on one enterprise platform",
      originalPrice: isYearly ? "₹4,999" : null,
      price: isYearly ? "4,499" : "4,999",
      billingPeriod: "/month",
      billingSub: isYearly ? "Billed annually at ₹53,988/yr" : "Billed monthly — Cancel anytime",
      billingSpec: isYearly
        ? "Yearly Specification: ₹4,499/mo (₹500/mo discount) • Billed as ₹53,988/yr • Save ₹6,000"
        : "Monthly Specification: Regular ₹4,999/mo • Month-to-month billing • Enterprise cloud SLA",
      savingsBadge: isYearly ? "Save ₹500/mo (₹6,000/yr)" : null,
      isPopular: false,
      badge: "FRANCHISE ERP",
      ctaText: "Explore Enterprise",
      featuresHeader: "Complete Enterprise Franchise Suite:",
      features: [
        "Unlimited Branches & Franchises",
        "Unlimited Active Members",
        "Centralized Super-Admin HQ Console",
        "Turnstile, POS & Biometric Hardware Sync",
        "Granular Role Permission Matrix & SSO",
        "Automated Scheduled Excel & Tax Exports",
        "Dedicated Cloud Server & 99.99% SLA",
        "Dedicated Account Manager & VIP Onboarding",
      ],
    },
  ];

  const faqs = [
    {
      q: "Can I try FlexAura for free before committing?",
      a: "Yes! Every plan comes with a 14-day fully-functional free trial. No credit card or upfront deposit required. You can test member check-ins, create membership plans, and test payment tracking immediately.",
    },
    {
      q: "How does the Monthly vs Yearly billing specification work?",
      a: "With Monthly billing, you pay regular rates (₹899 Starter, ₹1,799 Growth, ₹2,499 Pro, ₹4,999 Enterprise) with zero contract and freedom to cancel anytime. With Yearly billing, you receive an upfront per-month discount: save ₹100/mo on Starter (₹799/mo, billed at ₹9,588/yr, saving ₹1,200), save ₹200/mo on Growth (₹1,599/mo, billed at ₹19,188/yr, saving ₹2,400), save ₹300/mo on Pro (₹2,199/mo, billed at ₹26,388/yr, saving ₹3,600), and save ₹500/mo on Enterprise (₹4,499/mo, billed at ₹53,988/yr, saving ₹6,000).",
    },
    {
      q: "Can I manage multiple gym branches under one account?",
      a: "Absolutely. FlexAura is built from the ground up for multi-branch operations. Our Growth plan supports up to 3 branches, Pro supports up to 10 branches, and Enterprise supports unlimited franchises with centralized headquarters visibility.",
    },
    {
      q: "How does the Member Fee Hold / Freezing feature work?",
      a: "Members can freeze their subscription for medical, travel, or personal reasons up to the plan's max freeze allowance. FlexAura automatically recalculates the expiry date and pauses billing without any manual date math.",
    },
    {
      q: "Can I export member lists, financial ledgers, and attendance logs to Excel?",
      a: "Yes. All reports and tables in FlexAura support 1-click export to formatted Microsoft Excel (.xlsx) files with executive green headers, proper column auto-sizing, and CSV compatibility.",
    },
    {
      q: "Is FlexAura compliant with Indian GST requirements?",
      a: "Yes. Invoices generate compliant serial numbers, state code breakdowns, and itemized membership tax receipts ready for filing.",
    },
  ];

  return (
    <div className="landing-wrapper">
      {/* ------------------------------------------------------------------
          0. Top Scroll Progress Indicator
          ------------------------------------------------------------------ */}
      <div className="scroll-progress-bar" style={{ width: `${scrollProgress}%` }} />

      {/* ------------------------------------------------------------------
          1. Top Navigation Bar (Zoho Books Style)
          ------------------------------------------------------------------ */}
      <header className="landing-navbar">
        <div className="landing-nav-container">
          <Link to="/index" className="landing-logo">
            <div className="landing-logo-icon" style={{ background: 'transparent', padding: 0 }}>
              <img src="/flexaura-mark.svg" alt="FlexAura" style={{ width: '36px', height: '36px', borderRadius: '8px' }} />
            </div>
            <div className="landing-logo-text">
              <span className="landing-logo-title">FlexAura</span>
              <span className="landing-logo-sub">Gym Management Platform</span>
            </div>
          </Link>

          <nav className="landing-nav-links">
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("features");
              }}
              className="landing-nav-link"
            >
              Features
            </a>
            <a
              href="#pricing"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("pricing");
              }}
              className="landing-nav-link"
            >
              Pricing
            </a>
            <a
              href="#comparison"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("comparison");
              }}
              className="landing-nav-link"
            >
              Solutions
            </a>
            <a
              href="#testimonials"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("testimonials");
              }}
              className="landing-nav-link"
            >
              Customers
            </a>
            <a
              href="#faq"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection("faq");
              }}
              className="landing-nav-link"
            >
              FAQ
            </a>
          </nav>

          <div className="landing-nav-actions">
            <span className="landing-region-badge">
              <Globe size={13} /> IN-EN (₹)
            </span>

            {user ? (
              <Link to="/dashboard" className="btn-dashboard-nav">
                Go to Dashboard <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-signin">
                  Sign In
                </Link>
                <button
                  type="button"
                  onClick={() => handleOpenRequestModal(plans[1])}
                  disabled={Boolean(submittedTrial)}
                  title={submittedTrial ? "Your trial request has already been submitted" : undefined}
                  className="btn-trial"
                  style={submittedTrial ? { opacity: 0.7, cursor: "not-allowed" } : undefined}
                >
                  {submittedTrial ? "Trial Requested ✓" : "Start Free Trial"}
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ------------------------------------------------------------------
          2. Hero Section (Zoho Blue Banner + Stats Row)
          ------------------------------------------------------------------ */}
      <section className="landing-hero">
        <div className="landing-hero-container">
          <div className="landing-hero-badge">
            <Sparkles size={14} /> The Complete Gym Operating System
          </div>
          <h1 className="landing-hero-title">
            The Perfect Blend of <span className="gradient-word">Powerful Features</span> and <span className="gradient-word">Affordability</span>
          </h1>
          <p className="landing-hero-subtitle">
            Scale your gym chains, streamline front-desk check-ins, automate membership renewals,
            and monitor business cash flow with India’s highest-rated fitness management platform.
          </p>

          {/* Quick Hero Key Stats */}
          <div className="hero-stats-row">
            <div className="hero-stat-box">
              <span className="hero-stat-num">2,000+</span>
              <span className="hero-stat-lbl">Gym Owners Enrolled</span>
            </div>
            <div className="hero-stat-box">
              <span className="hero-stat-num">98%</span>
              <span className="hero-stat-lbl">Renewal Retention</span>
            </div>
            <div className="hero-stat-box">
              <span className="hero-stat-num">14 Days</span>
              <span className="hero-stat-lbl">Free Full Access</span>
            </div>
            <div className="hero-stat-box">
              <span className="hero-stat-num">₹0</span>
              <span className="hero-stat-lbl">Setup Or Hidden Fees</span>
            </div>
          </div>

          <div className="landing-hero-trust-badges">
            <div className="trust-badge-item">
              <span className="trust-badge-icon">✓</span>
              <span>Compliance-driven & GST Ready</span>
            </div>
            <div className="trust-badge-item">
              <span className="trust-badge-icon">✓</span>
              <span>Simple and intuitive UI</span>
            </div>
            <div className="trust-badge-item">
              <span className="trust-badge-icon">✓</span>
              <span>Reliable 24/7 online support</span>
            </div>
            <div className="trust-badge-item">
              <span className="trust-badge-icon">✓</span>
              <span>1-Click Excel (.xlsx) Reports</span>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          3. Pricing Section (Zoho Books 4-Card Layout with Starter, Growth, Pro, Enterprise)
          ------------------------------------------------------------------ */}
      <section className="landing-pricing-section" id="pricing">
        <div className="billing-switcher-container">
          <div className="billing-switcher">
            <span
              className={`billing-label ${!isYearly ? "active" : ""}`}
              onClick={() => setIsYearly(false)}
            >
              Monthly Billing
            </span>
            <div
              className="toggle-track"
              onClick={() => setIsYearly(!isYearly)}
              title="Click to toggle billing cycle"
            >
              <div className={`toggle-knob ${isYearly ? "yearly" : ""}`}></div>
            </div>
            <span
              className={`billing-label ${isYearly ? "active" : ""}`}
              onClick={() => setIsYearly(true)}
            >
              Yearly Billing <span className="save-more-pill">Save up to ₹6,000/yr</span>
            </span>
          </div>
          <span className="billing-hint">
            {isYearly
              ? "⚡ Yearly Specification: Save ₹100/mo on Starter (₹799), ₹200/mo on Growth (₹1,599), ₹300/mo on Pro (₹2,199), ₹500/mo on Enterprise (₹4,499)"
              : "⚡ Monthly Specification: Regular prices (₹899 Starter, ₹1,799 Growth, ₹2,499 Pro, ₹4,999 Enterprise) with cancel-anytime flexibility"}
          </span>
        </div>

        <div className="pricing-grid">
          {plans.map((p) => (
            <div key={p.id} className={`pricing-card ${p.isPopular ? "popular" : ""} ${p.id === "enterprise" ? "erp-card" : ""}`}>
              {p.badge && <div className="popular-badge">{p.badge}</div>}

              <div className="card-header-plan">
                <h3 className="plan-title">{p.name}</h3>
                <p className="plan-desc">{p.description}</p>

                <div className="plan-price-block">
                  {p.originalPrice && <span className="original-price">{p.originalPrice}</span>}
                  <div className="price-main">
                    <span className="currency-symbol">₹</span>
                    <span>{p.price}</span>
                    <span className="price-period">{p.billingPeriod}</span>
                  </div>
                </div>

                <div className="billing-cycle-sub">
                  <span>{p.billingSub}</span>
                  {p.savingsBadge && (
                    <span className="savings-highlight">{p.savingsBadge}</span>
                  )}
                </div>

                <div
                  style={{
                    fontSize: "11px",
                    color: "#475569",
                    background: isYearly ? "#f0fdf4" : "#f1f5f9",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    marginBottom: "16px",
                    border: isYearly ? "1px solid #bbf7d0" : "1px solid #e2e8f0",
                    lineHeight: 1.35
                  }}
                >
                  {p.billingSpec}
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenRequestModal(p)}
                  disabled={Boolean(submittedTrial)}
                  title={submittedTrial ? "Your trial request has already been submitted" : undefined}
                  className="plan-cta-btn"
                  style={submittedTrial ? { opacity: 0.7, cursor: "not-allowed" } : undefined}
                >
                  {submittedTrial ? "Trial Requested ✓" : p.ctaText}
                </button>

                <span
                  className="compare-link"
                  onClick={() => {
                    setShowComparison(true);
                    scrollToSection("comparison");
                  }}
                >
                  + Add to compare
                </span>
              </div>

              <div className="card-features-block">
                <div className="features-header-text">{p.featuresHeader}</div>
                <ul className="features-list">
                  {p.features.map((feat, idx) => (
                    <li key={idx} className="feature-item">
                      <Check className="feature-check" size={16} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------
          4. Key Features & Product Overview
          ------------------------------------------------------------------ */}
      <section className="landing-overview-section" id="features">
        <div className="section-header-center">
          <span className="section-tag">ENGINEERED FOR GROWTH</span>
          <h2 className="section-title">Everything Your Gym Needs to Run Seamlessly</h2>
          <p className="section-desc">
            Ditch messy paper registers and clunky spreadsheets. FlexAura combines member tracking,
            lead generation, front-desk attendance, and business finance into one unified system.
          </p>
        </div>

        <div className="features-grid">
          <div className="feature-box">
            <div className="feature-icon-wrapper feature-icon-blue">
              <Users size={24} />
            </div>
            <h3 className="feature-box-title">Complete Member Lifecycle</h3>
            <p className="feature-box-desc">
              Easily manage new admissions, renewal countdowns, membership freezes, and photo avatars.
              Search instantly by phone, name, or gym ID.
            </p>
          </div>

          <div className="feature-box">
            <div className="feature-icon-wrapper feature-icon-green">
              <CalendarCheck size={24} />
            </div>
            <h3 className="feature-box-title">Smart Attendance & Check-Ins</h3>
            <p className="feature-box-desc">
              Rapid QR code scanning, single-click bulk attendance for peak morning hours, and
              real-time floor capacity tracking across branches.
            </p>
          </div>

          <div className="feature-box">
            <div className="feature-icon-wrapper feature-icon-purple">
              <CreditCard size={24} />
            </div>
            <h3 className="feature-box-title">Automated Billing & Invoicing</h3>
            <p className="feature-box-desc">
              Record cash, UPI, card, and net-banking transactions. Automatically generate printable,
              branded GST invoices with customizable tax codes.
            </p>
          </div>

          <div className="feature-box">
            <div className="feature-icon-wrapper feature-icon-amber">
              <TrendingUp size={24} />
            </div>
            <h3 className="feature-box-title">Lead Management & CRM</h3>
            <p className="feature-box-desc">
              Capture walk-in inquiries and trial memberships. Track follow-ups from New to Converted
              with automated alerts for front-desk staff.
            </p>
          </div>

          <div className="feature-box">
            <div className="feature-icon-wrapper feature-icon-indigo">
              <Building2 size={24} />
            </div>
            <h3 className="feature-box-title">Multi-Branch Administration</h3>
            <p className="feature-box-desc">
              Switch between gyms and branch studios with a single click. Keep branch accounts isolated
              while giving headquarters consolidated performance analytics.
            </p>
          </div>

          <div className="feature-box">
            <div className="feature-icon-wrapper feature-icon-red">
              <FileSpreadsheet size={24} />
            </div>
            <h3 className="feature-box-title">Executive Excel (.xlsx) Exports</h3>
            <p className="feature-box-desc">
              Export members, attendance logs, and financial ledgers to formatted Microsoft Excel
              spreadsheets with executive emerald green headers and auto-sized columns.
            </p>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          5. Metrics & Social Proof Banner
          ------------------------------------------------------------------ */}
      <section className="metrics-banner">
        <div className="metrics-container">
          <div>
            <div className="metric-number">500+</div>
            <div className="metric-label">Fitness Centers & Clubs</div>
          </div>
          <div>
            <div className="metric-number">150,000+</div>
            <div className="metric-label">Active Members Managed</div>
          </div>
          <div>
            <div className="metric-number">₹14 Crore+</div>
            <div className="metric-label">Fee Payments Processed</div>
          </div>
          <div>
            <div className="metric-number">99.98%</div>
            <div className="metric-label">Platform Uptime Guaranteed</div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          6. Detailed Plan Comparison Table (Starter, Growth, Pro, Enterprise)
          ------------------------------------------------------------------ */}
      <section className="comparison-section" id="comparison">
        <div className="section-header-center">
          <span className="section-tag">DETAILED COMPARISON</span>
          <h2 className="section-title">Compare Plans & Specifications</h2>
          <p className="section-desc">
            Find the exact fit for your gym. Every plan includes free data onboarding and unlimited software updates.
          </p>
        </div>

        <div className="comparison-table-wrapper">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Features & Specifications</th>
                <th>Starter</th>
                <th className="highlight-col">Growth (Popular)</th>
                <th>Pro</th>
                <th>Enterprise</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Monthly Billing Specification</td>
                <td>₹899 /month</td>
                <td className="highlight-col">₹1,799 /month</td>
                <td>₹2,499 /month</td>
                <td>₹4,999 /month</td>
              </tr>
              <tr>
                <td>Yearly Billing Specification</td>
                <td>₹799 /mo (Save ₹100/mo)</td>
                <td className="highlight-col">₹1,599 /mo (Save ₹200/mo)</td>
                <td>₹2,199 /mo (Save ₹300/mo)</td>
                <td>₹4,499 /mo (Save ₹500/mo)</td>
              </tr>
              <tr>
                <td>Annual Lump Sum & Savings</td>
                <td>₹9,588 /yr (Save ₹1,200)</td>
                <td className="highlight-col">₹19,188 /yr (Save ₹2,400)</td>
                <td>₹26,388 /yr (Save ₹3,600)</td>
                <td>₹53,988 /yr (Save ₹6,000)</td>
              </tr>
              <tr>
                <td>Gym Locations</td>
                <td>1 Location</td>
                <td className="highlight-col">Up to 3 Branches</td>
                <td>Up to 10 Branches</td>
                <td>Unlimited Franchises</td>
              </tr>
              <tr>
                <td>Active Members Capacity</td>
                <td>Up to 250</td>
                <td className="highlight-col">Up to 1,000</td>
                <td>Unlimited</td>
                <td>Unlimited</td>
              </tr>
              <tr>
                <td>Attendance Engine</td>
                <td>QR + Manual</td>
                <td className="highlight-col">QR + Bulk Attendance</td>
                <td>All Modes + Biometric API</td>
                <td>Turnstile & Biometric Sync</td>
              </tr>
              <tr>
                <td>Fee Freeze / Hold System</td>
                <td><span className="cross-muted">—</span></td>
                <td className="highlight-col"><span className="check-green">✓ Included</span></td>
                <td><span className="check-green">✓ Included</span></td>
                <td><span className="check-green">✓ Custom Enterprise Rules</span></td>
              </tr>
              <tr>
                <td>Leads CRM Pipeline</td>
                <td>Basic</td>
                <td className="highlight-col"><span className="check-green">✓ Full Pipeline</span></td>
                <td><span className="check-green">✓ Advanced Pipeline</span></td>
                <td><span className="check-green">✓ Omni-channel CRM</span></td>
              </tr>
              <tr>
                <td>Excel (.xlsx) Green Styled Exports</td>
                <td><span className="check-green">✓ Included</span></td>
                <td className="highlight-col"><span className="check-green">✓ Included</span></td>
                <td><span className="check-green">✓ Included</span></td>
                <td><span className="check-green">✓ Automated Scheduled Exports</span></td>
              </tr>
              <tr>
                <td>Staff Roles & Permissions</td>
                <td>1 Staff Login</td>
                <td className="highlight-col">Manager, Front-Desk, Trainer</td>
                <td>Granular Custom Matrix</td>
                <td>Enterprise RBAC + SSO</td>
              </tr>
              <tr>
                <td>Support Level</td>
                <td>Standard Email</td>
                <td className="highlight-col">Priority WhatsApp & Phone</td>
                <td>24/7 Dedicated Priority</td>
                <td>Dedicated Account Manager & SLA</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          7. Customer Testimonials (From Reference Site & Gym Owners)
          ------------------------------------------------------------------ */}
      <section
        className="landing-overview-section"
        id="testimonials"
        style={{
          background: "#ffffff",
          padding: "60px 24px",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
        }}
      >
        <div className="section-header-center" style={{ marginBottom: "36px" }}>
          <span className="section-tag">TESTIMONIALS</span>
          <h2 className="section-title">Loved by Gym Owners Across India</h2>
          <p className="section-desc">See how top gym owners switched from manual registers to FlexAura.</p>
        </div>

        <div className="features-grid">
          <div className="feature-box" style={{ background: "#f8fafc" }}>
            <div style={{ display: "flex", gap: "4px", color: "#f59e0b", marginBottom: "12px" }}>
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={16} fill="#f59e0b" />
              ))}
            </div>
            <p style={{ fontStyle: "italic", color: "#334155", marginBottom: "16px" }}>
              "FlexAura’s fee freeze and automated expiry alerts saved us over ₹75,000 in lost renewals in just our first month. The Excel export with green headings is an absolute hit with our chartered accountant."
            </p>
            <div>
              <div style={{ fontWeight: 700, color: "#0f172a" }}>Vikramaditya Rao</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>Founder, PowerFit Studios (Bangalore & Hyderabad)</div>
            </div>
          </div>

          <div className="feature-box" style={{ background: "#f8fafc" }}>
            <div style={{ display: "flex", gap: "4px", color: "#f59e0b", marginBottom: "12px" }}>
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={16} fill="#f59e0b" />
              ))}
            </div>
            <p style={{ fontStyle: "italic", color: "#334155", marginBottom: "16px" }}>
              "Switching between branches is instantaneous. Our front desk staff learned the system in less than 20 minutes. It feels as robust, smooth and reliable as Zoho Books."
            </p>
            <div>
              <div style={{ fontWeight: 700, color: "#0f172a" }}>Meenakshi Sundaram</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>Managing Director, FlexAura Flagship Gym (Chennai)</div>
            </div>
          </div>

          <div className="feature-box" style={{ background: "#f8fafc" }}>
            <div style={{ display: "flex", gap: "4px", color: "#f59e0b", marginBottom: "12px" }}>
              {[...Array(5)].map((_, i) => (
                <Star key={i} size={16} fill="#f59e0b" />
              ))}
            </div>
            <p style={{ fontStyle: "italic", color: "#334155", marginBottom: "16px" }}>
              "The bulk attendance check-in feature cut morning queues by 80%. Our members love the professional invoices they get via SMS and WhatsApp receipts."
            </p>
            <div>
              <div style={{ fontWeight: 700, color: "#0f172a" }}>Gaurav Sen</div>
              <div style={{ fontSize: "12px", color: "#64748b" }}>Operations Head, IronCore Fitness (Mumbai)</div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          8. Frequently Asked Questions (FAQ)
          ------------------------------------------------------------------ */}
      <section className="faq-section" id="faq">
        <div className="section-header-center" style={{ marginBottom: "36px" }}>
          <span className="section-tag">HAVE QUESTIONS?</span>
          <h2 className="section-title">Frequently Asked Questions</h2>
          <p className="section-desc">Everything you need to know about getting started with FlexAura.</p>
        </div>

        <div className="faq-list">
          {faqs.map((faq, index) => (
            <div key={index} className="faq-item">
              <button className="faq-question" onClick={() => toggleFaq(index)}>
                <span>{faq.q}</span>
                {expandedFaq === index ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </button>
              {expandedFaq === index && <div className="faq-answer">{faq.a}</div>}
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------------
          9. Bottom CTA Banner
          ------------------------------------------------------------------ */}
      <section className="bottom-cta-banner">
        <div className="bottom-cta-container">
          <h2 className="bottom-cta-title">Ready to Elevate Your Gym Business?</h2>
          <p className="bottom-cta-desc">
            Join over 500+ successful fitness centers running on FlexAura. Start your 14-day free trial today.
            No credit card required.
          </p>
          <div className="bottom-cta-buttons">
            <button
              type="button"
              onClick={() => handleOpenRequestModal(plans[1])}
              disabled={Boolean(submittedTrial)}
              title={submittedTrial ? "Your trial request has already been submitted" : undefined}
              className="btn-trial"
              style={{
                padding: "14px 28px",
                fontSize: "15px",
                ...(submittedTrial ? { opacity: 0.7, cursor: "not-allowed" } : {}),
              }}
            >
              {submittedTrial ? "Trial Requested ✓" : "Start 14-Day Free Trial"}
            </button>
            <Link to="/login" className="btn-cta-secondary">
              Schedule Live Demo
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
          10. Footer (Zoho Style)
          ------------------------------------------------------------------ */}
      <footer className="landing-footer">
        <div className="footer-container">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <div className="landing-logo-icon" style={{ width: "32px", height: "32px", background: 'transparent', padding: 0 }}>
                <img src="/flexaura-mark.svg" alt="FlexAura" style={{ width: '32px', height: '32px', borderRadius: '8px' }} />
              </div>
              <span style={{ fontSize: "18px", fontWeight: 800, color: "#ffffff" }}>FlexAura</span>
            </div>
            <p style={{ color: "#94a3b8", lineHeight: 1.6, maxWidth: "300px" }}>
              The comprehensive gym management platform built for modern fitness chains, independent clubs, and health studios across India.
            </p>
            {(SUPPORT_EMAIL || SUPPORT_PHONE) && (
              <div style={{ marginTop: "14px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px", color: "#cbd5e1" }}>
                {SUPPORT_EMAIL && (
                  <span>
                    Support Email:{" "}
                    <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: "#60a5fa", textDecoration: "none" }}>
                      {SUPPORT_EMAIL}
                    </a>
                  </span>
                )}
                {SUPPORT_PHONE && (
                  <span>
                    Support Mobile:{" "}
                    <a href={SUPPORT_PHONE_HREF} style={{ color: "#60a5fa", textDecoration: "none" }}>
                      {SUPPORT_PHONE}
                    </a>
                  </span>
                )}
              </div>
            )}
          </div>

          <div>
            <div className="footer-col-title">Product</div>
            <ul className="footer-links">
              <li><a href="#features">Member Management</a></li>
              <li><a href="#features">QR & Biometric Attendance</a></li>
              <li><a href="#features">Fee Freeze Engine</a></li>
              <li><a href="#features">GST Billing & Invoices</a></li>
              <li><a href="#features">Lead Management CRM</a></li>
              <li><a href="#features">Excel (.xlsx) Reports</a></li>
            </ul>
          </div>

          <div>
            <div className="footer-col-title">Pricing & Specs</div>
            <ul className="footer-links">
              <li><a href="#pricing">Starter (₹799/mo Yearly • ₹899 Monthly)</a></li>
              <li><a href="#pricing">Growth (₹1,599/mo Yearly • ₹1,799 Monthly)</a></li>
              <li><a href="#pricing">Pro (₹2,199/mo Yearly • ₹2,499 Monthly)</a></li>
              <li><a href="#pricing">Enterprise (₹4,499/mo Yearly • ₹4,999 Monthly)</a></li>
              <li><a href="#comparison">Compare Specifications</a></li>
            </ul>
          </div>

          <div>
            <div className="footer-col-title">Solutions</div>
            <ul className="footer-links">
              <li><a href="#pricing">Single-Branch Gyms</a></li>
              <li><a href="#pricing">Multi-Location Chains</a></li>
              <li><a href="#pricing">Yoga & Pilates Studios</a></li>
              <li><a href="#pricing">CrossFit & Strength Boxes</a></li>
              <li><a href="#pricing">Personal Training Studios</a></li>
            </ul>
          </div>

          <div>
            <div className="footer-col-title">Company</div>
            <ul className="footer-links">
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/login">Customer Portal</Link></li>
              <li><a href="#faq">Help & FAQ</a></li>
              <li><a href="#faq">Terms of Service</a></li>
              <li><a href="#faq">Privacy Policy</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <div>© {new Date().getFullYear()} FlexAura Technologies Private Limited. All rights reserved.</div>
          <div style={{ display: "flex", gap: "20px" }}>
            <span>GST Registered & MSME Certified</span>
            <span>Made with ❤️ in India</span>
          </div>
        </div>
      </footer>

      {/* ------------------------------------------------------------------
          10. Request Access Modal
          ------------------------------------------------------------------ */}
      <RequestAccessModal
        isOpen={isRequestModalOpen}
        onClose={() => setIsRequestModalOpen(false)}
        selectedPlan={modalSelectedPlan}
        isYearly={isYearly}
        existingSubmission={submittedTrial}
        onRequestSubmitted={(data) => setSubmittedTrial(data)}
      />
    </div>
  );
};

export default LandingPage;
