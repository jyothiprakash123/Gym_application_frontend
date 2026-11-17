import { useState, useEffect } from "react";
import api from "../../api/axios";
import useEscapeKey from "../../hooks/useEscapeKey";
import "./CreateGym.css"; // Reuse the side panel styles

const EditGym = ({ isOpen, onClose, onSuccess, gymId }) => {
  useEscapeKey(onClose, isOpen);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    country: "India",
    billingPlanId: "",
    isActive: true,
  });

  const [billingPlans, setBillingPlans] = useState([]);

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
          email: gym.email || "",
          phone: gym.phone || "",
          city: gym.city || "",
          state: gym.state || "",
          country: gym.country || "India",
          billingPlanId: gym.billing_plan_id || "",
          isActive: gym.is_active,
        });

        const plansResponse = await api.get("/gyms/billing-plans");
        setBillingPlans(plansResponse.data.data.billingPlans || []);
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

    if (formData.phone && formData.phone.trim()) {
      const cleanPhone = formData.phone.trim();
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        setError("Phone number must be between 10 and 15 digits");
        return;
      }
    }

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        setError("Please enter a valid email address");
        return;
      }
    }

    try {
      setLoading(true);

      await api.put(`/gyms/${gymId}`, {
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        city: formData.city.trim() || null,
        state: formData.state.trim() || null,
        country: formData.country.trim() || null,
        billingPlanId: formData.billingPlanId || null,
        isActive: formData.isActive,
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
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="gym@example.com"
                  />
                </div>

                <div className="form-group full-width">
                  <label>Phone</label>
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
                  <label>State</label>
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="Tamil Nadu"
                  />
                </div>

                <div className="form-group full-width">
                  <label>Country</label>
                  <input
                    type="text"
                    name="country"
                    value={formData.country}
                    onChange={handleChange}
                    placeholder="India"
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
