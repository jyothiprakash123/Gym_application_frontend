import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { Pencil, Trash2, MessageSquareText, Copy, Plus, Search, Download, BarChart3, List, UserPlus, UserCheck } from "lucide-react";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import "../Members/Members.css";
import "./Leads.css";
import CreateLead from "./CreateLead";
import EditLead from "./EditLead";
import LeadInteractionsModal from "./LeadInteractionsModal";
import LeadAnalyticsView from "./LeadAnalyticsView";
import ConvertLeadModal from "./ConvertLeadModal";
import { SOURCE_CATEGORY_OPTIONS, classifyLeadSource, getCategoryMeta } from "../../utils/leadSources";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import CreatedAtCell from "../../components/CreatedAtCell";
import {
  Button,
  Badge,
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

const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getFollowUpInfo = (dateStr, leadStatus) => {
  if (!dateStr) return { text: "—", className: "followup-empty", tag: null };
  const text = formatDate(dateStr);
  const s = String(leadStatus || "").toLowerCase();
  if (s === "converted" || s === "lost") {
    return { text, className: "followup-muted", tag: null };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return { text, className: "followup-cell", tag: "overdue" };
  if (diffDays === 0) return { text, className: "followup-cell", tag: "today" };
  return { text, className: "followup-cell", tag: null };
};

const getStatusBadgeVariant = (status) => {
  const s = String(status || "").toLowerCase().replace(/[\s_]+/g, "-");
  switch (s) {
    case "new":
    case "contacted":
      return "info";
    case "follow-up":
    case "followup":
    case "trial":
      return "warning";
    case "converted":
      return "success";
    case "lost":
      return "danger";
    default:
      return "neutral";
  }
};

const Leads = () => {
  const navigate = useNavigate();
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const [leads, setLeads] = useState([]);
  const { selectedIds, isSelected, isAllSelected, toggleRow, toggleAll } =
    useRowSelection(leads);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);

  const [activeTab, setActiveTab] = useState("pipeline");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedSourceCategory, setSelectedSourceCategory] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: "created_at", direction: "desc" });

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [duplicateData, setDuplicateData] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [convertModalLead, setConvertModalLead] = useState(null);
  const [interactionsModalLead, setInteractionsModalLead] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, leadId: null });
  const [activeDropdownId, setActiveDropdownId] = useState(null);

  useEffect(() => {
    fetchLeads(currentPage, limit, debouncedSearch, sortConfig, selectedStatus, createdDateFilter, selectedSourceCategory, selectedMonth);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, debouncedSearch, sortConfig, selectedGym, selectedBranch, selectedStatus, createdDateFilter, selectedSourceCategory, selectedMonth]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedGym, selectedBranch, selectedStatus, createdDateFilter, selectedSourceCategory, selectedMonth]);

  const fetchLeads = async (
    page = 1,
    pageLimit = 10,
    searchQuery = "",
    sort = sortConfig,
    statusFilter = selectedStatus,
    dateFilter = createdDateFilter,
    sourceCat = selectedSourceCategory,
    monthFilter = selectedMonth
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
      if (statusFilter) params.status = statusFilter;
      if (sourceCat) params.sourceCategory = sourceCat;
      if (monthFilter) params.month = monthFilter;
      if (sort.key) {
        params.sort_by = sort.key;
        params.sort_dir = sort.direction;
      }

      const response = await api.get("/leads", { params });
      setLeads(response.data.data.leads || []);
      setTotalPages(response.data.data.pagination.totalPages || 1);
      setTotalItems(response.data.data.pagination.totalItems || 0);
    } catch (err) {
      console.error("Failed to fetch leads", err);
      setError("Failed to fetch leads");
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const confirmDelete = async () => {
    try {
      setIsDeleting(true);
      await api.delete(`/leads/${deleteModal.leadId}`);
      setDeleteModal({ isOpen: false, leadId: null });
      toast.success("Lead deleted successfully");
      fetchLeads(currentPage, limit, debouncedSearch, sortConfig);
    } catch (err) {
      console.error("Failed to delete lead", err);
      toast.error(err.response?.data?.message || "Failed to delete lead");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExport = async () => {
    try {
      let url = `/leads?page=1&limit=1000&search=${encodeURIComponent(debouncedSearch || "")}`;
      if (selectedGym && selectedGym !== "all") url += `&gymId=${selectedGym}`;
      if (selectedBranch && selectedBranch !== "all") url += `&branchId=${selectedBranch}`;
      if (selectedStatus) url += `&status=${encodeURIComponent(selectedStatus)}`;
      if (selectedSourceCategory) url += `&sourceCategory=${encodeURIComponent(selectedSourceCategory)}`;
      if (selectedMonth) url += `&month=${encodeURIComponent(selectedMonth)}`;
      if (sortConfig.key) url += `&sort_by=${sortConfig.key}&sort_dir=${sortConfig.direction}`;

      const response = await api.get(url);
      let exportLeads = response.data.data?.leads || leads;

      if (selectedIds.length > 0) {
        exportLeads = exportLeads.filter((l) => selectedIds.includes(l.id));
      }

      if (!exportLeads || exportLeads.length === 0) {
        toast.error("No leads found to export");
        return;
      }

      exportToExcel({
        data: exportLeads,
        fileName: "FlexAura_Leads_Export",
        sheetName: "Leads",
        columns: [
          { header: "Lead Name", key: "full_name" },
          { header: "Email", key: "email" },
          { header: "Phone", key: "phone" },
          { header: "Status", key: "status" },
          {
            header: "Source Category",
            key: "source_category",
            formatter: (val, item) => getCategoryMeta(classifyLeadSource(item.source, val)).shortLabel,
          },
          { header: "Source", key: "source" },
          { header: "Campaign", key: "campaign_name" },
          { header: "Interest In", key: "interest_in" },
          { header: "Gym", key: "gym_name" },
          { header: "Branch", key: "branch_name" },
          {
            header: "Created Date",
            key: "created_at",
            formatter: (val) => (val ? new Date(val).toLocaleDateString() : ""),
          },
        ],
      });

      toast.success("Leads exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export leads to Excel");
    }
  };

  const { hasPermission } = usePermissions();
  const canCreateLead = hasPermission("leads:add");
  const canEditLead = hasPermission("leads:edit");
  const canDeleteLead = hasPermission("leads:delete");

  const getSortDir = (key) => (sortConfig.key === key ? sortConfig.direction : null);

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Leads / CRM</h1>
          <p className="page-sub">{totalItems} total leads</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="leads"
            ctaText={canCreateLead ? "Add Lead" : undefined}
            onCtaClick={canCreateLead ? () => setIsCreateModalOpen(true) : undefined}
          />
          {canCreateLead && (
            <Button icon={<Plus size={15} />} onClick={() => setIsCreateModalOpen(true)}>
              Add lead
            </Button>
          )}
        </div>
      </div>

      <div className="lead-tabs-bar">
        <button
          type="button"
          className={`lead-tab-btn ${activeTab === "pipeline" ? "active" : ""}`}
          onClick={() => setActiveTab("pipeline")}
        >
          <List size={15} /> Leads Pipeline
        </button>
        <button
          type="button"
          className={`lead-tab-btn ${activeTab === "analytics" ? "active" : ""}`}
          onClick={() => setActiveTab("analytics")}
        >
          <BarChart3 size={15} /> Analytics & ROI Reports
        </button>
      </div>

      {activeTab === "analytics" ? (
        <LeadAnalyticsView
          canCreate={canCreateLead}
          canEdit={canEditLead}
          canDelete={canDeleteLead}
        />
      ) : (
      <>
      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total leads</div>
          <div className="stat-val c-default">{totalItems}</div>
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
                placeholder="Search leads..."
                value={debouncedSearch}
                onChange={(e) => setDebouncedSearch(e.target.value)}
              />
            </div>
            <div style={{ minWidth: 150 }}>
              <Select
                size="sm"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                aria-label="Filter leads by status"
                options={[
                  { value: "", label: "All Statuses" },
                  { value: "New", label: "New" },
                  { value: "Contacted", label: "Contacted" },
                  { value: "Follow-up", label: "Follow-up" },
                  { value: "Trial", label: "Trial" },
                  { value: "Converted", label: "Converted" },
                  { value: "Lost", label: "Lost" },
                ]}
              />
            </div>
            <div style={{ minWidth: 170 }}>
              <Select
                size="sm"
                value={selectedSourceCategory}
                onChange={(e) => setSelectedSourceCategory(e.target.value)}
                aria-label="Filter leads by source category"
                options={[
                  { value: "", label: "All Source Categories" },
                  ...SOURCE_CATEGORY_OPTIONS.map((cat) => ({
                    value: cat.key,
                    label: cat.shortLabel,
                  })),
                ]}
              />
            </div>
            <input
              type="month"
              className="lead-month-input"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Filter leads by month"
              title="Filter by month"
            />
            {selectedMonth && (
              <Button variant="secondary" size="sm" onClick={() => setSelectedMonth("")}>
                Clear Month
              </Button>
            )}
            <Calendar
              value={createdDateFilter}
              onChange={(val) => setCreatedDateFilter(val)}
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

        {error && (
          <div className="error-message" style={{ padding: "16px", color: "var(--accent-red)" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading-state gyms-message">Loading...</div>
        ) : leads.length === 0 ? (
          <EmptyState
            icon="fa-folder-open"
            message={
              selectedStatus
                ? `No leads found with status "${selectedStatus}".`
                : "Add your first lead to get started."
            }
            buttonText={selectedStatus ? "" : "Add Lead"}
            onButtonClick={() => setIsCreateModalOpen(true)}
            searchQuery={debouncedSearch}
            moduleKey="leads"
            hasActiveFilters={Boolean(selectedStatus || selectedSourceCategory || selectedMonth || createdDateFilter)}
          />
        ) : (
          <Table className="table-leads" cardClassName="ui-table-embedded">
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
                <TableHeaderCell sortable sortDirection={getSortDir("full_name")} onSort={() => handleSort("full_name")}>
                  Name
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("email")} onSort={() => handleSort("email")}>
                  Contact
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("gym_name")} onSort={() => handleSort("gym_name")}>
                  Gym / Branch
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("status")} onSort={() => handleSort("status")}>
                  Status
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("follow_up_date")} onSort={() => handleSort("follow_up_date")}>
                  Follow-up
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("source")} onSort={() => handleSort("source")}>
                  Source
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("created_at")} onSort={() => handleSort("created_at")}>
                  Created At
                </TableHeaderCell>
                <TableHeaderCell>Created By</TableHeaderCell>
                <TableHeaderCell className="col-actions">Actions</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {leads.map((lead, index) => {
                const followUp = getFollowUpInfo(lead.follow_up_date, lead.status);
                return (
                  <TableRow key={lead.id}>
                    <TableCell>
                      <input
                        type="checkbox"
                        className="cb"
                        aria-label={`Select ${lead.full_name}`}
                        checked={isSelected(lead.id)}
                        onChange={() => toggleRow(lead.id)}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="member-cell">
                        <div className="av av-blue">
                          {lead.full_name ? lead.full_name.charAt(0).toUpperCase() : "?"}
                        </div>
                        <button
                          type="button"
                          className="m-name"
                          onClick={() => setInteractionsModalLead(lead)}
                          title="Click to view notes & activity timeline"
                        >
                          {lead.full_name}
                        </button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="c-email">{lead.email || "—"}</div>
                        <div className="c-phone">{lead.phone || "—"}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="gym-cell">
                        {lead.gym_name || "-"}{" "}
                        {lead.branch_name ? `· ${lead.branch_name}` : ""}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div>
                        <Badge variant={getStatusBadgeVariant(lead.status)}>
                          {lead.status || "New"}
                        </Badge>
                        {lead.converted_member_id ? (
                          <div style={{ marginTop: "4px" }}>
                            <button
                              type="button"
                              onClick={() => navigate(`/members-details/${lead.converted_member_id}`)}
                              style={{
                                background: "none",
                                border: "none",
                                padding: 0,
                                fontSize: "11px",
                                color: "var(--accent-green, #15803d)",
                                cursor: "pointer",
                                textDecoration: "underline",
                              }}
                            >
                              View Member →
                            </button>
                          </div>
                        ) : String(lead.status || "").toLowerCase() === "converted" && canEditLead ? (
                          <div style={{ marginTop: "4px" }}>
                            <button
                              type="button"
                              onClick={() => setConvertModalLead(lead)}
                              style={{
                                background: "none",
                                border: "none",
                                padding: 0,
                                fontSize: "11px",
                                color: "var(--accent-primary, #9a6f0a)",
                                cursor: "pointer",
                                textDecoration: "underline",
                              }}
                            >
                              + Create Member Profile
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={followUp.className}>
                        <span className="followup-date-text">{followUp.text}</span>
                        {followUp.tag && (
                          <Badge
                            variant={followUp.tag === "overdue" ? "danger" : "warning"}
                          >
                            {followUp.tag === "overdue" ? "Overdue" : "Today"}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="c-email muted">{lead.source || "—"}</div>
                        <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "2px" }}>
                          {getCategoryMeta(classifyLeadSource(lead.source, lead.source_category)).shortLabel}
                          {lead.campaign_name ? ` · ${lead.campaign_name}` : ""}
                        </div>
                      </div>
                    </TableCell>
                    <CreatedAtCell value={lead.created_at} />
                    <TableCell
                      style={{
                        whiteSpace: "nowrap",
                        color: "var(--text-secondary)",
                        fontSize: "13px",
                      }}
                    >
                      {lead.created_by_name || "—"}
                    </TableCell>
                    <TableCell className="col-actions">
                      <ActionMenu
                        isOpen={activeDropdownId === lead.id}
                        onToggle={() =>
                          setActiveDropdownId((prev) => (prev === lead.id ? null : lead.id))
                        }
                        onClose={() => setActiveDropdownId(null)}
                        rowIndex={index}
                        rowCount={leads.length}
                      >
                        {!lead.converted_member_id && canEditLead && (
                          <>
                            <ActionMenuItem
                              icon={UserPlus}
                              onClick={() => {
                                setConvertModalLead(lead);
                                setActiveDropdownId(null);
                              }}
                            >
                              Convert to Member
                            </ActionMenuItem>
                            <ActionMenuDivider />
                          </>
                        )}
                        {lead.converted_member_id && (
                          <>
                            <ActionMenuItem
                              icon={UserCheck}
                              onClick={() => {
                                setActiveDropdownId(null);
                                navigate(`/members-details/${lead.converted_member_id}`);
                              }}
                            >
                              View Member Profile
                            </ActionMenuItem>
                            <ActionMenuDivider />
                          </>
                        )}
                        <ActionMenuItem
                          icon={MessageSquareText}
                          onClick={() => {
                            setInteractionsModalLead(lead);
                            setActiveDropdownId(null);
                          }}
                        >
                          Notes & Timeline
                        </ActionMenuItem>
                        {canCreateLead && (
                          <>
                            <ActionMenuDivider />
                            <ActionMenuItem
                              icon={Copy}
                              onClick={() => {
                                setDuplicateData(lead);
                                setIsCreateModalOpen(true);
                                setActiveDropdownId(null);
                              }}
                            >
                              Duplicate
                            </ActionMenuItem>
                          </>
                        )}
                        {canEditLead && (
                          <>
                            <ActionMenuDivider />
                            <ActionMenuItem
                              icon={Pencil}
                              onClick={() => {
                                setSelectedLead(lead);
                                setIsEditModalOpen(true);
                                setActiveDropdownId(null);
                              }}
                            >
                              Edit
                            </ActionMenuItem>
                          </>
                        )}
                        {canDeleteLead && (
                          <>
                            <ActionMenuDivider />
                            <ActionMenuItem
                              icon={Trash2}
                              danger
                              onClick={() => {
                                setDeleteModal({ isOpen: true, leadId: lead.id });
                                setActiveDropdownId(null);
                              }}
                            >
                              Delete
                            </ActionMenuItem>
                          </>
                        )}
                      </ActionMenu>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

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
      </div>
      </>
      )}

      <ConfirmationPopup
        isOpen={deleteModal.isOpen}
        title="Delete Lead"
        message="Are you sure you want to delete this lead? This action cannot be undone."
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={confirmDelete}
        onClose={() => setDeleteModal({ isOpen: false, leadId: null })}
      />

      <CreateLead
        isOpen={isCreateModalOpen}
        initialData={duplicateData}
        onClose={() => {
          setIsCreateModalOpen(false);
          setDuplicateData(null);
        }}
        onSuccess={() => fetchLeads(currentPage, limit, debouncedSearch, sortConfig)}
      />

      {selectedLead && (
        <EditLead
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedLead(null);
          }}
          lead={selectedLead}
          onSuccess={() => fetchLeads(currentPage, limit, debouncedSearch, sortConfig)}
        />
      )}

      {interactionsModalLead && (
        <LeadInteractionsModal
          isOpen={Boolean(interactionsModalLead)}
          lead={interactionsModalLead}
          onClose={() => setInteractionsModalLead(null)}
        />
      )}

      {convertModalLead && (
        <ConvertLeadModal
          isOpen={Boolean(convertModalLead)}
          lead={convertModalLead}
          onClose={() => setConvertModalLead(null)}
          onSuccess={() => fetchLeads(currentPage, limit, debouncedSearch, sortConfig)}
        />
      )}
    </div>
  );
};

export default Leads;
