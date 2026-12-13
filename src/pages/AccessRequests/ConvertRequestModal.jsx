import { useState, useEffect } from "react";
import api from "../../api/axios";
import toast from "react-hot-toast";
import {
  X,
  Building2,
  User,
  Mail,
  Phone,
  Lock,
  RefreshCw,
  Eye,
  EyeOff,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Loader2,
  CreditCard,
  MapPin,
  FileText
} from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import SearchableSelect from "../../components/ui/SearchableSelect";

/**
 * Generate secure temporary password
 */
const generatePassword = () => {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#$%&*";
  let pass = "Flz@";
  for (let i = 0; i < 8; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass + "!";
};

const ConvertRequestModal = ({ isOpen, onClose, request, onSuccess }) => {
  useEscapeKey(onClose, isOpen);

  const [formData, setFormData] = useState({
    gymName: "",
    fullName: "",
    email: "",
    phone: "",
    password: "",
    branchName: "Main Branch",
    billingPlanId: "",
    city: "",
    state: "",
    country: "India",
    adminNotes: "",
  });

  const [billingPlans, setBillingPlans] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Provisioning success state
  const [provisionResult, setProvisionResult] = useState(null);
  const [copied, setCopied] = useState(false);

  // Fetch billing plans & initialize form
  useEffect(() => {
    if (isOpen && request) {
      setProvisionResult(null);
      setError("");
      setCopied(false);

      const generatedPass = generatePassword();

      setFormData({
        gymName: request.gym_name || "",
        fullName: request.full_name || `${request.gym_name} Owner`,
        email: request.email || "",
        phone: request.phone || "",
        password: generatedPass,
        branchName: "Main Branch",
        billingPlanId: "",
        city: "",
        state: "",
        country: "India",
        adminNotes: `Approved from web request for ${request.plan_name} plan (${request.billing_cycle || 'yearly'}).`,
      });

      // Load active billing plans and countries
      api.get("/billing-plans?limit=100")
        .then((res) => {
          const plans = res.data?.data?.billingPlans || [];
          setBillingPlans(plans);

          // Try to match requested plan
          if (request.plan_name && plans.length > 0) {
            const match = plans.find(
              (p) => p.name.toLowerCase() === request.plan_name.toLowerCase()
            );
            if (match) {
              setFormData((prev) => ({ ...prev, billingPlanId: match.id }));
            } else if (plans[0]) {
              setFormData((prev) => ({ ...prev, billingPlanId: plans[0].id }));
            }
          }
        })
        .catch((err) => {
          console.error("Failed to load billing plans:", err);
        });

      api.get("/locations/countries")
        .then((res) => {
          setCountries(res.data?.data?.countries || []);
        })
        .catch((err) => {
          console.error("Failed to load countries:", err);
        });
    }
  }, [isOpen, request]);

  useEffect(() => {
    if (!isOpen || !formData.country) {
      setStates([]);
      return;
    }
    api.get("/locations/states", { params: { countryName: formData.country } })
      .then((res) => {
        setStates(res.data?.data?.states || []);
      })
      .catch((err) => {
        console.error("Failed to load states:", err);
        setStates([]);
      });
  }, [isOpen, formData.country]);

  if (!isOpen || !request) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegeneratePassword = () => {
    setFormData((prev) => ({ ...prev, password: generatePassword() }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.gymName.trim()) {
      setError("Gym name is required.");
      return;
    }

    if (!formData.email.trim()) {
      setError("Email is required.");
      return;
    }

    if (!formData.password.trim() || formData.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post(`/access-requests/${request.id}/convert`, formData);
      const data = response.data?.data;
      setProvisionResult(data);
      toast.success(`Gym "${formData.gymName}" and User account created!`);
      if (typeof onSuccess === "function") {
        onSuccess();
      }
    } catch (err) {
      console.error("Conversion failed:", err);
      const msg = err.response?.data?.message || "Failed to create user account and gym. Please verify details.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!provisionResult?.credentials) return;
    const creds = provisionResult.credentials;
    const text = `🎉 Welcome to FlexAura Gym Management Platform!\n\nYour gym account has been successfully provisioned.\n\n📍 Gym Name: ${creds.gymName}\n🏢 Default Branch: ${creds.branchName}\n👤 Role: ${creds.role}\n📧 Login Email: ${creds.email}\n🔑 Temporary Password: ${creds.temporaryPassword}\n🔗 Portal URL: ${window.location.origin}/login\n\nPlease log in and update your password under Profile Settings.`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Login credentials copied to clipboard!");
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className="req-modal-overlay" onClick={onClose}>
      <div
        className="req-modal-container"
        style={{ maxWidth: "680px" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
      >
        {/* Header */}
        <div className="req-modal-header">
          <div className="req-header-brand">
            <div className="req-logo-badge" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
              <ShieldCheck size={26} />
            </div>
            <div>
              <h2 className="req-modal-title">
                {provisionResult ? "Account Provisioned Successfully" : "Provision Gym & User Account"}
              </h2>
              <p className="req-modal-subtitle">
                {provisionResult
                  ? "Share credentials with the gym business owner"
                  : `Associate "${request.gym_name}" with a Super Admin user and ${request.plan_name} plan`}
              </p>
            </div>
          </div>
          <button type="button" className="req-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="req-modal-body">
          {provisionResult ? (
            <div className="req-success-view">
              <div className="req-success-icon-wrap">
                <CheckCircle2 size={54} />
              </div>
              <h3 className="req-success-title">Account Ready for Handover!</h3>
              <p className="req-success-desc">
                The Gym, Primary Branch, and Super-Admin account have been created in the database.
              </p>

              <div className="req-summary-card" style={{ background: '#f8fafc', border: '1px solid #cbd5e1' }}>
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Gym Name:</span>
                  <span className="req-sum-val">{provisionResult.credentials.gymName}</span>
                </div>
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Super-Admin Owner:</span>
                  <span className="req-sum-val">{provisionResult.user.fullName}</span>
                </div>
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Login Email:</span>
                  <span className="req-sum-val highlight">{provisionResult.credentials.email}</span>
                </div>
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Temporary Password:</span>
                  <span className="req-sum-val" style={{ fontFamily: 'monospace', fontSize: '14px', color: '#dc2626' }}>
                    {provisionResult.credentials.temporaryPassword}
                  </span>
                </div>
                <div className="req-summary-row">
                  <span className="req-sum-lbl">Assigned Plan:</span>
                  <span className="req-sum-val highlight">{request.plan_name}</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                <button
                  type="button"
                  className="req-btn-primary req-btn-full"
                  onClick={handleCopyCredentials}
                  style={{ background: copied ? '#16a34a' : undefined }}
                >
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                  <span>{copied ? "Copied Credentials!" : "Copy Handover Credentials"}</span>
                </button>
                <button
                  type="button"
                  className="req-btn-cancel"
                  style={{ width: '130px', justifyContent: 'center' }}
                  onClick={onClose}
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="req-form">
              {error && <div className="req-error-alert">{error}</div>}

              {/* Inbound Request Info Ribbon */}
              <div
                style={{
                  background: '#f1f5f9',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  marginBottom: '18px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '13px',
                }}
              >
                <div>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Requested Plan: </span>
                  <strong style={{ color: '#1d4ed8' }}>{request.plan_name}</strong>
                  <span style={{ color: '#64748b' }}> • Cycle: </span>
                  <strong style={{ textTransform: 'capitalize' }}>{request.billing_cycle || 'Yearly'}</strong>
                  {request.price && <span> • ₹{request.price}/mo</span>}
                </div>
                <span
                  style={{
                    background: '#fef3c7',
                    color: '#92400e',
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  REQUEST #{request.id.slice(0, 8)}
                </span>
              </div>

              <div className="req-form-grid">
                {/* Gym Name */}
                <div className="req-field-group">
                  <label className="req-label">
                    Gym Business Name <span className="req-required">*</span>
                  </label>
                  <div className="req-input-wrapper">
                    <Building2 size={16} className="req-input-icon" />
                    <input
                      type="text"
                      name="gymName"
                      value={formData.gymName}
                      onChange={handleChange}
                      className="req-input"
                      required
                    />
                  </div>
                </div>

                {/* Primary Branch Name */}
                <div className="req-field-group">
                  <label className="req-label">
                    Primary Branch Name <span className="req-required">*</span>
                  </label>
                  <div className="req-input-wrapper">
                    <MapPin size={16} className="req-input-icon" />
                    <input
                      type="text"
                      name="branchName"
                      value={formData.branchName}
                      onChange={handleChange}
                      placeholder="e.g. Main Branch"
                      className="req-input"
                      required
                    />
                  </div>
                </div>

                {/* Requester / Super-Admin Full Name */}
                <div className="req-field-group">
                  <label className="req-label">
                    Super-Admin Owner Full Name <span className="req-required">*</span>
                  </label>
                  <div className="req-input-wrapper">
                    <User size={16} className="req-input-icon" />
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      className="req-input"
                      required
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div className="req-field-group">
                  <label className="req-label">
                    Owner Login Email <span className="req-required">*</span>
                  </label>
                  <div className="req-input-wrapper">
                    <Mail size={16} className="req-input-icon" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className="req-input"
                      required
                    />
                  </div>
                </div>

                {/* Mobile Phone */}
                <div className="req-field-group">
                  <label className="req-label">Mobile Phone Number</label>
                  <div className="req-input-wrapper">
                    <Phone size={16} className="req-input-icon" />
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      className="req-input"
                    />
                  </div>
                </div>

                {/* Billing Plan Selector */}
                <div className="req-field-group">
                  <label className="req-label">Associated Billing Plan</label>
                  <div className="req-input-wrapper">
                    <CreditCard size={16} className="req-input-icon" />
                    <select
                      name="billingPlanId"
                      value={formData.billingPlanId}
                      onChange={handleChange}
                      className="req-input"
                      style={{ paddingLeft: '38px' }}
                    >
                      <option value="">-- Select Billing Plan --</option>
                      {billingPlans.map((bp) => (
                        <option key={bp.id} value={bp.id}>
                          {bp.name} (₹{bp.price_monthly}/mo)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Country */}
                <div className="req-field-group">
                  <label className="req-label">Country</label>
                  <SearchableSelect
                    value={formData.country}
                    onChange={(val) =>
                      setFormData((prev) => ({ ...prev, country: val, state: "" }))
                    }
                    options={countries.map((c) => ({ value: c.name, label: c.name }))}
                    placeholder="Select a Country"
                    searchPlaceholder="Search country..."
                  />
                </div>

                {/* State */}
                <div className="req-field-group">
                  <label className="req-label">State</label>
                  {states.length > 0 ? (
                    <SearchableSelect
                      value={formData.state}
                      onChange={(val) =>
                        setFormData((prev) => ({ ...prev, state: val }))
                      }
                      options={states.map((s) => ({ value: s.name, label: s.name }))}
                      placeholder="Select a State"
                      searchPlaceholder="Search state..."
                    />
                  ) : (
                    <input
                      type="text"
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      placeholder="Enter state / province"
                      className="req-input"
                    />
                  )}
                </div>

                {/* Password with generator */}
                <div className="req-field-group req-field-full">
                  <label className="req-label">
                    Initial Super-Admin Password <span className="req-required">*</span>
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <div className="req-input-wrapper" style={{ flex: 1 }}>
                      <Lock size={16} className="req-input-icon" />
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        className="req-input"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{
                          position: 'absolute',
                          right: '12px',
                          background: 'none',
                          border: 'none',
                          color: '#64748b',
                          cursor: 'pointer',
                        }}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                    <button
                      type="button"
                      className="req-btn-cancel"
                      onClick={handleRegeneratePassword}
                      title="Generate new password"
                      style={{ padding: '0 14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                    >
                      <RefreshCw size={14} />
                      <span>Regenerate</span>
                    </button>
                  </div>
                  <span className="req-hint">
                    This temporary password will be stored securely hashed with bcrypt.
                  </span>
                </div>

                {/* Admin Notes */}
                <div className="req-field-group req-field-full">
                  <label className="req-label">Administrative Notes (Internal)</label>
                  <textarea
                    name="adminNotes"
                    value={formData.adminNotes}
                    onChange={handleChange}
                    rows={2}
                    className="req-textarea"
                  />
                </div>
              </div>

              {/* Actions */}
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
                      <span>Provisioning Account...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      <span>Create Account & Gym</span>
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

export default ConvertRequestModal;
