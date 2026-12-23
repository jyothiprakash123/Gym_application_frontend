import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import {
  Trash2,
  Ban,
  CreditCard,
  Copy,
  Plus,
  Search,
  Download,
  Filter,
} from "lucide-react";
import "../Members/Members.css";

import CreatePlan from "./CreatePlan";
import EditPlan from "./EditPlan";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import CreatedAtCell from "../../components/CreatedAtCell";
import {
  Button,
  Badge,
  Input,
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
import { formatCurrencyINR } from "../../utils/validation";
import { exportCsvTextToExcel } from "../../utils/excelExport";

const Plans = () => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const { hasPermission } = usePermissions();
  const canCreatePlan = hasPermission("plans:create");
  const canEditPlan = hasPermission("plans:edit");
  const canDeletePlan = hasPermission("plans:delete");
  const hasAnyPlanAction = canCreatePlan || canEditPlan || canDeletePlan;

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [activePlans, setActivePlans] = useState(0);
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
  const [createdDateFilter, setCreatedDateFilter] = useState(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [duplicateData, setDuplicateData] = useState(null);
  const [editPlanId, setEditPlanId] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchPlans(currentPage, limit, debouncedSearch, sortConfig);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, debouncedSearch, sortConfig, selectedGym, selectedBranch]);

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

  const fetchPlans = async (
    page = 1,
    pageLimit = 10,
    searchQuery = "",
    sort = sortConfig,
    dateFilter = createdDateFilter
  ) => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: pageLimit,
        search: searchQuery,
        ...buildDateFilterParams(dateFilter),
      };

      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch) params.branchId = selectedBranch;

      if (sort.key) {
        params.sort_by = sort.key;
        params.sort_dir = sort.direction;
      }

      const response = await api.get("/plans", { params });
      const fetchedPlans = response.data.data.plans || [];
      setPlans(fetchedPlans);
      setTotalPages(response.data.data.pagination?.totalPages || 1);

      const total =
        response.data.data.pagination?.totalItems ??
        response.data.data.stats?.totalPlans ??
        0;
      setTotalItems(total);

      const active =
        response.data.data.stats?.activePlans !== undefined
          ? response.data.data.stats.activePlans
          : fetchedPlans.filter((p) => p.is_active).length;
      setActivePlans(active);
    } catch (err) {
      console.error("Failed to fetch plans:", err);
      setError(err.response?.data?.message || "Failed to load plans");
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Deactivate Plan",
      message: "Are you sure you want to deactivate this plan?",
      confirmText: "Deactivate",
      variant: "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/plans/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Plan deactivated successfully");
          fetchPlans(currentPage, limit, debouncedSearch);
        } catch (err) {
          console.error("Failed to deactivate plan:", err);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to deactivate plan");
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Plan",
      message:
        "Are you sure you want to PERMANENTLY delete this plan? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/plans/${id}/hard`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Plan permanently deleted");
          fetchPlans(currentPage, limit, debouncedSearch);
        } catch (err) {
          console.error("Failed to delete plan:", err);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete plan");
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
      const params = { search: debouncedSearch };
      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch) params.branchId = selectedBranch;

      const response = await api.get("/plans/export", {
        params,
        responseType: "text",
      });

      const csvText =
        typeof response.data === "string"
          ? response.data
          : response.data instanceof Blob
            ? await response.data.text()
            : String(response.data);

      exportCsvTextToExcel({
        csvText,
        fileName: "Plans_Export",
        sheetName: "Plans",
      });

      toast.success("Plans exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export plans to Excel");
    }
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Membership Plans</h1>
          <div className="page-sub">{totalItems} total plans</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="plans"
            ctaText={canCreatePlan ? "Create Plan" : undefined}
            onCtaClick={
              canCreatePlan
                ? () => {
                    setDuplicateData(null);
                    setIsCreateOpen(true);
                  }
                : undefined
            }
          />
          {canCreatePlan && (
            <Button
              icon={<Plus size={15} />}
              onClick={() => {
                setDuplicateData(null);
                setIsCreateOpen(true);
              }}
            >
              Create plan
            </Button>
          )}
        </div>
      </div>

      <div className="stats" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <div className="stat-card">
          <div className="stat-label">Total plans</div>
          <div className="stat-val c-default">{totalItems}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active</div>
          <div className="stat-val c-green">{activePlans}</div>
        </div>
      </div>

      <div className="table-card">
        <div className="toolbar" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ minWidth: 210, flex: "0 1 260px" }}>
              <Input
                type="text"
                size="sm"
                leftIcon={<Search size={14} />}
                placeholder="Search plans..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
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

            <Calendar
              value={createdDateFilter}
              onChange={(val) => {
                setCreatedDateFilter(val);
                setCurrentPage(1);
                fetchPlans(1, limit, debouncedSearch, sortConfig, val);
              }}
              placeholder="Created date"
              allowRange={true}
              allowClear={true}
              maxDate={new Date()}
            />
          </div>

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

        {loading && plans.length === 0 ? (
          <div className="gyms-message">Loading plans...</div>
        ) : error ? (
          <div className="gyms-message error">{error}</div>
        ) : plans.length === 0 && !loading ? (
          <EmptyState
            icon="fa-folder-open"
            title="No data found"
            message="Create your first membership plan to get started."
            buttonText={canCreatePlan ? "Create Plan" : undefined}
            onButtonClick={
              canCreatePlan
                ? () => {
                    setDuplicateData(null);
                    setIsCreateOpen(true);
                  }
                : undefined
            }
            searchQuery={search}
            moduleKey="plans"
            hasActiveFilters={Boolean(createdDateFilter)}
          />
        ) : (
          <>
            <Table className="table-plans" cardClassName="ui-table-embedded">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>S.No</TableHeaderCell>
                  <TableHeaderCell sortable sortDirection={getSortDir("name")} onSort={() => handleSort("name")}>
                    Name
                  </TableHeaderCell>
                  {userRole === "system-admin" && (
                    <TableHeaderCell sortable sortDirection={getSortDir("gym_name")} onSort={() => handleSort("gym_name")}>
                      Gym
                    </TableHeaderCell>
                  )}
                  {(userRole === "system-admin" || userRole === "super-admin") && (
                    <TableHeaderCell sortable sortDirection={getSortDir("branch_name")} onSort={() => handleSort("branch_name")}>
                      Branch
                    </TableHeaderCell>
                  )}
                  <TableHeaderCell sortable sortDirection={getSortDir("duration_days")} onSort={() => handleSort("duration_days")}>
                    Duration (Days)
                  </TableHeaderCell>
                  <TableHeaderCell sortable sortDirection={getSortDir("price")} onSort={() => handleSort("price")}>
                    Price
                  </TableHeaderCell>
                  <TableHeaderCell sortable sortDirection={getSortDir("max_freeze_days")} onSort={() => handleSort("max_freeze_days")}>
                    Max Freeze (Days)
                  </TableHeaderCell>
                  <TableHeaderCell sortable sortDirection={getSortDir("is_active")} onSort={() => handleSort("is_active")}>
                    Status
                  </TableHeaderCell>
                  <TableHeaderCell sortable sortDirection={getSortDir("created_at")} onSort={() => handleSort("created_at")}>
                    Created At
                  </TableHeaderCell>
                  <TableHeaderCell>Created By</TableHeaderCell>
                  {hasAnyPlanAction && <TableHeaderCell className="col-actions">Actions</TableHeaderCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {plans.map((plan, index) => (
                  <TableRow key={plan.id}>
                    <TableCell>{(currentPage - 1) * limit + index + 1}</TableCell>
                    <TableCell>
                      <div className="member-cell">
                        <div className="av av-amber">
                          <CreditCard size={15} />
                        </div>
                        {canEditPlan ? (
                          <button
                            type="button"
                            className="m-name"
                            onClick={() => setEditPlanId(plan.id)}
                          >
                            {plan.name}
                          </button>
                        ) : (
                          <span
                            className="m-name"
                            style={{ cursor: "default", color: "var(--text-primary)" }}
                          >
                            {plan.name}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    {userRole === "system-admin" && <TableCell>{plan.gym_name || "-"}</TableCell>}
                    {(userRole === "system-admin" || userRole === "super-admin") && (
                      <TableCell>{plan.branch_name || "-"}</TableCell>
                    )}
                    <TableCell>
                      <div className="plan-duration">
                        <span className="duration-val">{plan.duration_days}</span>
                        <span className="duration-unit">Days</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="plan-price">
                        <span className="price-val">{formatCurrencyINR(plan.price)}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="freeze-days">{plan.max_freeze_days} days</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={plan.is_active ? "success" : "danger"}>
                        {plan.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <CreatedAtCell value={plan.created_at} />
                    <TableCell
                      style={{
                        whiteSpace: "nowrap",
                        color: "var(--text-secondary)",
                        fontSize: "13px",
                      }}
                    >
                      {plan.created_by_name || "—"}
                    </TableCell>
                    {hasAnyPlanAction && (
                      <TableCell>
                        <ActionMenu
                          isOpen={activeDropdownId === plan.id}
                          onToggle={() =>
                            setActiveDropdownId(
                              activeDropdownId === plan.id ? null : plan.id
                            )
                          }
                          onClose={() => setActiveDropdownId(null)}
                          rowIndex={index}
                          rowCount={plans.length}
                          onEdit={canEditPlan ? () => setEditPlanId(plan.id) : undefined}
                        >
                          {canCreatePlan && (
                            <ActionMenuItem
                              icon={Copy}
                              onClick={() => {
                                setDuplicateData(plan);
                                setIsCreateOpen(true);
                                setActiveDropdownId(null);
                              }}
                            >
                              Duplicate
                            </ActionMenuItem>
                          )}

                          {canDeletePlan && plan.is_active && (
                            <ActionMenuItem
                              icon={Ban}
                              onClick={() => {
                                handleDelete(plan.id);
                                setActiveDropdownId(null);
                              }}
                            >
                              Deactivate
                            </ActionMenuItem>
                          )}

                          {canDeletePlan && (
                            <>
                              <ActionMenuDivider />
                              <ActionMenuItem
                                icon={Trash2}
                                danger
                                onClick={() => {
                                  handleHardDelete(plan.id);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Delete
                              </ActionMenuItem>
                            </>
                          )}
                        </ActionMenu>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <TablePagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              limit={limit}
              onPageChange={handlePageChange}
              onLimitChange={(n) => {
                setLimit(n);
                setCurrentPage(1);
              }}
            />
          </>
        )}
      </div>

      <CreatePlan
        isOpen={isCreateOpen}
        initialData={duplicateData}
        onClose={() => {
          setIsCreateOpen(false);
          setDuplicateData(null);
        }}
        onSuccess={() => {
          fetchPlans(currentPage, limit, debouncedSearch);
          setDuplicateData(null);
        }}
      />

      <EditPlan
        isOpen={Boolean(editPlanId)}
        planId={editPlanId}
        onClose={() => setEditPlanId(null)}
        onSuccess={() => fetchPlans(currentPage, limit, debouncedSearch)}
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

export default Plans;
