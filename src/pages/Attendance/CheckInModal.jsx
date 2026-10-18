import { useState, useEffect, useContext, useRef } from "react";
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
  const minutes = String(dateToLocal(d).getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
};

// Helper for local time formatting from ISO string
const dateToLocal = (date) => date;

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
  const [filterTab, setFilterTab] = useState("all"); // 'all' | 'present' | 'absent'
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [quickNotice, setQuickNotice] = useState("");

  const [loadingBranches, setLoadingBranches] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const searchInputRef = useRef(null);

  // Initialize modal state on open
  useEffect(() => {
    if (isOpen) {
      setError("");
      setSearch("");
      setFilterTab("all");
      setSelectedIds(new Set());
      setQuickNotice("");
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
      setSelectedIds(new Set());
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
        setSelectedIds(new Set());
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
    triggerNotice(`✓ Marked all ${members.length} members as Present`);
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
    triggerNotice(`✕ Marked all ${members.length} members as Absent`);
  };

  // Sync Check-In Time for selected members only
  const handleSyncSelectedTime = () => {
    if (selectedIds.size === 0) {
      triggerNotice("Just select the members to sync the time");
      return;
    }
    const nowStr = getLocalTimeString();
    setMembers((prev) =>
      prev.map((m) => {
        if (!selectedIds.has(m.id)) return m;
        return {
          ...m,
          status: 1,
          checkIn: nowStr,
        };
      })
    );
    triggerNotice(
      `✓ Synced check-in time (${nowStr}) for ${selectedIds.size} selected member(s)`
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

  // Quick 1-click flip for a single member
  const handleToggleSingle = (memberId) => {
    const defaultTime = getLocalTimeString();
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        const nextStatus = m.status === 1 ? 0 : 1;
        return {
          ...m,
          status: nextStatus,
          checkIn: nextStatus === 1 ? (m.checkIn || defaultTime) : "",
          checkOut: nextStatus === 1 ? m.checkOut : "",
        };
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

  // Multi-Selection handlers
  const toggleSelectMember = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkMarkSelected = (newStatus) => {
    const defaultTime = getLocalTimeString();
    setMembers((prev) =>
      prev.map((m) => {
        if (!selectedIds.has(m.id)) return m;
        return {
          ...m,
          status: newStatus,
          checkIn: newStatus === 1 ? (m.checkIn || defaultTime) : "",
          checkOut: newStatus === 1 ? m.checkOut : "",
        };
      })
    );
    triggerNotice(
      `Marked ${selectedIds.size} selected as ${newStatus === 1 ? "Present" : "Absent"}`
    );
    setSelectedIds(new Set());
  };

  // Trigger floating quick notice
  const triggerNotice = (msg) => {
    setQuickNotice(msg);
    setTimeout(() => {
      setQuickNotice("");
    }, 2400);
  };

  // Filtered members for search and tab
  const filteredMembers = members.filter((m) => {
    if (filterTab === "present" && m.status !== 1) return false;
    if (filterTab === "absent" && m.status !== 0) return false;

    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (m.full_name && m.full_name.toLowerCase().includes(term)) ||
      (m.phone && m.phone.toLowerCase().includes(term)) ||
      (m.email && m.email.toLowerCase().includes(term))
    );
  });

  // Keyboard shortcut: Press Enter in search bar to mark the top result as Present!
  const handleSearchKeyDown = (e) => {
    if (e.key === "Enter" && search.trim()) {
      e.preventDefault();
      if (filteredMembers.length > 0) {
        const target = filteredMembers[0];
        handleStatusChange(target.id, 1);
        triggerNotice(`✓ Marked ${target.full_name} as Present`);
        setSearch("");
      }
    }
  };

  // Select all visible filtered members
  const allFilteredSelected =
    filteredMembers.length > 0 &&
    filteredMembers.every((m) => selectedIds.has(m.id));

  const toggleSelectAllFiltered = () => {
    const visibleIds = filteredMembers.map((m) => m.id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const presentCount = members.filter((m) => m.status === 1).length;
  const absentCount = members.filter((m) => m.status === 0).length;
  const attendanceRate = members.length > 0 ? Math.round((presentCount / members.length) * 100) : 0;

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
          <div className="bulk-header-left">
            <h2>Mark Attendance</h2>
            {members.length > 0 && (
              <span className="bulk-member-badge">
                {members.length} Members
              </span>
            )}
          </div>
          <button className="bulk-close-btn" onClick={onClose} title="Close">
            ✕
          </button>
        </div>

        {/* Toolbar: Branch, Date & Presets */}
        <div className="bulk-toolbar">
          <div className="bulk-toolbar-left">
            <div className="bulk-control-item">
              <span className="bulk-control-label">Branch</span>
              <select
                className="bulk-select"
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                disabled={loadingBranches || saving}
              >
                <option value="">Select branch</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="bulk-control-item">
              <span className="bulk-control-label">Date</span>
              <div className="bulk-date-wrapper">
                <DatePicker
                  value={attendanceDate}
                  onChange={(val) => {
                    const dateStr =
                      typeof val === "string" ? val : val?.startDate || "";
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
            </div>
          </div>

          <div className="bulk-toolbar-presets">
            <button
              type="button"
              className="bulk-preset-btn present-all"
              onClick={handleMarkAllPresent}
              disabled={!selectedBranch || members.length === 0 || saving}
              title="Mark all as Present with check-in time"
            >
              <i className="fa-solid fa-check"></i> All Present
            </button>
            <button
              type="button"
              className="bulk-preset-btn absent-all"
              onClick={handleMarkAllAbsent}
              disabled={!selectedBranch || members.length === 0 || saving}
              title="Mark all as Absent"
            >
              <i className="fa-solid fa-xmark"></i> All Absent
            </button>
            <div
              className={`bulk-tooltip-wrapper ${selectedIds.size === 0 ? "has-tooltip" : ""}`}
              data-tooltip="Just select the members to sync the time"
              title={
                selectedIds.size === 0
                  ? "Just select the members to sync the time"
                  : `Sync check-in time for ${selectedIds.size} selected member(s)`
              }
              onClick={
                selectedIds.size === 0
                  ? () => triggerNotice("Just select the members to sync the time")
                  : undefined
              }
            >
              <button
                type="button"
                className={`bulk-preset-btn sync-time ${
                  selectedIds.size === 0 ? "disabled" : ""
                }`}
                onClick={selectedIds.size > 0 ? handleSyncSelectedTime : undefined}
                disabled={!selectedBranch || saving || selectedIds.size === 0}
              >
                <i className="fa-regular fa-clock"></i> Sync Time
                {selectedIds.size > 0 && ` (${selectedIds.size})`}
              </button>
            </div>
          </div>
        </div>

        {error && <div className="bulk-error-banner">{error}</div>}

        {/* Sub-bar: Search, Filter Tabs & Multi-Selection */}
        {selectedBranch && members.length > 0 && (
          <div className="bulk-subbar">
            {selectedIds.size > 0 ? (
              <div className="bulk-selection-bar">
                <strong>{selectedIds.size} selected</strong>
                <button
                  type="button"
                  className="bulk-selection-btn present"
                  onClick={() => handleBulkMarkSelected(1)}
                >
                  <i className="fa-solid fa-check"></i> Mark Present
                </button>
                <button
                  type="button"
                  className="bulk-selection-btn absent"
                  onClick={() => handleBulkMarkSelected(0)}
                >
                  <i className="fa-solid fa-xmark"></i> Mark Absent
                </button>
                <button
                  type="button"
                  className="bulk-selection-btn sync-time-btn"
                  onClick={handleSyncSelectedTime}
                  title="Sync check-in time to current time for selected"
                >
                  <i className="fa-regular fa-clock"></i> Sync Time
                </button>
                <button
                  type="button"
                  className="bulk-selection-btn clear"
                  onClick={() => setSelectedIds(new Set())}
                >
                  Deselect
                </button>
              </div>
            ) : (
              <div className="bulk-search-box">
                <i className="fa-solid fa-magnifying-glass"></i>
                <input
                  ref={searchInputRef}
                  type="text"
                  className="bulk-search-field"
                  placeholder="Search name or phone... (Press Enter to mark)"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                />
                <span className="bulk-search-hint">↵ Enter to Mark</span>
              </div>
            )}

            <div className="bulk-tabs">
              <button
                type="button"
                className={`bulk-tab-btn ${filterTab === "all" ? "active" : ""}`}
                onClick={() => setFilterTab("all")}
              >
                All <span className="bulk-tab-badge">{members.length}</span>
              </button>
              <button
                type="button"
                className={`bulk-tab-btn tab-present ${
                  filterTab === "present" ? "active" : ""
                }`}
                onClick={() => setFilterTab("present")}
              >
                Present <span className="bulk-tab-badge">{presentCount}</span>
              </button>
              <button
                type="button"
                className={`bulk-tab-btn tab-absent ${
                  filterTab === "absent" ? "active" : ""
                }`}
                onClick={() => setFilterTab("absent")}
              >
                Absent <span className="bulk-tab-badge">{absentCount}</span>
              </button>
            </div>
          </div>
        )}

        {/* Quick Notice feedback */}
        {quickNotice && (
          <div className="bulk-quick-notice">
            <i className="fa-solid fa-circle-check"></i>
            <span>{quickNotice}</span>
          </div>
        )}

        {/* Compact Members Table */}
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
              <p>No members match the current filter.</p>
            </div>
          ) : (
            <table className="bulk-table">
              <thead>
                <tr>
                  <th style={{ width: "32px", textAlign: "center" }}>
                    <input
                      type="checkbox"
                      className="bulk-cb"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAllFiltered}
                      title="Select / deselect all visible"
                    />
                  </th>
                  <th style={{ width: "36px" }}>#</th>
                  <th>Member</th>
                  <th style={{ width: "135px" }}>Status</th>
                  <th style={{ width: "110px" }}>Check In</th>
                  <th style={{ width: "110px" }}>Check Out</th>
                  <th style={{ width: "40px", textAlign: "center" }}>Flip</th>
                </tr>
              </thead>
              <tbody>
                {filteredMembers.map((m, idx) => {
                  const isPresent = m.status === 1;
                  const isChecked = selectedIds.has(m.id);
                  return (
                    <tr
                      key={m.id}
                      className={`${isChecked ? "selected" : ""} ${
                        isPresent ? "status-present-row" : "status-absent-row"
                      }`}
                    >
                      <td style={{ textAlign: "center" }}>
                        <input
                          type="checkbox"
                          className="bulk-cb"
                          checked={isChecked}
                          onChange={() => toggleSelectMember(m.id)}
                        />
                      </td>
                      <td>
                        <span className="bulk-sno">{idx + 1}</span>
                      </td>
                      <td>
                        <div className="bulk-member-compact">
                          <div
                            className={`bulk-avatar-mini ${
                              isPresent ? "present" : "absent"
                            }`}
                          >
                            {m.full_name
                              ? m.full_name.charAt(0).toUpperCase()
                              : "?"}
                          </div>
                          <span className="bulk-name-text" title={m.full_name}>
                            {m.full_name}
                          </span>
                          {m.phone && (
                            <span className="bulk-phone-muted">
                              • {m.phone}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="bulk-status-pill">
                          <button
                            type="button"
                            className={`bulk-pill-btn present ${
                              isPresent ? "active" : ""
                            }`}
                            onClick={() => handleStatusChange(m.id, 1)}
                            title="Mark Present"
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            className={`bulk-pill-btn absent ${
                              !isPresent ? "active" : ""
                            }`}
                            onClick={() => handleStatusChange(m.id, 0)}
                            title="Mark Absent"
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                      <td>
                        <input
                          type="time"
                          className="bulk-time-mini"
                          value={m.checkIn || ""}
                          onChange={(e) =>
                            handleCheckInChange(m.id, e.target.value)
                          }
                          disabled={!isPresent || saving}
                          title={isPresent ? "Check-in time" : "Disabled (Absent)"}
                        />
                      </td>
                      <td>
                        <input
                          type="time"
                          className="bulk-time-mini"
                          value={m.checkOut || ""}
                          onChange={(e) =>
                            handleCheckOutChange(m.id, e.target.value)
                          }
                          disabled={!isPresent || saving}
                          title={isPresent ? "Check-out time" : "Disabled (Absent)"}
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          className="bulk-quick-flip-btn"
                          onClick={() => handleToggleSingle(m.id)}
                          title="Toggle Present / Absent"
                        >
                          <i className="fa-solid fa-repeat"></i>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Slim Footer with Summary & Actions */}
        <div className="bulk-modal-footer">
          <div className="bulk-summary-bar">
            {members.length > 0 && (
              <>
                <span className="bulk-summary-chip">
                  <span className="bulk-dot present"></span>
                  <strong>{presentCount}</strong> Present
                </span>
                <span className="bulk-summary-chip">
                  <span className="bulk-dot absent"></span>
                  <strong>{absentCount}</strong> Absent
                </span>
                <span className="bulk-summary-chip">
                  Total: <strong>{members.length}</strong>
                </span>
                <span className="bulk-rate-badge">
                  {attendanceRate}% Present
                </span>
              </>
            )}
          </div>

          <div className="bulk-footer-actions">
            <button
              type="button"
              className="bulk-btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="button"
              className="bulk-btn-primary"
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
                  <i className="fa-solid fa-check"></i> Save Attendance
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
