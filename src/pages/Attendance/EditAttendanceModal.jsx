import { useState, useEffect } from "react";
import api from "../../api/axios";
import { updateAttendance } from "../../api/attendance";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const EditAttendanceModal = ({ isOpen, onClose, onSuccess, record }) => {
  useEscapeKey(onClose, isOpen);
  const [members, setMembers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("");
  const [checkInTime, setCheckInTime] = useState("");
  const [checkOutTime, setCheckOutTime] = useState("");
  const [checkInMethod, setCheckInMethod] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && record) {
      fetchBranches();
      setSelectedMember(record.member_id || "");
      setSelectedBranch(record.branch_id || "");
      setCheckInMethod(record.check_in_method || "manual");

      // Format dates for datetime-local input
      if (record.check_in) {
        const d = new Date(record.check_in);
        // adjust to local timezone for the input
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        setCheckInTime(d.toISOString().slice(0, 16));
      } else {
        setCheckInTime("");
      }

      if (record.check_out) {
        const d = new Date(record.check_out);
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        setCheckOutTime(d.toISOString().slice(0, 16));
      } else {
        setCheckOutTime("");
      }
    }
  }, [isOpen, record]);

  const fetchBranches = async () => {
    try {
      const branchesRes = await api.get("/branches?limit=100");
      setBranches(branchesRes.data.data?.branches || []);
    } catch (err) {
      console.error("Failed to fetch branches", err);
    }
  };

  useEffect(() => {
    if (!isOpen || !selectedBranch) {
      setMembers([]);
      return;
    }

    let isMounted = true;
    const fetchMembers = async () => {
      setLoadingMembers(true);
      try {
        const res = await api.get(`/members?branchId=${selectedBranch}&limit=1000`);
        if (isMounted) {
          setMembers(res.data.data?.members || []);
        }
      } catch (err) {
        console.error("Failed to fetch members for branch", err);
        if (isMounted) {
          setMembers([]);
        }
      } finally {
        if (isMounted) {
          setLoadingMembers(false);
        }
      }
    };

    fetchMembers();

    return () => {
      isMounted = false;
    };
  }, [selectedBranch, isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedMember || !selectedBranch || !checkInTime) {
      setError("Member, branch, and check-in time are required.");
      return;
    }

    try {
      setLoading(true);

      // Convert back to UTC for the API
      let formattedCheckIn = new Date(checkInTime).toISOString();
      let formattedCheckOut = checkOutTime ? new Date(checkOutTime).toISOString() : null;

      await updateAttendance(record.id, {
        memberId: selectedMember,
        branchId: selectedBranch,
        checkIn: formattedCheckIn,
        checkOut: formattedCheckOut,
        checkInMethod: checkInMethod
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update record");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !record) return null;

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div
        className={`side-panel-container ${isOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>Edit Attendance</h2>
            <p>Update attendance record details</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="edit-attendance-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}

            <div className="form-grid">
              <div className="form-group full-width">
                <label>Branch <span>*</span></label>
                <select
                  value={selectedBranch}
                  onChange={(e) => {
                    setSelectedBranch(e.target.value);
                    setSelectedMember("");
                  }}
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
                  disabled={!selectedBranch || loadingMembers}
                  required
                >
                  {!selectedBranch ? (
                    <option value="">Select a branch first</option>
                  ) : loadingMembers ? (
                    <option value="">Loading members...</option>
                  ) : members.length === 0 ? (
                    <option value="">No members found in this branch</option>
                  ) : (
                    <>
                      <option value="">Select a member</option>
                      {members.map(m => (
                        <option key={m.id} value={m.id}>
                          {m.full_name} {m.phone ? `(${m.phone})` : m.email ? `(${m.email})` : ""}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <div className="form-group full-width">
                <label>Check In Time <span>*</span></label>
                <input
                  type="datetime-local"
                  value={checkInTime}
                  onChange={(e) => setCheckInTime(e.target.value)}
                  required
                />
              </div>

              <div className="form-group full-width">
                <label>Check Out Time</label>
                <input
                  type="datetime-local"
                  value={checkOutTime}
                  onChange={(e) => setCheckOutTime(e.target.value)}
                />
              </div>

              <div className="form-group full-width">
                <label>Method</label>
                <input
                  type="text"
                  value={checkInMethod}
                  onChange={(e) => setCheckInMethod(e.target.value)}
                />
              </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" form="edit-attendance-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditAttendanceModal;
