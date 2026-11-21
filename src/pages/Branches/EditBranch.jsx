import { useState, useEffect } from "react";
import api from "../../api/axios";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const EditBranch = ({ isOpen, onClose, onSuccess, branchId }) => {
  useEscapeKey(onClose, isOpen);
  const [formData, setFormData] = useState({
    gymId: "",
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    openingTime: "",
    closingTime: "",
    isActive: true,
  });

  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  // Fetch gyms for the dropdown
  useEffect(() => {
    if (isOpen) {
      const fetchGyms = async () => {
        try {
          const res = await api.get("/gyms", { params: { limit: 1000 } });
          setGyms(res.data.data.gyms || []);
        } catch (err) {
          console.error("Failed to fetch gyms", err);
        }
      };
      fetchGyms();
    }
  }, [isOpen]);

  useEffect(() => {
    const fetchBranch = async () => {
      if (!branchId) return;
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
          address: branch.address || "",
          city: branch.city || "",
          openingTime: branch.opening_time || "",
          closingTime: branch.closing_time || "",
          isActive: branch.is_active,
        });
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load branch details");
      } finally {
        setFetching(false);
      }
    };

    if (isOpen && branchId) {
      fetchBranch();
    }
  }, [isOpen, branchId]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let finalValue = type === "checkbox" ? checked : value;
    if (name === "phone") {
      finalValue = String(value).replace(/\D/g, "").slice(0, 15);
    }
    setFormData((prev) => ({
      ...prev,
      [name]: finalValue,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        setError("Please enter a valid email address");
        return;
      }
    }

    try {
      setLoading(true);

      await api.put(`/branches/${branchId}`, {
        gymId: formData.gymId,
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        address: formData.address.trim() || null,
        city: formData.city.trim() || null,
        openingTime: formData.openingTime || null,
        closingTime: formData.closingTime || null,
        isActive: formData.isActive,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to update branch:", error);
      setError(
        error.response?.data?.message || "Failed to update branch"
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
            <h2>Edit Branch</h2>
            <p>Update branch details</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {fetching ? (
            <div className="fetching-msg">Loading branch details...</div>
          ) : (
            <form id="edit-branch-form" onSubmit={handleSubmit}>
              {error && <div className="form-error">{error}</div>}

              <div className="form-grid">
                <div className="form-group full-width">
                  <label>Gym <span>*</span></label>
                  <select 
                    name="gymId" 
                    value={formData.gymId} 
                    onChange={handleChange}
                    className="form-select"
                  >
                    <option value="">Select a Gym</option>
                    {gyms.map(g => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Branch Name <span>*</span></label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter branch name"
                  />
                </div>

                <div className="form-group full-width">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="branch@example.com"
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
                    maxLength={15}
                  />
                </div>

                <div className="form-group full-width">
                  <label>Address</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="123 Main St"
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
                
                <div style={{ display: 'flex', gap: '15px' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Opening Time</label>
                    <input
                      type="time"
                      name="openingTime"
                      value={formData.openingTime}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Closing Time</label>
                    <input
                      type="time"
                      name="closingTime"
                      value={formData.closingTime}
                      onChange={handleChange}
                    />
                  </div>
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
          <button type="submit" form="edit-branch-form" className="submit-button" disabled={loading || fetching}>
            {loading ? "Updating..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditBranch;
