import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import {
  X,
  Building2,
  User,
  Mail,
  Phone,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Loader2,
  Calendar
} from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import "./RequestAccessModal.css";

const PLAN_PRESETS = [
  {
    id: "starter",
    name: "STARTER",
    priceMonthly: 899,
    priceYearly: 799,
    yearlySavings: "Save ₹100/mo (₹1,200/yr)",
    spec: "1 Location • Up to 250 Members • Attendance & GST Invoices"
  },
  {
    id: "growth",
    name: "GROWTH",
    priceMonthly: 1799,
    priceYearly: 1599,
    yearlySavings: "Save ₹200/mo (₹2,400/yr)",
    spec: "Up to 3 Branches • 1,000 Members • Fee Freezes & Leads CRM"
  },
  {
    id: "pro",
    name: "PRO",
    priceMonthly: 2499,
    priceYearly: 2199,
    yearlySavings: "Save ₹300/mo (₹3,600/yr)",
    spec: "Up to 10 Branches • Unlimited Members • Staff CRM & BI Reports"
  },
  {
    id: "enterprise",
    name: "ENTERPRISE",
    priceMonthly: 4999,
    priceYearly: 4499,
    yearlySavings: "Save ₹500/mo (₹6,000/yr)",
    spec: "Unlimited Franchises • Centralized HQ • Dedicated SLA"
  }
];

const TRIAL_STORAGE_KEY = "flexaura_trial_request_submitted";

