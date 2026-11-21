import { useState, useContext, useEffect } from "react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import { sanitizePhone, isValidPhone } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const VALID_TRANSITIONS = {
  "New": ["New", "Contacted", "Follow-up", "Trial", "Converted", "Lost"],
  "Contacted": ["Contacted", "Follow-up", "Trial", "Converted", "Lost"],
  "Follow-up": ["Follow-up", "Contacted", "Trial", "Converted", "Lost"],
  "Trial": ["Trial", "Contacted", "Follow-up", "Converted", "Lost"],
  "Converted": ["Converted"],
  "Lost": ["Lost", "New", "Contacted", "Follow-up", "Trial"],
};

const ALL_STATUSES = ["New", "Contacted", "Follow-up", "Trial", "Converted", "Lost"];

const EditLead = ({ isOpen, onClose, lead, onSuccess }) => {
  useEscapeKey(onClose, isOpen);
  const { user } = useContext(AuthContext);

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);

  const [formData, setFormData] = useState({
    branch_id: "",
    full_name: "",
    email: "",
    phone: "",
    status: "",
    source: "",
    interest_in: "",
    notes: "",
    follow_up_date: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen && lead) {
      setFormData({
        branch_id: lead.branch_id || "",
        full_name: lead.full_name || "",
        email: lead.email || "",
        phone: lead.phone || "",
        status: lead.status || "New",
        source: lead.source || "Website",
        interest_in: lead.interest_in || "",
        notes: lead.notes || "",
        follow_up_date: lead.follow_up_date ? String(lead.follow_up_date).slice(0, 10) : ""
      });
      setError("");
      setErrors({});
      fetchGyms();
    }
  }, [isOpen, lead]);

  const [selectedGymForBranch, setSelectedGymForBranch] = useState(lead?.gym_id || "");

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
      finalValue = sanitizePhone(value);
      if (finalValue && finalValue.length < 10) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must be exactly 10 digits" }));
      } else if (finalValue && !isValidPhone(finalValue)) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must start with 6, 7, 8, or 9" }));
      } else {
        setErrors((prev) => {
          const next = { ...prev };
          delete next.phone;
          return next;
        });
      }
    }
    setFormData((prev) => ({ ...prev, [name]: finalValue }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (name === "phone") {
      if (value && value.length < 10) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must be exactly 10 digits" }));
      } else if (value && !isValidPhone(value)) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must start with 6, 7, 8, or 9" }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const newErrors = {};

    if (!formData.full_name || !formData.full_name.trim()) {
      newErrors.full_name = "Full name is required";
    }

    let cleanPhone = "";
    if (formData.phone && formData.phone.trim()) {
      cleanPhone = sanitizePhone(formData.phone);
      if (cleanPhone.length < 10) {
        newErrors.phone = "Phone number must be exactly 10 digits";
      } else if (!isValidPhone(cleanPhone)) {
        newErrors.phone = "Phone number must start with 6, 7, 8, or 9";
      }
    }

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        newErrors.email = "Please enter a valid email address";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setError("Please fix the validation error(s) below");
      return;
    }

    setLoading(true);

    try {
      await api.put(`/leads/${lead.id}`, {
        ...formData,
        phone: cleanPhone || null,
        follow_up_date: formData.follow_up_date ? formData.follow_up_date : null,
      });
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update lead");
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
            <h2>Edit Lead</h2>
            <p>Update lead details</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {error && <div className="form-error">{error}</div>}
          <form id="edit-lead-form" onSubmit={handleSubmit}>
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
              <input type="text" name="full_name" value={formData.full_name} onChange={handleChange} className={errors.full_name ? "error" : ""} />
              {errors.full_name && <span className="field-error-message">{errors.full_name}</span>}
            </div>

            <div className="form-group full-width">
              <label>Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} className={errors.email ? "error" : ""} />
              {errors.email && <span className="field-error-message">{errors.email}</span>}
            </div>

            <div className="form-group full-width">
              <label>Phone</label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="10-digit mobile number (optional)"
                className={errors.phone ? "error" : ""}
              />
              {errors.phone && <span className="field-error-message">{errors.phone}</span>}
            </div>

            <div style={{ display: 'flex', gap: '15px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Status {lead?.status === "Converted" && <span style={{ fontSize: "11px", color: "var(--accent-green)" }}>(Locked - Converted)</span>}</label>
                <select
                  className="form-select"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  disabled={lead?.status === "Converted"}
                >
                  {(VALID_TRANSITIONS[lead?.status] || ALL_STATUSES).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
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
              <label>Follow-up Date</label>
              <input
                type="date"
                name="follow_up_date"
                value={formData.follow_up_date}
                onChange={handleChange}
                className="form-input"
              />
            </div>

            <div className="form-group full-width">
              <label>Interest In</label>
              <input type="text" name="interest_in" value={formData.interest_in} onChange={handleChange} placeholder="e.g. Yoga, Weightlifting" />
            </div>

            <div className="form-group full-width">
              <label>Notes</label>
              <textarea name="notes" value={formData.notes} onChange={handleChange} rows="3" />
            </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="edit-lead-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditLead;
