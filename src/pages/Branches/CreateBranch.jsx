import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { validateEmail } from "../../utils/validation";
import {
  FormPage,
  FormSection,
  Field,
  FieldRow,
  Input,
  Select,
  TextArea,
  SearchableSelect,
} from "../../components/ui";

const CreateBranch = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  const { selectedGym } = useContext(AppContext);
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
  });

  const [gyms, setGyms] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const fetchInitialData = async () => {
      try {
        const [gymsRes, countriesRes] = await Promise.all([
          api.get("/gyms", { params: { limit: 1000 } }),
          api.get("/locations/countries"),
        ]);
        const gymList = gymsRes.data.data.gyms || [];
        setGyms(gymList);
        setCountries(countriesRes.data.data?.countries || []);
        setFormData((prev) => {
          if (prev.gymId) return prev;
          const preferred =
            (selectedGym && selectedGym !== "All Gyms" ? selectedGym : "") ||
            (gymList.length > 0 ? gymList[0].id : "");
          return { ...prev, gymId: preferred };
        });
      } catch (err) {
        console.error("Failed to fetch initial branch form data", err);
      }
    };
    fetchInitialData();
  }, [isOpen, selectedGym]);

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
    if (!isOpen) return;
    if (initialData) {
      setFormData({
        gymId: initialData.gym_id || (selectedGym && selectedGym !== "All Gyms" ? selectedGym : ""),
        name: initialData.name ? `${initialData.name} (Copy)` : "",
        email: initialData.email || "",
        phone: initialData.phone || "",
        country: initialData.country || "India",
        state: initialData.state || "",
        city: initialData.city || "",
        address: initialData.address || "",
        pincode: initialData.pincode || "",
        openingTime: initialData.opening_time || "",
        closingTime: initialData.closing_time || "",
      });
    } else {
      setFormData({
        gymId: selectedGym && selectedGym !== "All Gyms" ? selectedGym : "",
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
      });
    }
    setError("");
  }, [isOpen, initialData, selectedGym]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const finalValue = name === "phone" ? value.replace(/\D/g, "").slice(0, 15) : value;
    setFormData((prev) => ({ ...prev, [name]: finalValue }));
  };

  const handleSubmit = async () => {
    setError("");

    if (!formData.gymId) {
      setError("Please select a gym");
      return;
    }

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
      await api.post("/branches", {
        gymId: formData.gymId,
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        country: formData.country.trim() || "India",
        state: formData.state.trim() || null,
        city: formData.city.trim() || null,
        address: formData.address.trim() || null,
        pincode: formData.pincode.trim() || null,
        openingTime: formData.openingTime || null,
        closingTime: formData.closingTime || null,
      });

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to create branch:", err);
      setError(err.response?.data?.message || "Failed to create branch");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title={initialData ? "Duplicate Branch" : "Add Branch"}
      subtitle="Create a new branch"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save"
      loading={loading}
      error={error}
    >
      <FormSection title="Branch Details">
        <Select
          label="Gym"
          name="gymId"
          required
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
                value={formData.state}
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
              value={formData.state}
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
      </FormSection>
    </FormPage>
  );
};

export default CreateBranch;
