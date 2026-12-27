import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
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
  PauseCircle,
  Play,
  RotateCw,
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  X,
} from "lucide-react";
import {
  getDaysRemaining,
  formatDisplayDate,
  buildDateFilterParams,
} from "../../utils/dateUtils";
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
import {
  Button,
  Badge,
  Card,
  Input,
  Select,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  TablePagination,
} from "../../components/ui";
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
  const { selectedIds, isSelected, isAllSelected, toggleRow, toggleAll } =
    useRowSelection(members);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    status: "all",
    joinDate: "all",
    createdDate: null,
  });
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

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchMembers(currentPage, limit, debouncedSearch, sortConfig, filters);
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

  const fetchMembers = async (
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
        } catch (err) {
          console.error("Failed to deactivate member:", err);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to deactivate member");
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Member",
      message:
        "Are you sure you want to PERMANENTLY delete this member? This action cannot be undone.",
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
        } catch (err) {
          console.error("Failed to delete member:", err);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete member");
        }
      },
    });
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

  const handleSort = (key) => {
    const direction =
      sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
    setSortConfig({ key, direction });
  };

  const getSortDir = (key) => (sortConfig.key === key ? sortConfig.direction : null);

  const getAvatarColorClass = (index) => {
    const colors = ["av-blue", "av-amber", "av-green"];
    return colors[index % colors.length];
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Members</h1>
          <div className="page-sub">{totalItems} total members</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="members"
            ctaText={canAddMember ? "Add Member" : undefined}
            onCtaClick={
              canAddMember
                ? () => {
                    setDuplicateData(null);
                    setIsCreateOpen(true);
                  }
                : undefined
            }
          />
          {canAddMember && (
            <Button
              icon={<Plus size={15} />}
              onClick={() => {
                setDuplicateData(null);
                setIsCreateOpen(true);
              }}
            >
              New
            </Button>
          )}
        </div>
      </div>

      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total members</div>
          <div className="stat-val c-default">{totalItems}</div>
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

      <div className="members-content-layout">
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

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              {canImportMembers && (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Upload size={14} />}
                  onClick={() => setIsImportOpen(true)}
                  title="Import members from CSV"
                >
                  Import
                </Button>
              )}
              {canExportMembers && (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Download size={14} />}
                  onClick={handleExport}
                  title="Export members to Excel"
                >
                  Export
                </Button>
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
              onButtonClick={
                canAddMember
                  ? () => {
                      setDuplicateData(null);
                      setIsCreateOpen(true);
                    }
                  : undefined
              }
              searchQuery={search}
              moduleKey="members"
              hasActiveFilters={Boolean(
                filters.status !== "all" ||
                  filters.joinDate !== "all" ||
                  filters.createdDate
              )}
            />
          ) : (
            <>
              <Table className="table-members" cardClassName="ui-table-embedded">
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
                    <TableHeaderCell>S.No</TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("full_name")} onSort={() => handleSort("full_name")}>
                      Name
                    </TableHeaderCell>
                    <TableHeaderCell>Contact</TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("plan_name")} onSort={() => handleSort("plan_name")}>
                      Plan
                    </TableHeaderCell>
                    <TableHeaderCell sortable sortDirection={getSortDir("expiry_date")} onSort={() => handleSort("expiry_date")}>
                      Expiry
                    </TableHeaderCell>
                    <TableHeaderCell>Gym / Branch</TableHeaderCell>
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
                  {members.map((member, index) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <input
                          type="checkbox"
                          className="cb"
                          aria-label={`Select ${member.full_name}`}
                          checked={isSelected(member.id)}
                          onChange={() => toggleRow(member.id)}
                        />
                      </TableCell>
                      <TableCell>{(currentPage - 1) * limit + index + 1}</TableCell>
                      <TableCell>
                        <div className="member-cell">
                          <div
                            className={`av ${getAvatarColorClass(index)}`}
                            style={{ overflow: "hidden" }}
                          >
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
                            <span
                              style={{ display: member.profile_photo_url ? "none" : "inline" }}
                            >
                              {member.full_name
                                ? member.full_name.charAt(0).toUpperCase()
                                : "M"}
                            </span>
                          </div>
                          <div>
                            <button
                              type="button"
                              className="m-name"
                              onClick={() => navigate(`/members-details/${member.id}`)}
                            >
                              {member.full_name}
                            </button>
                            <div className="m-sub">
                              {member.role_name || (member.email ? member.email : "—")}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {member.email ? (
                          <div className="c-email">{member.email}</div>
                        ) : (
                          <div className="c-email muted">No email</div>
                        )}
                        <div className="c-phone">{member.phone || "-"}</div>
                      </TableCell>
                      <TableCell>
                        {member.plan_name ? (
                          <div
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              flexWrap: "wrap",
                            }}
                          >
                            <Badge variant="info">{member.plan_name}</Badge>
                            {member.membership_status === "on_hold" && (
                              <Badge variant="warning">On Hold</Badge>
                            )}
                          </div>
                        ) : (
                          <Badge variant="neutral">No plan</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {member.expiry_date ? (
                          (() => {
                            const remaining = getDaysRemaining(member.expiry_date);
                            const isExpired = remaining !== null && remaining < 0;
                            const isExpiring7 =
                              remaining !== null && remaining >= 0 && remaining <= 7;
                            const isHold = member.membership_status === "on_hold";

                            return (
                              <div className="member-expiry-cell">
                                <span className="expiry-text">
                                  {formatDisplayDate(member.expiry_date)}
                                </span>
                                {!isHold && isExpiring7 && (
                                  <Badge variant={remaining <= 2 ? "danger" : "warning"}>
                                    {remaining === 0
                                      ? "Expires Today"
                                      : remaining === 1
                                        ? "Expires Tomorrow"
                                        : `Expiring in ${remaining}d`}
                                  </Badge>
                                )}
                                {!isHold && isExpired && (
                                  <Badge variant="danger">Expired</Badge>
                                )}
                                {isHold && member.freeze_end && (
                                  <span className="b-hold-sub">
                                    Held till {formatDisplayDate(member.freeze_end)}
                                  </span>
                                )}
                              </div>
                            );
                          })()
                        ) : (
                          <span className="expiry-none">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="gym-cell">
                          {member.gym_name || "-"}{" "}
                          {member.branch_name ? `· ${member.branch_name}` : ""}
                        </span>
                      </TableCell>
                      <TableCell>
                        {member.membership_status === "on_hold" ? (
                          <Badge variant="warning">On Hold</Badge>
                        ) : (
                          <Badge variant={member.is_active ? "success" : "danger"}>
                            {member.is_active ? "Active" : "Inactive"}
                          </Badge>
                        )}
                      </TableCell>
                      <CreatedAtCell value={member.created_at} />
                      <TableCell
                        style={{
                          whiteSpace: "nowrap",
                          color: "var(--text-secondary)",
                          fontSize: "13px",
                        }}
                      >
                        {member.created_by_name || "—"}
                      </TableCell>
                      <TableCell className="col-actions">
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
                            icon={
                              member.plan_name || member.plan_id || member.expiry_date
                                ? RotateCw
                                : CreditCard
                            }
                            onClick={() => {
                              setSelectPaymentMember(member);
                              setActiveDropdownId(null);
                            }}
                          >
                            {member.plan_name || member.plan_id || member.expiry_date
                              ? "Renew Membership"
                              : "Select Payment"}
                          </ActionMenuItem>

                          {canHoldFees &&
                            Boolean(member.plan_name || member.plan_id) &&
                            (member.membership_status === "on_hold" ? (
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
                            ))}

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
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                options={[
                  { value: "all", label: "All Members" },
                  { value: "active", label: "Active" },
                  { value: "expiring_7_days", label: "Expiring in 7 Days" },
                  { value: "expired", label: "Expired" },
                  { value: "on_hold", label: "On Hold" },
                  { value: "inactive", label: "Inactive" },
                ]}
              />

              <Select
                label="Join Date"
                size="sm"
                value={filters.joinDate}
                onChange={(e) => setFilters({ ...filters, joinDate: e.target.value })}
                options={[
                  { value: "all", label: "All Time" },
                  { value: "last30", label: "Last 30 Days" },
                  { value: "thisYear", label: "This Year" },
                ]}
              />

              <Button
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() =>
                  setFilters({ status: "all", joinDate: "all", createdDate: null })
                }
              >
                Clear Filters
              </Button>
            </div>
          </Card>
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
        isOpen={Boolean(editMemberId)}
        memberId={editMemberId}
        onClose={() => setEditMemberId(null)}
        onSuccess={() => fetchMembers(currentPage, limit, debouncedSearch)}
      />

      <SelectPaymentModal
        isOpen={Boolean(selectPaymentMember)}
        memberId={selectPaymentMember?.id}
        branchId={selectPaymentMember?.branch_id}
        gymId={selectPaymentMember?.gym_id}
        activePlanId={selectPaymentMember?.plan_id}
        activeExpiryDate={selectPaymentMember?.expiry_date}
        activeMembershipStatus={selectPaymentMember?.membership_status}
        onClose={() => setSelectPaymentMember(null)}
        onSuccess={() => fetchMembers(currentPage, limit, debouncedSearch)}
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
        onSuccess={() => fetchMembers(currentPage, limit, debouncedSearch)}
        selectedBranchId={selectedBranch}
        selectedGymId={selectedGym}
      />

      <HoldFeesModal
        isOpen={Boolean(holdFeesMember)}
        member={holdFeesMember}
        mode={holdFeesMode}
        onClose={() => setHoldFeesMember(null)}
        onSuccess={() => fetchMembers(currentPage, limit, debouncedSearch)}
      />
    </div>
  );
};

export default Members;
