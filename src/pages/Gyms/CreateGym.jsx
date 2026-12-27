import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { validateEmail, validatePhone } from "../../utils/validation";
import {
  FormPage,
  Field,
  Input,
  TextArea,
  Select,
  SearchableSelect,
  Checkbox,
  Button,
} from "../../components/ui";
import GymLogoField from "./GymLogoField";
import "./CreateGym.css";

const EMPTY_FORM = {
  name: "",
  logoUrl: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  billingPlanId: "",
  billingCycle: "monthly",
  createUser: false,
  useGymContactForUser: true,
};

const CreateGym = ({
  isOpen,
  onClose,
  onSuccess,
  onNextCreateUser = null,
  initialData = null,
}) => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [billingPlans, setBillingPlans] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setFormData({
        ...EMPTY_FORM,
        name: initialData.name ? `${initialData.name} (Copy)` : "",
        logoUrl: initialData.logo_url || "",
        email: initialData.email || "",
        phone: initialData.phone || "",
        address: initialData.address || "",
        city: initialData.city || "",
        state: initialData.state || "",
        country: initialData.country || "India",
        pincode: initialData.pincode || "",
        billingPlanId: initialData.billing_plan_id || "",
        billingCycle: initialData.billing_cycle || "monthly",
      });
    } else {
      setFormData(EMPTY_FORM);
    }
    setErrors({});
    setServerError("");

    const fetchOptions = async () => {
      try {
        const [plansRes, countriesRes] = await Promise.all([
          api.get("/gyms/billing-plans"),
          api.get("/locations/countries"),
        ]);
        setBillingPlans(plansRes.data.data?.billingPlans || []);
        setCountries(countriesRes.data.data?.countries || []);
      } catch (error) {
        console.error("Failed to fetch gym form options:", error);
      }
    };
    fetchOptions();
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen || !formData.country) {
      setStates([]);
      return;
    }
    const fetchStates = async () => {
      try {
        const res = await api.get("/locations/states", {
          params: { countryName: formData.country },
        });
        setStates(res.data.data?.states || []);
      } catch (err) {
        console.error("Failed to fetch states:", err);
        setStates([]);
      }
    };
    fetchStates();
  }, [isOpen, formData.country]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (type === "checkbox") {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    if (name === "phone") {
      const onlyNumbers = value.replace(/\D/g, "").slice(0, 15);
      setFormData((prev) => ({ ...prev, phone: onlyNumbers }));
      return;
    }

    if (name === "country") {
      setFormData((prev) => ({ ...prev, country: value, state: "" }));
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    setErrors({});
    setServerError("");

    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Gym name is required";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!validatePhone(formData.phone)) {
      newErrors.phone = "Phone number must be between 10 and 15 digits";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!validateEmail(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!formData.country.trim()) {
      newErrors.country = "Country is required";
    }

    if (!formData.state.trim()) {
      newErrors.state = "State is required";
    }

    if (!formData.city.trim()) {
      newErrors.city = "City is required";
    }

    if (!formData.billingPlanId) {
      newErrors.billingPlanId = "Billing Plan is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/gyms", {
        name: formData.name.trim(),
        logoUrl: formData.logoUrl || null,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        address: formData.address.trim() || null,
        city: formData.city.trim() || null,
        state: formData.state.trim() || null,
        country: formData.country.trim() || null,
        pincode: formData.pincode.trim() || null,
        billingPlanId: formData.billingPlanId,
        billingCycle: formData.billingCycle,
      });

      const createdGym = response.data?.data?.gym;
      const defaultBranch = response.data?.data?.defaultBranch;

      toast.success("Gym created successfully!");
      onSuccess();
      onClose();

      if (formData.createUser && typeof onNextCreateUser === "function") {
        onNextCreateUser({
          gym: createdGym,
          defaultBranch,
          gym_id: createdGym?.id || "",
          branch_id: defaultBranch?.id || "",
          email: formData.useGymContactForUser ? formData.email.trim() : "",
          phone: formData.useGymContactForUser ? formData.phone.trim() : "",
        });
      }
    } catch (error) {
      console.error("Failed to create gym:", error);
      setServerError(error.response?.data?.message || "Failed to create gym");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      className="create-gym-drawer"
      title="Add Gym"
      subtitle="Create a new gym"
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={
        loading ? "Saving..." : formData.createUser ? "Next" : "Save"
      }
      cancelLabel="Close"
      loading={loading}
      error={serverError}
      footerExtra={
        <Button
          variant="ghost"
          size="sm"
          disabled={loading}
          onClick={() => {
            setFormData(EMPTY_FORM);
            setErrors({});
            setServerError("");
          }}
        >
          Reset
        </Button>
      }
    >
      <div className="create-gym-form-grid">
        <GymLogoField
          value={formData.logoUrl}
          onChange={(logoUrl) => setFormData((prev) => ({ ...prev, logoUrl }))}
          disabled={loading}
        />

        <Input
          label="Gym Name"
          name="name"
          required
          value={formData.name}
          onChange={handleChange}
          placeholder="Enter gym name"
          error={errors.name}
        />

        <Input
          label="Phone"
          type="tel"
          name="phone"
          required
          value={formData.phone}
          onChange={handleChange}
          placeholder="9876543210 (10-15 digits)"
          maxLength={15}
          error={errors.phone}
        />

        <Input
          label="Email"
          type="email"
          name="email"
          required
          value={formData.email}
          onChange={handleChange}
          placeholder="gym@example.com"
          error={errors.email}
        />

        <Field label="Country" required error={errors.country}>
          <SearchableSelect
            value={formData.country}
            onChange={(val) =>
              setFormData((prev) => ({ ...prev, country: val, state: "" }))
            }
            options={countries.map((c) => ({ value: c.name, label: c.name }))}
            placeholder="Select a Country"
            searchPlaceholder="Search country..."
            hasError={Boolean(errors.country)}
          />
        </Field>

        {states.length > 0 ? (
          <Field label="State" required error={errors.state}>
            <SearchableSelect
              value={formData.state}
              onChange={(val) =>
                setFormData((prev) => ({ ...prev, state: val }))
              }
              options={states.map((s) => ({ value: s.name, label: s.name }))}
              placeholder="Select a State"
              searchPlaceholder="Search state..."
              hasError={Boolean(errors.state)}
            />
          </Field>
        ) : (
          <Input
            label="State"
            name="state"
            required
            value={formData.state}
            onChange={handleChange}
            placeholder="Enter state / province"
            error={errors.state}
          />
        )}

        <Input
          label="City"
          name="city"
          required
          value={formData.city}
          onChange={handleChange}
          placeholder="Madurai"
          error={errors.city}
        />

        <Input
          label="Pincode / Postal Code"
          name="pincode"
          value={formData.pincode}
          onChange={handleChange}
          placeholder="e.g. 636001"
          maxLength={10}
        />

        <TextArea
          label="Address"
          name="address"
          rows={2}
          value={formData.address}
          onChange={handleChange}
          placeholder="Street, building, landmark..."
        />

        <Select
          label="Billing Cycle"
          name="billingCycle"
          required
          value={formData.billingCycle}
          onChange={handleChange}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "yearly", label: "Yearly (Annual Billing)" },
          ]}
        />

        <Select
          label="Billing Plan"
          name="billingPlanId"
          required
          value={formData.billingPlanId}
          onChange={handleChange}
          placeholder="Select Plan"
          options={billingPlans.map((plan) => {
            const monthly = Number(plan.price_monthly || 0);
            const yearly = Number(plan.price_yearly || 0);
            if (formData.billingCycle === "yearly" && yearly > 0) {
              const effectiveMonthly = Math.round(yearly / 12);
              return {
                value: plan.id,
                label: `${plan.name} (₹${effectiveMonthly.toLocaleString("en-IN")}/mo · ₹${yearly.toLocaleString("en-IN")}/yr)`,
              };
            }
            return {
              value: plan.id,
              label: `${plan.name} (₹${monthly.toLocaleString("en-IN")}/mo)`,
            };
          })}
          error={errors.billingPlanId}
        />

        <Checkbox
          name="createUser"
          label="Create associated user account"
          description="Save this gym and immediately open the user creation form"
          checked={Boolean(formData.createUser)}
          onChange={handleChange}
          disabled={loading}
        />

        {formData.createUser && (
          <Checkbox
            name="useGymContactForUser"
            label="Use gym owner's email address and mobile number"
            description="Automatically fill the user form with the gym's email and mobile number"
            checked={Boolean(formData.useGymContactForUser)}
            onChange={handleChange}
            disabled={loading}
          />
        )}
      </div>
    </FormPage>
  );
};

export default CreateGym;
