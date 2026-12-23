import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import {
  Building2,
  User,
  Mail,
  Phone,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import {
  Modal,
  FieldRow,
  Input,
  Select,
  TextArea,
  Button,
  Badge,
} from "../../components/ui";
import "./RequestAccessModal.css";

const PLAN_PRESETS = [
  {
    id: "starter",
    name: "STARTER",
    priceMonthly: 899,
    priceYearly: 799,
    yearlySavings: "Save ₹100/mo (₹1,200/yr)",
    spec: "1 Location • Up to 250 Members • Attendance & GST Invoices",
  },
  {
    id: "growth",
    name: "GROWTH",
    priceMonthly: 1799,
    priceYearly: 1599,
    yearlySavings: "Save ₹200/mo (₹2,400/yr)",
    spec: "Up to 3 Branches • 1,000 Members • Fee Freezes & Leads CRM",
  },
  {
    id: "pro",
    name: "PRO",
    priceMonthly: 2499,
    priceYearly: 2199,
    yearlySavings: "Save ₹300/mo (₹3,600/yr)",
    spec: "Up to 10 Branches • Unlimited Members • Staff CRM & BI Reports",
  },
  {
    id: "enterprise",
    name: "ENTERPRISE",
    priceMonthly: 4999,
    priceYearly: 4499,
    yearlySavings: "Save ₹500/mo (₹6,000/yr)",
    spec: "Unlimited Franchises • Centralized HQ • Dedicated SLA",
  },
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
  const [activeInterval, setActiveInterval] = useState(
    isYearly ? "yearly" : "monthly"
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);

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

  const currentPlan =
    PLAN_PRESETS.find((p) => p.id === activePlanId) || PLAN_PRESETS[1];
  const currentPrice =
    activeInterval === "yearly"
      ? currentPlan.priceYearly
      : currentPlan.priceMonthly;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "phone") {
      setFormData((prev) => ({
        ...prev,
        phone: value.replace(/\D/g, "").slice(0, 15),
      }));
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
    if (
      !formData.email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      showValidationError("Please enter a valid email address format.");
      return;
    }
    if (!formData.phone.trim() || formData.phone.length < 10) {
      showValidationError(
        "Please enter a valid 10 to 15 digit mobile phone number."
      );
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
          savingsBadge:
            activeInterval === "yearly" ? currentPlan.yearlySavings : null,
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
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Request Platform Access"
      subtitle="Fill in your gym details to set up your FlexAura business portal"
      size="lg"
      loading={loading}
      footer={
        isSuccess ? (
          <Button variant="primary" fullWidth onClick={onClose}>
            Done &amp; Return to Site
          </Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="request-access-form"
              variant="primary"
              loading={loading}
              icon={<ArrowRight size={16} />}
            >
              {loading ? "Submitting Request..." : "Submit Access Request"}
            </Button>
          </>
        )
      }
    >
      {isSuccess ? (
        <div className="req-success-view">
          <div className="req-success-icon-wrap">
            <CheckCircle2 size={54} className="req-success-icon" />
          </div>
          <h3 className="req-success-title">Access Request Received!</h3>
          <p className="req-success-desc">
            Thank you for choosing <strong>FlexAura</strong>. Our System
            Administrator has received your request for the{" "}
            <strong>{submittedData?.planName}</strong> plan.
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
              <Badge variant="info">
                {submittedData?.planName} (
                {submittedData?.billingCycle?.toUpperCase()} • ₹
                {submittedData?.price}/mo)
              </Badge>
            </div>
          </div>

          <div className="req-next-steps-banner">
            <ShieldCheck size={18} />
            <span>
              Your dedicated portal credentials will be provisioned by our
              system admin and sent directly to{" "}
              <strong>{submittedData?.email}</strong>.
            </span>
          </div>
        </div>
      ) : (
        <form
          id="request-access-form"
          onSubmit={handleSubmit}
          className="req-form"
          noValidate
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          {error && (
            <div className="ui-form-error-banner" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="req-plan-banner">
            <div className="req-plan-banner-top" style={{ gap: 12, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <span className="req-plan-tag">SELECTED PRICING PLAN</span>
                <div
                  className="req-plan-name-row"
                  style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 6 }}
                >
                  <div style={{ minWidth: 165 }}>
                    <Select
                      size="sm"
                      value={activePlanId}
                      onChange={(e) => setActivePlanId(e.target.value)}
                      options={PLAN_PRESETS.map((p) => ({
                        value: p.id,
                        label: `${p.name} Plan`,
                      }))}
                    />
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Button
                      size="sm"
                      variant={activeInterval === "monthly" ? "primary" : "secondary"}
                      onClick={() => setActiveInterval("monthly")}
                    >
                      Monthly
                    </Button>
                    <Button
                      size="sm"
                      variant={activeInterval === "yearly" ? "primary" : "secondary"}
                      onClick={() => setActiveInterval("yearly")}
                    >
                      Yearly (Save)
                    </Button>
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
              <Badge variant="warning">{currentPlan.yearlySavings}</Badge>
            )}
          </div>

          <FieldRow cols={2}>
            <Input
              label="Gym / Fitness Center Name"
              name="gymName"
              required
              leftIcon={<Building2 size={15} />}
              value={formData.gymName}
              onChange={handleChange}
              placeholder="e.g. Iron Peak Fitness Club"
              autoFocus
            />
            <Input
              label="Contact Person Name"
              name="fullName"
              required
              leftIcon={<User size={15} />}
              value={formData.fullName}
              onChange={handleChange}
              placeholder="e.g. Jyothi Prakash"
            />
          </FieldRow>

          <FieldRow cols={2}>
            <Input
              label="Email Address"
              type="email"
              name="email"
              required
              leftIcon={<Mail size={15} />}
              value={formData.email}
              onChange={handleChange}
              placeholder="e.g. owner@ironpeak.com"
              hint="Your login credentials will be delivered here"
            />
            <Input
              label="Mobile Phone Number"
              type="tel"
              name="phone"
              required
              leftIcon={<Phone size={15} />}
              value={formData.phone}
              onChange={handleChange}
              placeholder="e.g. 9876543210"
              maxLength={15}
              hint="10 to 15 digits for SMS check-in & WhatsApp alerts"
            />
          </FieldRow>

          <TextArea
            label="Additional Requirements / Branch Locations (Optional)"
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            placeholder="e.g. 2 branches in Bengaluru, looking to migrate 400 active members from Excel..."
            rows={2}
          />
        </form>
      )}
    </Modal>
  );
};

export default RequestAccessModal;
