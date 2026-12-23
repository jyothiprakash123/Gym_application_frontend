import { useState, useEffect, useContext, useMemo } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import {
  Trash2,
  Ban,
  CheckCircle,
  Plus,
  Search,
  Filter,
  Download,
  X,
} from "lucide-react";
import "../Members/Members.css";
import "./Users.css";
import EmptyState from "../../components/EmptyState";
import CreateUser from "./CreateUser";
import EditUser from "./EditUser";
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

  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: "created_at", direction: "desc" });

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    status: "all",
    role: "all",
    gymId: "all",
    createdDate: null,
  });

  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [selectedUserIds, setSelectedUserIds] = useState([]);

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

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, filters, limit]);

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
    fetchUsers();
    fetchRoles();
    fetchGymsAndBranches();
    // oxlint-disable-next-line react-hooks/exhaustive-deps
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
      if (
        userRole === "system-admin" ||
        userRole === "super-admin" ||
        userRole === "admin"
      ) {
        const branchRes = await api.get("/branches").catch(() => null);
        if (branchRes && branchRes.data?.data) {
          setBranches(branchRes.data.data.branches || branchRes.data.data || []);
        }
      }
    } catch (err) {
      console.error("Failed to fetch gyms/branches", err);
    }
  };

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

  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete User",
      message:
        "Are you sure you want to delete this user? This action cannot be undone.",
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

  const handleSort = (key) => {
    const direction =
      sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
    setSortConfig({ key, direction });
  };

  const getSortDir = (key) => (sortConfig.key === key ? sortConfig.direction : null);

  const filteredUsers = useMemo(() => {
    let result = [...users];

    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase().trim();
      result = result.filter((u) => {
        const name = (u.full_name || "").toLowerCase();
        const email = (u.email || "").toLowerCase();
        const phone = (u.phone || "").toLowerCase();
        const role = (u.role_name || "").toLowerCase();
        const gymName = (
          u.gym_name || gyms.find((g) => g.id === u.gym_id)?.name || ""
        ).toLowerCase();
        const branchName = (
          u.branch_name || branches.find((b) => b.id === u.branch_id)?.name || ""
        ).toLowerCase();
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

    if (filters.status === "active") result = result.filter((u) => u.is_active);
    else if (filters.status === "inactive") result = result.filter((u) => !u.is_active);

    if (filters.role !== "all") {
      result = result.filter(
        (u) => u.role_name === filters.role || u.role_id === filters.role
      );
    }

    if (filters.gymId !== "all") {
      result = result.filter((u) => u.gym_id === filters.gymId);
    }

    if (filters.createdDate) {
      result = result.filter((u) => matchesDateFilter(u.created_at, filters.createdDate));
    }

    if (sortConfig.key) {
      result.sort((a, b) => {
        let valA = a[sortConfig.key];
        let valB = b[sortConfig.key];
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

  const totalItems = filteredUsers.length;
  const totalPages = Math.ceil(totalItems / limit) || 1;
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * limit;
    return filteredUsers.slice(start, start + limit);
  }, [filteredUsers, currentPage, limit]);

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
    paginatedUsers.length > 0 &&
    paginatedUsers.every((u) => selectedUserIds.includes(u.id));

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

  const getAvatarColorClass = (index) => {
    const colors = ["av-blue", "av-amber", "av-green"];
    return colors[index % colors.length];
  };

  const getRoleBadgeVariant = (roleName) => {
    const n = (roleName || "").toLowerCase();
    if (n === "system-admin") return "danger";
    if (n === "super-admin") return "warning";
    if (n === "admin") return "info";
    return "neutral";
  };

  const activeUsersCount = users.filter((u) => u.is_active).length;
  const inactiveUsersCount = users.filter((u) => !u.is_active).length;
  const isAnyFilterActive =
    filters.status !== "all" ||
    filters.role !== "all" ||
    filters.gymId !== "all" ||
    Boolean(filters.createdDate);

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Manage Users</h1>
          <div className="page-sub">{users.length} total users</div>
        </div>
        <Button icon={<Plus size={15} />} onClick={() => setIsCreateOpen(true)}>
          Add user
        </Button>
      </div>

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
                variant={isFilterOpen || isAnyFilterActive ? "primary" : "secondary"}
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
              onClick={handleExportCSV}
            >
              Export
            </Button>
          </div>

          {loading ? (
            <div className="gyms-message">Loading users...</div>
          ) : error ? (
            <div className="gyms-message error">{error}</div>
          ) : filteredUsers.length === 0 ? (
            <EmptyState
              icon="fa-users"
              searchQuery={search}
              title={
                search || isAnyFilterActive
                  ? "No matching users found"
                  : "No users yet"
              }
              message={
                search || isAnyFilterActive
                  ? "Try clearing filters or searching with different keywords."
                  : "Get started by adding your first system or staff user."
              }
              buttonText="Add user"
              onButtonClick={() => setIsCreateOpen(true)}
            />
          ) : (
            <>
              <Table className="table-users" cardClassName="ui-table-embedded">
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>
                      <input
                        type="checkbox"
                        className="cb"
                        aria-label="Select all"
                        checked={isAllPageSelected}
                        onChange={handleSelectAll}
                      />
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("full_name")} onSort={() => handleSort("full_name")}>
                      Name
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("phone")} onSort={() => handleSort("phone")}>
                      Contact
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("role_name")} onSort={() => handleSort("role_name")}>
                      Role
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
                    <TableHeaderCell sortable sortDirection={getSortDir("is_active")} onSort={() => handleSort("is_active")}>
                      Status
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("created_at")} onSort={() => handleSort("created_at")}>
                      Created At
                    </TableHeaderCell>
                    <TableHeaderCell className="col-actions">Actions</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {paginatedUsers.map((u, index) => {
                    const gymDisplayName =
                      u.gym_name || gyms.find((g) => g.id === u.gym_id)?.name || "-";
                    const branchDisplayName =
                      u.branch_name ||
                      branches.find((b) => b.id === u.branch_id)?.name ||
                      "-";
                    const isRowSelected = selectedUserIds.includes(u.id);

                    return (
                      <TableRow
                        key={u.id}
                        className={isRowSelected ? "selected-row" : ""}
                      >
                        <TableCell>
                          <input
                            type="checkbox"
                            className="cb"
                            aria-label={`Select ${u.full_name}`}
                            checked={isRowSelected}
                            onChange={() => handleToggleSelect(u.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="member-cell">
                            <div className={`av ${getAvatarColorClass(index)}`}>
                              {u.full_name ? u.full_name.charAt(0).toUpperCase() : "U"}
                            </div>
                            <div>
                              <button
                                type="button"
                                className="m-name"
                                onClick={() => setUserToEdit(u)}
                                title="Click to edit user"
                              >
                                {u.full_name}
                              </button>
                              <div className="m-sub">{u.email || "—"}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="c-phone">{u.phone || "—"}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getRoleBadgeVariant(u.role_name)}>
                            {u.role_name || "—"}
                          </Badge>
                        </TableCell>
                        {userRole === "system-admin" && (
                          <TableCell>
                            <span className="gym-cell">{gymDisplayName}</span>
                          </TableCell>
                        )}
                        {(userRole === "system-admin" || userRole === "super-admin") && (
                          <TableCell>
                            <span className="gym-cell">{branchDisplayName}</span>
                          </TableCell>
                        )}
                        <TableCell>
                          <Badge variant={u.is_active ? "success" : "danger"}>
                            {u.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <CreatedAtCell value={u.created_at} />
                        <TableCell>
                          <ActionMenu
                            isOpen={activeDropdownId === u.id}
                            onToggle={() =>
                              setActiveDropdownId(
                                activeDropdownId === u.id ? null : u.id
                              )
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
                            <ActionMenuDivider />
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
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                options={[
                  { value: "all", label: "All Users" },
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
              />

              <Select
                label="Role"
                size="sm"
                value={filters.role}
                onChange={(e) => setFilters({ ...filters, role: e.target.value })}
                options={[
                  { value: "all", label: "All Roles" },
                  ...roles.map((r) => ({ value: r.name, label: r.name })),
                ]}
              />

              {userRole === "system-admin" && gyms.length > 0 && (
                <Select
                  label="Gym"
                  size="sm"
                  value={filters.gymId}
                  onChange={(e) => setFilters({ ...filters, gymId: e.target.value })}
                  options={[
                    { value: "all", label: "All Gyms" },
                    ...gyms.map((g) => ({ value: g.id, label: g.name })),
                  ]}
                />
              )}

              <Field label="Created Date">
                <Calendar
                  value={filters.createdDate}
                  onChange={(val) => setFilters({ ...filters, createdDate: val })}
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
                onClick={() =>
                  setFilters({
                    status: "all",
                    role: "all",
                    gymId: "all",
                    createdDate: null,
                  })
                }
              >
                Clear Filters
              </Button>
            </div>
          </Card>
        )}
      </div>

      <CreateUser
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={fetchUsers}
      />

      <EditUser
        isOpen={Boolean(userToEdit)}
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
