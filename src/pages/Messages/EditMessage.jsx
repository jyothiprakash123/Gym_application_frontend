import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { X, Building2, Globe } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";
import "./Messages.css";

const EditMessage = ({ isOpen, onClose, onSuccess, messageId }) => {
  useEscapeKey(onClose, isOpen);
  const { user } = useContext(AuthContext);
  const { selectedGym } = useContext(AppContext);

  const [scope, setScope] = useState("common");
  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    title: "",
    content: "",
    category: "Closure / Holiday",
    priority: "Normal",
    startDate: "",
    endDate: "",
    isActive: true,
  });

  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  // Fetch message details and branches when opened
  useEffect(() => {
    if (isOpen && messageId) {
      const fetchData = async () => {
        try {
          setFetching(true);
          setError("");

          const res = await api.get(`/messages/${messageId}`);
          const msg = res.data.data.message;

          const targetGymId = msg.gym_id || selectedGym;
          if (targetGymId) {
            const resBranches = await api.get("/branches", { params: { gymId: targetGymId, limit: 100 } });
            setBranches((resBranches.data.data.branches || []).filter(b => b.is_active));
          }

          setScope(msg.branch_id ? "specific" : "common");

          let startFormatted = "";
          if (msg.start_date) {
            startFormatted = msg.start_date.includes("T") ? msg.start_date.split("T")[0] : msg.start_date;
          }

          let endFormatted = "";
          if (msg.end_date) {
            endFormatted = msg.end_date.includes("T") ? msg.end_date.split("T")[0] : msg.end_date;
          }

          setFormData({
            gymId: msg.gym_id,
            branchId: msg.branch_id || "",
            title: msg.title || "",
            content: msg.content || "",
            category: msg.category || "Closure / Holiday",
            priority: msg.priority || "Normal",
            startDate: startFormatted,
            endDate: endFormatted,
            isActive: msg.is_active !== undefined ? msg.is_active : true,
          });
        } catch (err) {
          console.error("Failed to load message details", err);
          setError("Failed to load message details");
        } finally {
          setFetching(false);
        }
      };

      fetchData();
    }
  }, [isOpen, messageId, selectedGym]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      setError("Please enter a message title");
      return;
    }
    if (!formData.content.trim()) {
      setError("Please enter message content");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const payload = {
        branchId: scope === "common" ? null : (formData.branchId || null),
        title: formData.title.trim(),
        content: formData.content.trim(),
        category: formData.category,
        priority: formData.priority,
        startDate: formData.startDate || null,
        endDate: formData.endDate || null,
        isActive: formData.isActive,
      };

      await api.put(`/messages/${messageId}`, payload);
      setLoading(false);
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Failed to update message", err);
      setError(err.response?.data?.message || "Failed to update message");
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div className="side-panel-container open" onClick={(e) => e.stopPropagation()} style={{ width: "520px" }}>
        <div className="side-panel-header">
          <div>
            <h2>Edit Message</h2>
            <p>Update branch announcement, closure or alert</p>
          </div>
          <button className="close-panel-btn" onClick={onClose} title="Close">
            <X size={20} />
          </button>
        </div>

        {fetching ? (
          <div style={{ padding: "30px", textAlign: "center", color: "var(--text-muted)" }}>
            Loading message details...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="side-panel-content">
            {error && (
              <div style={{
                background: "#fee2e2",
                color: "#b91c1c",
                padding: "10px 14px",
                borderRadius: "6px",
                fontSize: "12.5px",
                marginBottom: "14px",
                display: "flex",
                alignItems: "center",
                gap: "8px"
              }}>
                <i className="fa-solid fa-circle-exclamation"></i>
                <span>{error}</span>
              </div>
            )}

            <div className="form-grid">
              {/* Target Scope: All Branches (Common) vs Specific Branch */}
              <div className="form-group">
                <label>Target Audience / Branch Scope <span>*</span></label>
                <div className="branch-scope-selector">
                  <div
                    className={`branch-scope-option ${scope === "common" ? "selected" : ""}`}
                    onClick={() => {
                      setScope("common");
                      setFormData(prev => ({ ...prev, branchId: "" }));
                    }}
                  >
                    <Globe size={16} />
                    <div>
                      <div>All Branches (Common)</div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "normal" }}>
                        Applies to all branches in this gym
                      </div>
                    </div>
                  </div>

                  <div
                    className={`branch-scope-option ${scope === "specific" ? "selected" : ""}`}
                    onClick={() => setScope("specific")}
                  >
                    <Building2 size={16} />
                    <div>
                      <div>Specific Branch</div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "normal" }}>
                        Target a single branch
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Branch dropdown if specific scope */}
              {scope === "specific" && (
                <div className="form-group">
                  <label>Select Branch <span>*</span></label>
                  <select
                    value={formData.branchId}
                    onChange={(e) => setFormData(prev => ({ ...prev, branchId: e.target.value }))}
                    required={scope === "specific"}
                  >
                    <option value="">-- Choose Branch --</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Title */}
              <div className="form-group">
                <label>Message Title / Subject <span>*</span></label>
                <input
                  type="text"
                  placeholder="e.g. Gym will be closed today"
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  required
                />
              </div>

              {/* Category and Priority side-by-side */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label>Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  >
                    <option value="Closure / Holiday">Closure / Holiday</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Urgent Alert">Urgent Alert</option>
                    <option value="Announcement">Announcement</option>
                    <option value="General">General</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Priority</label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value }))}
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              {/* Content Body */}
              <div className="form-group">
                <label>Message Content / Details <span>*</span></label>
                <textarea
                  rows={4}
                  value={formData.content}
                  onChange={(e) => setFormData(prev => ({ ...prev, content: e.target.value }))}
                  required
                />
              </div>

              {/* Dates: Start Date & End Date */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group">
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                  />
                </div>

                <div className="form-group">
                  <label>End Date (Optional)</label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                  />
                </div>
              </div>

              {/* Active Toggle */}
              <div className="form-group" style={{ flexDirection: "row", alignItems: "center", gap: "8px", marginTop: "4px" }}>
                <input
                  type="checkbox"
                  id="isActiveMsgEdit"
                  checked={formData.isActive}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                />
                <label htmlFor="isActiveMsgEdit" style={{ cursor: "pointer", fontSize: "13px" }}>
                  Active (display notice to staff and members)
                </label>
              </div>
            </div>

            <div style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "10px",
              marginTop: "24px",
              paddingTop: "16px",
              borderTop: "1px solid var(--border-subtle)"
            }}>
              <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default EditMessage;
