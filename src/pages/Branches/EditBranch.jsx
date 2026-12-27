import { useState, useEffect } from "react";
import api from "../../api/axios";
import { validateEmail } from "../../utils/validation";
import {
  FormPage,
  FormSection,
  Field,
  FieldRow,
  Input,
  Select,
  TextArea,
  Checkbox,
  SearchableSelect,
} from "../../components/ui";

const EditBranch = ({ isOpen, onClose, onSuccess, branchId }) => {
  const [formData, setFormData] = useState({
    gymId: "",
    name: "",
    email: "",
    phone: "",
    country: "India",
    state: "",
    city: "",
    address: "",
    pincode: "",
    openingTime: "",
    closingTime: "",
    isActive: true,
  });

  const [gyms, setGyms] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const fetchInitialData = async () => {
      try {
        const [gymsRes, countriesRes] = await Promise.all([
          api.get("/gyms", { params: { limit: 1000 } }),
          api.get("/locations/countries"),
        ]);
        setGyms(gymsRes.data.data.gyms || []);
        setCountries(countriesRes.data.data?.countries || []);
      } catch (err) {
        console.error("Failed to fetch initial branch form data", err);
      }
    };
    fetchInitialData();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !formData.country) {
      setStates([]);
      return;
    }
    api
      .get("/locations/states", { params: { countryName: formData.country } })
      .then((res) => setStates(res.data.data?.states || []))
      .catch((err) => {
        console.error("Failed to fetch states:", err);
        setStates([]);
      });
  }, [isOpen, formData.country]);

  useEffect(() => {
    if (!isOpen || !branchId) return;
    const fetchBranch = async () => {
      try {
        setFetching(true);
        setError("");
        const response = await api.get(`/branches/${branchId}`);
        const branch = response.data.data.branch;
        setFormData({
          gymId: branch.gym_id || "",
          name: branch.name || "",
          email: branch.email || "",
          phone: branch.phone || "",
          country: branch.country || "India",
          state: branch.state || "",
          city: branch.city || "",
          address: branch.address || "",
          pincode: branch.pincode || "",
          openingTime: branch.opening_time || "",
          closingTime: branch.closing_time || "",
          isActive: Boolean(branch.is_active),
        });
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load branch details");
      } finally {
        setFetching(false);
      }
    };
    fetchBranch();
  }, [isOpen, branchId]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let finalValue = type === "checkbox" ? checked : value;
    if (name === "phone") {
      finalValue = String(value).replace(/\D/g, "").slice(0, 15);
    }
    setFormData((prev) => ({ ...prev, [name]: finalValue }));
  };

  const handleSubmit = async () => {
    setError("");

    if (!formData.name.trim()) {
      setError("Branch name is required");
      return;
    }

    if (formData.phone && formData.phone.trim()) {
      const cleanPhone = formData.phone.trim();
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        setError("Phone number must be between 10 and 15 digits");
        return;
      }
    }

    if (formData.email && formData.email.trim() && !validateEmail(formData.email.trim())) {
      setError("Please enter a valid email address");
      return;
    }

    try {
      setLoading(true);
      await api.put(`/branches/${branchId}`, {
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        country: formData.country.trim() || "India",
        state: formData.state.trim(),
        city: formData.city.trim(),
        address: formData.address.trim(),
        pincode: formData.pincode.trim(),
        openingTime: formData.openingTime || null,
        closingTime: formData.closingTime || null,
        isActive: formData.isActive,
      });

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to update branch:", err);
      setError(err.response?.data?.message || "Failed to update branch");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Edit Branch"
      subtitle="Update branch details"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save"
      loading={loading || fetching}
      error={error}
    >
      {fetching ? (
        <div style={{ padding: "24px", textAlign: "center", color: "var(--text-secondary)" }}>
          Loading branch details...
        </div>
      ) : (
        <FormSection title="Branch Details">
          <Select
            label="Gym"
            name="gymId"
            disabled
            hint="Branch cannot be reassigned to a different gym"
            placeholder="Select a Gym"
            value={formData.gymId}
            options={gyms.map((g) => ({ value: g.id, label: g.name }))}
            onChange={handleChange}
          />

          <Input
            label="Branch Name"
            name="name"
            required
            placeholder="Enter branch name"
            value={formData.name}
            onChange={handleChange}
          />

          <FieldRow>
            <Input
              label="Email"
              name="email"
              type="email"
              placeholder="branch@example.com"
              value={formData.email}
              onChange={handleChange}
            />
            <Input
              label="Phone"
              name="phone"
              type="tel"
              maxLength={15}
              placeholder="9876543210"
              value={formData.phone}
              onChange={handleChange}
            />
          </FieldRow>

          <FieldRow>
            <Field label="Country">
              <SearchableSelect
                value={formData.country}
                onChange={(val) => setFormData((prev) => ({ ...prev, country: val, state: "" }))}
                options={countries.map((c) => ({ value: c.name, label: c.name }))}
                placeholder="Select a Country"
                searchPlaceholder="Search country..."
              />
            </Field>
            {states.length > 0 ? (
              <Field label="State">
                <SearchableSelect
                  value={formData.state || ""}
                  onChange={(val) => setFormData((prev) => ({ ...prev, state: val }))}
                  options={states.map((s) => ({ value: s.name, label: s.name }))}
                  placeholder="Select a State"
                  searchPlaceholder="Search state..."
                />
              </Field>
            ) : (
              <Input
                label="State"
                name="state"
                placeholder="Enter state / province"
                value={formData.state || ""}
                onChange={handleChange}
              />
            )}
          </FieldRow>

          <FieldRow>
            <Input
              label="City"
              name="city"
              placeholder="Madurai"
              value={formData.city}
              onChange={handleChange}
            />
            <Input
              label="Pincode / Postal Code"
              name="pincode"
              maxLength={10}
              placeholder="e.g. 625001"
              value={formData.pincode}
              onChange={handleChange}
            />
          </FieldRow>

          <TextArea
            label="Address"
            name="address"
            rows={2}
            placeholder="Street, building, landmark..."
            value={formData.address}
            onChange={handleChange}
          />

          <FieldRow>
            <Input
              label="Opening Time"
              name="openingTime"
              type="time"
              value={formData.openingTime}
              onChange={handleChange}
            />
            <Input
              label="Closing Time"
              name="closingTime"
              type="time"
              value={formData.closingTime}
              onChange={handleChange}
            />
          </FieldRow>

          <Checkbox
            name="isActive"
            label="Is Active"
            checked={Boolean(formData.isActive)}
            onChange={handleChange}
          />
        </FormSection>
      )}
    </FormPage>
  );
};

export default EditBranch;
