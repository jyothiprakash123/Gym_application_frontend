import { useState, useContext, useEffect } from "react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import { sanitizePhone, isValidPhone } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const CreateLead = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  useEscapeKey(onClose, isOpen);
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
    notes: "",
    follow_up_date: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        const rawFollowUp = initialData.follow_up_date || "";
        const formattedFollowUp = rawFollowUp.includes("T") ? rawFollowUp.split("T")[0] : rawFollowUp;
        setFormData({
          branch_id: initialData.branch_id || selectedBranch || "",
          full_name: initialData.full_name ? `${initialData.full_name} (Copy)` : "",
          email: initialData.email || "",
          phone: initialData.phone || "",
          status: "New",
          source: initialData.source || "Website",
          interest_in: initialData.interest_in || "",
          notes: initialData.notes || "",
          follow_up_date: formattedFollowUp,
        });
      } else {
        setFormData({
          branch_id: selectedBranch || "",
          full_name: "",
          email: "",
          phone: "",
          status: "New",
          source: "Website",
          interest_in: "",
          notes: "",
          follow_up_date: "",
        });
      }
      setError("");
      setErrors({});
      fetchGyms();
    }
  }, [isOpen, selectedBranch, initialData]);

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

    const cleanPhone = sanitizePhone(formData.phone);
    if (!cleanPhone) {
      newErrors.phone = "Phone number is required";
    } else if (cleanPhone.length < 10) {
      newErrors.phone = "Phone number must be exactly 10 digits";
    } else if (!isValidPhone(cleanPhone)) {
      newErrors.phone = "Phone number must start with 6, 7, 8, or 9";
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
      await api.post("/leads", {
        ...formData,
        phone: cleanPhone || null,
        follow_up_date: formData.follow_up_date ? formData.follow_up_date : null,
      });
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
        notes: "",
        follow_up_date: ""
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
              <input type="text" name="full_name" value={formData.full_name} onChange={handleChange} placeholder="Enter full name" className={errors.full_name ? "error" : ""} />
              {errors.full_name && <span className="field-error-message">{errors.full_name}</span>}
            </div>

            <div className="form-group full-width">
              <label>Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="lead@example.com" className={errors.email ? "error" : ""} />
              {errors.email && <span className="field-error-message">{errors.email}</span>}
            </div>

            <div className="form-group full-width">
              <label>Phone <span>*</span></label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="10-digit mobile number (e.g. 9876543210)"
                className={errors.phone ? "error" : ""}
              />
              {errors.phone && <span className="field-error-message">{errors.phone}</span>}
            </div>

            <div style={{ display: 'flex', gap: '15px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Status</label>
                <select className="form-select" name="status" value={formData.status} onChange={handleChange}>
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Follow-up">Follow-up</option>
                  <option value="Trial">Trial</option>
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
