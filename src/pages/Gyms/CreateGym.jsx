import { useState, useEffect } from "react";
import api from "../../api/axios";
import { validateEmail, validatePhone } from "../../utils/validation";
import {
  FormPage,
  FormSection,
  Field,
  FieldRow,
  Input,
  TextArea,
  Select,
  SearchableSelect,
  Button,
} from "../../components/ui";
import GymLogoField from "./GymLogoField";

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
};

const CreateGym = ({ isOpen, onClose, onSuccess, initialData = null }) => {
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
    const { name, value } = e.target;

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

      await api.post("/gyms", {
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
      });

      onSuccess();
      onClose();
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
      title="Add Gym"
      subtitle="Create a new gym"
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={loading ? "Saving..." : "Save"}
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
      <FormSection title="Gym Identity">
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

        <FieldRow cols={2}>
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
        </FieldRow>
      </FormSection>

      <FormSection title="Location">
        <FieldRow cols={2}>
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
        </FieldRow>

        <FieldRow cols={2}>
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
        </FieldRow>

        <TextArea
          label="Address"
          name="address"
          rows={2}
          value={formData.address}
          onChange={handleChange}
          placeholder="Street, building, landmark..."
        />
      </FormSection>

      <FormSection title="Subscription">
        <Select
          label="Billing Plan"
          name="billingPlanId"
          required
          value={formData.billingPlanId}
          onChange={handleChange}
          placeholder="Select Plan"
          options={billingPlans.map((plan) => ({
            value: plan.id,
            label: `${plan.name} (₹${plan.price_monthly}/mo)`,
          }))}
          error={errors.billingPlanId}
        />
      </FormSection>
    </FormPage>
  );
};

export default CreateGym;
