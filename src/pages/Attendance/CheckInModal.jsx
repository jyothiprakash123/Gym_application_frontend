import { useState, useEffect, useContext, useRef, useCallback } from "react";
import {
  Check,
  X,
  Clock,
  Search,
  Repeat,
  Building2,
  Users,
} from "lucide-react";
import api from "../../api/axios";
import {
  markBulkAttendance,
  updateBulkAttendance,
  getAttendance,
} from "../../api/attendance";
import { AppContext } from "../../context/AppContext";
import {
  Modal,
  Button,
  Badge,
  Input,
  Select,
  Calendar,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "../../components/ui";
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
  mode = "create",
}) => {
  const isViewMode = mode === "view";
  const isEditMode = mode === "edit";
  const { selectedGym, selectedBranch: contextBranch } = useContext(AppContext);

  const [branches, setBranches] = useState([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(getTodayDateString());
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState("all");
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [quickNotice, setQuickNotice] = useState("");

  const [loadingBranches, setLoadingBranches] = useState(false);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const searchInputRef = useRef(null);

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
        const attendanceMap = new Map();
        existingAttendance.forEach((rec) => attendanceMap.set(rec.member_id, rec));

        const currentTimeStr = getLocalTimeString();
        const todayStr = getTodayDateString();

        const mappedMembers = branchMembers.map((m) => {
          const existing = attendanceMap.get(m.id);
          const expiryDateStr = m.expiry_date
            ? String(m.expiry_date).split("T")[0]
            : "";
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
          }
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
            status: isBlockedFromPresent ? 0 : 1,
            checkIn: isBlockedFromPresent ? "" : currentTimeStr,
            checkOut: "",
          };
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
        if (isMounted) setLoadingMembers(false);
      }
    };

    loadMembersAndAttendance();
    return () => {
      isMounted = false;
    };
  }, [selectedBranch, attendanceDate, isOpen]);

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
        return { ...m, status: 1, checkIn: m.checkIn || defaultTime };
      })
    );

    if (blockedCount > 0) {
      toast(
        `Marked ${markedCount} Present (${blockedCount} kept Absent: expired/frozen)`,
        { icon: "ℹ️" }
      );
      triggerNotice(`Marked ${markedCount} Present (${blockedCount} kept Absent)`);
    } else {
      toast.success(`Marked all ${markedCount} members as Present`);
      triggerNotice(`Marked all ${markedCount} members as Present`);
    }
  };

  const handleMarkAllAbsent = () => {
    if (isViewMode) return;
    setMembers((prev) =>
      prev.map((m) => ({ ...m, status: 0, checkIn: "", checkOut: "" }))
    );
    toast.success(`Marked all ${members.length} members as Absent`);
    triggerNotice(`Marked all ${members.length} members as Absent`);
  };

  const handleSyncSelectedTime = () => {
    if (isViewMode) return;
    if (selectedIds.size === 0) {
      triggerNotice("Select members first to sync check-in time");
      toast("Select members first to sync check-in time", { icon: "👆" });
      return;
    }
    const nowStr = getLocalTimeString();
    let synced = 0;
    setMembers((prev) =>
      prev.map((m) => {
        if (!selectedIds.has(m.id) || m.isBlockedFromPresent) return m;
        synced++;
        return { ...m, status: 1, checkIn: nowStr };
      })
    );
    toast.success(`Synced check-in time (${nowStr}) for ${synced} member(s)`);
    triggerNotice(`Synced check-in time (${nowStr}) for ${synced} member(s)`);
  };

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
        if (newStatus === 0) return { ...m, status: 0, checkIn: "", checkOut: "" };
        return { ...m, status: 1, checkIn: m.checkIn || defaultTime };
      })
    );
  };

  const handleToggleSingle = (memberId) => {
    if (isViewMode) return;
    const target = members.find((m) => m.id === memberId);
    if (!target) return;
    const nextStatus = target.status === 1 ? 0 : 1;
    handleStatusChange(memberId, nextStatus);
  };

  const handleCheckInChange = (memberId, time) => {
    if (isViewMode) return;
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, checkIn: time } : m))
    );
  };

  const handleCheckOutChange = (memberId, time) => {
    if (isViewMode) return;
    setMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, checkOut: time } : m))
    );
  };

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

  const allFilteredSelected =
    filteredMembers.length > 0 &&
    filteredMembers.every((m) => selectedIds.has(m.id));

  const toggleSelectAllFiltered = () => {
    if (isViewMode) return;
    const visibleIds = filteredMembers.map((m) => m.id);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const presentCount = members.filter((m) => m.status === 1).length;
  const absentCount = members.filter((m) => m.status === 0).length;
  const attendanceRate =
    members.length > 0 ? Math.round((presentCount / members.length) * 100) : 0;

  const handleSubmit = async () => {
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

  const title = isViewMode
    ? "View Attendance"
    : isEditMode
      ? "Edit Attendance"
      : "Mark Attendance";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      loading={saving}
      title={title}
      subtitle={
        members.length > 0
          ? `${members.length} members · ${presentCount} Present · ${absentCount} Absent (${attendanceRate}%)`
          : "Record bulk member attendance for a branch and date"
      }
      footer={
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            width: "100%",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {members.length > 0 && (
              <>
                <Badge variant="success">{presentCount} Present</Badge>
                <Badge variant="danger">{absentCount} Absent</Badge>
                <Badge variant="info">{attendanceRate}% Present</Badge>
              </>
            )}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              {isViewMode ? "Close" : "Cancel"}
            </Button>
            {!isViewMode && (
              <Button
                variant="primary"
                icon={<Check size={15} />}
                loading={saving}
                disabled={loadingMembers || !selectedBranch || members.length === 0}
                onClick={handleSubmit}
              >
                {saving
                  ? "Saving..."
                  : isEditMode
                    ? "Update Attendance"
                    : "Save Attendance"}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {/* Toolbar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            {branches.length > 1 && (
              <div style={{ minWidth: 180 }}>
                <Select
                  size="sm"
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  disabled={loadingBranches || saving || isViewMode}
                  placeholder="Select branch"
                  options={branches.map((b) => ({ value: b.id, label: b.name }))}
                />
              </div>
            )}

            <div style={{ minWidth: 180 }}>
              <Calendar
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

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant="outline"
              icon={<Check size={14} />}
              onClick={handleMarkAllPresent}
              disabled={!selectedBranch || members.length === 0 || saving || isViewMode}
            >
              All Present
            </Button>
            <Button
              size="sm"
              variant="outline"
              icon={<X size={14} />}
              onClick={handleMarkAllAbsent}
              disabled={!selectedBranch || members.length === 0 || saving || isViewMode}
            >
              All Absent
            </Button>
            <Button
              size="sm"
              variant="secondary"
              icon={<Clock size={14} />}
              onClick={handleSyncSelectedTime}
              disabled={!selectedBranch || saving || selectedIds.size === 0 || isViewMode}
            >
              Sync Time{selectedIds.size > 0 ? ` (${selectedIds.size})` : ""}
            </Button>
          </div>
        </div>

        {error && (
          <div className="ui-form-error-banner" role="alert">
            <span>{error}</span>
          </div>
        )}

        {/* Sub-bar: Search, Selection, Filter Tabs */}
        {selectedBranch && members.length > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            {selectedIds.size > 0 ? (
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <Badge variant="info">{selectedIds.size} selected</Badge>
                <Button
                  size="sm"
                  variant="primary"
                  icon={<Check size={13} />}
                  onClick={() => handleBulkMarkSelected(1)}
                  disabled={saving}
                >
                  Mark Present
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  icon={<X size={13} />}
                  onClick={() => handleBulkMarkSelected(0)}
                  disabled={saving}
                >
                  Mark Absent
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedIds(new Set())}
                  disabled={saving}
                >
                  Deselect
                </Button>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 6, flex: "1 1 260px", maxWidth: 400 }}>
                <Input
                  ref={searchInputRef}
                  type="text"
                  size="sm"
                  leftIcon={<Search size={14} />}
                  placeholder={
                    isViewMode
                      ? "Search name, phone, or email..."
                      : "Search... (Enter marks top result Present)"
                  }
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                  disabled={saving}
                />
                {search && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Clear search"
                    icon={<X size={13} />}
                    onClick={() => setSearch("")}
                  />
                )}
              </div>
            )}

            <div style={{ display: "flex", gap: 6 }}>
              <Button
                size="sm"
                variant={filterTab === "all" ? "primary" : "ghost"}
                onClick={() => setFilterTab("all")}
              >
                All ({members.length})
              </Button>
              <Button
                size="sm"
                variant={filterTab === "present" ? "primary" : "ghost"}
                onClick={() => setFilterTab("present")}
              >
                Present ({presentCount})
              </Button>
              <Button
                size="sm"
                variant={filterTab === "absent" ? "primary" : "ghost"}
                onClick={() => setFilterTab("absent")}
              >
                Absent ({absentCount})
              </Button>
            </div>
          </div>
        )}

        {quickNotice && (
          <div style={{ fontSize: 12.5, color: "var(--accent-blue)", fontWeight: 500 }}>
            {quickNotice}
          </div>
        )}

        {/* Table Content */}
        {!selectedBranch ? (
          <div className="bulk-empty-message">
            <Building2 size={28} />
            <p>Please select a branch to load members.</p>
          </div>
        ) : loadingMembers ? (
          <div className="bulk-empty-message">
            <p>Loading branch members and attendance records...</p>
          </div>
        ) : members.length === 0 ? (
          <div className="bulk-empty-message">
            <Users size={28} />
            <p>No active members found in this branch.</p>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="bulk-empty-message">
            <Search size={28} />
            <p>No members match the current filter.</p>
          </div>
        ) : (
          <Table compact stickyHeader className="bulk-table">
            <TableHead>
              <TableRow>
                <TableHeaderCell align="center">
                  <input
                    type="checkbox"
                    className="ui-checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAllFiltered}
                    disabled={saving || isViewMode}
                  />
                </TableHeaderCell>
                <TableHeaderCell>#</TableHeaderCell>
                <TableHeaderCell>Member</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Check In</TableHeaderCell>
                <TableHeaderCell>Check Out</TableHeaderCell>
                <TableHeaderCell align="center">Flip</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredMembers.map((m, idx) => {
                const isPresent = m.status === 1;
                const isChecked = selectedIds.has(m.id);
                return (
                  <TableRow
                    key={m.id}
                    className={`${isChecked ? "selected" : ""} ${
                      isPresent ? "status-present-row" : "status-absent-row"
                    }`}
                  >
                    <TableCell align="center">
                      <input
                        type="checkbox"
                        className="ui-checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectMember(m.id)}
                        disabled={saving || isViewMode}
                      />
                    </TableCell>
                    <TableCell>{idx + 1}</TableCell>
                    <TableCell>
                      <div className="bulk-member-compact">
                        <div className={`bulk-avatar-mini ${isPresent ? "present" : "absent"}`}>
                          {m.full_name ? m.full_name.charAt(0).toUpperCase() : "?"}
                        </div>
                        <div className="bulk-name-wrapper">
                          <div className="bulk-name-line" style={{ gap: 6, flexWrap: "wrap" }}>
                            <span className="bulk-name-text" title={m.full_name}>
                              {m.full_name}
                            </span>
                            {m.isBlockedFromPresent && (
                              <Badge variant="danger">{m.blockReason}</Badge>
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
                    </TableCell>
                    <TableCell>
                      <div style={{ display: "inline-flex", gap: 4 }}>
                        <Button
                          size="sm"
                          variant={isPresent ? "primary" : "secondary"}
                          onClick={() => handleStatusChange(m.id, 1)}
                          disabled={m.isBlockedFromPresent || saving || isViewMode}
                        >
                          Present
                        </Button>
                        <Button
                          size="sm"
                          variant={!isPresent ? "danger" : "secondary"}
                          onClick={() => handleStatusChange(m.id, 0)}
                          disabled={saving || isViewMode}
                        >
                          Absent
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="time"
                        size="sm"
                        value={m.checkIn || ""}
                        onChange={(e) => handleCheckInChange(m.id, e.target.value)}
                        disabled={!isPresent || saving || isViewMode}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="time"
                        size="sm"
                        value={m.checkOut || ""}
                        onChange={(e) => handleCheckOutChange(m.id, e.target.value)}
                        disabled={!isPresent || saving || isViewMode}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Toggle status"
                        icon={<Repeat size={14} />}
                        onClick={() => handleToggleSingle(m.id)}
                        disabled={saving || isViewMode}
                      />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </Modal>
  );
};

export default CheckInModal;
