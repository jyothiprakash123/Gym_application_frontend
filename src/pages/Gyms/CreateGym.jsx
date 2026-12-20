import { useState, useEffect } from "react";
import api from "../../api/axios";
import { validateEmail, validatePhone } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import SearchableSelect from "../../components/ui/SearchableSelect";
import GymLogoField from "./GymLogoField";
import "./CreateGym.css";

const CreateGym = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  useEscapeKey(onClose, isOpen);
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
  });

  const [billingPlans, setBillingPlans] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");

  // Reset or prefill form when panel opens
  useEffect(() => {
    if (isOpen) {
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
        setFormData({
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
        });
      }
      setErrors({});
      setServerError("");
      fetchBillingPlans();
      fetchCountries();
    }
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

  const fetchCountries = async () => {
    try {
      const response = await api.get("/locations/countries");
      setCountries(response.data.data?.countries || []);
    } catch (error) {
      console.error("Failed to fetch countries:", error);
    }
  };

  const fetchBillingPlans = async () => {
    try {
      const response = await api.get("/gyms/billing-plans");
      setBillingPlans(response.data.data.billingPlans || []);
    } catch (error) {
      console.error("Failed to fetch billing plans:", error);
    }
  };

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name === "phone") {
      const onlyNumbers = value.replace(/\D/g, '').slice(0, 15);
      setFormData((prev) => ({
        ...prev,
        [name]: onlyNumbers,
      }));
      return;
    }

    if (name === "country") {
      setFormData((prev) => ({
        ...prev,
        country: value,
        state: "",
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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
      setServerError(
        error.response?.data?.message || "Failed to create gym"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div 
        className={`side-panel-container ${isOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>Add Gym</h2>
            <p>Create a new gym</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="create-gym-form" onSubmit={handleSubmit}>
            {serverError && <div className="form-error">{serverError}</div>}

            <div className="form-grid">
              <GymLogoField
                value={formData.logoUrl}
                onChange={(logoUrl) =>
                  setFormData((prev) => ({ ...prev, logoUrl }))
                }
                disabled={loading}
              />

              <div className="form-group full-width">
                <label>Gym Name <span>*</span></label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter gym name"
                  className={errors.name ? 'error' : ''}
                />
                {errors.name && (
                  <div className="field-error-message">
                    <i className="fa-solid fa-circle-exclamation"></i> {errors.name}
                  </div>
                )}
              </div>

              <div className="form-group full-width">
                <label>Phone <span>*</span></label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="9876543210 (10-15 digits)"
                  maxLength="15"
                  className={errors.phone ? 'error' : ''}
                />
                {errors.phone && (
                  <div className="field-error-message">
                    <i className="fa-solid fa-circle-exclamation"></i> {errors.phone}
                  </div>
                )}
              </div>

              <div className="form-group full-width">
                <label>Email <span>*</span></label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="gym@example.com"
                  className={errors.email ? 'error' : ''}
                />
                {errors.email && (
                  <div className="field-error-message">
                    <i className="fa-solid fa-circle-exclamation"></i> {errors.email}
                  </div>
                )}
              </div>

              <div className="form-group full-width">
                <label>Country <span>*</span></label>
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
                {errors.country && (
                  <div className="field-error-message">
                    <i className="fa-solid fa-circle-exclamation"></i> {errors.country}
                  </div>
                )}
              </div>

              <div className="form-group full-width">
                <label>State <span>*</span></label>
                {states.length > 0 ? (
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
                ) : (
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="Enter state / province"
                    className={errors.state ? 'error' : ''}
                  />
                )}
                {errors.state && (
                  <div className="field-error-message">
                    <i className="fa-solid fa-circle-exclamation"></i> {errors.state}
                  </div>
                )}
              </div>

              <div className="form-group full-width">
                <label>City <span>*</span></label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Madurai"
                  className={errors.city ? 'error' : ''}
                />
                {errors.city && (
                  <div className="field-error-message">
                    <i className="fa-solid fa-circle-exclamation"></i> {errors.city}
                  </div>
                )}
              </div>

              <div className="form-group full-width">
                <label>Address</label>
                <textarea
                  name="address"
                  rows={2}
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Street, building, landmark..."
                />
              </div>

              <div className="form-group full-width">
                <label>Pincode / Postal Code</label>
                <input
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="e.g. 636001"
                  maxLength="10"
                />
              </div>

              <div className="form-group full-width">
                <label>Billing Plan <span>*</span></label>
                <select
                  name="billingPlanId"
                  value={formData.billingPlanId}
                  onChange={handleChange}
                  className={errors.billingPlanId ? 'error' : ''}
                >
                  <option value="">Select Plan</option>
                  {billingPlans.map(plan => (
                    <option key={plan.id} value={plan.id}>{plan.name} (₹{plan.price_monthly}/mo)</option>
                  ))}
                </select>
                {errors.billingPlanId && (
                  <div className="field-error-message">
                    <i className="fa-solid fa-circle-exclamation"></i> {errors.billingPlanId}
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="button" className="cancel-button" onClick={() => setFormData({name:"", logoUrl:"", email:"", phone:"", address:"", city:"", state:"", country:"India", pincode:"", billingPlanId:""})} disabled={loading}>
            Reset
          </button>
          <button type="submit" form="create-gym-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateGym;