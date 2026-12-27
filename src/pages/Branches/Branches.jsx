import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { Trash2, Ban, Copy, Plus, Search, Filter, Download, X } from "lucide-react";
import "../Members/Members.css";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";

import CreateBranch from "./CreateBranch";
import EditBranch from "./EditBranch";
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
import { resolvePlanLimits } from "../../utils/planLimits";

const Branches = () => {
  const { user } = useContext(AuthContext);
  const userRole = (user?.role?.name || user?.role_name || "").toLowerCase();
  const { selectedGym, gyms } = useContext(AppContext);
  const [billingPlans, setBillingPlans] = useState([]);

  const [branches, setBranches] = useState([]);
  const { selectedIds, isSelected, isAllSelected, toggleRow, toggleAll } =
    useRowSelection(branches);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [activeBranchesCount, setActiveBranchesCount] = useState(0);
  const [inactiveBranchesCount, setInactiveBranchesCount] = useState(0);
  const [limit, setLimit] = useState(10);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Delete",
    variant: "danger",
    isLoading: false,
    onConfirm: null,
  });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [duplicateData, setDuplicateData] = useState(null);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState({ status: "all", createdDate: null });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editBranchId, setEditBranchId] = useState(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    if (userRole === "system-admin" || userRole === "super-admin") {
      api
        .get("/gyms/billing-plans")
        .then((res) => setBillingPlans(res.data?.data?.billingPlans || []))
        .catch(() => {});
    }
  }, [userRole]);

  useEffect(() => {
    fetchBranches(currentPage, limit, debouncedSearch, sortConfig, filters);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, debouncedSearch, sortConfig, filters, selectedGym]);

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

  const fetchBranches = async (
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
      if (sort.key) {
        params.sort_by = sort.key;
        params.sort_dir = sort.direction;
      }

      const response = await api.get("/branches", { params });
      let branchesData = response.data.data.branches || [];
      const pagination = response.data.data.pagination;
      const stats = response.data.data?.stats;

      if (currentFilters.status === "active") {
        branchesData = branchesData.filter((b) => b.is_active);
      } else if (currentFilters.status === "inactive") {
        branchesData = branchesData.filter((b) => !b.is_active);
      }

      setBranches(branchesData);

      if (pagination) {
        setTotalPages(pagination.totalPages);
        setTotalItems(pagination.totalItems);
        setCurrentPage(pagination.currentPage);
      }

      setActiveBranchesCount(
        stats?.activeBranches !== undefined
          ? stats.activeBranches
          : branchesData.filter((b) => b.is_active).length
      );
      setInactiveBranchesCount(
        stats?.inactiveBranches !== undefined
          ? stats.inactiveBranches
          : branchesData.filter((b) => !b.is_active).length
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch branches");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Deactivate Branch",
      message: "Are you sure you want to deactivate this branch?",
      confirmText: "Deactivate",
      variant: "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/branches/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Branch deactivated successfully");
          fetchBranches(currentPage, limit, debouncedSearch);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to deactivate branch");
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Branch",
      message:
        "Are you sure you want to PERMANENTLY delete this branch? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/branches/${id}/hard`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Branch permanently deleted");
          fetchBranches(currentPage, limit, debouncedSearch);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete branch");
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
      if (sortConfig.key) {
        params.sort_by = sortConfig.key;
        params.sort_dir = sortConfig.direction;
      }
      const response = await api.get("/branches", { params });
      let exportBranches = response.data.data?.branches || branches;

      if (filters.status === "active") {
        exportBranches = exportBranches.filter((b) => b.is_active);
      } else if (filters.status === "inactive") {
        exportBranches = exportBranches.filter((b) => !b.is_active);
      }

      if (selectedIds.length > 0) {
        exportBranches = exportBranches.filter((b) => selectedIds.includes(b.id));
      }

      if (!exportBranches || exportBranches.length === 0) {
        toast.error("No branches found to export");
        return;
      }

      exportToExcel({
        data: exportBranches,
        fileName: "FlexAura_Branches_Export",
        sheetName: "Branches",
        columns: [
          { header: "Branch Name", key: "name" },
          { header: "Gym Name", key: "gym_name" },
          { header: "Email", key: "email" },
          { header: "Phone", key: "phone" },
          { header: "Address", key: "address" },
          { header: "City", key: "city" },
          { header: "State", key: "state" },
          {
            header: "Status",
            key: "is_active",
            formatter: (val) => (val ? "Active" : "Inactive"),
          },
          {
            header: "Created Date",
            key: "created_at",
            formatter: (val) => (val ? new Date(val).toLocaleDateString() : ""),
          },
        ],
      });

      toast.success("Branches exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export branches to Excel");
    }
  };

  const getAvatarColorClass = (index) => {
    const colors = ["av-blue", "av-amber", "av-green"];
    return colors[index % colors.length];
  };

  const currentGym =
    gyms.find((g) => g.id === (selectedGym || user?.gym_id)) || gyms[0];
  const currentPlan =
    billingPlans.find((bp) => bp.id === currentGym?.billing_plan_id) ||
    (currentGym?.billing_plan_name || user?.billing_plan_name
      ? { name: currentGym?.billing_plan_name || user?.billing_plan_name }
      : null);
  const branchLimits = resolvePlanLimits(currentPlan);
  const branchLimitReached =
    branchLimits.maxBranches !== -1 &&
    activeBranchesCount >= branchLimits.maxBranches;

  const branchLimitMessage =
    branchLimits.planName.toLowerCase() === "pro"
      ? "Your Pro plan supports up to 5 active branches. Please upgrade to Enterprise to add more branches."
      : branchLimits.planName.toLowerCase() === "enterprise"
        ? `Your Enterprise plan limit of ${branchLimits.maxBranches} active branch(es) has been reached.`
        : `Your ${branchLimits.planName} plan supports only ${branchLimits.maxBranches} branch. Please upgrade your plan to add more branches.`;

  const handleOpenCreateBranch = (dupBranch = null) => {
    if (branchLimitReached) {
      toast.error(branchLimitMessage);
      return;
    }
    if (dupBranch) setDuplicateData(dupBranch);
    setIsCreateOpen(true);
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Branches</h1>
          <div className="page-sub">{totalItems} total branches</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="branches"
            ctaText="Add Branch"
            onCtaClick={() => handleOpenCreateBranch(null)}
          />
          <Button
            icon={<Plus size={15} />}
            onClick={() => handleOpenCreateBranch(null)}
            disabled={branchLimitReached}
            title={branchLimitReached ? branchLimitMessage : "Add branch"}
          >
            Add branch
          </Button>
        </div>
      </div>

      {branchLimitReached && (
        <div
          style={{
            marginBottom: "14px",
            padding: "10px 14px",
            borderRadius: "8px",
            background: "rgba(245, 158, 11, 0.12)",
            border: "1px solid rgba(245, 158, 11, 0.35)",
            color: "#b45309",
            fontSize: "0.875rem",
          }}
        >
          {branchLimitMessage}
        </div>
      )}

      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total branches</div>
          <div className="stat-val c-default">{totalItems}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active</div>
          <div className="stat-val c-green">{activeBranchesCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Inactive</div>
          <div className="stat-val c-amber">{inactiveBranchesCount}</div>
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
            <div className="gyms-message">Loading branches...</div>
          ) : error ? (
            <div className="gyms-message error">{error}</div>
          ) : branches.length === 0 ? (
            <EmptyState
              icon="fa-folder-open"
              searchQuery={search}
              moduleKey="branches"
              hasActiveFilters={Boolean(
                filters.status !== "all" || filters.createdDate
              )}
              buttonText="Add Branch"
              onButtonClick={() => handleOpenCreateBranch(null)}
            />
          ) : (
            <>
              <Table className="table-branches" cardClassName="ui-table-embedded">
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
                    <TableHeaderCell sortable sortDirection={getSortDir("name")} onSort={() => handleSort("name")}>
                      Name
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("phone")} onSort={() => handleSort("phone")}>
                      Contact
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("city")} onSort={() => handleSort("city")}>
                      City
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
                  {branches.map((branch, index) => (
                    <TableRow key={branch.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          className="cb"
                          aria-label={`Select ${branch.name}`}
                          checked={isSelected(branch.id)}
                          onChange={() => toggleRow(branch.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="member-cell">
                          <div className={`av ${getAvatarColorClass(index)}`}>
                            {branch.name ? branch.name.charAt(0).toUpperCase() : "B"}
                          </div>
                          <div>
                            <div className="m-name">{branch.name}</div>
                            {(userRole === "system-admin" || userRole === "super-admin") && (
                              <div className="m-sub">{branch.gym_name || "—"}</div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {branch.email ? (
                          <div className="c-email">{branch.email}</div>
                        ) : (
                          <div className="c-email muted">No email</div>
                        )}
                        <div className="c-phone">{branch.phone || "-"}</div>
                      </TableCell>
                      <TableCell>
                        <span className="gym-cell">{branch.city || "-"}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={branch.is_active ? "success" : "danger"}>
                          {branch.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <CreatedAtCell value={branch.created_at} />
                      <TableCell
                        style={{
                          whiteSpace: "nowrap",
                          color: "var(--text-secondary)",
                          fontSize: "13px",
                        }}
                      >
                        {branch.created_by_name || "—"}
                      </TableCell>
                      <TableCell>
                        <ActionMenu
                          isOpen={activeDropdownId === branch.id}
                          onToggle={() =>
                            setActiveDropdownId(
                              activeDropdownId === branch.id ? null : branch.id
                            )
                          }
                          onClose={() => setActiveDropdownId(null)}
                          rowIndex={index}
                          rowCount={branches.length}
                          onEdit={() => setEditBranchId(branch.id)}
                        >
                          {!branchLimitReached && (
                            <ActionMenuItem
                              icon={Copy}
                              onClick={() => {
                                handleOpenCreateBranch(branch);
                                setActiveDropdownId(null);
                              }}
                            >
                              Duplicate
                            </ActionMenuItem>
                          )}
                          {branch.is_active && (
                            <ActionMenuItem
                              icon={Ban}
                              onClick={() => {
                                handleDelete(branch.id);
                                setActiveDropdownId(null);
                              }}
                            >
                              Deactivate
                            </ActionMenuItem>
                          )}
                          <ActionMenuDivider />
                          <ActionMenuItem
                            icon={Trash2}
                            danger
                            onClick={() => {
                              handleHardDelete(branch.id);
                              setActiveDropdownId(null);
                            }}
                          >
                            Delete
                          </ActionMenuItem>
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
                  { value: "all", label: "All Branches" },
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

      <CreateBranch
        isOpen={isCreateOpen}
        initialData={duplicateData}
        onClose={() => {
          setIsCreateOpen(false);
          setDuplicateData(null);
        }}
        onSuccess={() => fetchBranches(currentPage, limit, debouncedSearch)}
      />
      <EditBranch
        isOpen={Boolean(editBranchId)}
        branchId={editBranchId}
        onClose={() => setEditBranchId(null)}
        onSuccess={() => fetchBranches(currentPage, limit, debouncedSearch)}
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

export default Branches;
