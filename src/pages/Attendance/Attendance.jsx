import { useEffect, useState, useContext } from "react";
import api from "../../api/axios";
import { getAttendance, deleteBulkAttendance } from "../../api/attendance";
import { usePermissions } from "../../context/PermissionContext";
import {
  Eye,
  Pencil,
  Trash2,
  ClipboardCheck,
  Search,
  Download,
  X,
} from "lucide-react";
import CheckInModal from "./CheckInModal";
import EditAttendanceModal from "./EditAttendanceModal";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import CreatedAtCell from "../../components/CreatedAtCell";
import {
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
  TablePagination,
} from "../../components/ui";
import { buildDateFilterParams } from "../../utils/dateUtils";
import toast from "react-hot-toast";
import { exportToExcel } from "../../utils/excelExport";
import "../Members/Members.css";
import "./Attendance.css";
import { AppContext } from "../../context/AppContext";

const Attendance = () => {
  const { hasPermission } = usePermissions();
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

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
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
    fetchAttendance(
      currentPage,
      limit,
      debouncedSearch,
      sortConfig,
      selectedDate,
      branchFilter,
      createdDateFilter
    );
    // oxlint-disable-next-line react-hooks/exhaustive-deps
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
      const effectiveBranch =
        bFilter || (selectedBranch !== "All Branches" ? selectedBranch : "");
      if (effectiveBranch) params.branchId = effectiveBranch;

      if (dateFilter) {
        if (typeof dateFilter === "object") {
          if (
            dateFilter.startDate &&
            dateFilter.endDate &&
            dateFilter.startDate !== dateFilter.endDate
          ) {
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
      fetchAttendance(
        currentPage,
        limit,
        debouncedSearch,
        sortConfig,
        selectedDate,
        branchFilter
      );
    } catch (err) {
      console.error("Failed to delete bulk record:", err);
      toast.error(err.response?.data?.message || "Failed to delete record");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSort = (key) => {
    const direction =
      sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
    setSortConfig({ key, direction });
  };

  const getSortDir = (key) => (sortConfig.key === key ? sortConfig.direction : null);

  const handleExport = () => {
    if (!attendance || attendance.length === 0) {
      toast.error("No attendance records to export");
      return;
    }

    try {
      exportToExcel({
        data: attendance,
        fileName: "FlexAura_Attendance_Export",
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
          <Button
            icon={<ClipboardCheck size={15} />}
            onClick={() => {
              setModalMode("create");
              setSelectedBulkRecord(null);
              setIsCheckInOpen(true);
            }}
          >
            Mark Attendance
          </Button>
        </div>
      </div>

      <div className="table-card">
        <div className="toolbar" style={{ gap: 10, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 210, flex: "0 1 260px" }}>
            <Input
              type="text"
              size="sm"
              leftIcon={<Search size={14} />}
              placeholder="Search attendance…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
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

          {branches.length > 1 && (
            <div style={{ minWidth: 165 }}>
              <Select
                size="sm"
                value={branchFilter}
                onChange={(e) => {
                  setBranchFilter(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="All Branches"
                options={branches.map((b) => ({ value: b.id, label: b.name }))}
              />
            </div>
          )}

          <Calendar
            value={selectedDate}
            onChange={(val) => {
              setSelectedDate(val);
              setCurrentPage(1);
            }}
            placeholder="Filter by date"
            allowRange={true}
            dots={attendance.map((a) => a.attendance_date).filter(Boolean)}
            className="attendance-date-filter-picker"
          />

          <Calendar
            value={createdDateFilter}
            onChange={(val) => {
              setCreatedDateFilter(val);
              setCurrentPage(1);
            }}
            placeholder="Created date"
            allowRange={true}
            allowClear={true}
            maxDate={new Date()}
          />

          {selectedDate && (
            <Button
              variant="ghost"
              size="sm"
              icon={<X size={13} />}
              onClick={() => {
                setSelectedDate("");
                setCurrentPage(1);
              }}
              title="Clear date filter"
            >
              Clear Date
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            icon={<Download size={14} />}
            onClick={handleExport}
            title="Download as Excel"
          >
            Export
          </Button>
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
            <Table className="table-attendance" cardClassName="ui-table-embedded">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>S.No</TableHeaderCell>
                  <TableHeaderCell>Gym / Branch</TableHeaderCell>
                  <TableHeaderCell
                    sortable
                    sortDirection={getSortDir("attendance_date")}
                    onSort={() => handleSort("attendance_date")}
                  >
                    Date
                  </TableHeaderCell>
                  <TableHeaderCell>Total</TableHeaderCell>
                  <TableHeaderCell>Created At</TableHeaderCell>
                  <TableHeaderCell>Created By</TableHeaderCell>
                  <TableHeaderCell className="col-actions">Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {attendance.map((record, index) => {
                  const rowKey = `${record.branch_id}-${record.attendance_date}`;
                  return (
                    <TableRow key={rowKey}>
                      <TableCell>{(currentPage - 1) * limit + index + 1}</TableCell>
                      <TableCell>
                        <span className="gym-cell">
                          {record.gym_name || "-"}{" "}
                          {record.branch_name ? `· ${record.branch_name}` : ""}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="c-email" style={{ fontWeight: 500 }}>
                          {record.attendance_date
                            ? new Date(record.attendance_date + "T00:00:00").toLocaleDateString()
                            : "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                          <Badge variant="info">{record.total_count} Total</Badge>
                          <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                            ({record.present_count} Present · {record.absent_count} Absent)
                          </span>
                        </div>
                      </TableCell>
                      <CreatedAtCell value={record.created_at} />
                      <TableCell
                        style={{
                          whiteSpace: "nowrap",
                          color: "var(--text-secondary)",
                          fontSize: "13px",
                        }}
                      >
                        {record.marked_by_name || record.created_by_name || "—"}
                      </TableCell>
                      <TableCell className="col-actions">
                        <ActionMenu
                          isOpen={activeDropdownId === rowKey}
                          onToggle={() =>
                            setActiveDropdownId(activeDropdownId === rowKey ? null : rowKey)
                          }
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
                              setDeleteConfirmRecord(record);
                              setActiveDropdownId(null);
                            }}
                          >
                            Delete
                          </ActionMenuItem>
                        </ActionMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <TablePagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              limit={limit}
              onPageChange={(p) => setCurrentPage(p)}
              onLimitChange={(n) => {
                setLimit(n);
                setCurrentPage(1);
              }}
            />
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
          onSuccess={() =>
            fetchAttendance(
              currentPage,
              limit,
              debouncedSearch,
              sortConfig,
              selectedDate,
              branchFilter
            )
          }
        />
      )}

      {editRecord && (
        <EditAttendanceModal
          isOpen={Boolean(editRecord)}
          record={editRecord}
          onClose={() => setEditRecord(null)}
          onSuccess={() => fetchAttendance(currentPage, limit, debouncedSearch)}
        />
      )}

      <ConfirmationPopup
        isOpen={Boolean(deleteConfirmRecord)}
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
