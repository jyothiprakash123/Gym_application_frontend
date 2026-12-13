import { useState, useEffect, useContext, useMemo } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { Pencil, Trash2, Ban, CheckCircle } from "lucide-react";
import "../Members/Members.css";
import "./Users.css";
import EmptyState from "../../components/EmptyState";
import CreateUser from "./CreateUser";
import EditUser from "./EditUser";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
import { matchesDateFilter } from "../../utils/dateUtils";
import { exportToExcel } from "../../utils/excelExport";

const Users = () => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination & Search & Sorting State
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: "created_at", direction: "desc" });

  // Filter Panel State
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    status: "all",
    role: "all",
    gymId: "all",
    createdDate: null,
  });

  // Action Dropdown & Selection State
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  // Modal States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [userToEdit, setUserToEdit] = useState(null);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Delete",
    variant: "danger",
    isLoading: false,
    onConfirm: null,
  });

  // Search Debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Reset to first page when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, filters, limit]);

  // Click outside to close action dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  // Initial Data Fetch
  useEffect(() => {
    fetchUsers();
    fetchRoles();
    fetchGymsAndBranches();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/users/manage");
      setUsers(response.data.data.users || []);
    } catch (err) {
      console.error("Failed to fetch users", err);
      setError(err.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await api.get("/users/roles");
      setRoles(response.data.data.roles || []);
    } catch (err) {
      console.error("Failed to fetch roles", err);
    }
  };

  const fetchGymsAndBranches = async () => {
    try {
      if (userRole === "system-admin" || userRole === "super-admin") {
        const gymRes = await api.get("/gyms").catch(() => null);
        if (gymRes && gymRes.data?.data) {
          setGyms(gymRes.data.data.gyms || gymRes.data.data || []);
        }
      }
      if (userRole === "system-admin" || userRole === "super-admin" || userRole === "admin") {
        const branchRes = await api.get("/branches").catch(() => null);
        if (branchRes && branchRes.data?.data) {
          setBranches(branchRes.data.data.branches || branchRes.data.data || []);
        }
      }
    } catch (err) {
      console.error("Failed to fetch gyms/branches", err);
    }
  };

  // Status Toggle
  const handleToggleStatus = (targetUser) => {
    const nextStatus = !targetUser.is_active;
    const actionLabel = nextStatus ? "activate" : "deactivate";
    setConfirmModal({
      isOpen: true,
      title: `${nextStatus ? "Activate" : "Deactivate"} User`,
      message: `Are you sure you want to ${actionLabel} ${targetUser.full_name}?`,
      confirmText: nextStatus ? "Activate" : "Deactivate",
      variant: nextStatus ? "primary" : "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.put(`/users/manage/${targetUser.id}`, { is_active: nextStatus });
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success(`User ${nextStatus ? "activated" : "deactivated"} successfully`);
          fetchUsers();
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || `Failed to ${actionLabel} user`);
        }
      },
    });
  };

  // Delete User
  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete User",
      message: "Are you sure you want to delete this user? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/users/manage/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("User deleted successfully");
          fetchUsers();
        } catch (err) {
          console.error("Delete failed", err);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete user");
        }
      },
    });
  };

  // Sorting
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
      <i
        className={`fa-solid ${
          sortConfig.key === sortKey
            ? sortConfig.direction === "asc"
              ? "fa-sort-up"
              : "fa-sort-down"
            : "fa-sort"
        } sort-icon`}
      ></i>
    </th>
  );

  // Filtered & Sorted Users
  const filteredUsers = useMemo(() => {
    let result = [...users];

    // Search query filter
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase().trim();
      result = result.filter((u) => {
        const name = (u.full_name || "").toLowerCase();
        const email = (u.email || "").toLowerCase();
        const phone = (u.phone || "").toLowerCase();
        const role = (u.role_name || "").toLowerCase();
        const gymName = (u.gym_name || gyms.find((g) => g.id === u.gym_id)?.name || "").toLowerCase();
        const branchName = (u.branch_name || branches.find((b) => b.id === u.branch_id)?.name || "").toLowerCase();
        return (
          name.includes(q) ||
          email.includes(q) ||
          phone.includes(q) ||
          role.includes(q) ||
          gymName.includes(q) ||
          branchName.includes(q)
        );
      });
    }

    // Status filter
    if (filters.status === "active") {
      result = result.filter((u) => u.is_active);
    } else if (filters.status === "inactive") {
      result = result.filter((u) => !u.is_active);
    }

    // Role filter
    if (filters.role !== "all") {
      result = result.filter((u) => u.role_name === filters.role || u.role_id === filters.role);
    }

    // Gym filter
    if (filters.gymId !== "all") {
      result = result.filter((u) => u.gym_id === filters.gymId);
    }

    // Created Date filter
    if (filters.createdDate) {
      result = result.filter((u) => matchesDateFilter(u.created_at, filters.createdDate));
    }

    // Sorting
    if (sortConfig.key) {
      result.sort((a, b) => {
        let valA = a[sortConfig.key];
        let valB = b[sortConfig.key];

        // Custom resolution for gym/branch sorting
        if (sortConfig.key === "gym_name") {
          valA = valA || gyms.find((g) => g.id === a.gym_id)?.name || "";
          valB = valB || gyms.find((g) => g.id === b.gym_id)?.name || "";
        }
        if (sortConfig.key === "branch_name") {
          valA = valA || branches.find((b) => b.id === a.branch_id)?.name || "";
          valB = valB || branches.find((b) => b.id === b.branch_id)?.name || "";
        }

        if (typeof valA === "string") valA = valA.toLowerCase();
        if (typeof valB === "string") valB = valB.toLowerCase();

        if (valA < valB) return sortConfig.direction === "asc" ? -1 : 1;
        if (valA > valB) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [users, debouncedSearch, filters, sortConfig, gyms, branches]);

  // Pagination calculation
  const totalItems = filteredUsers.length;
  const totalPages = Math.ceil(totalItems / limit) || 1;
  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endEntry = Math.min(currentPage * limit, totalItems);
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * limit;
    return filteredUsers.slice(start, start + limit);
  }, [filteredUsers, currentPage, limit]);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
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

  // Selection handlers
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const pageIds = paginatedUsers.map((u) => u.id);
      setSelectedUserIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    } else {
      const pageIds = new Set(paginatedUsers.map((u) => u.id));
      setSelectedUserIds((prev) => prev.filter((id) => !pageIds.has(id)));
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isAllPageSelected =
    paginatedUsers.length > 0 && paginatedUsers.every((u) => selectedUserIds.includes(u.id));

  // Excel Export
  const handleExportCSV = () => {
    const baseData = filteredUsers.length > 0 ? filteredUsers : users;
    const exportData =
      selectedUserIds.length > 0
        ? users.filter((u) => selectedUserIds.includes(u.id))
        : baseData;
    if (exportData.length === 0) {
      toast.error("No users available to export");
      return;
    }

    try {
      exportToExcel({
        data: exportData,
        fileName: "FlexAura_Users_Export",
        sheetName: "Users",
        columns: [
          { header: "Full Name", key: "full_name" },
          { header: "Email", key: "email" },
          { header: "Phone", key: "phone" },
          { header: "Role", key: "role_name" },
          {
            header: "Gym",
            getter: (u) =>
              u.gym_name || gyms.find((g) => g.id === u.gym_id)?.name || "",
          },
          {
            header: "Branch",
            getter: (u) =>
              u.branch_name || branches.find((b) => b.id === u.branch_id)?.name || "",
          },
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

      toast.success("Users exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export users to Excel");
    }
  };

  // Avatar Color Rotation
  const getAvatarColorClass = (index) => {
    const colors = ["av-blue", "av-amber", "av-green"];
    return colors[index % colors.length];
  };

  // Role Badge Class
  const getRoleBadgeClass = (roleName) => {
    if (!roleName) return "role-default";
    const normalized = roleName.toLowerCase().replace(/[\s_]+/g, "-");
    return `role-${normalized}`;
  };

  const activeUsersCount = users.filter((u) => u.is_active).length;
  const inactiveUsersCount = users.filter((u) => !u.is_active).length;
  const isAnyFilterActive = filters.status !== "all" || filters.role !== "all" || filters.gymId !== "all";

  return (
    <div className="members-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Users</h1>
          <div className="page-sub">{users.length} total users</div>
        </div>
        <button className="btn-primary" onClick={() => setIsCreateOpen(true)}>
          <i className="fa-solid fa-plus"></i> Add user
        </button>
      </div>

      {/* Stats Summary Bar */}
      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total users</div>
          <div className="stat-val c-default">{users.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active</div>
          <div className="stat-val c-green">{activeUsersCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Inactive</div>
          <div className="stat-val c-amber">{inactiveUsersCount}</div>
        </div>
      </div>

      {/* Main Content & Side Panel Layout */}
      <div style={{ display: "flex", gap: "20px", alignItems: "flex-start" }}>
        <div className="table-card" style={{ flex: 1, minWidth: 0 }}>
          {/* Action Toolbar */}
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
                <button
                  className={`tool-btn ${isFilterOpen || isAnyFilterActive ? "active" : ""}`}
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                >
                  <i className="fa-solid fa-filter"></i> Filter
                  {isAnyFilterActive && (
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: "var(--accent, #0176d3)",
                        display: "inline-block",
                        marginLeft: 4,
                      }}
                    />
                  )}
                </button>
              </div>
            </div>

            <button className="tool-btn" onClick={handleExportCSV}>
              <i className="fa-solid fa-download"></i> Export
            </button>
          </div>

          {/* Table / Messages */}
          {loading ? (
            <div className="gyms-message">Loading users...</div>
          ) : error ? (
            <div className="gyms-message error">{error}</div>
          ) : filteredUsers.length === 0 ? (
            <EmptyState
              icon="fa-users"
              searchQuery={search}
              title={search || isAnyFilterActive ? "No matching users found" : "No users yet"}
              message={
                search || isAnyFilterActive
                  ? "Try clearing filters or searching with different keywords."
                  : "Get started by adding your first system or staff user."
              }
              buttonText="Add user"
              onButtonClick={() => setIsCreateOpen(true)}
            />
          ) : (
            <div className="table-wrapper">
              <table className="table-users">
                <thead>
                  <tr>
                    <th style={{ width: "40px" }}>
                      <input
                        type="checkbox"
                        className="cb"
                        aria-label="Select all"
                        checked={isAllPageSelected}
                        onChange={handleSelectAll}
                      />
                    </th>
                    <SortableHeader label="Name" sortKey="full_name" />
                    <SortableHeader label="Contact" sortKey="phone" />
                    <SortableHeader label="Role" sortKey="role_name" />
                    {userRole === "system-admin" && (
                      <SortableHeader label="Gym" sortKey="gym_name" />
                    )}
                    {(userRole === "system-admin" || userRole === "super-admin") && (
                      <SortableHeader label="Branch" sortKey="branch_name" />
                    )}
                    <SortableHeader label="Status" sortKey="is_active" />
                    <SortableHeader label="Created At" sortKey="created_at" />
                    <th className="col-actions" style={{ width: "80px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedUsers.map((u, index) => {
                    const isNearBottom = index >= Math.max(1, paginatedUsers.length - 3);
                    const gymDisplayName =
                      u.gym_name || gyms.find((g) => g.id === u.gym_id)?.name || "-";
                    const branchDisplayName =
                      u.branch_name || branches.find((b) => b.id === u.branch_id)?.name || "-";
                    const isSelected = selectedUserIds.includes(u.id);

                    return (
                      <tr key={u.id} className={isSelected ? "selected-row" : ""}>
                        <td>
                          <input
                            type="checkbox"
                            className="cb"
                            aria-label={`Select ${u.full_name}`}
                            checked={isSelected}
                            onChange={() => handleToggleSelect(u.id)}
                          />
                        </td>
                        <td>
                          <div className="member-cell">
                            <div className={`av ${getAvatarColorClass(index)}`}>
                              {u.full_name ? u.full_name.charAt(0).toUpperCase() : "U"}
                            </div>
                            <div>
                              <button
                                className="m-name"
                                onClick={() => setUserToEdit(u)}
                                title="Click to edit user"
                              >
                                {u.full_name}
                              </button>
                              <div className="m-sub">{u.email || "—"}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="c-phone">{u.phone || "—"}</div>
                        </td>
                        <td>
                          <span className={`role-badge ${getRoleBadgeClass(u.role_name)}`}>
                            {u.role_name || "—"}
                          </span>
                        </td>
                        {userRole === "system-admin" && (
                          <td>
                            <span className="gym-cell">{gymDisplayName}</span>
                          </td>
                        )}
                        {(userRole === "system-admin" || userRole === "super-admin") && (
                          <td>
                            <span className="gym-cell">{branchDisplayName}</span>
                          </td>
                        )}
                        <td>
                          {u.is_active ? (
                            <span className="badge b-active">
                              <i className="fa-solid fa-circle-check" style={{ fontSize: "10px" }}></i> Active
                            </span>
                          ) : (
                            <span className="badge b-inactive">
                              <i className="fa-solid fa-circle-xmark" style={{ fontSize: "10px" }}></i> Inactive
                            </span>
                          )}
                        </td>
                        <CreatedAtCell value={u.created_at} />
                        <td>
                          <ActionMenu
                            isOpen={activeDropdownId === u.id}
                            onToggle={() =>
                              setActiveDropdownId(activeDropdownId === u.id ? null : u.id)
                            }
                            onClose={() => setActiveDropdownId(null)}
                            rowIndex={index}
                            rowCount={paginatedUsers.length}
                            onEdit={() => setUserToEdit(u)}
                            editTitle="Edit user"
                            moreTitle="More options"
                          >
                            {u.is_active ? (
                              <ActionMenuItem
                                icon={Ban}
                                onClick={() => {
                                  handleToggleStatus(u);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Deactivate
                              </ActionMenuItem>
                            ) : (
                              <ActionMenuItem
                                icon={CheckCircle}
                                onClick={() => {
                                  handleToggleStatus(u);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Activate
                              </ActionMenuItem>
                            )}
                            <div className="dropdown-divider"></div>
                            <ActionMenuItem
                              icon={Trash2}
                              danger
                              onClick={() => {
                                handleDelete(u.id);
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

          {/* Table Footer / Pagination */}
          {!loading && !error && filteredUsers.length > 0 && (
            <div className="table-footer">
              <div className="footer-info">
                Showing {startEntry}–{endEntry} of {totalItems} users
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
          )}
        </div>

        {/* Filter Side Panel */}
        {isFilterOpen && (
          <div
            className="filter-side-panel"
            style={{
              width: "280px",
              flexShrink: 0,
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "10px",
              padding: "20px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "600" }}>Filters</h3>
              <button
                onClick={() => setIsFilterOpen(false)}
                style={{
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--text-muted)",
                  fontSize: "14px",
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Status Filter */}
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                    fontWeight: "600",
                    textTransform: "uppercase",
                  }}
                >
                  Status
                </label>
                <select
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid var(--border)",
                    fontSize: "13px",
                    background: "var(--bg)",
                  }}
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                >
                  <option value="all">All Users</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              {/* Role Filter */}
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                    fontWeight: "600",
                    textTransform: "uppercase",
                  }}
                >
                  Role
                </label>
                <select
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid var(--border)",
                    fontSize: "13px",
                    background: "var(--bg)",
                  }}
                  value={filters.role}
                  onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                >
                  <option value="all">All Roles</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Gym Filter (for System Admin) */}
              {userRole === "system-admin" && gyms.length > 0 && (
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      color: "var(--text-secondary)",
                      marginBottom: "8px",
                      fontWeight: "600",
                      textTransform: "uppercase",
                    }}
                  >
                    Gym
                  </label>
                  <select
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: "6px",
                      border: "1px solid var(--border)",
                      fontSize: "13px",
                      background: "var(--bg)",
                    }}
                    value={filters.gymId}
                    onChange={(e) => setFilters({ ...filters, gymId: e.target.value })}
                  >
                    <option value="all">All Gyms</option>
                    {gyms.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Created Date Filter */}
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                    fontWeight: "600",
                    textTransform: "uppercase",
                  }}
                >
                  Created Date
                </label>
                <DatePicker
                  value={filters.createdDate}
                  onChange={(val) => setFilters({ ...filters, createdDate: val })}
                  placeholder="Specific date or range"
                  allowRange={true}
                  allowClear={true}
                  align="right"
                  fullWidth={true}
                  maxDate={new Date()}
                />
              </div>

              {/* Clear button */}
              <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                <button
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid var(--border)",
                    background: "var(--bg)",
                    color: "var(--text-primary)",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "500",
                  }}
                  onClick={() => setFilters({ status: "all", role: "all", gymId: "all", createdDate: null })}
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Slide-out Modals */}
      <CreateUser
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={fetchUsers}
      />

      <EditUser
        isOpen={!!userToEdit}
        userToEdit={userToEdit}
        onClose={() => setUserToEdit(null)}
        onSuccess={fetchUsers}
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

export default Users;
