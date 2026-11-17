import { useState, useEffect } from "react";
import api from "../../api/axios";
import DatePicker from "../../components/ui/DatePicker";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const EditAchievement = ({ achievementId, onClose, onSuccess }) => {
  useEscapeKey(onClose, true);
  const [formData, setFormData] = useState({
    member_id: "",
    title: "",
    description: "",
    date_earned: "",
    badge_icon: "trophy"
  });

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [membersRes, achievementRes] = await Promise.all([
          api.get("/members?limit=100"),
          api.get(`/achievements/${achievementId}`)
        ]);
        
        setMembers(membersRes.data.data.members || []);
        
        const ach = achievementRes.data.data;
        setFormData({
          member_id: ach.member_id,
          title: ach.title,
          description: ach.description || "",
          date_earned: new Date(ach.date_earned).toISOString().split('T')[0],
          badge_icon: ach.badge_icon || "trophy"
        });
      } catch (err) {
        console.error("Failed to fetch data:", err);
        setError("Failed to load achievement data");
      } finally {
        setInitialLoading(false);
      }
    };
    
    fetchData();
  }, [achievementId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await api.put(`/achievements/${achievementId}`, formData);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update achievement");
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="modal-overlay">
        <div className="modal-content" style={{ padding: 40, textAlign: 'center' }}>
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div 
        className="side-panel-container open"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>Edit Achievement</h2>
            <p>Update milestone details</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>
        <div className="side-panel-content">
          <form id="edit-achievement-form" onSubmit={handleSubmit}>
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
          <button type="submit" form="edit-achievement-form" className="btn-primary" disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditAchievement;
