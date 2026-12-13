import { useState, useEffect } from "react";
import api from "../../api/axios";
import useEscapeKey from "../../hooks/useEscapeKey";

const EditBillingPlan = ({ isOpen, onClose, onSuccess, planId }) => {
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
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && planId) {
      setFetching(true);
      api.get(`/billing-plans/${planId}`).then(res => {
        const plan = res.data.data.billingPlan;
        setFormData({
          name: plan.name,
          price_monthly: plan.price_monthly,
          price_yearly: plan.price_yearly || "",
          max_gyms: plan.max_gyms ?? 1,
          max_branches: plan.max_branches,
          max_members: plan.max_members,
          is_active: plan.is_active
        });
      }).catch(err => setError(err.response?.data?.message || "Failed to load")).finally(() => setFetching(false));
    }
  }, [isOpen, planId]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return setError("Name is required");

    try {
      setLoading(true);
      await api.put(`/billing-plans/${planId}`, {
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
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div className={`side-panel-container ${isOpen ? 'open' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="side-panel-header">
          <div><h2>Edit Billing Plan</h2><p>Update subscription tier</p></div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>
        <div className="side-panel-content">
          {fetching ? <div>Loading...</div> : (
          <form id="edit-plan-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}
            <div className="form-grid">
              <div className="form-group full-width">
                <label>Plan Name <span>*</span></label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} />
              </div>
              <div className="form-group full-width">
                <label>Monthly Price (₹) <span>*</span></label>
                <input type="number" name="price_monthly" value={formData.price_monthly} onChange={handleChange} />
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
          </form>)}
        </div>
        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>Close</button>
          <button type="submit" form="edit-plan-form" className="submit-button" disabled={loading}>{loading ? "Updating..." : "Save"}</button>
        </div>
      </div>
    </div>
  );
};
export default EditBillingPlan;
