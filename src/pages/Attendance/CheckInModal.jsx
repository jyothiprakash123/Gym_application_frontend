import { useState, useEffect, useContext, useRef, useCallback } from "react";
import api from "../../api/axios";
import { markBulkAttendance, updateBulkAttendance, getAttendance } from "../../api/attendance";
import { AppContext } from "../../context/AppContext";
import DatePicker from "../../components/ui/DatePicker";
import toast from "react-hot-toast";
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
  mode = "create", // "create" | "edit" | "view"
}) => {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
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

  // Close on Escape key (if not saving)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !saving) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, saving, onClose]);

  // Trigger floating quick notice
  const triggerNotice = useCallback((msg) => {
    setQuickNotice(msg);
    const timer = setTimeout(() => {
      setQuickNotice("");
    }, 2400);
    return () => clearTimeout(timer);
  }, []);

  const fetchBranches = useCallback(async () => {
    try {
      setLoadingBranches(true);
      const url = selectedGym
        ? `/branches?gymId=${selectedGym}&limit=100`
        : "/branches?limit=100";
      const res = await api.get(url);
      const fetchedBranches = res.data.data?.branches || [];
      setBranches(fetchedBranches);
      if (fetchedBranches.length === 1) {
        setSelectedBranch((prev) => prev || fetchedBranches[0].id);
      }
    } catch (err) {
      console.error("Failed to fetch branches", err);
      toast.error("Failed to load branches");
    } finally {
      setLoadingBranches(false);
    }
  }, [selectedGym]);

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
  }, [isOpen, initialBranch, initialDate, contextBranch, fetchBranches]);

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

        // Build member rows with status, plan/freeze check, and times
        const mappedMembers = branchMembers.map((m) => {
          const existing = attendanceMap.get(m.id);

          // Status & Eligibility checks (cannot mark Present if expired/frozen/no-plan/inactive)
          const expiryDateStr = m.expiry_date
            ? String(m.expiry_date).split("T")[0]
            : "";
          const todayStr = getTodayDateString();
          const isFrozen = m.membership_status === "on_hold";
          const isExpired =
            (expiryDateStr && expiryDateStr < attendanceDate) ||
            ((!expiryDateStr || attendanceDate >= todayStr) &&
              m.membership_status === "expired");
          const hasNoPlan = !m.plan_name;
          const isInactive = m.is_active === false;

          let blockReason = "";
          if (isFrozen) blockReason = "Frozen";
          else if (isExpired) blockReason = "Expired";
          else if (hasNoPlan) blockReason = "No Plan";
          else if (isInactive) blockReason = "Inactive";

          const isBlockedFromPresent = Boolean(blockReason);

          if (existing) {
            return {
              id: m.id,
              full_name: m.full_name,
              email: m.email,
              phone: m.phone,
              membership_status: m.membership_status,
              expiry_date: m.expiry_date,
              plan_name: m.plan_name,
              isBlockedFromPresent,
              blockReason,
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
              membership_status: m.membership_status,
              expiry_date: m.expiry_date,
              plan_name: m.plan_name,
              isBlockedFromPresent,
              blockReason,
              status: isBlockedFromPresent ? 0 : 1, // Default Present only if active & valid
              checkIn: isBlockedFromPresent ? "" : currentTimeStr,
              checkOut: "",
            };
          }
        });

        setMembers(mappedMembers);
        setSelectedIds(new Set());
      } catch (err) {
        console.error("Failed to load members or attendance", err);
        if (isMounted) {
          const msg =
            err.response?.data?.message ||
            "Failed to load members for selected branch.";
          setError(msg);
          toast.error(msg);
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

  // Bulk Quick Action: Mark All Present (respects freeze/expiry restrictions)
  const handleMarkAllPresent = () => {
    if (isViewMode) return;
    const defaultTime = getLocalTimeString();
    let markedCount = 0;
    let blockedCount = 0;

    setMembers((prev) =>
      prev.map((m) => {
        if (m.isBlockedFromPresent) {
          blockedCount++;
          return { ...m, status: 0, checkIn: "", checkOut: "" };
        }
        markedCount++;
        return {
          ...m,
          status: 1,
          checkIn: m.checkIn || defaultTime,
        };
      })
    );

    if (blockedCount > 0) {
      toast(
        `Marked ${markedCount} Present (${blockedCount} ${
          blockedCount === 1 ? "member" : "members"
        } kept Absent: expired/frozen)`,
        { icon: "ℹ️" }
      );
      triggerNotice(`Marked ${markedCount} Present (${blockedCount} kept Absent)`);
    } else {
      toast.success(`Marked all ${markedCount} members as Present`);
      triggerNotice(`✓ Marked all ${markedCount} members as Present`);
    }
  };

  // Bulk Quick Action: Mark All Absent
  const handleMarkAllAbsent = () => {
    if (isViewMode) return;
    setMembers((prev) =>
      prev.map((m) => ({
        ...m,
        status: 0,
        checkIn: "",
        checkOut: "",
      }))
    );
    toast.success(`Marked all ${members.length} members as Absent`);
    triggerNotice(`✕ Marked all ${members.length} members as Absent`);
  };

  // Sync Check-In Time for selected members only
  const handleSyncSelectedTime = () => {
    if (isViewMode) return;
    if (selectedIds.size === 0) {
      triggerNotice("Just select the members to sync the time");
      toast("Select members first to sync check-in time", { icon: "👆" });
      return;
    }
    const nowStr = getLocalTimeString();
    let synced = 0;
    setMembers((prev) =>
      prev.map((m) => {
        if (!selectedIds.has(m.id) || m.isBlockedFromPresent) return m;
        synced++;
        return {
          ...m,
          status: 1,
          checkIn: nowStr,
        };
      })
    );
    toast.success(`Synced check-in time (${nowStr}) for ${synced} member(s)`);
    triggerNotice(`✓ Synced check-in time (${nowStr}) for ${synced} member(s)`);
  };

  // Toggle individual status
  const handleStatusChange = (memberId, newStatus) => {
    if (isViewMode) return;
    const target = members.find((m) => m.id === memberId);
    if (target && target.isBlockedFromPresent && newStatus === 1) {
      toast.error(
        `Cannot mark Present: Member is ${target.blockReason.toLowerCase()}`
      );
      return;
    }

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
    if (isViewMode) return;
    const target = members.find((m) => m.id === memberId);
    if (!target) return;
    const nextStatus = target.status === 1 ? 0 : 1;
    if (nextStatus === 1 && target.isBlockedFromPresent) {
      toast.error(
        `Cannot mark Present: Member is ${target.blockReason.toLowerCase()}`
      );
      return;
    }
    const defaultTime = getLocalTimeString();
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== memberId) return m;
        return {
          ...m,
          status: nextStatus,
          checkIn: nextStatus === 1 ? m.checkIn || defaultTime : "",
          checkOut: nextStatus === 1 ? m.checkOut : "",
        };
      })
    );
  };

  // Update checkIn time
  const handleCheckInChange = (memberId, time) => {
    if (isViewMode) return;
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, checkIn: time } : m))
    );
  };

  // Update checkOut time
  const handleCheckOutChange = (memberId, time) => {
    if (isViewMode) return;
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, checkOut: time } : m))
    );
  };

  // Multi-Selection handlers
  const toggleSelectMember = (id) => {
    if (isViewMode) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkMarkSelected = (newStatus) => {
    if (isViewMode) return;
    const defaultTime = getLocalTimeString();
    let marked = 0;
    let blocked = 0;

    setMembers((prev) =>
      prev.map((m) => {
        if (!selectedIds.has(m.id)) return m;
        if (newStatus === 1 && m.isBlockedFromPresent) {
          blocked++;
          return m;
        }
        marked++;
        return {
          ...m,
          status: newStatus,
          checkIn: newStatus === 1 ? m.checkIn || defaultTime : "",
          checkOut: newStatus === 1 ? m.checkOut : "",
        };
      })
    );

    if (blocked > 0) {
      toast(
        `Marked ${marked} selected as Present (${blocked} skipped: expired/frozen)`,
        { icon: "ℹ️" }
      );
    } else {
      toast.success(
        `Marked ${marked} selected as ${newStatus === 1 ? "Present" : "Absent"}`
      );
    }
    setSelectedIds(new Set());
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
    if (isViewMode) return;
    if (e.key === "Enter" && search.trim()) {
      e.preventDefault();
      if (filteredMembers.length > 0) {
        const target = filteredMembers[0];
        if (target.isBlockedFromPresent) {
          toast.error(
            `Cannot mark Present: ${target.full_name} is ${target.blockReason.toLowerCase()}`
          );
          return;
        }
        handleStatusChange(target.id, 1);
        toast.success(`Marked ${target.full_name} as Present`);
        setSearch("");
      }
    }
  };

  // Select all visible filtered members
  const allFilteredSelected =
    filteredMembers.length > 0 &&
    filteredMembers.every((m) => selectedIds.has(m.id));

  const toggleSelectAllFiltered = () => {
    if (isViewMode) return;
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
  const attendanceRate =
    members.length > 0 ? Math.round((presentCount / members.length) * 100) : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isViewMode) return;
    setError("");

    if (!selectedBranch) {
      setError("Please select a branch.");
      toast.error("Please select a branch");
      return;
    }

    if (members.length === 0) {
      setError("No members to record attendance for.");
      toast.error("No members to record attendance for");
      return;
    }

    const todayStr = getTodayDateString();
    if (attendanceDate > todayStr) {
      setError("Attendance date cannot be in the future.");
      toast.error("Attendance date cannot be in the future");
      return;
    }

    // Safety check: ensure no expired/frozen members are marked present
    const invalidPresents = members.filter(
      (m) => m.status === 1 && m.isBlockedFromPresent
    );
    if (invalidPresents.length > 0) {
      const names = invalidPresents.map((m) => m.full_name).join(", ");
      const msg = `Cannot mark present for ${names} (${invalidPresents[0].blockReason}). Please change to Absent before saving.`;
      setError(msg);
      toast.error(msg);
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

      if (isEditMode) {
        await updateBulkAttendance({
          branchId: selectedBranch,
          attendanceDate,
          records: recordsPayload,
        });
        toast.success(
          `Attendance updated successfully for ${recordsPayload.length} member(s)!`
        );
      } else {
        await markBulkAttendance({
          branchId: selectedBranch,
          attendanceDate,
          records: recordsPayload,
        });
        toast.success(
          `Attendance recorded successfully for ${recordsPayload.length} member(s)!`
        );
      }

      onSuccess();
      onClose();
    } catch (err) {
      const errMsg =
        err.response?.data?.message || "Failed to save attendance.";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="bulk-modal-overlay"
      onClick={saving ? undefined : onClose}
    >
      <div
        className={`bulk-modal-container ${isViewMode ? "view-mode" : ""}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bulk-modal-header">
          <div className="bulk-header-left">
            <h2>
              {isViewMode
                ? "View Attendance"
                : isEditMode
                ? "Edit Attendance"
                : "Mark Attendance"}
            </h2>
            {members.length > 0 && (
              <span className="bulk-member-badge">
                {members.length} Members
              </span>
            )}
            {isViewMode && (
              <span className="bulk-readonly-badge">Read Only</span>
            )}
          </div>
          <button
            className="bulk-close-btn"
            onClick={onClose}
            disabled={saving}
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Toolbar: Branch, Date & Presets */}
        <div className="bulk-toolbar">
          <div className="bulk-toolbar-left">
            {branches.length > 1 && (
              <div className="bulk-control-item">
                <span className="bulk-control-label">Branch</span>
                <select
                  className="bulk-select"
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  disabled={loadingBranches || saving || isViewMode}
                >
                  <option value="">Select branch</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="bulk-control-item">
              <span className="bulk-control-label">Date</span>
              <div className="bulk-date-wrapper">
                <DatePicker
                  value={attendanceDate}
                  onChange={(val) => {
                    if (isViewMode) return;
                    const dateStr =
                      typeof val === "string" ? val : val?.startDate || "";
                    if (dateStr > getTodayDateString()) {
                      toast.error("Attendance date cannot be in the future");
                      return;
                    }
                    setAttendanceDate(dateStr);
                  }}
                  asString={true}
                  allowRange={false}
                  allowClear={false}
                  maxDate={getTodayDateString()}
                  disabled={saving || isViewMode}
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
              disabled={!selectedBranch || members.length === 0 || saving || isViewMode}
              title={
                isViewMode
                  ? "Read-only view"
                  : "Mark all eligible active members as Present"
              }
            >
              <i className="fa-solid fa-check"></i> All Present
            </button>
            <button
              type="button"
              className="bulk-preset-btn absent-all"
              onClick={handleMarkAllAbsent}
              disabled={!selectedBranch || members.length === 0 || saving || isViewMode}
              title={isViewMode ? "Read-only view" : "Mark all as Absent"}
            >
              <i className="fa-solid fa-xmark"></i> All Absent
            </button>
            <div
              className={`bulk-tooltip-wrapper ${
                !isViewMode && selectedIds.size === 0 ? "has-tooltip" : ""
              }`}
              data-tooltip="Select members to sync time"
              title={
                isViewMode
                  ? "Read-only view"
                  : selectedIds.size === 0
                  ? "Just select the members to sync the time"
                  : `Sync check-in time for ${selectedIds.size} selected member(s)`
              }
              onClick={
                !isViewMode && selectedIds.size === 0
                  ? () =>
                      triggerNotice("Just select the members to sync the time")
                  : undefined
              }
            >
              <button
                type="button"
                className={`bulk-preset-btn sync-time ${
                  selectedIds.size === 0 || isViewMode ? "disabled" : ""
                }`}
                onClick={
                  !isViewMode && selectedIds.size > 0
                    ? handleSyncSelectedTime
                    : undefined
                }
                disabled={
                  !selectedBranch || saving || selectedIds.size === 0 || isViewMode
                }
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
                  disabled={saving}
                >
                  <i className="fa-solid fa-check"></i> Mark Present
                </button>
                <button
                  type="button"
                  className="bulk-selection-btn absent"
                  onClick={() => handleBulkMarkSelected(0)}
                  disabled={saving}
                >
                  <i className="fa-solid fa-xmark"></i> Mark Absent
                </button>
                <button
                  type="button"
                  className="bulk-selection-btn sync-time-btn"
                  onClick={handleSyncSelectedTime}
                  disabled={saving}
                  title="Sync check-in time to current time for selected"
                >
                  <i className="fa-regular fa-clock"></i> Sync Time
                </button>
                <button
                  type="button"
                  className="bulk-selection-btn clear"
                  onClick={() => setSelectedIds(new Set())}
                  disabled={saving}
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
                  placeholder={
                    isViewMode
                      ? "Search name, phone, or email..."
                      : "Search name, phone, or email... (Press Enter to mark)"
                  }
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  disabled={saving}
                />
                {search && (
                  <button
                    type="button"
                    className="bulk-search-clear-btn"
                    onClick={() => setSearch("")}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
                {!isViewMode && (
                  <span className="bulk-search-hint">↵ Enter to Mark</span>
                )}
              </div>
            )}

            <div className="bulk-tabs">
              <button
                type="button"
                className={`bulk-tab-btn ${
                  filterTab === "all" ? "active" : ""
                }`}
                onClick={() => setFilterTab("all")}
                disabled={saving}
              >
                All <span className="bulk-tab-badge">{members.length}</span>
              </button>
              <button
                type="button"
                className={`bulk-tab-btn tab-present ${
                  filterTab === "present" ? "active" : ""
                }`}
                onClick={() => setFilterTab("present")}
                disabled={saving}
              >
                Present <span className="bulk-tab-badge">{presentCount}</span>
              </button>
              <button
                type="button"
                className={`bulk-tab-btn tab-absent ${
                  filterTab === "absent" ? "active" : ""
                }`}
                onClick={() => setFilterTab("absent")}
                disabled={saving}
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
                      disabled={saving || isViewMode}
                      title={
                        isViewMode
                          ? "Read-only view"
                          : "Select / deselect all visible"
                      }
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
                          disabled={saving || isViewMode}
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
                          <div className="bulk-name-wrapper">
                            <div className="bulk-name-line">
                              <span
                                className="bulk-name-text"
                                title={m.full_name}
                              >
                                {m.full_name}
                              </span>
                              {m.isBlockedFromPresent && (
                                <span
                                  className={`bulk-pill-tag ${m.blockReason
                                    .toLowerCase()
                                    .replace(/\s+/g, "-")}`}
                                  title={`Cannot mark Present: ${m.blockReason}`}
                                >
                                  {m.blockReason}
                                </span>
                              )}
                            </div>
                            {m.phone && (
                              <span className="bulk-phone-muted">
                                {m.phone}
                                {m.plan_name ? ` · ${m.plan_name}` : ""}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="bulk-status-pill">
                          <button
                            type="button"
                            className={`bulk-pill-btn present ${
                              isPresent ? "active" : ""
                            } ${m.isBlockedFromPresent ? "blocked" : ""}`}
                            onClick={() => handleStatusChange(m.id, 1)}
                            disabled={m.isBlockedFromPresent || saving || isViewMode}
                            title={
                              isViewMode
                                ? "Read-only view"
                                : m.isBlockedFromPresent
                                ? `Cannot mark Present: ${m.blockReason}`
                                : "Mark Present"
                            }
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            className={`bulk-pill-btn absent ${
                              !isPresent ? "active" : ""
                            }`}
                            onClick={() => handleStatusChange(m.id, 0)}
                            disabled={saving || isViewMode}
                            title={isViewMode ? "Read-only view" : "Mark Absent"}
                          >
                            Absent
                          </button>
                        </div>
                      </td>
                      <td>
                        <input
                          type="time"
                          className={`bulk-time-mini ${
                            m.checkIn ? "has-value" : ""
                          }`}
                          value={m.checkIn || ""}
                          onChange={(e) =>
                            handleCheckInChange(m.id, e.target.value)
                          }
                          disabled={!isPresent || saving || isViewMode}
                          title={
                            isViewMode
                              ? "Read-only view"
                              : isPresent
                              ? "Check-in time"
                              : "Disabled (Absent)"
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="time"
                          className={`bulk-time-mini ${
                            m.checkOut ? "has-value" : ""
                          }`}
                          value={m.checkOut || ""}
                          onChange={(e) =>
                            handleCheckOutChange(m.id, e.target.value)
                          }
                          disabled={!isPresent || saving || isViewMode}
                          title={
                            isViewMode
                              ? "Read-only view"
                              : isPresent
                              ? "Check-out time"
                              : "Disabled (Absent)"
                          }
                        />
                      </td>
                      <td style={{ textAlign: "center" }}>
                        <button
                          type="button"
                          className="bulk-quick-flip-btn"
                          onClick={() => handleToggleSingle(m.id)}
                          disabled={saving || isViewMode}
                          title={
                            isViewMode
                              ? "Read-only view"
                              : m.isBlockedFromPresent && !isPresent
                              ? `Cannot mark Present: ${m.blockReason}`
                              : "Toggle Present / Absent"
                          }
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
              {isViewMode ? "Close" : "Cancel"}
            </button>
            {!isViewMode && (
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
                    <i className="fa-solid fa-check"></i>{" "}
                    {isEditMode ? "Update Attendance" : "Save Attendance"}
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckInModal;
