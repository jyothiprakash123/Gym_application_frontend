import { useState, useEffect } from "react";
import api from "../../api/axios";
import DatePicker from "../../components/ui/DatePicker";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const CreateAchievement = ({ onClose, onSuccess }) => {
  useEscapeKey(onClose, true);
  const [formData, setFormData] = useState({
    member_id: "",
    title: "",
    description: "",
    date_earned: new Date().toISOString().split('T')[0],
    badge_icon: "trophy"
  });

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Fetch members for dropdown
    api.get("/members?limit=100")
      .then(res => setMembers(res.data.data.members || []))
      .catch(err => console.error("Failed to load members", err));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await api.post("/achievements", formData);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create achievement");
      setLoading(false);
    }
  };

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div 
        className="side-panel-container open"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>New Achievement</h2>
            <p>Assign a new milestone</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>
        <div className="side-panel-content">
          <form id="create-achievement-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}
            
            <div className="form-grid">
              <div className="form-group full-width">
                <label>Member <span>*</span></label>
                <select
                  required
                  value={formData.member_id}
                  onChange={(e) => setFormData({ ...formData, member_id: e.target.value })}
                >
                  <option value="">Select Member</option>
                  {members.map(m => (
                    <option key={m.id} value={m.id}>{m.full_name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group full-width">
                <label>Title <span>*</span></label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Lost 5kg"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div className="form-group full-width">
                <label>Description</label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                ></textarea>
              </div>

              <div className="form-group full-width">
                <label>Date Earned <span>*</span></label>
                <DatePicker
                  value={formData.date_earned}
                  onChange={(val) => setFormData((prev) => ({ ...prev, date_earned: val }))}
                  allowRange={false}
                  allowClear={false}
                  asString={true}
                  fullWidth={true}
                  displayFormat="DD-MM-YYYY"
                  placeholder="dd-mm-yyyy"
                />
              </div>
            </div>
          </form>
        </div>
        <div className="side-panel-footer">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" form="create-achievement-form" className="btn-primary" disabled={loading}>
            {loading ? "Saving..." : "Save Achievement"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateAchievement;
