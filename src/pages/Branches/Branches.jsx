import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { Pencil, Trash2, Ban, Copy } from "lucide-react";
import "../Members/Members.css";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";

import CreateBranch from "./CreateBranch";
import EditBranch from "./EditBranch";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
import { buildDateFilterParams } from "../../utils/dateUtils";
import { exportToExcel } from "../../utils/excelExport";
import useRowSelection from "../../hooks/useRowSelection";
import { resolvePlanLimits } from "../../utils/planLimits";

const Branches = () => {
  const { user } = useContext(AuthContext);
  const userRole = (user?.role?.name || user?.role_name || "").toLowerCase();
  const isSystemAdmin = userRole === "system-admin";
  const { selectedGym, gyms } = useContext(AppContext);
  const [billingPlans, setBillingPlans] = useState([]);

  const [branches, setBranches] = useState([]);
  const {
    selectedIds,
    isSelected,
    isAllSelected,
    toggleRow,
    toggleAll,
  } = useRowSelection(branches);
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
      api.get("/gyms/billing-plans")
        .then((res) => setBillingPlans(res.data?.data?.billingPlans || []))
        .catch(() => {});
    }
  }, [userRole]);

  useEffect(() => {
    fetchBranches(currentPage, limit, debouncedSearch, sortConfig, filters);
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
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  const fetchBranches = async (page = 1, pageLimit = 10, searchQuery = "", sort = sortConfig, currentFilters = filters) => {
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
        branchesData = branchesData.filter(b => b.is_active);
      } else if (currentFilters.status === "inactive") {
        branchesData = branchesData.filter(b => !b.is_active);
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
        } catch (error) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(error.response?.data?.message || "Failed to deactivate branch");
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Branch",
      message: "Are you sure you want to PERMANENTLY delete this branch? This action cannot be undone.",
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
        } catch (error) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(error.response?.data?.message || "Failed to delete branch");
        }
      },
    });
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
    if (sortConfig.key === key && sortConfig.direction === "asc") direction = "desc";
    setSortConfig({ key, direction });
  };

  const handleExport = async () => {
    try {
      const params = {
        page: 1,
        limit: 1000,
        search: debouncedSearch,
      };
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

  const SortableHeader = ({ label, sortKey }) => (
    <th className="sortable" onClick={() => handleSort(sortKey)}>
      {label}
      <i className={`fa-solid ${sortConfig.key === sortKey ? (sortConfig.direction === "asc" ? "fa-sort-up" : "fa-sort-down") : "fa-sort"} sort-icon`}></i>
    </th>
  );

  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  const getAvatarColorClass = (index) => {
    const colors = ['av-blue', 'av-amber', 'av-green'];
    return colors[index % colors.length];
  };

  const currentGym = gyms.find((g) => g.id === (selectedGym || user?.gym_id)) || gyms[0];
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
          <button
            className="btn-primary"
            onClick={() => handleOpenCreateBranch(null)}
            disabled={branchLimitReached}
            title={branchLimitReached ? branchLimitMessage : "Add branch"}
            style={branchLimitReached ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
          >
            <i className="fa-solid fa-plus"></i> Add branch
          </button>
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
          <div className="toolbar" style={{ justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center" }}>
              <div className="search-bar">
                <i className="fa-solid fa-magnifying-glass"></i>
                <input
                  type="text"
                  placeholder="Search by name, email or phone…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="filter-container">
                <button className={`tool-btn ${isFilterOpen ? 'active' : ''}`} onClick={() => setIsFilterOpen(!isFilterOpen)}>
                  <i className="fa-solid fa-filter"></i> Filter
                </button>
              </div>
            </div>

            <button className="tool-btn" onClick={handleExport} title="Download as Excel">
              <i className="fa-solid fa-download"></i> Export
            </button>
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
              hasActiveFilters={Boolean(filters.status || filters.city || filters.createdDate)}
              buttonText="Add Branch"
              onButtonClick={() => setIsCreateOpen(true)}
            />
          ) : (
            <div className="table-wrapper">
              <table className="table-branches">
                <thead>
                  <tr>
                    <th style={{ width: "40px" }}><input type="checkbox" className="cb" aria-label="Select all" checked={isAllSelected} onChange={toggleAll} /></th>
                    <SortableHeader label="Name" sortKey="name" />
                    <SortableHeader label="Contact" sortKey="phone" />
                    <SortableHeader label="City" sortKey="city" />
                    <SortableHeader label="Status" sortKey="is_active" />
                    <SortableHeader label="Created At" sortKey="created_at" />
                    <th>Created By</th>
                    <th className="col-actions" style={{ width: "80px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {branches.map((branch, index) => {
                    const isNearBottom = index >= Math.max(1, branches.length - 3);
                    return (
                      <tr key={branch.id}>
                        <td><input type="checkbox" className="cb" aria-label={`Select ${branch.name}`} checked={isSelected(branch.id)} onChange={() => toggleRow(branch.id)} /></td>
                        <td>
                          <div className="member-cell">
                            <div className={`av ${getAvatarColorClass(index)}`}>
                              {branch.name ? branch.name.charAt(0).toUpperCase() : 'B'}
                            </div>
                            <div>
                              <div className="m-name">{branch.name}</div>
                              {(userRole === "system-admin" || userRole === "super-admin") && <div className="m-sub">{branch.gym_name || "—"}</div>}
                            </div>
                          </div>
                        </td>
                        <td>
                          {branch.email ? (
                            <div className="c-email">{branch.email}</div>
                          ) : (
                            <div className="c-email muted">No email</div>
                          )}
                          <div className="c-phone">{branch.phone || "-"}</div>
                        </td>
                        <td>
                          <span className="gym-cell">
                            {branch.city || "-"}
                          </span>
                        </td>
                        <td>
                          {branch.is_active ? (
                            <span className="badge b-active"><i className="fa-solid fa-circle-check" style={{ fontSize: "10px" }}></i> Active</span>
                          ) : (
                            <span className="badge b-inactive"><i className="fa-solid fa-circle-xmark" style={{ fontSize: "10px" }}></i> Inactive</span>
                          )}
                        </td>
                        <CreatedAtCell value={branch.created_at} />
                        <td style={{ whiteSpace: "nowrap", color: "var(--text-secondary)", fontSize: "13px" }}>
                          {branch.created_by_name || "—"}
                        </td>
                        <td>
                          <ActionMenu
                            isOpen={activeDropdownId === branch.id}
                            onToggle={() => setActiveDropdownId(activeDropdownId === branch.id ? null : branch.id)}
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
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && branches.length > 0 && (
            <div className="table-footer">
              <div className="footer-info">
                Showing {startEntry}–{endEntry} of {totalItems} branches
                <select className="limit-select" value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button className="pg-btn" disabled={currentPage === 1} onClick={() => handlePageChange(currentPage - 1)}>
                    <i className="fa-solid fa-chevron-left" style={{ fontSize: "10px" }}></i>
                  </button>
                  {getPageNumbers().map((page, index) => (
                    <button key={index} className={`pg-btn ${page === currentPage ? "active" : ""}`} onClick={() => page !== "..." && handlePageChange(page)} disabled={page === "..."}>
                      {page}
                    </button>
                  ))}
                  <button className="pg-btn" disabled={currentPage === totalPages} onClick={() => handlePageChange(currentPage + 1)}>
                    <i className="fa-solid fa-chevron-right" style={{ fontSize: "10px" }}></i>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {isFilterOpen && (
          <div className="filter-side-panel" style={{ width: '280px', flexShrink: 0, backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '10px', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600' }}>Filters</h3>
              <button onClick={() => setIsFilterOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600', textTransform: 'uppercase' }}>Status</label>
                <select
                  style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px', background: 'var(--bg)' }}
                  value={filters.status}
                  onChange={(e) => {
                    setFilters({ ...filters, status: e.target.value });
                    setCurrentPage(1);
                  }}
                >
                  <option value="all">All Branches</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600', textTransform: 'uppercase' }}>
                  Created Date
                </label>
                <DatePicker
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
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}
                  onClick={() => {
                    setFilters({ status: 'all', createdDate: null });
                    setCurrentPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <CreateBranch isOpen={isCreateOpen} initialData={duplicateData} onClose={() => { setIsCreateOpen(false); setDuplicateData(null); }} onSuccess={() => fetchBranches(currentPage, limit, debouncedSearch)} />
      <EditBranch isOpen={!!editBranchId} branchId={editBranchId} onClose={() => setEditBranchId(null)} onSuccess={() => fetchBranches(currentPage, limit, debouncedSearch)} />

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
