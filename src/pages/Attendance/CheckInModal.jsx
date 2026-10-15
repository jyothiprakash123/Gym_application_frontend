import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { markBulkAttendance, getAttendance } from "../../api/attendance";
import { AppContext } from "../../context/AppContext";
import DatePicker from "../../components/ui/DatePicker";
import "./BulkAttendanceModal.css";

const getTodayDateString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getLocalTimeString = (date = new Date()) => {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

const formatIsoToTimeInput = (isoStr) => {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return "";
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

const timeToIso = (dateStr, timeStr) => {
  if (!timeStr) return null;
  const d = new Date(`${dateStr}T${timeStr}:00`);
  return isNaN(d.getTime()) ? null : d.toISOString();
};

const CheckInModal = ({
  isOpen,
  onClose,
  onSuccess,
  initialBranch = "",
  initialDate = "",
}) => {
  const { selectedGym, selectedBranch: contextBranch } = useContext(AppContext);

  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(getTodayDateString());
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");

  const [loadingBranches, setLoadingBranches] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Initialize modal state on open
  useEffect(() => {
    if (isOpen) {
      setError("");
      setSearch("");
      setAttendanceDate(initialDate || getTodayDateString());
      const branchToSet =
        initialBranch ||
        (contextBranch && contextBranch !== "All Branches" ? contextBranch : "");
      setSelectedBranch(branchToSet);
      fetchBranches();
    }
  }, [isOpen, initialBranch, initialDate, contextBranch, selectedGym]);

  const fetchBranches = async () => {
    try {
      setLoadingBranches(true);
      const url = selectedGym
        ? `/branches?gymId=${selectedGym}&limit=100`
        : "/branches?limit=100";
      const res = await api.get(url);
      setBranches(res.data.data?.branches || []);
    } catch (err) {
      console.error("Failed to fetch branches", err);
    } finally {
      setLoadingBranches(false);
    }
  };

  // Fetch members and existing attendance when branch or date changes
  useEffect(() => {
    if (!isOpen) return;

    if (!selectedBranch) {
      setMembers([]);
      return;
    }

    let isMounted = true;
    const loadMembersAndAttendance = async () => {
      setLoadingMembers(true);
      setError("");
      try {
        const [membersRes, attendanceRes] = await Promise.all([
          api.get(`/members?branchId=${selectedBranch}&limit=1000`),
          getAttendance({
            branchId: selectedBranch,
            date: attendanceDate,
            limit: 1000,
          }),
        ]);

        if (!isMounted) return;

        const branchMembers = membersRes.data.data?.members || [];
        const existingAttendance = attendanceRes.data.data?.attendance || [];

        // Map existing attendance by member_id
        const attendanceMap = new Map();
        existingAttendance.forEach((rec) => {
          attendanceMap.set(rec.member_id, rec);
        });

        const currentTimeStr = getLocalTimeString();

        // Build member rows with status and times
        const mappedMembers = branchMembers.map((m) => {
          const existing = attendanceMap.get(m.id);
          if (existing) {
            return {
              id: m.id,
              full_name: m.full_name,
              email: m.email,
              phone: m.phone,
              status: existing.status === 0 ? 0 : 1,
              checkIn: formatIsoToTimeInput(existing.check_in),
              checkOut: formatIsoToTimeInput(existing.check_out),
            };
          } else {
            return {
              id: m.id,
              full_name: m.full_name,
              email: m.email,
              phone: m.phone,
              status: 1, // Default Present
              checkIn: currentTimeStr,
              checkOut: "",
            };
          }
        });

        setMembers(mappedMembers);
      } catch (err) {
        console.error("Failed to load members or attendance", err);
        if (isMounted) {
          setError(
            err.response?.data?.message ||
              "Failed to load members for selected branch."
          );
          setMembers([]);
        }
      } finally {
        if (isMounted) {
          setLoadingMembers(false);
        }
      }
    };

    loadMembersAndAttendance();

    return () => {
      isMounted = false;
    };
  }, [selectedBranch, attendanceDate, isOpen]);

  // Bulk Quick Action: Mark All Present
  const handleMarkAllPresent = () => {
    const defaultTime = getLocalTimeString();
    setMembers((prev) =>
      prev.map((m) => ({
        ...m,
        status: 1,
        checkIn: m.checkIn || defaultTime,
      }))
    );
  };

  // Bulk Quick Action: Mark All Absent
  const handleMarkAllAbsent = () => {
    setMembers((prev) =>
      prev.map((m) => ({
        ...m,
        status: 0,
        checkIn: "",
        checkOut: "",
      }))
    );
  };

  // Toggle individual status
  const handleStatusChange = (memberId, newStatus) => {
    const defaultTime = getLocalTimeString();
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        if (newStatus === 0) {
          return { ...m, status: 0, checkIn: "", checkOut: "" };
        } else {
          return {
            ...m,
            status: 1,
            checkIn: m.checkIn || defaultTime,
          };
        }
      })
    );
  };

  // Update checkIn time
  const handleCheckInChange = (memberId, time) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, checkIn: time } : m))
    );
  };

  // Update checkOut time
  const handleCheckOutChange = (memberId, time) => {
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, checkOut: time } : m))
    );
  };

  // Filtered members for local search
  const filteredMembers = members.filter((m) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (m.full_name && m.full_name.toLowerCase().includes(term)) ||
      (m.phone && m.phone.toLowerCase().includes(term)) ||
      (m.email && m.email.toLowerCase().includes(term))
    );
  });

  const presentCount = members.filter((m) => m.status === 1).length;
  const absentCount = members.filter((m) => m.status === 0).length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedBranch) {
      setError("Please select a branch.");
      return;
    }

    if (members.length === 0) {
      setError("No members to record attendance for.");
      return;
    }

    try {
      setSaving(true);

      const recordsPayload = members.map((m) => ({
        memberId: m.id,
        status: m.status,
        checkIn: m.status === 1 ? timeToIso(attendanceDate, m.checkIn) : null,
        checkOut: m.status === 1 ? timeToIso(attendanceDate, m.checkOut) : null,
      }));

      await markBulkAttendance({
        branchId: selectedBranch,
        attendanceDate,
        records: recordsPayload,
      });

      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save attendance.");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="bulk-modal-overlay" onClick={onClose}>
      <div
        className="bulk-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bulk-modal-header">
          <div>
            <h2>Mark Attendance</h2>
            <p>Select branch and date to record attendance for all members</p>
          </div>
          <button className="bulk-close-btn" onClick={onClose} title="Close">
            ✕
          </button>
        </div>

        {/* Controls: Branch, Date, Quick Actions */}
        <div className="bulk-modal-controls">
          <div className="bulk-control-group">
            <label>Branch *</label>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              disabled={loadingBranches || saving}
            >
              <option value="">Select a branch</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="bulk-control-group">
            <label>Attendance Date *</label>
            <DatePicker
              value={attendanceDate}
              onChange={(val) => {
                const dateStr = typeof val === "string" ? val : (val?.startDate || "");
                setAttendanceDate(dateStr);
              }}
              asString={true}
              allowRange={false}
              allowClear={false}
              maxDate={getTodayDateString()}
              disabled={saving}
              fullWidth={true}
            />
          </div>

          <div className="bulk-quick-actions">
            <button
              type="button"
              className="bulk-action-btn present-all"
              onClick={handleMarkAllPresent}
              disabled={!selectedBranch || members.length === 0 || saving}
              title="Mark all listed members as Present"
            >
              <i className="fa-solid fa-check"></i> All Present
            </button>
            <button
              type="button"
              className="bulk-action-btn absent-all"
              onClick={handleMarkAllAbsent}
              disabled={!selectedBranch || members.length === 0 || saving}
              title="Mark all listed members as Absent"
            >
              <i className="fa-solid fa-xmark"></i> All Absent
            </button>
          </div>
        </div>

        {error && <div className="bulk-error-banner">{error}</div>}

        {/* Search Bar */}
        {selectedBranch && members.length > 0 && (
          <div className="bulk-search-container">
            <div className="bulk-search-wrapper">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                className="bulk-search-input"
                placeholder="Search member by name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Members Table */}
        <div className="bulk-modal-body">
          {!selectedBranch ? (
            <div className="bulk-empty-message">
              <i className="fa-solid fa-building"></i>
              <p>Please select a branch to load members.</p>
            </div>
          ) : loadingMembers ? (
            <div className="bulk-empty-message">
              <i className="fa-solid fa-spinner fa-spin"></i>
              <p>Loading branch members and attendance records...</p>
            </div>
          ) : members.length === 0 ? (
            <div className="bulk-empty-message">
              <i className="fa-solid fa-users-slash"></i>
              <p>No active members found in this branch.</p>
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="bulk-empty-message">
              <i className="fa-solid fa-magnifying-glass"></i>
              <p>No members match "{search}".</p>
            </div>
          ) : (
            <table className="bulk-table">
              <thead>
                <tr>
                  <th style={{ width: "40px" }}>#</th>
                  <th>Member</th>
                  <th style={{ width: "160px" }}>Status</th>
                  <th style={{ width: "140px" }}>Check In</th>
                  <th style={{ width: "140px" }}>Check Out</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((m, idx) => (
                  <tr key={m.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <div className="bulk-member-info">
                        <div className="bulk-member-avatar">
                          {m.full_name ? m.full_name.charAt(0).toUpperCase() : "?"}
                        </div>
                        <div>
                          <div className="bulk-member-name">{m.full_name}</div>
                          <div className="bulk-member-sub">
                            {m.phone || m.email || "No contact info"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="bulk-status-toggle">
                        <button
                          type="button"
                          className={`bulk-status-btn present ${
                            m.status === 1 ? "active" : ""
                          }`}
                          onClick={() => handleStatusChange(m.id, 1)}
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          className={`bulk-status-btn absent ${
                            m.status === 0 ? "active" : ""
                          }`}
                          onClick={() => handleStatusChange(m.id, 0)}
                        >
                          Absent
                        </button>
                      </div>
                    </td>
                    <td>
                      <input
                        type="time"
                        className="bulk-time-input"
                        value={m.checkIn || ""}
                        onChange={(e) =>
                          handleCheckInChange(m.id, e.target.value)
                        }
                        disabled={m.status === 0 || saving}
                      />
                    </td>
                    <td>
                      <input
                        type="time"
                        className="bulk-time-input"
                        value={m.checkOut || ""}
                        onChange={(e) =>
                          handleCheckOutChange(m.id, e.target.value)
                        }
                        disabled={m.status === 0 || saving}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="bulk-modal-footer">
          <div className="bulk-summary-count">
            {members.length > 0 && (
              <>
                <span className="bulk-summary-item">
                  <span className="bulk-summary-dot present"></span>
                  <strong>{presentCount}</strong> Present
                </span>
                <span className="bulk-summary-item">
                  <span className="bulk-summary-dot absent"></span>
                  <strong>{absentCount}</strong> Absent
                </span>
                <span className="bulk-summary-item">
                  Total: <strong>{members.length}</strong>
                </span>
              </>
            )}
          </div>

          <div className="bulk-footer-btns">
            <button
              type="button"
              className="bulk-cancel-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="bulk-save-btn"
              onClick={handleSubmit}
              disabled={
                saving ||
                loadingMembers ||
                !selectedBranch ||
                members.length === 0
              }
            >
              {saving ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i> Saving...
                </>
              ) : (
                <>
                  <i className="fa-solid fa-floppy-disk"></i> Save Attendance
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckInModal;
