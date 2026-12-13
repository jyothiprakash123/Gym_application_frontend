import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import { Pencil, Trash2, Ban, CheckCircle2, Copy } from "lucide-react";
import "../Members/Members.css";

import CreateStaff from "./CreateStaff";
import EditStaff from "./EditStaff";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
import { buildDateFilterParams } from "../../utils/dateUtils";
import { exportToExcel } from "../../utils/excelExport";
import useRowSelection from "../../hooks/useRowSelection";

const Staff = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const { hasPermission } = usePermissions();

  const canAddStaff = hasPermission("staff:add");
  const canEditStaff = hasPermission("staff:edit");
  const canDeleteStaff = hasPermission("staff:delete");

  const [staffList, setStaffList] = useState([]);
  const {
    selectedIds,
    isSelected,
    isAllSelected,
    toggleRow,
    toggleAll,
  } = useRowSelection(staffList);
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
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  const fetchStaff = async (page = 1, pageLimit = 10, searchQuery = "", sort = sortConfig, currentFilters = filters) => {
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
        staffData = staffData.filter(s => s.is_active);
      } else if (currentFilters.status === "inactive") {
        staffData = staffData.filter(s => !s.is_active);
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
              (s) => s.role_name === "trainer" || s.designation?.toLowerCase().includes("trainer")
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
        } catch (error) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(error.response?.data?.message || `Failed to ${actionText.toLowerCase()} staff`);
        }
      },
    });
  };

  const handleDelete = (id) => {
    handleToggleStatus(id, false);
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Staff Member",
      message: "Are you sure you want to PERMANENTLY delete this staff member? This action cannot be undone.",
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
        } catch (error) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(error.response?.data?.message || "Failed to delete staff");
        }
      },
    });
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  const startEntry = (currentPage - 1) * limit + 1;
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
            <button className="btn-primary" onClick={() => setIsCreateOpen(true)}>
              <i className="fa-solid fa-plus"></i> Add staff
            </button>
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
              hasActiveFilters={Boolean(filters.status || filters.role || filters.branch || filters.createdDate)}
            />
          ) : (
            <div className="table-wrapper">
              <table className="table-staff">
                <thead>
                  <tr>
                    <th style={{width: "40px"}}><input type="checkbox" className="cb" aria-label="Select all" checked={isAllSelected} onChange={toggleAll} /></th>
                    <SortableHeader label="Name" sortKey="full_name" />
                    <th>Contact</th>
                    <SortableHeader label="Gym / Branch" sortKey="branch_name" />
                    <SortableHeader label="Status" sortKey="is_active" />
                    <SortableHeader label="Created At" sortKey="created_at" />
                    <th>Created By</th>
                    <th className="col-actions" style={{width: "80px"}}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {staffList.map((staff, index) => {
                    const isNearBottom = index >= Math.max(1, staffList.length - 3);
                    return (
                      <tr key={staff.id}>
                        <td><input type="checkbox" className="cb" aria-label={`Select ${staff.full_name}`} checked={isSelected(staff.id)} onChange={() => toggleRow(staff.id)} /></td>
                        <td>
                          <div className="member-cell">
                            <div className={`av ${getAvatarColorClass(index)}`}>
                              {staff.full_name ? staff.full_name.charAt(0).toUpperCase() : 'S'}
                            </div>
                            <div>
                              <div className="m-name">{staff.full_name}</div>
                              <div className="m-sub">
                                {staff.role_name ? (
                                  <span style={{ fontWeight: 600, color: "var(--accent-blue, #2563eb)" }}>
                                    {staff.role_name.charAt(0).toUpperCase() + staff.role_name.slice(1)}
                                  </span>
                                ) : null}
                                {staff.role_name && staff.designation ? " · " : ""}
                                {staff.designation || (!staff.role_name ? "—" : "")}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          {staff.email ? (
                            <div className="c-email">{staff.email}</div>
                          ) : (
                            <div className="c-email muted">No email</div>
                          )}
                          <div className="c-phone">{staff.phone || "-"}</div>
                        </td>
                        <td>
                          <span className="gym-cell">
                            {staff.gym_name || "-"} {staff.branch_name ? `· ${staff.branch_name}` : ""}
                          </span>
                        </td>
                        <td>
                          {staff.is_active ? (
                            <span className="badge b-active"><i className="fa-solid fa-circle-check" style={{fontSize: "10px"}}></i> Active</span>
                          ) : (
                            <span className="badge b-inactive"><i className="fa-solid fa-circle-xmark" style={{fontSize: "10px"}}></i> Inactive</span>
                          )}
                        </td>
                        <CreatedAtCell value={staff.created_at} />
                        <td style={{ whiteSpace: "nowrap", color: "var(--text-secondary)", fontSize: "13px" }}>
                          {staff.created_by_name || "—"}
                        </td>
                        <td className="col-actions">
                          <ActionMenu
                            isOpen={activeDropdownId === staff.id}
                            onToggle={() => setActiveDropdownId(activeDropdownId === staff.id ? null : staff.id)}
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

                            {canDeleteStaff && (
                              staff.is_active ? (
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
                              )
                            )}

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
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && staffList.length > 0 && (
            <div className="table-footer">
              <div className="footer-info">
                Showing {startEntry}–{endEntry} of {totalItems} staff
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
                    <i className="fa-solid fa-chevron-left" style={{fontSize: "10px"}}></i>
                  </button>
                  {getPageNumbers().map((page, index) => (
                    <button key={index} className={`pg-btn ${page === currentPage ? "active" : ""}`} onClick={() => page !== "..." && handlePageChange(page)} disabled={page === "..."}>
                      {page}
                    </button>
                  ))}
                  <button className="pg-btn" disabled={currentPage === totalPages} onClick={() => handlePageChange(currentPage + 1)}>
                    <i className="fa-solid fa-chevron-right" style={{fontSize: "10px"}}></i>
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
                  <option value="all">All Staff</option>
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

      <CreateStaff isOpen={isCreateOpen} initialData={duplicateData} onClose={() => { setIsCreateOpen(false); setDuplicateData(null); }} onSuccess={() => fetchStaff(currentPage, limit, debouncedSearch)} />
      <EditStaff isOpen={!!editStaffId} staffId={editStaffId} onClose={() => setEditStaffId(null)} onSuccess={() => fetchStaff(currentPage, limit, debouncedSearch)} />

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
