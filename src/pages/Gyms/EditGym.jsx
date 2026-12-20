import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import useEscapeKey from "../../hooks/useEscapeKey";
import SearchableSelect from "../../components/ui/SearchableSelect";
import GymLogoField from "./GymLogoField";
import { AuthContext } from "../../context/AuthContext";
import "./CreateGym.css"; // Reuse the side panel styles

const EditGym = ({ isOpen, onClose, onSuccess, gymId }) => {
  useEscapeKey(onClose, isOpen);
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
        const response = await api.get(`/gyms/${gymId}`);
        const gym = response.data.data.gym;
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

        const [plansResponse, countriesResponse] = await Promise.all([
          api.get("/gyms/billing-plans"),
          api.get("/locations/countries"),
        ]);
        setBillingPlans(plansResponse.data.data.billingPlans || []);
        setCountries(countriesResponse.data.data?.countries || []);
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

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === "phone") {
      const onlyNumbers = value.replace(/\D/g, '').slice(0, 15);
      setFormData((prev) => ({
        ...prev,
        [name]: onlyNumbers,
      }));
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.name.trim()) {
      setError("Gym name is required");
      return;
    }

    if (!formData.phone || !formData.phone.trim()) {
      setError("Phone number is required");
      return;
    }

    const cleanPhone = formData.phone.trim();
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      setError("Phone number must be between 10 and 15 digits");
      return;
    }

    if (!formData.email || !formData.email.trim()) {
      setError("Email is required");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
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
    } catch (error) {
      console.error("Failed to update gym:", error);
      setError(
        error.response?.data?.message || "Failed to update gym"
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
            <h2>Edit Gym</h2>
            <p>Update gym details</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {fetching ? (
            <div className="fetching-msg">Loading gym details...</div>
          ) : (
            <form id="edit-gym-form" onSubmit={handleSubmit}>
              {error && <div className="form-error">{error}</div>}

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
                  />
                </div>

                <div className="form-group full-width">
                  <label>Email <span>*</span></label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="gym@example.com"
                  />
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
                  />
                </div>

                <div className="form-group full-width">
                  <label>Country</label>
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

                <div className="form-group full-width">
                  <label>State</label>
                  {states.length > 0 ? (
                    <SearchableSelect
                      value={formData.state || ""}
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
                      value={formData.state || ""}
                      onChange={handleChange}
                      placeholder="Enter state / province"
                    />
                  )}
                </div>

                <div className="form-group full-width">
                  <label>City</label>
                  <input
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="Madurai"
                  />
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
                  <label>Billing Plan</label>
                  <select
                    name="billingPlanId"
                    value={formData.billingPlanId}
                    onChange={handleChange}
                  >
                    <option value="">Select Plan</option>
                    {billingPlans.map(plan => (
                      <option key={plan.id} value={plan.id}>{plan.name} (₹{plan.price_monthly}/mo)</option>
                    ))}
                  </select>
                </div>

                <div className="form-group checkbox-group full-width">
                  <label>
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleChange}
                    />
                    Is Active
                  </label>
                </div>

                {isSystemAdmin && (
                  <>
                    <div className="form-group checkbox-group full-width">
                      <label style={{ color: formData.isSuspended ? "#dc2626" : undefined }}>
                        <input
                          type="checkbox"
                          name="isSuspended"
                          checked={formData.isSuspended}
                          onChange={handleChange}
                        />
                        Suspend Gym Access (Blocks all users & members)
                      </label>
                    </div>

                    {formData.isSuspended && (
                      <div className="form-group full-width">
                        <label>Suspension Reason (Optional)</label>
                        <input
                          type="text"
                          name="suspendedReason"
                          value={formData.suspendedReason}
                          onChange={handleChange}
                          placeholder="e.g., Unpaid subscription invoice"
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </form>
          )}
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="edit-gym-form" className="submit-button" disabled={loading || fetching}>
            {loading ? "Updating..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditGym;
