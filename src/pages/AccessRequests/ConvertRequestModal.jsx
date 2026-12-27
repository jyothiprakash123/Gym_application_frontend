import { useState, useEffect } from "react";
import api from "../../api/axios";
import toast from "react-hot-toast";
import {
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
  MapPin,
} from "lucide-react";
import {
  Modal,
  Field,
  FieldRow,
  Input,
  Select,
  TextArea,
  SearchableSelect,
  Button,
  Badge,
} from "../../components/ui";

const generatePassword = () => {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789!@#$%&*";
  let pass = "Flz@";
  for (let i = 0; i < 8; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass + "!";
};

const ConvertRequestModal = ({ isOpen, onClose, request, onSuccess }) => {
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
  const [provisionResult, setProvisionResult] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen || !request) return;
    setProvisionResult(null);
    setError("");
    setCopied(false);

    setFormData({
      gymName: request.gym_name || "",
      fullName: request.full_name || `${request.gym_name} Owner`,
      email: request.email || "",
      phone: request.phone || "",
      password: generatePassword(),
      branchName: "Main Branch",
      billingPlanId: "",
      city: "",
      state: "",
      country: "India",
      adminNotes: `Approved from web request for ${request.plan_name} plan (${request.billing_cycle || "yearly"}).`,
    });

    api
      .get("/billing-plans?limit=100")
      .then((res) => {
        const plans = res.data?.data?.billingPlans || [];
        setBillingPlans(plans);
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
      .catch((err) => console.error("Failed to load billing plans:", err));

    api
      .get("/locations/countries")
      .then((res) => setCountries(res.data?.data?.countries || []))
      .catch((err) => console.error("Failed to load countries:", err));
  }, [isOpen, request]);

  useEffect(() => {
    if (!isOpen || !formData.country) {
      setStates([]);
      return;
    }
    api
      .get("/locations/states", { params: { countryName: formData.country } })
      .then((res) => setStates(res.data?.data?.states || []))
      .catch((err) => {
        console.error("Failed to load states:", err);
        setStates([]);
      });
  }, [isOpen, formData.country]);

  if (!request) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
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
      const response = await api.post(
        `/access-requests/${request.id}/convert`,
        formData
      );
      setProvisionResult(response.data?.data);
      toast.success(`Gym "${formData.gymName}" and User account created!`);
      if (typeof onSuccess === "function") onSuccess();
    } catch (err) {
      console.error("Conversion failed:", err);
      setError(
        err.response?.data?.message ||
          "Failed to create user account and gym. Please verify details."
      );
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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      loading={loading}
      title={
        provisionResult
          ? "Account Provisioned Successfully"
          : "Provision Gym & User Account"
      }
      subtitle={
        provisionResult
          ? "Share credentials with the gym business owner"
          : `Associate "${request.gym_name}" with a Super Admin user and ${request.plan_name} plan`
      }
      footer={
        provisionResult ? (
          <>
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
            <Button
              variant={copied ? "primary" : "primary"}
              icon={copied ? <Check size={16} /> : <Copy size={16} />}
              onClick={handleCopyCredentials}
            >
              {copied ? "Copied Credentials!" : "Copy Handover Credentials"}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="convert-request-form"
              variant="primary"
              loading={loading}
              icon={<ShieldCheck size={16} />}
            >
              {loading ? "Provisioning Account..." : "Create Account & Gym"}
            </Button>
          </>
        )
      }
    >
      {provisionResult ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 16, textAlign: "center" }}>
          <div style={{ color: "#16a34a" }}>
            <CheckCircle2 size={50} style={{ margin: "0 auto" }} />
          </div>
          <div>
            <h3 style={{ margin: "0 0 4px", color: "var(--text-primary)" }}>
              Account Ready for Handover!
            </h3>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: 13.5 }}>
              The Gym, Primary Branch, and Super-Admin account have been created in the database.
            </p>
          </div>

          <div
            style={{
              textAlign: "left",
              background: "var(--bg-surface, var(--card-bg))",
              border: "1px solid var(--border-subtle, var(--border))",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 10,
              fontSize: 13.5,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <span style={{ color: "var(--text-secondary)" }}>Gym Name:</span>
              <strong style={{ color: "var(--text-primary)" }}>
                {provisionResult.credentials.gymName}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <span style={{ color: "var(--text-secondary)" }}>Super-Admin Owner:</span>
              <strong style={{ color: "var(--text-primary)" }}>
                {provisionResult.user.fullName}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <span style={{ color: "var(--text-secondary)" }}>Login Email:</span>
              <strong style={{ color: "var(--primary)" }}>
                {provisionResult.credentials.email}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <span style={{ color: "var(--text-secondary)" }}>Temporary Password:</span>
              <code style={{ color: "#dc2626", fontWeight: 600 }}>
                {provisionResult.credentials.temporaryPassword}
              </code>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <span style={{ color: "var(--text-secondary)" }}>Assigned Plan:</span>
              <Badge variant="info">{request.plan_name}</Badge>
            </div>
          </div>
        </div>
      ) : (
        <form
          id="convert-request-form"
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
          noValidate
        >
          {error && (
            <div className="ui-form-error-banner" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div
            style={{
              background: "var(--bg-subtle, rgba(148, 163, 184, 0.12))",
              border: "1px solid var(--border-subtle, var(--border))",
              borderRadius: 10,
              padding: "10px 14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 8,
              fontSize: 13,
              color: "var(--text-secondary)",
            }}
          >
            <div>
              Requested Plan:{" "}
              <strong style={{ color: "var(--text-primary)" }}>
                {request.plan_name}
              </strong>{" "}
              • Cycle:{" "}
              <strong style={{ textTransform: "capitalize", color: "var(--text-primary)" }}>
                {request.billing_cycle || "Yearly"}
              </strong>
              {request.price && <span> • ₹{request.price}/mo</span>}
            </div>
            <Badge variant="warning">REQUEST #{request.id.slice(0, 8)}</Badge>
          </div>

          <FieldRow cols={2}>
            <Input
              label="Gym Business Name"
              name="gymName"
              required
              leftIcon={<Building2 size={15} />}
              value={formData.gymName}
              onChange={handleChange}
            />
            <Input
              label="Primary Branch Name"
              name="branchName"
              required
              leftIcon={<MapPin size={15} />}
              value={formData.branchName}
              onChange={handleChange}
              placeholder="e.g. Main Branch"
            />
          </FieldRow>

          <FieldRow cols={2}>
            <Input
              label="Super-Admin Owner Full Name"
              name="fullName"
              required
              leftIcon={<User size={15} />}
              value={formData.fullName}
              onChange={handleChange}
            />
            <Input
              label="Owner Login Email"
              type="email"
              name="email"
              required
              leftIcon={<Mail size={15} />}
              value={formData.email}
              onChange={handleChange}
            />
          </FieldRow>

          <FieldRow cols={2}>
            <Input
              label="Mobile Phone Number"
              type="tel"
              name="phone"
              leftIcon={<Phone size={15} />}
              value={formData.phone}
              onChange={handleChange}
            />
            <Select
              label="Associated Billing Plan"
              name="billingPlanId"
              value={formData.billingPlanId}
              onChange={handleChange}
              placeholder="-- Select Billing Plan --"
              options={billingPlans.map((bp) => ({
                value: bp.id,
                label: `${bp.name} (₹${bp.price_monthly}/mo)`,
              }))}
            />
          </FieldRow>

          <FieldRow cols={2}>
            <Field label="Country">
              <SearchableSelect
                value={formData.country}
                onChange={(val) =>
                  setFormData((prev) => ({ ...prev, country: val, state: "" }))
                }
                options={countries.map((c) => ({ value: c.name, label: c.name }))}
                placeholder="Select a Country"
                searchPlaceholder="Search country..."
              />
            </Field>
            {states.length > 0 ? (
              <Field label="State">
                <SearchableSelect
                  value={formData.state}
                  onChange={(val) =>
                    setFormData((prev) => ({ ...prev, state: val }))
                  }
                  options={states.map((s) => ({ value: s.name, label: s.name }))}
                  placeholder="Select a State"
                  searchPlaceholder="Search state..."
                />
              </Field>
            ) : (
              <Input
                label="State"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder="Enter state / province"
              />
            )}
          </FieldRow>

          <Field
            label="Initial Super-Admin Password"
            required
            hint="This temporary password will be stored securely hashed with bcrypt."
          >
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div style={{ flex: 1 }}>
                <Input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  leftIcon={<Lock size={15} />}
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>
              <Button
                variant="secondary"
                size="md"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                icon={showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              />
              <Button
                variant="secondary"
                size="md"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, password: generatePassword() }))
                }
                icon={<RefreshCw size={14} />}
              >
                Regenerate
              </Button>
            </div>
          </Field>

          <TextArea
            label="Administrative Notes (Internal)"
            name="adminNotes"
            value={formData.adminNotes}
            onChange={handleChange}
            rows={2}
          />
        </form>
      )}
    </Modal>
  );
};

export default ConvertRequestModal;
