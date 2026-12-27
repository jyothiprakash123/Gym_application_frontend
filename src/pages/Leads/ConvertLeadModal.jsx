import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import useEscapeKey from "../../hooks/useEscapeKey";
import { sanitizePhone, isValidPhone } from "../../utils/validation";
import "../Gyms/CreateGym.css";

const ConvertLeadModal = ({ isOpen, onClose, lead, onSuccess }) => {
  useEscapeKey(onClose, isOpen);
  const navigate = useNavigate();

  const [branches, setBranches] = useState([]);
  const [formData, setFormData] = useState({
    branch_id: "",
    full_name: "",
    phone: "",
    email: "",
    gender: "",
    join_date: new Date().toISOString().split("T")[0],
    health_notes: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && lead) {
      setFormData({
        branch_id: lead.branch_id || "",
        full_name: lead.full_name || "",
        phone: lead.phone || "",
        email: lead.email || "",
        gender: "",
        join_date: new Date().toISOString().split("T")[0],
        health_notes: lead.notes || "",
      });
      setError("");
      if (lead.gym_id) {
        api
          .get(`/branches?gymId=${lead.gym_id}&limit=100`)
          .then((res) => setBranches(res.data.data?.branches || []))
          .catch(() => setBranches([]));
      }
    }
  }, [isOpen, lead]);

  const handleConvert = async (goToMemberProfile = false) => {
    setError("");
    const cleanPhone = sanitizePhone(formData.phone);
    if (!formData.full_name.trim() || !cleanPhone || !formData.branch_id) {
      setError("Branch, full name, and phone number are required.");
      return;
    }
    if (cleanPhone.length !== 10 || !isValidPhone(cleanPhone)) {
      setError("Phone number must be a valid 10-digit mobile number starting with 6, 7, 8, or 9.");
      return;
    }

    try {
      setLoading(true);
      const res = await api.post(`/leads/${lead.id}/convert`, {
        branch_id: formData.branch_id,
        full_name: formData.full_name.trim(),
        phone: cleanPhone,
        email: formData.email?.trim() || null,
        gender: formData.gender || null,
        join_date: formData.join_date || null,
        health_notes: formData.health_notes || null,
      });

      const newMember = res.data.data?.member;
      toast.success(`${formData.full_name.trim()} converted to Member!`);
      onSuccess();
      onClose();
      if (goToMemberProfile && newMember?.id) {
        navigate(`/members-details/${newMember.id}`);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to convert lead to member");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !lead) return null;

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div className="side-panel-container open" onClick={(e) => e.stopPropagation()}>
        <div className="side-panel-header">
          <div>
            <h2>Convert Lead to Member</h2>
            <p>Create member profile &amp; link future payments for ROI tracking</p>
          </div>
          <button type="button" className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {error && <div className="form-error">{error}</div>}
          <div className="form-grid">
            {branches.length > 0 && (
              <div className="form-group full-width">
                <label>Branch <span>*</span></label>
                <select
                  className="form-select"
                  value={formData.branch_id}
                  onChange={(e) => setFormData((p) => ({ ...p, branch_id: e.target.value }))}
                  required
                >
                  <option value="">Select a Branch</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group full-width">
              <label>Full Name <span>*</span></label>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData((p) => ({ ...p, full_name: e.target.value }))}
                required
              />
            </div>

            <div className="form-group full-width">
              <label>Phone <span>*</span></label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData((p) => ({ ...p, phone: sanitizePhone(e.target.value) }))}
                placeholder="10-digit mobile number"
                required
              />
            </div>

            <div className="form-group full-width">
              <label>Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                placeholder="member@example.com"
              />
            </div>

            <div style={{ display: "flex", gap: "15px" }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Gender</label>
                <select
                  className="form-select"
                  value={formData.gender}
                  onChange={(e) => setFormData((p) => ({ ...p, gender: e.target.value }))}
                >
                  <option value="">Select</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Join Date</label>
                <input
                  type="date"
                  value={formData.join_date}
                  onChange={(e) => setFormData((p) => ({ ...p, join_date: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group full-width">
              <label>Health / Onboarding Notes</label>
              <textarea
                rows="3"
                value={formData.health_notes}
                onChange={(e) => setFormData((p) => ({ ...p, health_notes: e.target.value }))}
                placeholder="Fitness goals, medical notes..."
              />
            </div>
          </div>
        </div>

        <div className="side-panel-footer" style={{ gap: "8px", flexWrap: "wrap" }}>
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className="tool-btn"
            onClick={() => handleConvert(false)}
            disabled={loading}
          >
            {loading ? "Converting..." : "Convert Only"}
          </button>
          <button
            type="button"
            className="submit-button"
            onClick={() => handleConvert(true)}
            disabled={loading}
          >
            {loading ? "Converting..." : "Convert & Assign Plan"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConvertLeadModal;
