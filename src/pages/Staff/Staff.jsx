import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import {
  Pencil,
  Trash2,
  Ban,
  CheckCircle2,
  Copy,
  Plus,
  Search,
  Filter,
  Download,
  X,
} from "lucide-react";
import "../Members/Members.css";

import CreateStaff from "./CreateStaff";
import EditStaff from "./EditStaff";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import CreatedAtCell from "../../components/CreatedAtCell";
import {
  Button,
  Badge,
  Card,
  Field,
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
import { exportToExcel } from "../../utils/excelExport";
import useRowSelection from "../../hooks/useRowSelection";

const Staff = () => {
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const { hasPermission } = usePermissions();

  const canAddStaff = hasPermission("staff:add");
  const canEditStaff = hasPermission("staff:edit");
  const canDeleteStaff = hasPermission("staff:delete");

  const [staffList, setStaffList] = useState([]);
  const { selectedIds, isSelected, isAllSelected, toggleRow, toggleAll } =
    useRowSelection(staffList);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [activeStaffCount, setActiveStaffCount] = useState(0);
  const [inactiveStaffCount, setInactiveStaffCount] = useState(0);
  const [trainersCount, setTrainersCount] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Delete",
    variant: "danger",
    isLoading: false,
    onConfirm: null,
  });

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState({ status: "all", createdDate: null });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [duplicateData, setDuplicateData] = useState(null);
  const [editStaffId, setEditStaffId] = useState(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchStaff(currentPage, limit, debouncedSearch, sortConfig, filters);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, debouncedSearch, sortConfig, filters, selectedGym, selectedBranch]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, limit]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const fetchStaff = async (
    page = 1,
    pageLimit = 10,
    searchQuery = "",
    sort = sortConfig,
    currentFilters = filters
  ) => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: pageLimit,
        search: searchQuery,
        ...buildDateFilterParams(currentFilters.createdDate),
      };

      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch) params.branchId = selectedBranch;
      if (sort.key) {
        params.sort_by = sort.key;
        params.sort_dir = sort.direction;
      }

      const response = await api.get("/staff", { params });
      let staffData = response.data.data.staff || [];
      const { pagination, stats } = response.data.data;

      if (currentFilters.status === "active") {
        staffData = staffData.filter((s) => s.is_active);
      } else if (currentFilters.status === "inactive") {
        staffData = staffData.filter((s) => !s.is_active);
      }

      setStaffList(staffData);

      if (pagination) {
        setTotalPages(pagination.totalPages);
        setTotalItems(pagination.totalItems);
        setCurrentPage(pagination.currentPage);
      }

      setActiveStaffCount(
        stats?.activeStaff !== undefined
          ? stats.activeStaff
          : staffData.filter((s) => s.is_active).length
      );
      setInactiveStaffCount(
        stats?.inactiveStaff !== undefined
          ? stats.inactiveStaff
          : staffData.filter((s) => !s.is_active).length
      );
      setTrainersCount(
        stats?.trainers !== undefined
          ? stats.trainers
          : staffData.filter(
              (s) =>
                s.role_name === "trainer" ||
                s.designation?.toLowerCase().includes("trainer")
            ).length
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch staff");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = (id, targetState) => {
    const actionText = targetState ? "Activate" : "Deactivate";
    setConfirmModal({
      isOpen: true,
      title: `${actionText} Staff Member`,
      message: targetState
        ? "Are you sure you want to activate this staff member? This will restore their login access."
        : "Are you sure you want to deactivate this staff member? This will immediately block their login access.",
      confirmText: actionText,
      variant: targetState ? "primary" : "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.patch(`/staff/${id}/toggle-status`, { isActive: targetState });
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success(`Staff member ${actionText.toLowerCase()}d successfully`);
          fetchStaff(currentPage, limit, debouncedSearch);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(
            err.response?.data?.message ||
              `Failed to ${actionText.toLowerCase()} staff`
          );
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Staff Member",
      message:
        "Are you sure you want to PERMANENTLY delete this staff member? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/staff/${id}/hard`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Staff member permanently deleted");
          fetchStaff(currentPage, limit, debouncedSearch);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete staff");
        }
      },
    });
  };

  const handleSort = (key) => {
    const direction =
      sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
    setSortConfig({ key, direction });
  };

  const getSortDir = (key) => (sortConfig.key === key ? sortConfig.direction : null);

  const handleExport = async () => {
    try {
      const params = { page: 1, limit: 1000, search: debouncedSearch };
      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch) params.branchId = selectedBranch;
      if (sortConfig.key) {
        params.sort_by = sortConfig.key;
        params.sort_dir = sortConfig.direction;
      }
      const response = await api.get("/staff", { params });
      let exportStaff = response.data.data?.staff || staffList;

      if (filters.status === "active") {
        exportStaff = exportStaff.filter((s) => s.is_active);
      } else if (filters.status === "inactive") {
        exportStaff = exportStaff.filter((s) => !s.is_active);
      }

      if (selectedIds.length > 0) {
        exportStaff = exportStaff.filter((s) => selectedIds.includes(s.id));
      }

      if (!exportStaff || exportStaff.length === 0) {
        toast.error("No staff found to export");
        return;
      }

      exportToExcel({
        data: exportStaff,
        fileName: "FlexAura_Staff_Export",
        sheetName: "Staff",
        columns: [
          { header: "Staff Name", key: "full_name" },
          { header: "Email", key: "email" },
          { header: "Phone", key: "phone" },
          { header: "Role", key: "role" },
          { header: "Gym", key: "gym_name" },
          { header: "Branch", key: "branch_name" },
          {
            header: "Status",
            key: "is_active",
            formatter: (val) => (val ? "Active" : "Inactive"),
          },
          {
            header: "Joining Date",
            key: "joining_date",
            formatter: (val) => (val ? new Date(val).toLocaleDateString() : ""),
          },
        ],
      });

      toast.success("Staff exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export staff to Excel");
    }
  };

  const getAvatarColorClass = (index) => {
    const colors = ["av-blue", "av-amber", "av-green"];
    return colors[index % colors.length];
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Staff</h1>
          <div className="page-sub">{totalItems} total staff</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="staff"
            ctaText={canAddStaff ? "Add Staff" : undefined}
            onCtaClick={canAddStaff ? () => setIsCreateOpen(true) : undefined}
          />
          {canAddStaff && (
            <Button icon={<Plus size={15} />} onClick={() => setIsCreateOpen(true)}>
              Add staff
            </Button>
          )}
        </div>
      </div>

      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total staff</div>
          <div className="stat-val c-default">{totalItems}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active</div>
          <div className="stat-val c-green">{activeStaffCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Inactive</div>
          <div className="stat-val c-amber">{inactiveStaffCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Trainers</div>
          <div className="stat-val c-blue">{trainersCount}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "20px", alignItems: "flex-start" }}>
        <div className="table-card" style={{ flex: 1, minWidth: 0 }}>
          <div className="toolbar" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ minWidth: 220, flex: "0 1 280px" }}>
                <Input
                  type="text"
                  size="sm"
                  leftIcon={<Search size={14} />}
                  placeholder="Search by name, email or phone…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <Button
                size="sm"
                variant={isFilterOpen ? "primary" : "secondary"}
                icon={<Filter size={13} />}
                onClick={() => setIsFilterOpen(!isFilterOpen)}
              >
                Filter
              </Button>
            </div>

            <Button
              size="sm"
              variant="secondary"
              icon={<Download size={14} />}
              onClick={handleExport}
              title="Download as Excel"
            >
              Export
            </Button>
          </div>

          {loading ? (
            <div className="gyms-message">Loading staff...</div>
          ) : error ? (
            <div className="gyms-message error">{error}</div>
          ) : staffList.length === 0 ? (
            <EmptyState
              icon="fa-folder-open"
              message="Add your first staff member to get started."
              buttonText={canAddStaff ? "Add Staff" : undefined}
              onButtonClick={canAddStaff ? () => setIsCreateOpen(true) : undefined}
              searchQuery={search}
              moduleKey="staff"
              hasActiveFilters={Boolean(
                filters.status !== "all" || filters.createdDate
              )}
            />
          ) : (
            <>
              <Table className="table-staff" cardClassName="ui-table-embedded">
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>
                      <input
                        type="checkbox"
                        className="cb"
                        aria-label="Select all"
                        checked={isAllSelected}
                        onChange={toggleAll}
                      />
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("full_name")} onSort={() => handleSort("full_name")}>
                      Name
                    </TableHeaderCell>
                    <TableHeaderCell>Contact</TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("branch_name")} onSort={() => handleSort("branch_name")}>
                      Gym / Branch
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("is_active")} onSort={() => handleSort("is_active")}>
                      Status
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("created_at")} onSort={() => handleSort("created_at")}>
                      Created At
                    </TableHeaderCell>
                    <TableHeaderCell>Created By</TableHeaderCell>
                    <TableHeaderCell className="col-actions">Actions</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {staffList.map((staff, index) => (
                    <TableRow key={staff.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          className="cb"
                          aria-label={`Select ${staff.full_name}`}
                          checked={isSelected(staff.id)}
                          onChange={() => toggleRow(staff.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="member-cell">
                          <div className={`av ${getAvatarColorClass(index)}`}>
                            {staff.full_name ? staff.full_name.charAt(0).toUpperCase() : "S"}
                          </div>
                          <div>
                            <div className="m-name">{staff.full_name}</div>
                            <div className="m-sub">
                              {staff.role_name ? (
                                <span style={{ fontWeight: 600, color: "var(--accent-blue)" }}>
                                  {staff.role_name.charAt(0).toUpperCase() + staff.role_name.slice(1)}
                                </span>
                              ) : null}
                              {staff.role_name && staff.designation ? " · " : ""}
                              {staff.designation || (!staff.role_name ? "—" : "")}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {staff.email ? (
                          <div className="c-email">{staff.email}</div>
                        ) : (
                          <div className="c-email muted">No email</div>
                        )}
                        <div className="c-phone">{staff.phone || "-"}</div>
                      </TableCell>
                      <TableCell>
                        <span className="gym-cell">
                          {staff.gym_name || "-"}{" "}
                          {staff.branch_name ? `· ${staff.branch_name}` : ""}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={staff.is_active ? "success" : "danger"}>
                          {staff.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <CreatedAtCell value={staff.created_at} />
                      <TableCell
                        style={{
                          whiteSpace: "nowrap",
                          color: "var(--text-secondary)",
                          fontSize: "13px",
                        }}
                      >
                        {staff.created_by_name || "—"}
                      </TableCell>
                      <TableCell className="col-actions">
                        <ActionMenu
                          isOpen={activeDropdownId === staff.id}
                          onToggle={() =>
                            setActiveDropdownId(
                              activeDropdownId === staff.id ? null : staff.id
                            )
                          }
                          onClose={() => setActiveDropdownId(null)}
                          rowIndex={index}
                          rowCount={staffList.length}
                          onEdit={() => setEditStaffId(staff.id)}
                        >
                          {canAddStaff && (
                            <ActionMenuItem
                              icon={Copy}
                              onClick={() => {
                                setDuplicateData(staff);
                                setIsCreateOpen(true);
                                setActiveDropdownId(null);
                              }}
                            >
                              Duplicate
                            </ActionMenuItem>
                          )}
                          {canEditStaff && (
                            <ActionMenuItem
                              icon={Pencil}
                              onClick={() => {
                                setEditStaffId(staff.id);
                                setActiveDropdownId(null);
                              }}
                            >
                              Edit
                            </ActionMenuItem>
                          )}

                          {canDeleteStaff &&
                            (staff.is_active ? (
                              <ActionMenuItem
                                icon={Ban}
                                onClick={() => {
                                  handleToggleStatus(staff.id, false);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Deactivate
                              </ActionMenuItem>
                            ) : (
                              <ActionMenuItem
                                icon={CheckCircle2}
                                onClick={() => {
                                  handleToggleStatus(staff.id, true);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Activate
                              </ActionMenuItem>
                            ))}

                          {canDeleteStaff && <ActionMenuDivider />}

                          {canDeleteStaff && (
                            <ActionMenuItem
                              icon={Trash2}
                              danger
                              onClick={() => {
                                handleHardDelete(staff.id);
                                setActiveDropdownId(null);
                              }}
                            >
                              Delete
                            </ActionMenuItem>
                          )}
                        </ActionMenu>
                      </TableCell>
                    </TableRow>
                  ))}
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

        {isFilterOpen && (
          <Card className="filter-side-panel" style={{ width: 280, flexShrink: 0 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Filters</h3>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Close filters"
                icon={<X size={14} />}
                onClick={() => setIsFilterOpen(false)}
              />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <Select
                label="Status"
                size="sm"
                value={filters.status}
                onChange={(e) => {
                  setFilters({ ...filters, status: e.target.value });
                  setCurrentPage(1);
                }}
                options={[
                  { value: "all", label: "All Staff" },
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
              />

              <Field label="Created Date">
                <Calendar
                  value={filters.createdDate}
                  onChange={(val) => {
                    setFilters((prev) => ({ ...prev, createdDate: val }));
                    setCurrentPage(1);
                  }}
                  placeholder="Specific date or range"
                  allowRange={true}
                  allowClear={true}
                  align="right"
                  fullWidth={true}
                  maxDate={new Date()}
                />
              </Field>

              <Button
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => {
                  setFilters({ status: "all", createdDate: null });
                  setCurrentPage(1);
                }}
              >
                Clear Filters
              </Button>
            </div>
          </Card>
        )}
      </div>

      <CreateStaff
        isOpen={isCreateOpen}
        initialData={duplicateData}
        onClose={() => {
          setIsCreateOpen(false);
          setDuplicateData(null);
        }}
        onSuccess={() => fetchStaff(currentPage, limit, debouncedSearch)}
      />
      <EditStaff
        isOpen={Boolean(editStaffId)}
        staffId={editStaffId}
        onClose={() => setEditStaffId(null)}
        onSuccess={() => fetchStaff(currentPage, limit, debouncedSearch)}
      />

      <ConfirmationPopup
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        variant={confirmModal.variant}
        isLoading={confirmModal.isLoading}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

export default Staff;
