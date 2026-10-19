import { useState, useContext, useEffect } from "react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import "../Gyms/CreateGym.css";

const CreateLead = ({ isOpen, onClose, onSuccess }) => {
  const { user } = useContext(AuthContext);
  const { selectedGym, selectedBranch } = useContext(AppContext);

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);

  const [formData, setFormData] = useState({
    branch_id: selectedBranch || "",
    full_name: "",
    email: "",
    phone: "",
    status: "New",
    source: "Website",
    interest_in: "",
    notes: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setFormData(prev => ({ ...prev, branch_id: selectedBranch || "" }));
      fetchGyms();
    }
  }, [isOpen, selectedBranch]);

  const [selectedGymForBranch, setSelectedGymForBranch] = useState(selectedGym || "");

  useEffect(() => {
    if (selectedGymForBranch) {
      fetchBranches(selectedGymForBranch);
    } else {
      setBranches([]);
    }
  }, [selectedGymForBranch]);

  const fetchGyms = async () => {
    try {
      const res = await api.get('/gyms?limit=100');
      setGyms(res.data.data.gyms || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchBranches = async (gymId) => {
    try {
      const res = await api.get(`/branches?gymId=${gymId}&limit=100`);
      setBranches(res.data.data.branches || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;
    if (name === "phone") {
      finalValue = value.replace(/\D/g, "").slice(0, 15);
    }
    setFormData((prev) => ({ ...prev, [name]: finalValue }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        setError("Please enter a valid email address");
        return;
      }
    }

    if (formData.phone && formData.phone.trim()) {
      const cleanPhone = formData.phone.trim();
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        setError("Phone number must be between 10 and 15 digits");
        return;
      }
    }

    setLoading(true);

    try {
      await api.post("/leads", formData);
      onSuccess();
      onClose();
      setFormData({
        branch_id: selectedBranch || "",
        full_name: "",
        email: "",
        phone: "",
        status: "New",
        source: "Website",
        interest_in: "",
        notes: ""
      });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to create lead");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div 
        className={`side-panel-container ${isOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>Add Lead</h2>
            <p>Create a new lead</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {error && <div className="form-error">{error}</div>}
          <form id="create-lead-form" onSubmit={handleSubmit}>
            <div className="form-grid">
            {(user?.role?.name === "system-admin" || user?.role?.name === "super-admin") && (
              <div className="form-group full-width">
                <label>Gym <span>*</span></label>
                <select className="form-select" value={selectedGymForBranch} onChange={(e) => setSelectedGymForBranch(e.target.value)} required>
                  <option value="">Select a Gym</option>
                  {gyms.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group full-width">
              <label>Branch <span>*</span></label>
              <select className="form-select" name="branch_id" value={formData.branch_id} onChange={handleChange} required>
                <option value="">Select a Branch</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group full-width">
              <label>Full Name <span>*</span></label>
              <input type="text" name="full_name" value={formData.full_name} onChange={handleChange} placeholder="Enter full name" required />
            </div>

            <div className="form-group full-width">
              <label>Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="lead@example.com" />
            </div>

            <div className="form-group full-width">
              <label>Phone</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="9876543210 (10-15 digits)" maxLength={15} />
            </div>

            <div style={{ display: 'flex', gap: '15px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Status</label>
                <select className="form-select" name="status" value={formData.status} onChange={handleChange}>
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Converted">Converted</option>
                  <option value="Lost">Lost</option>
                </select>
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Source</label>
                <select className="form-select" name="source" value={formData.source} onChange={handleChange}>
                  <option value="Website">Website</option>
                  <option value="Walk-in">Walk-in</option>
                  <option value="Referral">Referral</option>
                  <option value="Social Media">Social Media</option>
                </select>
              </div>
            </div>

            <div className="form-group full-width">
              <label>Interest In</label>
              <input type="text" name="interest_in" value={formData.interest_in} onChange={handleChange} placeholder="e.g. Yoga, Weightlifting" />
            </div>

            <div className="form-group full-width">
              <label>Notes</label>
              <textarea name="notes" value={formData.notes} onChange={handleChange} rows="3" placeholder="Additional details..." />
            </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="create-lead-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateLead;
