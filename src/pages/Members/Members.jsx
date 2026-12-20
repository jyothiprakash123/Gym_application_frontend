import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import { Pencil, Trash2, Ban, CreditCard, Copy, PauseCircle, Play, RotateCw } from "lucide-react";
import { getDaysRemaining, formatDisplayDate, buildDateFilterParams } from "../../utils/dateUtils";
import "./Members.css";

import CreateMember from "./CreateMember";
import EditMember from "./EditMember";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import CreatedAtCell from "../../components/CreatedAtCell";
import SelectPaymentModal from "./SelectPaymentModal";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ImportMembersModal from "./ImportMembersModal";
import HoldFeesModal from "./HoldFeesModal";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import { exportCsvTextToExcel } from "../../utils/excelExport";
import useRowSelection from "../../hooks/useRowSelection";

const Members = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const { hasPermission } = usePermissions();

  const canAddMember = hasPermission("members:add");
  const canEditMember = hasPermission("members:edit");
  const canDeleteMember = userRole !== "front-desk" && hasPermission("members:delete");
  const canDuplicateMember = hasPermission("members:duplicate");
  const canImportMembers = hasPermission("members:import");
  const canExportMembers = hasPermission("members:export");
  const canHoldFees = hasPermission("members:hold_fees");

  const [members, setMembers] = useState([]);
  const {
    selectedIds,
    isSelected,
    isAllSelected,
    toggleRow,
    toggleAll,
  } = useRowSelection(members);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination, Search, Dropdown & Panel State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [activeMembersCount, setActiveMembersCount] = useState(0);
  const [membersOnPlanCount, setMembersOnPlanCount] = useState(0);
  const [expiringIn7DaysCount, setExpiringIn7DaysCount] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  
  // Filters
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState({ status: "all", joinDate: "all", createdDate: null });

  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [holdFeesMember, setHoldFeesMember] = useState(null);
  const [holdFeesMode, setHoldFeesMode] = useState("hold");
  const [duplicateData, setDuplicateData] = useState(null);
  const [editMemberId, setEditMemberId] = useState(null);
  const [selectPaymentMember, setSelectPaymentMember] = useState(null);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Delete",
    variant: "danger",
    isLoading: false,
    onConfirm: null,
  });

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch when page, limit, search, filters, or sortConfig changes
  useEffect(() => {
    fetchMembers(currentPage, limit, debouncedSearch, sortConfig, filters);
  }, [currentPage, limit, debouncedSearch, sortConfig, filters, selectedGym, selectedBranch]);

  // Reset to page 1 when search or limit changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, limit]);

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

  const fetchMembers = async (page = 1, pageLimit = 10, searchQuery = "", sort = sortConfig, currentFilters = filters) => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: pageLimit,
        search: searchQuery,
        status: currentFilters.status,
        joinDate: currentFilters.joinDate,
        ...buildDateFilterParams(currentFilters.createdDate),
      };
      
      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch) params.branchId = selectedBranch;

      if (sort.key) {
        params.sort_by = sort.key;
        params.sort_dir = sort.direction;
      }

      const response = await api.get("/members", { params });

      const { members: membersData = [], pagination, stats } = response.data.data;

      setMembers(membersData);

      if (pagination) {
        setTotalPages(pagination.totalPages);
        setTotalItems(pagination.totalItems);
        setCurrentPage(pagination.currentPage);
      }

      setActiveMembersCount(
        stats?.activeMembers !== undefined
          ? stats.activeMembers
          : membersData.filter((m) => m.is_active).length
      );
      setMembersOnPlanCount(
        stats?.membersOnPlan !== undefined
          ? stats.membersOnPlan
          : membersData.filter((m) => m.plan_name).length
      );
      setExpiringIn7DaysCount(
        stats?.expiringIn7Days !== undefined
          ? stats.expiringIn7Days
          : membersData.filter((m) => {
              if (!m.expiry_date || m.membership_status === "on_hold") return false;
              const rem = getDaysRemaining(m.expiry_date);
              return rem !== null && rem >= 0 && rem <= 7;
            }).length
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to fetch members");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Deactivate Member",
      message: "Are you sure you want to deactivate this member?",
      confirmText: "Deactivate",
      variant: "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/members/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Member deactivated successfully");
          fetchMembers(currentPage, limit, debouncedSearch);
        } catch (error) {
          console.error("Failed to deactivate member:", error);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(
            error.response?.data?.message || "Failed to deactivate member"
          );
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Member",
      message: "Are you sure you want to PERMANENTLY delete this member? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/members/${id}/hard`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Member permanently deleted");
          fetchMembers(currentPage, limit, debouncedSearch);
        } catch (error) {
          console.error("Failed to delete member:", error);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(
            error.response?.data?.message || "Failed to delete member"
          );
        }
      },
    });
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleExport = async () => {
    try {
      const params = {
        search: debouncedSearch,
        status: filters.status,
        joinDate: filters.joinDate,
      };

      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch) params.branchId = selectedBranch;
      if (selectedIds.length > 0) params.ids = selectedIds.join(",");

      const response = await api.get("/members/export", {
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
        fileName: "FlexAura_Members_Export",
        sheetName: "Members",
      });

      toast.success("Members exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export members to Excel");
    }
  };

  const startEntry = (currentPage - 1) * limit + 1;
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

  // Generate page numbers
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

  const totalMembersCount = totalItems;

  const getAvatarColorClass = (index) => {
    const colors = ['av-blue', 'av-amber', 'av-green'];
    return colors[index % colors.length];
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Members</h1>
          <div className="page-sub">
            {totalItems} total members
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="members"
            ctaText={canAddMember ? "Add Member" : undefined}
            onCtaClick={canAddMember ? () => { setDuplicateData(null); setIsCreateOpen(true); } : undefined}
          />
          {canAddMember && (
            <button className="btn-primary" onClick={() => { setDuplicateData(null); setIsCreateOpen(true); }}>
              <i className="fa-solid fa-plus" style={{ fontSize: "11px", fontWeight: "bold" }}></i> New
            </button>
          )}
        </div>
      </div>

      {/* STATS */}
      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total members</div>
          <div className="stat-val c-default">{totalMembersCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active</div>
          <div className="stat-val c-green">{activeMembersCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">On a plan</div>
          <div className="stat-val c-blue">{membersOnPlanCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Expiring in 7 days</div>
          <div className="stat-val c-amber">{expiringIn7DaysCount}</div>
        </div>
      </div>

      {/* CONTENT LAYOUT */}
      <div className="members-content-layout">
        {/* TABLE CARD */}
        <div className="table-card" style={{ flex: 1, minWidth: 0 }}>
        {/* Toolbar */}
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
          
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            {canImportMembers && (
              <button className="tool-btn" onClick={() => setIsImportOpen(true)} title="Import members from CSV">
                <i className="fa-solid fa-file-import"></i> Import
              </button>
            )}
            {canExportMembers && (
              <button className="tool-btn" onClick={handleExport} title="Export members to Excel">
                <i className="fa-solid fa-download"></i> Export
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="gyms-message">Loading members...</div>
        ) : error ? (
          <div className="gyms-message error">{error}</div>
        ) : members.length === 0 ? (
          <EmptyState 
            icon="fa-folder-open" 
            title="No data found" 
            message="Add your first member to get started." 
            buttonText={canAddMember ? "Add Member" : undefined}
            onButtonClick={canAddMember ? () => { setDuplicateData(null); setIsCreateOpen(true); } : undefined}
            searchQuery={search}
            moduleKey="members"
            hasActiveFilters={Boolean(filters.status || filters.plan || filters.joinDate || filters.createdDate)}
          />
        ) : (
          <div className="table-wrapper">
            <table className="table-members">
              <thead>
                <tr>
                  <th style={{width: "40px"}}><input type="checkbox" className="cb" aria-label="Select all" checked={isAllSelected} onChange={toggleAll} /></th>
                  <th style={{width: "60px"}}>S.No</th>
                  <SortableHeader label="Name" sortKey="full_name" />
                  <th>Contact</th>
                  <SortableHeader label="Plan" sortKey="plan_name" />
                  <SortableHeader label="Expiry" sortKey="expiry_date" />
                  <th>Gym / Branch</th>
                  <SortableHeader label="Status" sortKey="is_active" />
                  <SortableHeader label="Created At" sortKey="created_at" />
                  <th>Created By</th>
                  <th className="col-actions" style={{width: "80px"}}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member, index) => {
                  const isNearBottom = index >= Math.max(1, members.length - 3);
                  return (
                    <tr key={member.id}>
                    <td><input type="checkbox" className="cb" aria-label={`Select ${member.full_name}`} checked={isSelected(member.id)} onChange={() => toggleRow(member.id)} /></td>
                    <td>{(currentPage - 1) * limit + index + 1}</td>
                    <td>
                      <div className="member-cell">
                        <div className={`av ${getAvatarColorClass(index)}`} style={{ overflow: "hidden" }}>
                          {member.profile_photo_url ? (
                            <img
                              src={member.profile_photo_url}
                              alt={member.full_name}
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                borderRadius: "50%",
                              }}
                              onError={(e) => {
                                e.currentTarget.style.display = "none";
                                if (e.currentTarget.nextSibling) {
                                  e.currentTarget.nextSibling.style.display = "inline";
                                }
                              }}
                            />
                          ) : null}
                          <span style={{ display: member.profile_photo_url ? "none" : "inline" }}>
                            {member.full_name ? member.full_name.charAt(0).toUpperCase() : "M"}
                          </span>
                        </div>
                        <div>
                          <button className="m-name" onClick={() => navigate(`/members-details/${member.id}`)}>
                            {member.full_name}
                          </button>
                          <div className="m-sub">{member.role_name || (member.email ? member.email : "—")}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {member.email ? (
                        <div className="c-email">{member.email}</div>
                      ) : (
                        <div className="c-email muted">No email</div>
                      )}
                      <div className="c-phone">{member.phone || "-"}</div>
                    </td>
                    <td>
                      {member.plan_name ? (
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                          <span className="badge b-plan">
                            <i className="fa-regular fa-calendar" style={{ fontSize: "10px" }}></i> {member.plan_name}
                          </span>
                          {member.membership_status === "on_hold" && (
                            <span
                              className="badge b-hold"
                              style={{
                                background: "rgba(245, 158, 11, 0.15)",
                                color: "#d97706",
                                border: "1px solid rgba(245, 158, 11, 0.3)",
                                fontSize: "10px",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "3px",
                                fontWeight: "600",
                              }}
                            >
                              <i className="fa-solid fa-pause" style={{ fontSize: "8px" }}></i> On Hold
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="badge b-noplan">No plan</span>
                      )}
                    </td>
                    <td>
                      {member.expiry_date ? (() => {
                        const remaining = getDaysRemaining(member.expiry_date);
                        const isExpired = remaining !== null && remaining < 0;
                        const isExpiring7 = remaining !== null && remaining >= 0 && remaining <= 7;
                        const isHold = member.membership_status === "on_hold";

                        return (
                          <div className="member-expiry-cell">
                            <span className="expiry-text">
                              {formatDisplayDate(member.expiry_date)}
                            </span>
                            {!isHold && isExpiring7 && (
                              <span className={`b-expiring-tag ${remaining <= 2 ? "urgent" : ""}`}>
                                {remaining === 0
                                  ? "Expires Today"
                                  : remaining === 1
                                  ? "Expires Tomorrow"
                                  : `Expiring in ${remaining} days`}
                              </span>
                            )}
                            {!isHold && isExpired && (
                              <span className="b-expired-tag">
                                Expired
                              </span>
                            )}
                            {isHold && member.freeze_end && (
                              <span className="b-hold-sub">
                                Held till {formatDisplayDate(member.freeze_end)}
                              </span>
                            )}
                          </div>
                        );
                      })() : (
                        <span className="expiry-none">—</span>
                      )}
                    </td>
                    <td>
                      <span className="gym-cell">
                        {member.gym_name || "-"} {member.branch_name ? `· ${member.branch_name}` : ""}
                      </span>
                    </td>
                    <td>
                      {member.membership_status === "on_hold" ? (
                        <span
                          className="badge"
                          style={{
                            background: "rgba(245, 158, 11, 0.12)",
                            color: "#d97706",
                            border: "1px solid rgba(245, 158, 11, 0.3)",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            fontWeight: "600",
                          }}
                        >
                          <i className="fa-solid fa-pause" style={{ fontSize: "9px" }}></i> On Hold
                        </span>
                      ) : member.is_active ? (
                        <span className="badge b-active">
                          <i className="fa-solid fa-circle-check" style={{ fontSize: "10px" }}></i> Active
                        </span>
                      ) : (
                        <span className="badge b-inactive">
                          <i className="fa-solid fa-circle-xmark" style={{ fontSize: "10px" }}></i> Inactive
                        </span>
                      )}
                    </td>
                    <CreatedAtCell value={member.created_at} />
                    <td style={{ whiteSpace: "nowrap", color: "var(--text-secondary)", fontSize: "13px" }}>
                      {member.created_by_name || "—"}
                    </td>
                    <td className="col-actions">
                      <ActionMenu
                        isOpen={activeDropdownId === member.id}
                        onToggle={() =>
                          setActiveDropdownId(
                            activeDropdownId === member.id ? null : member.id
                          )
                        }
                        onClose={() => setActiveDropdownId(null)}
                        rowIndex={index}
                        rowCount={members.length}
                        onEdit={canEditMember ? () => setEditMemberId(member.id) : undefined}
                      >
                        <ActionMenuItem
                          icon={Boolean(member.plan_name || member.plan_id || member.expiry_date) ? RotateCw : CreditCard}
                          onClick={() => {
                            setSelectPaymentMember(member);
                            setActiveDropdownId(null);
                          }}
                        >
                          {Boolean(member.plan_name || member.plan_id || member.expiry_date) ? "Renew Membership" : "Select Payment"}
                        </ActionMenuItem>

                        {canHoldFees && Boolean(member.plan_name || member.plan_id) && (
                          member.membership_status === "on_hold" ? (
                            <ActionMenuItem
                              icon={Play}
                              className="resume-item"
                              onClick={() => {
                                setHoldFeesMember(member);
                                setHoldFeesMode("resume");
                                setActiveDropdownId(null);
                              }}
                            >
                              Resume Fees
                            </ActionMenuItem>
                          ) : (
                            <ActionMenuItem
                              icon={PauseCircle}
                              className="hold-item"
                              onClick={() => {
                                setHoldFeesMember(member);
                                setHoldFeesMode("hold");
                                setActiveDropdownId(null);
                              }}
                            >
                              Hold Fees
                            </ActionMenuItem>
                          )
                        )}

                        {canDuplicateMember && <ActionMenuDivider />}

                        {canDuplicateMember && (
                          <ActionMenuItem
                            icon={Copy}
                            onClick={() => {
                              setDuplicateData(member);
                              setIsCreateOpen(true);
                              setActiveDropdownId(null);
                            }}
                          >
                            Duplicate
                          </ActionMenuItem>
                        )}

                        {canDeleteMember && member.is_active && (
                          <ActionMenuItem
                            icon={Ban}
                            onClick={() => {
                              handleDelete(member.id);
                              setActiveDropdownId(null);
                            }}
                          >
                            Deactivate
                          </ActionMenuItem>
                        )}

                        {canDeleteMember && <ActionMenuDivider />}

                        {canDeleteMember && (
                          <ActionMenuItem
                            icon={Trash2}
                            danger
                            onClick={() => {
                              handleHardDelete(member.id);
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

        {/* Footer */}
        {!loading && !error && members.length > 0 && (
          <div className="table-footer">
            <div className="footer-info">
              Showing {startEntry}–{endEntry} of {totalItems} members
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
        )}
        </div>

        {/* INLINE FILTER PANEL */}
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
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                >
                  <option value="all">All Members</option>
                  <option value="active">Active</option>
                  <option value="expiring_7_days">Expiring in 7 Days</option>
                  <option value="expired">Expired</option>
                  <option value="on_hold">On Hold</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '8px', fontWeight: '600', textTransform: 'uppercase' }}>Join Date</label>
                <select 
                  style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', fontSize: '13px', background: 'var(--bg)' }}
                  value={filters.joinDate}
                  onChange={(e) => setFilters({ ...filters, joinDate: e.target.value })}
                >
                  <option value="all">All Time</option>
                  <option value="last30">Last 30 Days</option>
                  <option value="thisYear">This Year</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button 
                  style={{ flex: 1, padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: '13px', fontWeight: '500' }}
                  onClick={() => setFilters({ status: 'all', joinDate: 'all' })}
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <CreateMember
        isOpen={isCreateOpen}
        initialData={duplicateData}
        onClose={() => {
          setIsCreateOpen(false);
          setDuplicateData(null);
        }}
        onSuccess={() => {
          setDuplicateData(null);
          fetchMembers(currentPage, limit, debouncedSearch);
        }}
      />

      <EditMember
        isOpen={!!editMemberId}
        memberId={editMemberId}
        onClose={() => setEditMemberId(null)}
        onSuccess={() => fetchMembers(currentPage, limit, debouncedSearch)}
      />

      <SelectPaymentModal
        isOpen={!!selectPaymentMember}
        memberId={selectPaymentMember?.id}
        branchId={selectPaymentMember?.branch_id}
        gymId={selectPaymentMember?.gym_id}
        activePlanId={selectPaymentMember?.plan_id}
        activeExpiryDate={selectPaymentMember?.expiry_date}
        activeMembershipStatus={selectPaymentMember?.membership_status}
        onClose={() => setSelectPaymentMember(null)}
        onSuccess={() => {
          fetchMembers(currentPage, limit, debouncedSearch);
        }}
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

      <ImportMembersModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onSuccess={() => {
          fetchMembers(currentPage, limit, debouncedSearch);
        }}
        selectedBranchId={selectedBranch}
        selectedGymId={selectedGym}
      />

      <HoldFeesModal
        isOpen={!!holdFeesMember}
        member={holdFeesMember}
        mode={holdFeesMode}
        onClose={() => setHoldFeesMember(null)}
        onSuccess={() => {
          fetchMembers(currentPage, limit, debouncedSearch);
        }}
      />
    </div>
  );
};

export default Members;
