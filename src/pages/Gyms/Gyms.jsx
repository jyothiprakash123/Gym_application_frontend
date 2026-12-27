import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import {
  Trash2,
  Ban,
  Copy,
  ShieldAlert,
  ShieldCheck,
  Plus,
  Search,
  Filter,
  Download,
  X,
} from "lucide-react";
import "../Members/Members.css";
import EmptyState from "../../components/EmptyState";

import CreateGym from "./CreateGym";
import EditGym from "./EditGym";
import CreateUser from "../Users/CreateUser";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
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
import { exportToExcel } from "../../utils/excelExport";
import useRowSelection from "../../hooks/useRowSelection";

import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import { resolvePlanLimits } from "../../utils/planLimits";

const Gyms = () => {
  const { selectedGym } = useContext(AppContext);
  const { user } = useContext(AuthContext);
  const userRole = (user?.role?.name || user?.role_name || "").toLowerCase();
  const isSystemAdmin = userRole === "system-admin";
  const isSuperAdmin = userRole === "super-admin";
  const canCreateGymPermission =
    isSystemAdmin || (isSuperAdmin && Boolean(user?.can_create_gym));
  const [billingPlans, setBillingPlans] = useState([]);

  const [gyms, setGyms] = useState([]);
  const { selectedIds, isSelected, isAllSelected, toggleRow, toggleAll } =
    useRowSelection(gyms);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [activeGymsCount, setActiveGymsCount] = useState(0);
  const [inactiveGymsCount, setInactiveGymsCount] = useState(0);
  const [suspendedGymsCount, setSuspendedGymsCount] = useState(0);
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

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [duplicateData, setDuplicateData] = useState(null);
  const [filters, setFilters] = useState({ status: "all", createdDate: null });
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [userPrefillData, setUserPrefillData] = useState(null);
  const [editGymId, setEditGymId] = useState(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    if (isSuperAdmin) {
      api
        .get("/gyms/billing-plans")
        .then((res) => setBillingPlans(res.data?.data?.billingPlans || []))
        .catch(() => {});
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    fetchGyms(currentPage, limit, debouncedSearch, sortConfig, filters);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, debouncedSearch, sortConfig, filters, selectedGym]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, limit, selectedGym]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const buildGymQueryParams = (
    page = 1,
    pageLimit = 10,
    searchQuery = "",
    sort = sortConfig,
    currentFilters = filters
  ) => {
    const params = {
      page,
      limit: pageLimit,
      search: searchQuery,
    };

    if (selectedGym && selectedGym !== "all") params.gymId = selectedGym;
    if (sort.key) {
      params.sort_by = sort.key;
      params.sort_dir = sort.direction;
    }
    if (currentFilters.status && currentFilters.status !== "all") {
      params.status = currentFilters.status;
    }

    const dateFilter = currentFilters.createdDate;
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

    return params;
  };

  const fetchGyms = async (
    page = 1,
    pageLimit = 10,
    searchQuery = "",
    sort = sortConfig,
    currentFilters = filters
  ) => {
    try {
      setLoading(true);
      setError("");

      const params = buildGymQueryParams(
        page,
        pageLimit,
        searchQuery,
        sort,
        currentFilters
      );
      const response = await api.get("/gyms", { params });

      const gymsData = response.data.data?.gyms || [];
      const pagination = response.data.data?.pagination;
      const stats = response.data.data?.stats;

      setGyms(gymsData);

      if (pagination) {
        setTotalPages(pagination.totalPages || 1);
        setTotalItems(pagination.totalItems ?? pagination.total ?? 0);
        const resolvedPage = pagination.currentPage ?? pagination.page ?? page;
        setCurrentPage(resolvedPage);
      }

      setActiveGymsCount(
        stats?.activeGyms !== undefined
          ? stats.activeGyms
          : gymsData.filter((g) => g.is_active && !g.is_suspended).length
      );
      setInactiveGymsCount(
        stats?.inactiveGyms !== undefined
          ? stats.inactiveGyms
          : gymsData.filter((g) => !g.is_active).length
      );
      setSuspendedGymsCount(
        stats?.suspendedGyms !== undefined
          ? stats.suspendedGyms
          : gymsData.filter((g) => g.is_suspended).length
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load gyms");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSuspension = (gym) => {
    const willSuspend = !gym.is_suspended;
    setConfirmModal({
      isOpen: true,
      title: willSuspend ? "Suspend Gym Access" : "Restore Gym Access",
      message: willSuspend
        ? `Are you sure you want to suspend "${gym.name}"? All associated users (members, staff, admins, and super admins) will be immediately blocked from accessing the application.`
        : `Are you sure you want to restore access for "${gym.name}"? All associated users will be able to sign in again.`,
      confirmText: willSuspend ? "Suspend Access" : "Restore Access",
      variant: willSuspend ? "danger" : "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.patch(`/gyms/${gym.id}/suspend`, { isSuspended: willSuspend });
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success(
            willSuspend
              ? "Gym access suspended successfully"
              : "Gym access restored successfully"
          );
          fetchGyms(currentPage, limit, debouncedSearch, sortConfig, filters);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(
            err.response?.data?.message || "Failed to update gym suspension status"
          );
        }
      },
    });
  };

  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Deactivate Gym",
      message: "Are you sure you want to deactivate this gym?",
      confirmText: "Deactivate",
      variant: "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/gyms/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Gym deactivated successfully");
          fetchGyms(currentPage, limit, debouncedSearch, sortConfig, filters);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to deactivate gym");
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Gym",
      message:
        "Are you sure you want to PERMANENTLY delete this gym? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/gyms/${id}/hard`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Gym permanently deleted");
          fetchGyms(currentPage, limit, debouncedSearch, sortConfig, filters);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete gym");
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
      const params = buildGymQueryParams(
        1,
        1000,
        debouncedSearch || "",
        sortConfig,
        filters
      );
      const response = await api.get("/gyms", { params });
      let exportGyms = response.data.data?.gyms || gyms;

      if (selectedIds.length > 0) {
        exportGyms = exportGyms.filter((g) => selectedIds.includes(g.id));
      }

      if (!exportGyms || exportGyms.length === 0) {
        toast.error("No gyms found to export");
        return;
      }

      exportToExcel({
        data: exportGyms,
        fileName: "FlexAura_Gyms_Export",
        sheetName: "Gyms",
        columns: [
          { header: "Gym Name", key: "name" },
          { header: "Email", key: "email" },
          { header: "Phone", key: "phone" },
          { header: "Address", key: "address" },
          { header: "City", key: "city" },
          { header: "State", key: "state" },
          { header: "Country", key: "country" },
          { header: "Billing Plan", key: "billing_plan_name" },
          {
            header: "Status",
            key: "is_active",
            formatter: (val, row) =>
              row?.is_suspended ? "Suspended" : val ? "Active" : "Inactive",
          },
          {
            header: "Created Date",
            key: "created_at",
            formatter: (val) => (val ? new Date(val).toLocaleDateString() : ""),
          },
        ],
      });

      toast.success("Gyms exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export gyms to Excel");
    }
  };

  const getAvatarColorClass = (index) => {
    const colors = ["av-blue", "av-amber", "av-green"];
    return colors[index % colors.length];
  };

  const currentGymForPlan =
    gyms.find((g) => g.id === (selectedGym || user?.gym_id)) || gyms[0];
  const currentPlan =
    billingPlans.find((bp) => bp.id === currentGymForPlan?.billing_plan_id) ||
    (currentGymForPlan?.billing_plan_name || user?.billing_plan_name
      ? { name: currentGymForPlan?.billing_plan_name || user?.billing_plan_name }
      : null);
  const gymLimits = resolvePlanLimits(currentPlan);
  const gymLimitReached =
    !isSystemAdmin &&
    gymLimits.maxGyms !== -1 &&
    activeGymsCount >= gymLimits.maxGyms;

  const handleOpenCreateGym = (dupGym = null) => {
    if (!canCreateGymPermission) {
      toast.error("Only System Admin or permitted Super Admin can create gyms.");
      return;
    }
    if (gymLimitReached) {
      toast.error(
        gymLimits.planName.toLowerCase() === "enterprise"
          ? `Your Enterprise plan limit of ${gymLimits.maxGyms} gym(s) has been reached.`
          : `Your ${gymLimits.planName} plan supports only ${gymLimits.maxGyms} gym. Upgrade to Enterprise to create more gyms.`
      );
      return;
    }
    if (dupGym) setDuplicateData(dupGym);
    setIsCreateOpen(true);
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Gyms</h1>
          <div className="page-sub">{totalItems} total gyms</div>
        </div>
        {canCreateGymPermission && (
          <Button
            icon={<Plus size={15} />}
            onClick={() => handleOpenCreateGym(null)}
            disabled={gymLimitReached}
            title={
              gymLimitReached
                ? `Plan limit reached (${gymLimits.maxGyms} gym)`
                : "Add gym"
            }
          >
            Add gym
          </Button>
        )}
      </div>

      {gymLimitReached && (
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
          {gymLimits.planName.toLowerCase() === "enterprise"
            ? `Enterprise plan limit reached: maximum ${gymLimits.maxGyms} active gym(s).`
            : `Your ${gymLimits.planName} plan supports only ${gymLimits.maxGyms} gym. Upgrade to Enterprise to create more gyms.`}
        </div>
      )}

      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total gyms</div>
          <div className="stat-val c-default">{totalItems}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active</div>
          <div className="stat-val c-green">{activeGymsCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Inactive</div>
          <div className="stat-val c-amber">{inactiveGymsCount}</div>
        </div>
        {isSystemAdmin && (
          <div className="stat-card">
            <div className="stat-label">Suspended</div>
            <div className="stat-val" style={{ color: "var(--accent-red)" }}>
              {suspendedGymsCount}
            </div>
          </div>
        )}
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
            <div className="gyms-message">Loading gyms...</div>
          ) : error ? (
            <div className="gyms-message error">{error}</div>
          ) : gyms.length === 0 ? (
            <EmptyState icon="fa-folder-open" searchQuery={search} />
          ) : (
            <>
              <Table className="table-gyms" cardClassName="ui-table-embedded">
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
                      Location
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("billing_plan_name")} onSort={() => handleSort("billing_plan_name")}>
                      Billing Plan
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
                  {gyms.map((gym, index) => (
                    <TableRow key={gym.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          className="cb"
                          aria-label={`Select ${gym.name}`}
                          checked={isSelected(gym.id)}
                          onChange={() => toggleRow(gym.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="member-cell">
                          <div
                            className={`av ${getAvatarColorClass(index)}`}
                            style={{ overflow: "hidden" }}
                          >
                            {gym.logo_url ? (
                              <img
                                src={gym.logo_url}
                                alt={gym.name}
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
                            <span style={{ display: gym.logo_url ? "none" : "inline" }}>
                              {gym.name ? gym.name.charAt(0).toUpperCase() : "G"}
                            </span>
                          </div>
                          <div>
                            <div className="m-name">{gym.name}</div>
                            <div className="m-sub">{gym.email || "—"}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="c-phone">{gym.phone || "-"}</div>
                      </TableCell>
                      <TableCell>
                        <span className="gym-cell">
                          {[gym.city, gym.state, gym.country]
                            .filter(Boolean)
                            .join(", ") || "-"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="info">{gym.billing_plan_name || "-"}</Badge>
                      </TableCell>
                      <TableCell>
                        {gym.is_suspended ? (
                          <Badge
                            variant="danger"
                            title={gym.suspended_reason || "Gym access suspended"}
                          >
                            Suspended
                          </Badge>
                        ) : (
                          <Badge variant={gym.is_active ? "success" : "danger"}>
                            {gym.is_active ? "Active" : "Inactive"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div
                          style={{
                            fontSize: "13px",
                            color: "var(--text-primary)",
                            fontWeight: 500,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {gym.created_at
                            ? new Date(gym.created_at).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </div>
                        {gym.created_at && (
                          <div
                            style={{
                              fontSize: "11px",
                              color: "var(--text-muted)",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {new Date(gym.created_at).toLocaleTimeString("en-IN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        )}
                      </TableCell>
                      <TableCell
                        style={{
                          whiteSpace: "nowrap",
                          color: "var(--text-secondary)",
                          fontSize: "13px",
                        }}
                      >
                        {gym.created_by_name || "—"}
                      </TableCell>
                      <TableCell>
                        <ActionMenu
                          isOpen={activeDropdownId === gym.id}
                          onToggle={() =>
                            setActiveDropdownId(
                              activeDropdownId === gym.id ? null : gym.id
                            )
                          }
                          onClose={() => setActiveDropdownId(null)}
                          rowIndex={index}
                          rowCount={gyms.length}
                          onEdit={() => setEditGymId(gym.id)}
                        >
                          {canCreateGymPermission && !gymLimitReached && (
                            <ActionMenuItem
                              icon={Copy}
                              onClick={() => {
                                handleOpenCreateGym(gym);
                                setActiveDropdownId(null);
                              }}
                            >
                              Duplicate
                            </ActionMenuItem>
                          )}
                          {isSystemAdmin && (
                            <ActionMenuItem
                              icon={gym.is_suspended ? ShieldCheck : ShieldAlert}
                              danger={!gym.is_suspended}
                              onClick={() => {
                                handleToggleSuspension(gym);
                                setActiveDropdownId(null);
                              }}
                            >
                              {gym.is_suspended ? "Restore Access" : "Suspend Access"}
                            </ActionMenuItem>
                          )}
                          {gym.is_active && (
                            <ActionMenuItem
                              icon={Ban}
                              onClick={() => {
                                handleDelete(gym.id);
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
                              handleHardDelete(gym.id);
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
                  { value: "all", label: "All Gyms" },
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                  { value: "suspended", label: "Suspended" },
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
                  dots={gyms
                    .map((g) =>
                      g.created_at
                        ? new Date(g.created_at).toLocaleDateString("en-CA")
                        : null
                    )
                    .filter(Boolean)}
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

      <CreateGym
        isOpen={isCreateOpen}
        initialData={duplicateData}
        onClose={() => {
          setIsCreateOpen(false);
          setDuplicateData(null);
        }}
        onNextCreateUser={(data) => setUserPrefillData(data)}
        onSuccess={() =>
          fetchGyms(currentPage, limit, debouncedSearch, sortConfig, filters)
        }
      />
      <CreateUser
        isOpen={Boolean(userPrefillData)}
        initialData={userPrefillData}
        onClose={() => setUserPrefillData(null)}
        onSuccess={() => {
          toast.success("Associated user created successfully!");
        }}
      />
      <EditGym
        isOpen={Boolean(editGymId)}
        gymId={editGymId}
        onClose={() => setEditGymId(null)}
        onSuccess={() =>
          fetchGyms(currentPage, limit, debouncedSearch, sortConfig, filters)
        }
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

export default Gyms;
