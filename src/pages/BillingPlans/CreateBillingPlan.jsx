import { useState, useEffect } from "react";
import api from "../../api/axios";
import useEscapeKey from "../../hooks/useEscapeKey";

const CreateBillingPlan = ({ isOpen, onClose, onSuccess }) => {
  useEscapeKey(onClose, isOpen);
  const [formData, setFormData] = useState({
    name: "",
    price_monthly: "",
    price_yearly: "",
    max_gyms: "1",
    max_branches: "-1",
    max_members: "-1",
    is_active: true,
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: "", price_monthly: "", price_yearly: "", max_gyms: "1", max_branches: "-1", max_members: "-1", is_active: true
      });
      setErrors({});
      setServerError("");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});
    setServerError("");
    
    if (!formData.name.trim()) return setErrors({ name: "Name is required" });
    if (!formData.price_monthly) return setErrors({ price_monthly: "Monthly price required" });

    try {
      setLoading(true);
      await api.post("/billing-plans", {
        name: formData.name.trim(),
        price_monthly: parseFloat(formData.price_monthly),
        price_yearly: formData.price_yearly ? parseFloat(formData.price_yearly) : null,
        max_gyms: parseInt(formData.max_gyms, 10),
        max_branches: parseInt(formData.max_branches),
        max_members: parseInt(formData.max_members),
        is_active: formData.is_active
      });
      onSuccess();
      onClose();
    } catch (error) {
      setServerError(error.response?.data?.message || "Failed to create");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div className={`side-panel-container ${isOpen ? 'open' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="side-panel-header">
          <div><h2>Add Billing Plan</h2><p>Create a new subscription tier</p></div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>
        <div className="side-panel-content">
          <form id="create-plan-form" onSubmit={handleSubmit}>
            {serverError && <div className="form-error">{serverError}</div>}
            <div className="form-grid">
              <div className="form-group full-width">
                <label>Plan Name <span>*</span></label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} className={errors.name ? 'error' : ''} />
              </div>
              <div className="form-group full-width">
                <label>Monthly Price (₹) <span>*</span></label>
                <input type="number" name="price_monthly" value={formData.price_monthly} onChange={handleChange} className={errors.price_monthly ? 'error' : ''} />
              </div>
              <div className="form-group full-width">
                <label>Yearly Price (₹)</label>
                <input type="number" name="price_yearly" value={formData.price_yearly} onChange={handleChange} />
              </div>
              <div className="form-group full-width">
                <label>Max Gyms (-1 for unlimited)</label>
                <input type="number" name="max_gyms" value={formData.max_gyms} onChange={handleChange} />
              </div>
              <div className="form-group full-width">
                <label>Max Branches (-1 for unlimited)</label>
                <input type="number" name="max_branches" value={formData.max_branches} onChange={handleChange} />
              </div>
              <div className="form-group full-width">
                <label>Max Members (-1 for unlimited)</label>
                <input type="number" name="max_members" value={formData.max_members} onChange={handleChange} />
              </div>
              <div className="form-group checkbox-group full-width">
                <label><input type="checkbox" name="is_active" checked={formData.is_active} onChange={handleChange} /> Is Active</label>
              </div>
            </div>
          </form>
        </div>
        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>Close</button>
          <button type="submit" form="create-plan-form" className="submit-button" disabled={loading}>{loading ? "Saving..." : "Save"}</button>
        </div>
      </div>
    </div>
  );
};
export default CreateBillingPlan;
