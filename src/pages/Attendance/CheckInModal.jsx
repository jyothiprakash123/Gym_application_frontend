import { useState, useEffect } from "react";
import api from "../../api/axios";
import { checkIn } from "../../api/attendance";
import "../Gyms/CreateGym.css"; // Reuse modal css

const CheckInModal = ({ isOpen, onClose, onSuccess }) => {
  const [members, setMembers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  const fetchData = async () => {
    try {
      const [membersRes, branchesRes] = await Promise.all([
        api.get("/members?limit=1000"), // Fetch enough members for simple dropdown
        api.get("/branches?limit=100")
      ]);
      setMembers(membersRes.data.data.members || []);
      setBranches(branchesRes.data.data.branches || []);
    } catch (err) {
      console.error("Failed to fetch initial data", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    
    if (!selectedMember || !selectedBranch) {
      setError("Please select both a member and a branch.");
      return;
    }

    try {
      setLoading(true);
      await checkIn({
        memberId: selectedMember,
        branchId: selectedBranch,
        checkInMethod: "manual"
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Check-in failed");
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
            <h2>Manual Check In</h2>
            <p>Record attendance manually</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="check-in-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}

            <div className="form-grid">
              <div className="form-group full-width">
                <label>Branch <span>*</span></label>
                <select
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  required
                >
                  <option value="">Select a branch</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group full-width">
                <label>Member <span>*</span></label>
                <select
                  value={selectedMember}
                  onChange={(e) => setSelectedMember(e.target.value)}
                  required
                >
                  <option value="">Select a member</option>
                  {members.map(m => (
                    <option key={m.id} value={m.id}>{m.full_name} ({m.email})</option>
                  ))}
                </select>
              </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" form="check-in-form" className="submit-button" disabled={loading}>
            {loading ? "Checking In..." : "Check In"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CheckInModal;
