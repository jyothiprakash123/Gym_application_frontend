import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { Pencil, Trash2, Ban, MessageSquareText, Copy } from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import "../Members/Members.css"; // Reuse members design
import "./Leads.css";
import CreateLead from "./CreateLead";
import EditLead from "./EditLead";
import LeadInteractionsModal from "./LeadInteractionsModal";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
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
    year: "numeric"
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
  if (diffDays < 0) {
    return { text, className: "followup-cell", tag: "overdue" };
  }
  if (diffDays === 0) {
    return { text, className: "followup-cell", tag: "today" };
  }
  return { text, className: "followup-cell", tag: null };
};

const getStatusBadgeClass = (status) => {
  const s = String(status || "").toLowerCase().replace(/[\s_]+/g, "-");
  switch (s) {
    case "new": return "badge-lead-new";
    case "contacted": return "badge-lead-contacted";
    case "follow-up":
    case "followup": return "badge-lead-followup";
    case "trial": return "badge-lead-trial";
    case "converted": return "badge-lead-converted";
    case "lost": return "badge-lead-lost";
    default: return "badge-lead-default";
  }
};

const Leads = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { selectedGym, selectedBranch } = useContext(AppContext);

  const [leads, setLeads] = useState([]);
  const {
    selectedIds,
    isSelected,
    isAllSelected,
    toggleRow,
    toggleAll,
  } = useRowSelection(leads);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 10;

  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: "created_at", direction: "desc" });

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [duplicateData, setDuplicateData] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);
  const [interactionsModalLead, setInteractionsModalLead] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [deleteModal, setDeleteModal] = useState({ isOpen: false, leadId: null });

  const [activeDropdownId, setActiveDropdownId] = useState(null);

  useEffect(() => {
    fetchLeads(currentPage, limit, debouncedSearch, sortConfig, selectedStatus, createdDateFilter);
  }, [currentPage, limit, debouncedSearch, sortConfig, selectedGym, selectedBranch, selectedStatus, createdDateFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedGym, selectedBranch, selectedStatus, createdDateFilter]);

  const fetchLeads = async (page = 1, pageLimit = 10, searchQuery = "", sort = sortConfig, statusFilter = selectedStatus, dateFilter = createdDateFilter) => {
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

  const handleSearch = (query) => setDebouncedSearch(query);

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const handleDeleteClick = (id) => setDeleteModal({ isOpen: true, leadId: id });

  const confirmDelete = async () => {
    try {
      setIsDeleting(true);
      await api.delete(`/leads/${deleteModal.leadId}`);
      setDeleteModal({ isOpen: false, leadId: null });
      toast.success("Lead deleted successfully");
      fetchLeads(currentPage, limit, debouncedSearch, sortConfig);
    } catch (error) {
      console.error("Failed to delete lead", error);
      toast.error(error.response?.data?.message || "Failed to delete lead");
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleDropdown = (id) => {
    setActiveDropdownId(prev => prev === id ? null : id);
  };

  const handleExport = async () => {
    try {
      let url = `/leads?page=1&limit=1000&search=${encodeURIComponent(debouncedSearch || "")}`;
      if (selectedGym && selectedGym !== "all") url += `&gymId=${selectedGym}`;
      if (selectedBranch && selectedBranch !== "all") url += `&branchId=${selectedBranch}`;
      if (selectedStatus) url += `&status=${encodeURIComponent(selectedStatus)}`;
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
          { header: "Lead Name", key: "name" },
          { header: "Email", key: "email" },
          { header: "Phone", key: "phone" },
          { header: "Status", key: "status" },
          { header: "Source", key: "source" },
          { header: "Interested Plan", key: "interested_plan" },
          { header: "Assigned To", key: "assigned_to_name" },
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

  const userRole = user?.role?.name || "";
  const { hasPermission } = usePermissions();
  const canCreateLead = hasPermission("leads:add");
  const canEditLead = hasPermission("leads:edit");
  const canDeleteLead = hasPermission("leads:delete");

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
            <button className="btn-primary" onClick={() => setIsCreateModalOpen(true)}>
              <i className="fa-solid fa-plus"></i> Add lead
            </button>
          )}
        </div>
      </div>

      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total leads</div>
          <div className="stat-val c-default">{totalItems}</div>
        </div>
      </div>

      <div className="table-card">
        <div className="toolbar" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center", flexWrap: "wrap" }}>
            <div className="search-bar">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                placeholder="Search leads..."
                value={debouncedSearch}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
            <div className="lead-status-filter-wrap">
              <select
                className="lead-status-select"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                aria-label="Filter leads by status"
              >
                <option value="">All Statuses</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Follow-up">Follow-up</option>
                <option value="Trial">Trial</option>
                <option value="Converted">Converted</option>
                <option value="Lost">Lost</option>
              </select>
              <DatePicker
                value={createdDateFilter}
                onChange={(val) => setCreatedDateFilter(val)}
                placeholder="Created date"
                allowRange={true}
                allowClear={true}
                maxDate={new Date()}
              />
            </div>
          </div>
          <button className="tool-btn" onClick={handleExport} title="Download as Excel">
            <i className="fa-solid fa-download"></i> Export
          </button>
        </div>

        {error && <div className="error-message" style={{padding: '16px', color: 'red'}}>{error}</div>}

        {loading ? (
          <div className="loading-state gyms-message">Loading...</div>
        ) : leads.length === 0 ? (
          <EmptyState 
            icon="fa-folder-open" 
            message={selectedStatus ? `No leads found with status "${selectedStatus}".` : "Add your first lead to get started."} 
            buttonText={selectedStatus ? "" : "Add Lead"} 
            onButtonClick={() => setIsCreateModalOpen(true)} 
            searchQuery={debouncedSearch}
            moduleKey="leads"
            hasActiveFilters={Boolean(selectedStatus || createdDateFilter)}
          />
        ) : (
          <div className="table-wrapper">
            <table className="table-leads">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input type="checkbox" className="cb" aria-label="Select all" checked={isAllSelected} onChange={toggleAll} />
                  </th>
                  <th onClick={() => handleSort("full_name")} className="sortable">
                    Name <span className="sort-icon">{sortConfig.key === "full_name" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("email")} className="sortable">
                    Contact <span className="sort-icon">{sortConfig.key === "email" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("gym_name")} className="sortable">
                    Gym / Branch <span className="sort-icon">{sortConfig.key === "gym_name" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("status")} className="sortable">
                    Status <span className="sort-icon">{sortConfig.key === "status" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("follow_up_date")} className="sortable">
                    Follow-up <span className="sort-icon">{sortConfig.key === "follow_up_date" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("source")} className="sortable">
                    Source <span className="sort-icon">{sortConfig.key === "source" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("created_at")} className="sortable">
                    Created At <span className="sort-icon">{sortConfig.key === "created_at" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th>Created By</th>
                  <th className="col-actions" style={{ width: "80px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                  {leads.map((lead, index) => {
                    const followUp = getFollowUpInfo(lead.follow_up_date, lead.status);
                    return (
                      <tr key={lead.id}>
                        <td>
                          <input type="checkbox" className="cb" aria-label={`Select ${lead.full_name}`} checked={isSelected(lead.id)} onChange={() => toggleRow(lead.id)} />
                        </td>
                        <td>
                          <div className="member-cell">
                            <div className="av av-blue">{lead.full_name ? lead.full_name.charAt(0).toUpperCase() : "?"}</div>
                            <div>
                              <button
                                type="button"
                                className="m-name"
                                onClick={() => setInteractionsModalLead(lead)}
                                title="Click to view notes & activity timeline"
                              >
                                {lead.full_name}
                              </button>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div>
                            <div className="c-email">{lead.email || "—"}</div>
                            <div className="c-phone">{lead.phone || "—"}</div>
                          </div>
                        </td>
                        <td>
                          <span className="gym-cell">
                            {lead.gym_name || "-"} {lead.branch_name ? `· ${lead.branch_name}` : ""}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${getStatusBadgeClass(lead.status)}`}>{lead.status || "New"}</span>
                        </td>
                        <td>
                          <div className={followUp.className}>
                            <span className="followup-date-text">{followUp.text}</span>
                            {followUp.tag && (
                              <span className={`followup-tag ${followUp.tag}`}>
                                {followUp.tag === "overdue" ? "Overdue" : "Today"}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                           <div className="c-email muted">{lead.source || "—"}</div>
                        </td>
                        <CreatedAtCell value={lead.created_at} />
                        <td style={{ whiteSpace: "nowrap", color: "var(--text-secondary)", fontSize: "13px" }}>
                          {lead.created_by_name || "—"}
                        </td>
                        <td className="col-actions">
                          <ActionMenu
                            isOpen={activeDropdownId === lead.id}
                            onToggle={() => toggleDropdown(lead.id)}
                            onClose={() => setActiveDropdownId(null)}
                            rowIndex={index}
                            rowCount={leads.length}
                          >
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
                                    handleDeleteClick(lead.id);
                                    setActiveDropdownId(null);
                                  }}
                                >
                                  Delete
                                </ActionMenuItem>
                              </>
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

        {/* Pagination */}
        <div className="table-footer">
          <div className="footer-info">
            Showing {(currentPage - 1) * limit + 1}–{Math.min(currentPage * limit, totalItems)} of {totalItems} leads
            <select className="limit-select" disabled>
              <option>10</option>
            </select>
          </div>
          <div className="pagination">
            <button
              className="pg-btn"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Prev
            </button>
            <button
              className="pg-btn"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
            >
              Next
            </button>
          </div>
        </div>
      </div>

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
    </div>
  );
};

export default Leads;
