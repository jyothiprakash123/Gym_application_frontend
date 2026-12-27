import { useState, useEffect, useContext } from "react";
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
  Checkbox,
  Skeleton,
} from "../../components/ui";
import GymLogoField from "./GymLogoField";
import { AuthContext } from "../../context/AuthContext";

const EditGym = ({ isOpen, onClose, onSuccess, gymId }) => {
  const { user } = useContext(AuthContext);
  const isSystemAdmin =
    (user?.role?.name || user?.role_name || "").toLowerCase() === "system-admin";

  const [formData, setFormData] = useState({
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
    isActive: true,
    isSuspended: false,
    suspendedReason: "",
  });

  const [billingPlans, setBillingPlans] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchGym = async () => {
      if (!gymId) return;
      try {
        setFetching(true);
        setError("");
        const [gymRes, plansRes, countriesRes] = await Promise.all([
          api.get(`/gyms/${gymId}`),
          api.get("/gyms/billing-plans"),
          api.get("/locations/countries"),
        ]);
        const gym = gymRes.data.data.gym;
        setFormData({
          name: gym.name || "",
          logoUrl: gym.logo_url || "",
          email: gym.email || "",
          phone: gym.phone || "",
          address: gym.address || "",
          city: gym.city || "",
          state: gym.state || "",
          country: gym.country || "India",
          pincode: gym.pincode || "",
          billingPlanId: gym.billing_plan_id || "",
          isActive: gym.is_active,
          isSuspended: Boolean(gym.is_suspended),
          suspendedReason: gym.suspended_reason || "",
        });
        setBillingPlans(plansRes.data.data?.billingPlans || []);
        setCountries(countriesRes.data.data?.countries || []);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load gym details");
      } finally {
        setFetching(false);
      }
    };

    if (isOpen && gymId) {
      fetchGym();
    }
  }, [isOpen, gymId]);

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

    if (name === "phone") {
      const onlyNumbers = value.replace(/\D/g, "").slice(0, 15);
      setFormData((prev) => ({ ...prev, phone: onlyNumbers }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async () => {
    setError("");

    if (!formData.name.trim()) {
      setError("Gym name is required");
      return;
    }

    if (!formData.phone || !formData.phone.trim()) {
      setError("Phone number is required");
      return;
    }

    if (!validatePhone(formData.phone.trim())) {
      setError("Phone number must be between 10 and 15 digits");
      return;
    }

    if (!formData.email || !formData.email.trim()) {
      setError("Email is required");
      return;
    }

    if (!validateEmail(formData.email.trim())) {
      setError("Please enter a valid email address");
      return;
    }

    try {
      setLoading(true);

      await api.put(`/gyms/${gymId}`, {
        name: formData.name.trim(),
        logoUrl: formData.logoUrl,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        address: formData.address.trim(),
        city: formData.city.trim() || null,
        state: formData.state.trim() || null,
        country: formData.country.trim() || null,
        pincode: formData.pincode.trim(),
        billingPlanId: formData.billingPlanId || null,
        isActive: formData.isActive,
        ...(isSystemAdmin
          ? {
              isSuspended: Boolean(formData.isSuspended),
              suspendedReason: formData.isSuspended
                ? formData.suspendedReason?.trim() || null
                : null,
            }
          : {}),
      });

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to update gym:", err);
      setError(err.response?.data?.message || "Failed to update gym");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Edit Gym"
      subtitle="Update gym details"
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={loading ? "Updating..." : "Save"}
      cancelLabel="Close"
      loading={loading}
      submitDisabled={fetching}
      error={error}
    >
      {fetching ? (
        <FormSection>
          <Skeleton style={{ height: 64, width: "100%" }} />
          <Skeleton style={{ height: 40, width: "100%" }} />
          <Skeleton style={{ height: 40, width: "100%" }} />
          <Skeleton style={{ height: 40, width: "100%" }} />
        </FormSection>
      ) : (
        <>
          <FormSection title="Gym Identity">
            <GymLogoField
              value={formData.logoUrl}
              onChange={(logoUrl) =>
                setFormData((prev) => ({ ...prev, logoUrl }))
              }
              disabled={loading}
            />

            <Input
              label="Gym Name"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter gym name"
            />

            <FieldRow cols={2}>
              <Input
                label="Email"
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="gym@example.com"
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
              />
            </FieldRow>
          </FormSection>

          <FormSection title="Location">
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
                    value={formData.state || ""}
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
                  value={formData.state || ""}
                  onChange={handleChange}
                  placeholder="Enter state / province"
                />
              )}
            </FieldRow>

            <FieldRow cols={2}>
              <Input
                label="City"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="Madurai"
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

          <FormSection title="Subscription & Access">
            <Select
              label="Billing Plan"
              name="billingPlanId"
              value={formData.billingPlanId}
              onChange={handleChange}
              placeholder="Select Plan"
              options={billingPlans.map((plan) => ({
                value: plan.id,
                label: `${plan.name} (₹${plan.price_monthly}/mo)`,
              }))}
            />

            <Checkbox
              label="Is Active"
              name="isActive"
              checked={Boolean(formData.isActive)}
              onChange={handleChange}
            />

            {isSystemAdmin && (
              <>
                <Checkbox
                  label="Suspend Gym Access (Blocks all users & members)"
                  name="isSuspended"
                  checked={Boolean(formData.isSuspended)}
                  onChange={handleChange}
                  description={
                    formData.isSuspended
                      ? "All users and member logins for this gym are currently blocked."
                      : undefined
                  }
                />

                {formData.isSuspended && (
                  <Input
                    label="Suspension Reason (Optional)"
                    name="suspendedReason"
                    value={formData.suspendedReason}
                    onChange={handleChange}
                    placeholder="e.g., Unpaid subscription invoice"
                  />
                )}
              </>
            )}
          </FormSection>
        </>
      )}
    </FormPage>
  );
};

export default EditGym;
