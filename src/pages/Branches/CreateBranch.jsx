import { useState, useEffect } from "react";
import api from "../../api/axios";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css"; // Reuse the side panel styles

const CreateBranch = ({ isOpen, onClose, onSuccess, initialData = null }) => {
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
  });

  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch gyms for the dropdown
  useEffect(() => {
    if (isOpen) {
      const fetchGyms = async () => {
        try {
          // Fetch gyms without pagination to populate the dropdown
          const res = await api.get("/gyms", { params: { limit: 1000 } });
          setGyms(res.data.data.gyms || []);
        } catch (err) {
          console.error("Failed to fetch gyms", err);
        }
      };
      fetchGyms();
    }
  }, [isOpen]);

  // Reset or prefill form when panel opens
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          gymId: initialData.gym_id || (gyms.length > 0 ? gyms[0].id : ""),
          name: initialData.name ? `${initialData.name} (Copy)` : "",
          email: initialData.email || "",
          phone: initialData.phone || "",
          address: initialData.address || "",
          city: initialData.city || "",
          openingTime: initialData.opening_time || "",
          closingTime: initialData.closing_time || "",
        });
      } else {
        setFormData({
          gymId: gyms.length > 0 ? gyms[0].id : "",
          name: "",
          email: "",
          phone: "",
          address: "",
          city: "",
          openingTime: "",
          closingTime: "",
        });
      }
      setError("");
    }
  }, [isOpen, gyms, initialData]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;
    if (name === "phone") {
      finalValue = value.replace(/\D/g, "").slice(0, 15);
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

      await api.post("/branches", {
        gymId: formData.gymId,
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        address: formData.address.trim() || null,
        city: formData.city.trim() || null,
        openingTime: formData.openingTime || null,
        closingTime: formData.closingTime || null,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to create branch:", error);
      setError(
        error.response?.data?.message || "Failed to create branch"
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
            <h2>Add Branch</h2>
            <p>Create a new branch</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="create-branch-form" onSubmit={handleSubmit}>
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
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="create-branch-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateBranch;
