import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import { Pencil, Trash2, Ban, Activity, Users, CreditCard, ChevronDown, Filter, Copy } from "lucide-react";
import "../Members/Members.css";

import CreatePlan from "./CreatePlan";
import EditPlan from "./EditPlan";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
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

  const fetchPlans = async (page = 1, pageLimit = 10, searchQuery = "", sort = sortConfig, dateFilter = createdDateFilter) => {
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

      const total = response.data.data.pagination?.totalItems ?? (response.data.data.stats?.totalPlans ?? 0);
      setTotalItems(total);

      const active = response.data.data.stats?.activePlans !== undefined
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
        } catch (error) {
          console.error("Failed to deactivate plan:", error);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(error.response?.data?.message || "Failed to deactivate plan");
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Plan",
      message: "Are you sure you want to PERMANENTLY delete this plan? This action cannot be undone.",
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
        } catch (error) {
          console.error("Failed to delete plan:", error);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(error.response?.data?.message || "Failed to delete plan");
        }
      },
    });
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

  const SortableHeader = ({ label, sortKey }) => (
    <th className="sortable" onClick={() => handleSort(sortKey)}>
      {label}
      <i className={`fa-solid ${sortConfig.key === sortKey ? (sortConfig.direction === "asc" ? "fa-sort-up" : "fa-sort-down") : "fa-sort"} sort-icon`}></i>
    </th>
  );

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

  const handleExport = async () => {
    try {
      const params = {
        search: debouncedSearch,
      };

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
          <div className="page-sub">
            {totalItems} total plans
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="plans"
            ctaText={canCreatePlan ? "Create Plan" : undefined}
            onCtaClick={canCreatePlan ? () => { setDuplicateData(null); setIsCreateOpen(true); } : undefined}
          />
          {canCreatePlan && (
            <button className="btn-primary" onClick={() => { setDuplicateData(null); setIsCreateOpen(true); }}>
              <i className="fa-solid fa-plus"></i> Create plan
            </button>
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
        <div className="toolbar" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center" }}>
            <div className="search-bar">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                placeholder="Search plans..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            <div className="filter-container">
              <button className={`tool-btn ${isFilterOpen ? 'active' : ''}`} onClick={() => setIsFilterOpen(!isFilterOpen)}>
                <i className="fa-solid fa-filter"></i> Filter
              </button>
            </div>
            <DatePicker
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
          
          <button className="tool-btn" onClick={handleExport} title="Download as Excel"><i className="fa-solid fa-download"></i> Export</button>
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
            onButtonClick={canCreatePlan ? () => { setDuplicateData(null); setIsCreateOpen(true); } : undefined}
            searchQuery={search}
            moduleKey="plans"
            hasActiveFilters={Boolean(createdDateFilter)}
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table-plans">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <SortableHeader label="Name" sortKey="name" />
                    {userRole === "system-admin" && <SortableHeader label="Gym" sortKey="gym_name" />}
                    {(userRole === "system-admin" || userRole === "super-admin") && (
                      <SortableHeader label="Branch" sortKey="branch_name" />
                    )}
                    <SortableHeader label="Duration (Days)" sortKey="duration_days" />
                    <SortableHeader label="Price" sortKey="price" />
                    <SortableHeader label="Max Freeze (Days)" sortKey="max_freeze_days" />
                    <SortableHeader label="Status" sortKey="is_active" />
                    <SortableHeader label="Created At" sortKey="created_at" />
                    <th>Created By</th>
                    {hasAnyPlanAction && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {plans.map((plan, index) => {
                    const isNearBottom = index >= Math.max(1, plans.length - 3);
                    return (
                      <tr key={plan.id}>
                        <td>{(currentPage - 1) * limit + index + 1}</td>
                        <td>
                          <div className="member-cell">
                            <div className="av av-amber">
                              <CreditCard size={15} />
                            </div>
                            {canEditPlan ? (
                              <button
                                className="m-name"
                                onClick={() => setEditPlanId(plan.id)}
                              >
                                {plan.name}
                              </button>
                            ) : (
                              <span className="m-name" style={{ cursor: "default", color: "var(--text-primary)" }}>
                                {plan.name}
                              </span>
                            )}
                          </div>
                        </td>
                        {userRole === "system-admin" && <td>{plan.gym_name || "-"}</td>}
                        {(userRole === "system-admin" || userRole === "super-admin") && (
                          <td>{plan.branch_name || "-"}</td>
                        )}
                        <td>
                          <div className="plan-duration">
                            <span className="duration-val">{plan.duration_days}</span>
                            <span className="duration-unit">Days</span>
                          </div>
                        </td>
                        <td>
                          <div className="plan-price">
                            <span className="price-val">{formatCurrencyINR(plan.price)}</span>
                          </div>
                        </td>
                        <td>
                          <span className="freeze-days">{plan.max_freeze_days} days</span>
                        </td>
                        <td>
                          <span className={`badge ${plan.is_active ? "b-active" : "b-inactive"}`}>
                            {plan.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <CreatedAtCell value={plan.created_at} />
                        <td style={{ whiteSpace: "nowrap", color: "var(--text-secondary)", fontSize: "13px" }}>
                          {plan.created_by_name || "—"}
                        </td>
                        {hasAnyPlanAction && (
                          <td>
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
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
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
                    <i className="fa-solid fa-chevron-left" style={{ fontSize: "10px" }}></i>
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
                    <i className="fa-solid fa-chevron-right" style={{ fontSize: "10px" }}></i>
                  </button>
                </div>
              )}
            </div>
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
        isOpen={!!editPlanId}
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
