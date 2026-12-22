import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { X, Sparkles, Building2, Globe } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";
import "./Messages.css";

const QUICK_SUGGESTIONS = [
  {
    title: "Gym will be closed today",
    category: "Closure / Holiday",
    priority: "Urgent",
    content: "The gym will remain closed today due to scheduled maintenance and sanitization. Regular operational hours resume tomorrow at 6:00 AM.",
  },
  {
    title: "Equipment Maintenance Notice",
    category: "Maintenance",
    priority: "High",
    content: "Certain cardio and resistance machines will be undergoing scheduled maintenance between 11:00 AM and 3:00 PM. All other workout zones remain open.",
  },
  {
    title: "Holiday Schedule Notice",
    category: "Closure / Holiday",
    priority: "Normal",
    content: "Please note our modified holiday hours: The gym will be open from 7:00 AM to 1:00 PM on the upcoming public holiday. Normal hours resume the following day.",
  },
  {
    title: "Upcoming Fitness Workshop / Masterclass",
    category: "Announcement",
    priority: "Normal",
    content: "Join our trainers for an exclusive interactive fitness and strength workshop this weekend! Free entry for all active members. Reserve your slot at the reception.",
  },
];

const CreateMessage = ({ isOpen, onClose, onSuccess, defaultBranchId = "", initialData = null }) => {
  useEscapeKey(onClose, isOpen);
  const { user } = useContext(AuthContext);
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const userRole = user?.role?.name || "";

  const [scope, setScope] = useState("common"); // 'common' (all branches) or 'specific'
  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    title: "",
    content: "",
    category: "Closure / Holiday",
    priority: "Normal",
    startDate: new Date().toISOString().split("T")[0],
    endDate: "",
    isActive: true,
  });

  const [branches, setBranches] = useState([]);
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch gyms and branches
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          // Fetch gyms (may return 403 for admin/front-desk; handle gracefully)
          let activeGyms = [];
          try {
            const resGyms = await api.get("/gyms", { params: { limit: 100 } });
            activeGyms = (resGyms.data?.data?.gyms || []).filter(g => g.is_active);
          } catch {
            activeGyms = [];
          }
          setGyms(activeGyms);

          let targetGymId =
            selectedGym ||
            user?.gym_id ||
            (activeGyms.length > 0 ? activeGyms[0].id : "");

          // Fetch branches (either for targetGymId or tenant-scoped)
          const branchParams = { limit: 100 };
          if (targetGymId) branchParams.gymId = targetGymId;
          const resBranches = await api.get("/branches", { params: branchParams });
          const activeBranches = (resBranches.data?.data?.branches || []).filter(b => b.is_active);
          setBranches(activeBranches);

          if (!targetGymId && activeBranches.length > 0) {
            targetGymId = activeBranches[0].gym_id || "";
          }

          const initialBranch = initialData?.branch_id || defaultBranchId || (selectedBranch && selectedBranch !== "all" ? selectedBranch : "");
          setScope(initialBranch ? "specific" : "common");

          if (initialData) {
            setFormData({
              gymId: initialData.gym_id || targetGymId,
              branchId: initialBranch,
              title: initialData.title ? `${initialData.title} (Copy)` : "",
              content: initialData.content || "",
              category: initialData.category || "Closure / Holiday",
              priority: initialData.priority || "Normal",
              startDate: initialData.start_date ? String(initialData.start_date).split("T")[0] : new Date().toISOString().split("T")[0],
              endDate: initialData.end_date ? String(initialData.end_date).split("T")[0] : "",
              isActive: initialData.is_active !== false,
            });
          } else {
            setFormData({
              gymId: targetGymId,
              branchId: initialBranch,
              title: "",
              content: "",
              category: "Closure / Holiday",
              priority: "Normal",
              startDate: new Date().toISOString().split("T")[0],
              endDate: "",
              isActive: true,
            });
          }
        } catch (err) {
          console.error("Failed to load gyms/branches", err);
        }
      };

      fetchData();
      setError("");
    }
  }, [isOpen, selectedGym, selectedBranch, defaultBranchId, initialData, user?.gym_id]);

  // When Gym changes in the form, refresh branches list
  const handleGymChange = async (newGymId) => {
    setFormData(prev => ({ ...prev, gymId: newGymId, branchId: "" }));
    try {
      const res = await api.get("/branches", { params: { gymId: newGymId, limit: 100 } });
      setBranches((res.data.data.branches || []).filter(b => b.is_active));
    } catch (e) {
      console.error("Failed to fetch branches for gym", e);
    }
  };

  const applySuggestion = (s) => {
    setFormData(prev => ({
      ...prev,
      title: s.title,
      category: s.category,
      priority: s.priority,
      content: s.content,
    }));
  };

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
        gymId: formData.gymId || selectedGym,
        branchId: scope === "common" ? null : (formData.branchId || null),
        title: formData.title.trim(),
        content: formData.content.trim(),
        category: formData.category,
        priority: formData.priority,
        startDate: formData.startDate || null,
        endDate: formData.endDate || null,
        isActive: formData.isActive,
      };

      await api.post("/messages", payload);
      setLoading(false);
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Failed to create message", err);
      setError(err.response?.data?.message || "Failed to create message");
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div className="side-panel-container open" onClick={(e) => e.stopPropagation()} style={{ width: "520px" }}>
        <div className="side-panel-header">
          <div>
            <h2>New Message & Notice</h2>
            <p>Publish an announcement, closure, or alert for branches</p>
          </div>
          <button className="close-panel-btn" onClick={onClose} title="Close">
            <X size={20} />
          </button>
        </div>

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

          {/* Quick suggestions */}
          <div className="suggestion-chips-label">
            <Sparkles size={13} color="#2563eb" /> Quick Suggestions
          </div>
          <div className="suggestion-chips-container">
            {QUICK_SUGGESTIONS.map((s, idx) => (
              <button
                type="button"
                key={idx}
                className="suggestion-chip"
                onClick={() => applySuggestion(s)}
                title="Click to auto-fill"
              >
                + {s.title}
              </button>
            ))}
          </div>

          <div className="form-grid">
            {/* Gym Selector if system admin */}
            {(userRole === "system-admin" || userRole === "super-admin") && gyms.length > 1 && (
              <div className="form-group">
                <label>Gym <span>*</span></label>
                <select
                  value={formData.gymId}
                  onChange={(e) => handleGymChange(e.target.value)}
                  required
                >
                  {gyms.map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>
            )}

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
                placeholder="Write the full notice or announcement details here..."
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
                id="isActiveMsg"
                checked={formData.isActive}
                onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
              />
              <label htmlFor="isActiveMsg" style={{ cursor: "pointer", fontSize: "13px" }}>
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
              {loading ? "Publishing..." : "Publish Message"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateMessage;
