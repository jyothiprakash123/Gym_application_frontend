import { useEffect, useState, useContext, useCallback } from "react";
import api from "../../api/axios";
import { getAttendance, deleteBulkAttendance } from "../../api/attendance";
import { AuthContext } from "../../context/AuthContext";
import { usePermissions } from "../../context/PermissionContext";
import { Eye, Pencil, Trash2, CheckCircle, ArrowUp, ArrowDown } from "lucide-react";
import CheckInModal from "./CheckInModal";
import EditAttendanceModal from "./EditAttendanceModal";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
import { buildDateFilterParams } from "../../utils/dateUtils";
import toast from "react-hot-toast";
import { exportToExcel } from "../../utils/excelExport";
import "../Members/Members.css";
import "./Attendance.css";

import { AppContext } from "../../context/AppContext";

const Attendance = () => {
  const { user } = useContext(AuthContext);
  const { hasPermission } = usePermissions();
  const userRole = user?.role?.name || "";
  const canEditAttendance = hasPermission("attendance:bulk");
  const { selectedGym, selectedBranch } = useContext(AppContext);

  const [branches, setBranches] = useState([]);
  const [branchFilter, setBranchFilter] = useState("");
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);
  
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create");
  const [selectedBulkRecord, setSelectedBulkRecord] = useState(null);
  const [editRecord, setEditRecord] = useState(null);
  const [deleteConfirmRecord, setDeleteConfirmRecord] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const url = selectedGym
          ? `/branches?gymId=${selectedGym}&limit=100`
          : "/branches?limit=100";
        const res = await api.get(url);
        setBranches(res.data.data?.branches || []);
      } catch (err) {
        console.error("Failed to fetch branches", err);
      }
    };
    fetchBranches();
  }, [selectedGym]);

  // Sync branchFilter with context branch if set
  useEffect(() => {
    if (selectedBranch && selectedBranch !== "All Branches") {
      setBranchFilter(selectedBranch);
    }
  }, [selectedBranch]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchAttendance(currentPage, limit, debouncedSearch, sortConfig, selectedDate, branchFilter, createdDateFilter);
  }, [currentPage, limit, debouncedSearch, sortConfig, selectedGym, selectedBranch, selectedDate, branchFilter, createdDateFilter]);

  const fetchAttendance = async (
    page = 1,
    pageLimit = 10,
    searchQuery = "",
    sort = sortConfig,
    dateFilter = selectedDate,
    bFilter = branchFilter,
    cDateFilter = createdDateFilter
  ) => {
    try {
      setLoading(true);
      setError("");
      
      const params = {
        page,
        limit: pageLimit,
        search: searchQuery,
        view: "bulk",
        ...buildDateFilterParams(cDateFilter, {
          date: "createdDate",
          startDate: "createdStartDate",
          endDate: "createdEndDate",
        }),
      };

      if (selectedGym) params.gymId = selectedGym;
      const effectiveBranch = bFilter || (selectedBranch !== "All Branches" ? selectedBranch : "");
      if (effectiveBranch) params.branchId = effectiveBranch;

      if (dateFilter) {
        if (typeof dateFilter === "object") {
          if (dateFilter.startDate && dateFilter.endDate && dateFilter.startDate !== dateFilter.endDate) {
            params.startDate = dateFilter.startDate;
            params.endDate = dateFilter.endDate;
          } else if (dateFilter.startDate) {
            params.date = dateFilter.startDate;
          }
        } else {
          params.date = dateFilter;
        }
      }
      
      if (sort.key) {
        params.sort_by = sort.key;
        params.sort_dir = sort.direction;
      }

      const response = await getAttendance(params);
      setAttendance(response.data.data.attendance || []);
      setTotalPages(response.data.data.pagination?.totalPages || 1);
      setTotalItems(response.data.data.pagination?.totalItems || 0);
    } catch (err) {
      console.error("Failed to fetch attendance:", err);
      setError(err.response?.data?.message || "Failed to load attendance");
    } finally {
      setLoading(false);
    }
  };

  const handleViewBulk = (record) => {
    setModalMode("view");
    setSelectedBulkRecord({
      branchId: record.branch_id,
      date: record.attendance_date,
    });
    setIsCheckInOpen(true);
  };

  const handleEditBulk = (record) => {
    setModalMode("edit");
    setSelectedBulkRecord({
      branchId: record.branch_id,
      date: record.attendance_date,
    });
    setIsCheckInOpen(true);
  };

  const handleDeleteBulk = (record) => {
    setDeleteConfirmRecord(record);
  };

  const confirmDeleteBulk = async () => {
    if (!deleteConfirmRecord) return;

    try {
      setIsDeleting(true);
      await deleteBulkAttendance({
        branchId: deleteConfirmRecord.branch_id,
        date: deleteConfirmRecord.attendance_date,
      });
      toast.success("Attendance records deleted successfully");
      setDeleteConfirmRecord(null);
      fetchAttendance(currentPage, limit, debouncedSearch, sortConfig, selectedDate, branchFilter);
    } catch (error) {
      console.error("Failed to delete bulk record:", error);
      toast.error(
        error.response?.data?.message || "Failed to delete record"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endEntry = Math.min(currentPage * limit, totalItems);

  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const handleExport = () => {
    if (!attendance || attendance.length === 0) {
      toast.error("No attendance records to export");
      return;
    }

    try {
      exportToExcel({
        data: attendance,
        fileName: "Flezora_Attendance_Export",
        sheetName: "Attendance",
        columns: [
          { header: "Gym", key: "gym_name" },
          { header: "Branch", key: "branch_name" },
          {
            header: "Date",
            key: "attendance_date",
            formatter: (val) =>
              val ? new Date(val + "T00:00:00").toLocaleDateString() : "",
          },
          { header: "Total Count", key: "total_count" },
          { header: "Present Count", key: "present_count" },
          { header: "Absent Count", key: "absent_count" },
        ],
      });

      toast.success("Attendance exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export attendance to Excel");
    }
  };

  const SortableHeader = ({ label, sortKey }) => (
    <th className="sortable" onClick={() => handleSort(sortKey)}>
      {label}
      <i className={`fa-solid ${sortConfig.key === sortKey ? (sortConfig.direction === "asc" ? "fa-sort-up" : "fa-sort-down") : "fa-sort"} sort-icon`}></i>
    </th>
  );

  // Generate page numbers
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <div className="page-sub">
            Manage member check-ins and check-outs &nbsp;·&nbsp; {totalItems} total entries
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="attendance"
            ctaText="Mark Attendance"
            onCtaClick={() => {
              setModalMode("create");
              setSelectedBulkRecord(null);
              setIsCheckInOpen(true);
            }}
          />
          <button
            className="btn-primary"
            onClick={() => {
              setModalMode("create");
              setSelectedBulkRecord(null);
              setIsCheckInOpen(true);
            }}
          >
            <i className="fa-solid fa-clipboard-user"></i> Mark Attendance
          </button>
        </div>
      </div>

      <div className="table-card">
        <div className="toolbar">
          <div className="search-bar">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="Search attendance…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearch("")}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {branches.length > 1 && (
            <select
              className="attendance-branch-filter"
              value={branchFilter}
              onChange={(e) => {
                setBranchFilter(e.target.value);
                setCurrentPage(1);
              }}
              title="Filter by Branch"
            >
              <option value="">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}

          <DatePicker
            value={selectedDate}
            onChange={(val) => {
              setSelectedDate(val);
              setCurrentPage(1);
            }}
            placeholder="Filter by date"
            allowRange={true}
            closeOnSelect={true}
            dots={attendance.map((a) => a.attendance_date).filter(Boolean)}
            className="attendance-date-filter-picker"
          />

          <DatePicker
            value={createdDateFilter}
            onChange={(val) => {
              setCreatedDateFilter(val);
              setCurrentPage(1);
            }}
            placeholder="Created date"
            allowRange={true}
            allowClear={true}
            closeOnSelect={true}
            maxDate={new Date()}
          />

          {selectedDate && (
            <button
              type="button"
              className="tool-btn clear-filter-btn"
              onClick={() => {
                setSelectedDate("");
                setCurrentPage(1);
              }}
              title="Clear date filter"
            >
              <i className="fa-solid fa-xmark"></i> Clear Date
            </button>
          )}

          <button
            type="button"
            className="tool-btn"
            onClick={handleExport}
            title="Download as Excel"
          >
            <i className="fa-solid fa-download"></i> Export
          </button>
        </div>
        {loading && attendance.length === 0 ? (
          <div className="gyms-message">Loading attendance...</div>
        ) : error ? (
          <div className="gyms-message error">{error}</div>
        ) : attendance.length === 0 && !loading ? (
          <EmptyState 
            icon="fa-folder-open" 
            searchQuery={search}
            moduleKey="attendance"
            hasActiveFilters={Boolean(selectedDate || createdDateFilter || branchFilter)}
            buttonText="Mark Attendance"
            onButtonClick={() => {
              setModalMode("create");
              setSelectedBulkRecord(null);
              setIsCheckInOpen(true);
            }}
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table-attendance">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Gym / Branch</th>
                    <SortableHeader label="Date" sortKey="attendance_date" />
                    <th>Total</th>
                    <th>Created At</th>
                    <th>Created By</th>
                    <th className="col-actions" style={{ width: "80px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.map((record, index) => {
                    const isNearBottom = index >= Math.max(1, attendance.length - 3);
                    return (
                      <tr key={`${record.branch_id}-${record.attendance_date}`}>
                        <td>{(currentPage - 1) * limit + index + 1}</td>
                        <td>
                          <span className="gym-cell">
                            {record.gym_name || "-"} {record.branch_name ? `· ${record.branch_name}` : ""}
                          </span>
                        </td>
                        <td>
                          <div className="c-email" style={{ fontWeight: 500 }}>
                            {record.attendance_date 
                              ? new Date(record.attendance_date + "T00:00:00").toLocaleDateString()
                              : "—"}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                            <span className="badge b-plan" style={{ fontWeight: 600 }}>
                              {record.total_count} Total
                            </span>
                            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                              ({record.present_count} Present · {record.absent_count} Absent)
                            </span>
                          </div>
                        </td>
                        <CreatedAtCell value={record.created_at} />
                        <td style={{ whiteSpace: "nowrap", color: "var(--text-secondary)", fontSize: "13px" }}>
                          {record.marked_by_name || record.created_by_name || "—"}
                        </td>
                        <td className="col-actions">
                          <ActionMenu
                            isOpen={activeDropdownId === `${record.branch_id}-${record.attendance_date}`}
                            onToggle={() => {
                              const rowKey = `${record.branch_id}-${record.attendance_date}`;
                              setActiveDropdownId(
                                activeDropdownId === rowKey ? null : rowKey
                              );
                            }}
                            onClose={() => setActiveDropdownId(null)}
                            rowIndex={index}
                            rowCount={attendance.length}
                            moreTitle="Actions"
                          >
                            <ActionMenuItem
                              icon={Eye}
                              onClick={() => {
                                handleViewBulk(record);
                                setActiveDropdownId(null);
                              }}
                            >
                              View
                            </ActionMenuItem>
                            {canEditAttendance && (
                              <ActionMenuItem
                                icon={Pencil}
                                onClick={() => {
                                  handleEditBulk(record);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Edit
                              </ActionMenuItem>
                            )}
                            <ActionMenuDivider />
                            <ActionMenuItem
                              icon={Trash2}
                              danger
                              onClick={() => {
                                handleDeleteBulk(record);
                                setActiveDropdownId(null);
                              }}
                            >
                              Delete
                            </ActionMenuItem>
                          </ActionMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <div className="footer-info">
                Showing {startEntry}–{endEntry} of {totalItems} entries
                
                <select
                  className="limit-select"
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="pg-btn"
                    disabled={currentPage === 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                  >
                    <i className="fa-solid fa-chevron-left" style={{fontSize: "10px"}}></i>
                  </button>

                  {getPageNumbers().map((page, index) => (
                    <button
                      key={index}
                      className={`pg-btn ${page === currentPage ? "active" : ""}`}
                      onClick={() => page !== "..." && handlePageChange(page)}
                      disabled={page === "..."}
                    >
                      {page}
                    </button>
                  ))}

                  <button
                    className="pg-btn"
                    disabled={currentPage === totalPages}
                    onClick={() => handlePageChange(currentPage + 1)}
                  >
                    <i className="fa-solid fa-chevron-right" style={{fontSize: "10px"}}></i>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {isCheckInOpen && (
        <CheckInModal 
          isOpen={isCheckInOpen}
          mode={modalMode}
          initialBranch={selectedBulkRecord?.branchId || ""}
          initialDate={selectedBulkRecord?.date || ""}
          onClose={() => {
            setIsCheckInOpen(false);
            setSelectedBulkRecord(null);
            setModalMode("create");
          }}
          onSuccess={() => fetchAttendance(currentPage, limit, debouncedSearch, sortConfig, selectedDate, branchFilter)}
        />
      )}

      {editRecord && (
        <EditAttendanceModal 
          isOpen={!!editRecord}
          record={editRecord}
          onClose={() => setEditRecord(null)}
          onSuccess={() => fetchAttendance(currentPage, limit, debouncedSearch)}
        />
      )}

      <ConfirmationPopup
        isOpen={!!deleteConfirmRecord}
        title="Delete Attendance Records"
        message={`Are you sure you want to delete attendance records for ${
          deleteConfirmRecord?.branch_name || "this branch"
        } on ${deleteConfirmRecord?.attendance_date}? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={confirmDeleteBulk}
        onClose={() => !isDeleting && setDeleteConfirmRecord(null)}
      />
    </div>
  );
};

export default Attendance;