const RequestAccessModal = ({
  isOpen,
  onClose,
  selectedPlan,
  isYearly = true,
  existingSubmission = null,
  onRequestSubmitted = null,
}) => {
  useEscapeKey(onClose, isOpen);

  // Form states
  const [formData, setFormData] = useState({
    gymName: "",
    fullName: "",
    email: "",
    phone: "",
    notes: "",
  });

  const [activePlanId, setActivePlanId] = useState(
    selectedPlan?.id?.toLowerCase() || "growth"
  );
  const [activeInterval, setActiveInterval] = useState(isYearly ? "yearly" : "monthly");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);

  // Sync when props change or modal opens
  useEffect(() => {
    if (isOpen) {
      if (selectedPlan?.id) {
        setActivePlanId(selectedPlan.id.toLowerCase());
      }
      setActiveInterval(isYearly ? "yearly" : "monthly");
      setError("");

      if (existingSubmission) {
        setSubmittedData(existingSubmission);
        setIsSuccess(true);
      } else {
        setIsSuccess(false);
        setSubmittedData(null);
      }
    }
  }, [isOpen, selectedPlan, isYearly, existingSubmission]);

  if (!isOpen) return null;

  const currentPlan =
    PLAN_PRESETS.find((p) => p.id === activePlanId) || PLAN_PRESETS[1];
  const currentPrice =
    activeInterval === "yearly" ? currentPlan.priceYearly : currentPlan.priceMonthly;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "phone") {
      const clean = value.replace(/\D/g, "").slice(0, 15);
      setFormData((prev) => ({ ...prev, [name]: clean }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const showValidationError = (msg) => {
      setError(msg);
      toast.error(msg);
    };

    if (!formData.gymName.trim()) {
      showValidationError("Please enter your Gym or Fitness Center name.");
      return;
    }

    if (!formData.fullName.trim()) {
      showValidationError("Please enter your contact / full name.");
      return;
    }

    if (!formData.email.trim()) {
      showValidationError("Please enter a valid email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      showValidationError("Please enter a valid email address format.");
      return;
    }

    if (!formData.phone.trim() || formData.phone.length < 10) {
      showValidationError("Please enter a valid 10 to 15 digit mobile phone number.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        gymName: formData.gymName.trim(),
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        planName: currentPlan.name,
        planId: currentPlan.id,
        billingCycle: activeInterval,
        price: currentPrice,
        planDetails: {
          planTitle: currentPlan.name,
          interval: activeInterval,
          pricePerMonth: currentPrice,
          spec: currentPlan.spec,
          savingsBadge: activeInterval === "yearly" ? currentPlan.yearlySavings : null,
        },
        notes: formData.notes.trim() || null,
      };

      const response = await api.post("/access-requests", payload);

      const savedSubmission = {
        ...payload,
        id: response.data?.data?.request?.id,
        submittedAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(TRIAL_STORAGE_KEY, JSON.stringify(savedSubmission));
      } catch {
        // Ignore storage quota errors
      }
      setSubmittedData(savedSubmission);
      setIsSuccess(true);
      toast.success("Access request submitted successfully!");
      if (typeof onRequestSubmitted === "function") {
        onRequestSubmitted(savedSubmission);
      }
    } catch (err) {
      console.error("Failed to submit plan access request:", err);
      const msg =
        err.response?.data?.message ||
        "Failed to submit access request. Please check your network and try again.";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="req-modal-overlay" onClick={onClose}>
      <div
        className="req-modal-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="req-modal-header">
          <div className="req-header-brand">
            <div className="req-logo-badge">
              <img src="/flexaura-mark.svg" alt="FlexAura" />
            </div>
            <div>
              <h2 className="req-modal-title">Request Platform Access</h2>
              <p className="req-modal-subtitle">
                Fill in your gym details to set up your FlexAura business portal
              </p>
            </div>
          </div>
          <button
            type="button"
            className="req-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="req-modal-body">
          {isSuccess ? (
            <div className="req-success-view">
              <div className="req-success-icon-wrap">
                <CheckCircle2 size={54} className="req-success-icon" />
              </div>
              <h3 className="req-success-title">Access Request Received!</h3>
              <p className="req-success-desc">
                Thank you for choosing <strong>FlexAura</strong>. Our System Administrator has received
                your request for the <strong>{submittedData?.planName}</strong> plan.
              </p>

              <div className="req-summary-card">
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Gym Name:</span>
                  <span className="req-sum-val">{submittedData?.gymName}</span>
                </div>
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Contact Person:</span>
                  <span className="req-sum-val">{submittedData?.fullName}</span>
                </div>
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Registered Email:</span>
                  <span className="req-sum-val">{submittedData?.email}</span>
                </div>
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Mobile Phone:</span>
                  <span className="req-sum-val">{submittedData?.phone}</span>
                </div>
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Selected Plan:</span>
                  <span className="req-sum-val highlight">
                    {submittedData?.planName} ({submittedData?.billingCycle.toUpperCase()} • ₹{submittedData?.price}/mo)
                  </span>
                </div>
              </div>

              <div className="req-next-steps-banner">
                <ShieldCheck size={18} />
                <span>
                  Your dedicated portal credentials will be provisioned by our system admin and sent directly to <strong>{submittedData?.email}</strong>.
                </span>
              </div>

              <button
                type="button"
                className="req-btn-primary req-btn-full"
                onClick={onClose}
              >
                Done & Return to Site
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="req-form">
              {error && <div className="req-error-alert">{error}</div>}

              {/* Selected Plan Banner / Selector */}
              <div className="req-plan-banner">
                <div className="req-plan-banner-top">
                  <div>
                    <span className="req-plan-tag">SELECTED PRICING PLAN</span>
                    <div className="req-plan-name-row">
                      <select
                        className="req-plan-select"
                        value={activePlanId}
                        onChange={(e) => setActivePlanId(e.target.value)}
                      >
                        {PLAN_PRESETS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} Plan
                          </option>
                        ))}
                      </select>
                      <div className="req-cycle-pills">
                        <button
                          type="button"
                          className={`req-cycle-pill ${activeInterval === "monthly" ? "active" : ""}`}
                          onClick={() => setActiveInterval("monthly")}
                        >
                          Monthly
                        </button>
                        <button
                          type="button"
                          className={`req-cycle-pill ${activeInterval === "yearly" ? "active" : ""}`}
                          onClick={() => setActiveInterval("yearly")}
                        >
                          Yearly (Save)
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="req-plan-price-box">
                    <span className="req-plan-price">₹{currentPrice}</span>
                    <span className="req-plan-period">/month</span>
                  </div>
                </div>
                <p className="req-plan-spec">{currentPlan.spec}</p>
                {activeInterval === "yearly" && (
                  <span className="req-plan-savings">⚡ {currentPlan.yearlySavings}</span>
                )}
              </div>

              {/* Form Input Fields */}
              <div className="req-form-grid">
                {/* Gym Name */}
                <div className="req-field-group">
                  <label className="req-label">
                    Gym / Fitness Center Name <span className="req-required">*</span>
                  </label>
                  <div className="req-input-wrapper">
                    <Building2 size={16} className="req-input-icon" />
                    <input
                      type="text"
                      name="gymName"
                      value={formData.gymName}
                      onChange={handleChange}
                      placeholder="e.g. Iron Peak Fitness Club"
                      className="req-input"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                {/* Requester Name */}
                <div className="req-field-group">
                  <label className="req-label">
                    Contact Person Name <span className="req-required">*</span>
                  </label>
                  <div className="req-input-wrapper">
                    <User size={16} className="req-input-icon" />
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="e.g. Jyothi Prakash"
                      className="req-input"
                      required
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div className="req-field-group">
                  <label className="req-label">
                    Email Address <span className="req-required">*</span>
                  </label>
                  <div className="req-input-wrapper">
                    <Mail size={16} className="req-input-icon" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="e.g. owner@ironpeak.com"
                      className="req-input"
                      required
                    />
                  </div>
                  <span className="req-hint">Your login credentials will be delivered here</span>
                </div>

                {/* Mobile Phone */}
                <div className="req-field-group">
                  <label className="req-label">
                    Mobile Phone Number <span className="req-required">*</span>
                  </label>
                  <div className="req-input-wrapper">
                    <Phone size={16} className="req-input-icon" />
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="e.g. 9876543210"
                      className="req-input"
                      maxLength={15}
                      required
                    />
                  </div>
                  <span className="req-hint">10 to 15 digits for SMS check-in & WhatsApp alerts</span>
                </div>

                {/* Notes (Full width) */}
                <div className="req-field-group req-field-full">
                  <label className="req-label">
                    Additional Requirements / Branch Locations (Optional)
                  </label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    placeholder="e.g. 2 branches in Bengaluru, looking to migrate 400 active members from Excel..."
                    rows={2}
                    className="req-textarea"
                  />
                </div>
              </div>

              {/* Footer Actions */}
              <div className="req-modal-footer">
                <button
                  type="button"
                  className="req-btn-cancel"
                  onClick={onClose}
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="req-btn-primary"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="req-spinner" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Access Request</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default RequestAccessModal;
