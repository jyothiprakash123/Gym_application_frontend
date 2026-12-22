import { useState, useEffect, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import { 
  Megaphone, 
  Search, 
  Plus, 
  Pencil, 
  Trash2, 
  Globe, 
  Building2, 
  AlertTriangle, 
  CheckCircle, 
  PauseCircle, 
  Play, 
  Calendar,
  ChevronLeft,
  ChevronRight,
  Mail,
  Copy
} from "lucide-react";
import CreateMessage from "./CreateMessage";
import EditMessage from "./EditMessage";
import SendMessageModal from "./SendMessageModal";
import EmptyState from "../../components/EmptyState";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
import { buildDateFilterParams } from "../../utils/dateUtils";
import "../Members/Members.css";
import "./Messages.css";

const Messages = () => {
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const { hasPermission } = usePermissions();

  const canAddMessage = hasPermission("messages:add");
  const canEditMessage = hasPermission("messages:edit");
  const canDeleteMessage = hasPermission("messages:delete");

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Pagination & Search
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Filters
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all"); // 'all', 'common', 'branch'
  const [createdDateFilter, setCreatedDateFilter] = useState(null);

  // Modals & Action Menus
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [sendMessage, setSendMessage] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [duplicateData, setDuplicateData] = useState(null);
  const [editMessageId, setEditMessageId] = useState(null);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Delete",
    variant: "danger",
    isLoading: false,
    onConfirm: null,
  });

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  // Reset page when filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, categoryFilter, statusFilter, scopeFilter, createdDateFilter, limit, selectedGym, selectedBranch]);

  // Fetch messages
  useEffect(() => {
    fetchMessages(currentPage, limit, debouncedSearch);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, debouncedSearch, categoryFilter, statusFilter, scopeFilter, createdDateFilter, selectedGym, selectedBranch]);

  const fetchMessages = async (page = 1, pageLimit = 10, searchQuery = "") => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: pageLimit,
        search: searchQuery,
        ...buildDateFilterParams(createdDateFilter),
      };

      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch && selectedBranch !== "all") params.branchId = selectedBranch;
      if (statusFilter !== "all") params.status = statusFilter;
      if (categoryFilter !== "all") params.category = categoryFilter;

      if (scopeFilter === "common") {
        params.branchId = "common";
      }

      const response = await api.get("/messages", { params });
      const { messages: msgsData, pagination } = response.data.data;

      setMessages(msgsData || []);
      if (pagination) {
        setTotalPages(pagination.totalPages || 1);
        setTotalItems(pagination.totalItems ?? pagination.total ?? 0);
        const resolvedPage = pagination.currentPage ?? pagination.page ?? page;
        setCurrentPage(resolvedPage);
      }
    } catch (err) {
      console.error("Failed to fetch messages:", err);
      setError(err.response?.data?.message || "Failed to load messages");
    } finally {
      setLoading(false);
    }
  };

  // Toggle Status
  const handleToggleStatus = async (id) => {
    try {
      await api.patch(`/messages/${id}/status`);
      toast.success("Broadcast status updated");
      fetchMessages(currentPage, limit, debouncedSearch);
    } catch (err) {
      console.error("Failed to toggle status:", err);
      toast.error(err.response?.data?.message || "Failed to toggle status");
    }
  };

  // Delete message
  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Message",
      message: "Are you sure you want to delete this message? This action will remove it from all branch views.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/messages/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Broadcast message deleted");
          fetchMessages(currentPage, limit, debouncedSearch);
        } catch (err) {
          console.error("Failed to delete message:", err);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete message");
        }
      },
    });
  };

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
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endEntry = Math.min(currentPage * limit, totalItems);

  // Compute stats for header summary
  const activeCount = messages.filter(m => m.is_active).length;
  const commonCount = messages.filter(m => !m.branch_id).length;
  const closureCount = messages.filter(m => m.category === "Closure / Holiday" || m.priority === "Urgent").length;

  return (
    <div className="members-page messages-page">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Messages & Notices</h1>
          <div className="page-sub">
            {totalItems} total announcements and branch notices
          </div>
        </div>

        {canAddMessage && (
          <button className="btn-primary" onClick={() => setIsCreateOpen(true)}>
            <Plus size={14} strokeWidth={2.5} style={{ marginRight: 6 }} /> New Message
          </button>
        )}
      </div>

      {/* Metric Cards */}
      <div className="messages-stat-grid">
        <div className="messages-stat-card">
          <div className="stat-card-icon stat-icon-blue">
            <Megaphone size={20} />
          </div>
          <div className="stat-card-info">
            <span className="stat-card-value">{totalItems}</span>
            <span className="stat-card-label">Total Messages</span>
          </div>
        </div>

        <div className="messages-stat-card">
          <div className="stat-card-icon stat-icon-green">
            <CheckCircle size={20} />
          </div>
          <div className="stat-card-info">
            <span className="stat-card-value">{activeCount}</span>
            <span className="stat-card-label">Active on Board</span>
          </div>
        </div>

        <div className="messages-stat-card">
          <div className="stat-card-icon stat-icon-purple">
            <Globe size={20} />
          </div>
          <div className="stat-card-info">
            <span className="stat-card-value">{commonCount}</span>
            <span className="stat-card-label">Gym-Wide (Common)</span>
          </div>
        </div>

        <div className="messages-stat-card">
          <div className="stat-card-icon stat-icon-amber">
            <AlertTriangle size={20} />
          </div>
          <div className="stat-card-info">
            <span className="stat-card-value">{closureCount}</span>
            <span className="stat-card-label">Closures & Urgent</span>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="table-card" style={{ flex: 1, minWidth: 0 }}>
        {/* Toolbar */}
        <div className="toolbar" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center", flexWrap: "wrap" }}>
            {/* Search Input */}
            <div className="search-bar" style={{ minWidth: "260px" }}>
              <Search size={14} style={{ color: "var(--text-muted)", marginLeft: "8px" }} />
              <input
                type="text"
                placeholder="Search messages by title, content, branch..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {/* Category Filter */}
            <select
              className="filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              title="Filter by category"
            >
              <option value="all">All Categories</option>
              <option value="Closure / Holiday">Closure / Holiday</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Urgent Alert">Urgent Alert</option>
              <option value="Announcement">Announcement</option>
              <option value="General">General</option>
            </select>

            {/* Status Filter */}
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              title="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            {/* Scope Filter */}
            <select
              className="filter-select"
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value)}
              title="Filter by branch scope"
            >
              <option value="all">All Branch Scopes</option>
              <option value="common">Gym-Wide (Common)</option>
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

        {/* Content / Table */}
        {loading && messages.length === 0 ? (
          <div className="gyms-message">Loading messages and announcements...</div>
        ) : error ? (
          <div className="gyms-message error">{error}</div>
        ) : messages.length === 0 && !loading ? (
          <EmptyState
            icon="fa-bullhorn"
            message="No messages or announcements found for the selected branch/filters."
            buttonText={canAddMessage ? "Add Message" : ""}
            onButtonClick={() => setIsCreateOpen(true)}
            searchQuery={search}
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table-messages">
                <thead>
                  <tr>
                    <th style={{ width: "40px", paddingLeft: "16px" }}>S.No</th>
                    <th>Title & Content</th>
                    <th>Target Branch</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Effective Dates</th>
                    <th>Status</th>
                    <th>Created At</th>
                    <th>Created By</th>
                    <th style={{ width: "100px", textAlign: "right", paddingRight: "16px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {messages.map((msg, index) => {
                    const isCommon = !msg.branch_id;
                    const catClass = 
                      msg.category === "Closure / Holiday" ? "cat-badge-closure" :
                      msg.category === "Maintenance" ? "cat-badge-maintenance" :
                      msg.category === "Urgent Alert" ? "cat-badge-alert" :
                      msg.category === "Announcement" ? "cat-badge-announcement" : "cat-badge-general";

                    const priorityClass = 
                      msg.priority === "Urgent" ? "priority-urgent" :
                      msg.priority === "High" ? "priority-high" : "priority-normal";

                    const dotClass = 
                      msg.priority === "Urgent" ? "urgent" :
                      msg.priority === "High" ? "high" : "normal";

                    return (
                      <tr key={msg.id}>
                        {/* S.No */}
                        <td style={{ paddingLeft: "16px" }}>
                          <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                            {(currentPage - 1) * limit + index + 1}
                          </span>
                        </td>

                        {/* Title & Content */}
                        <td>
                          <button
                            className="message-cell-title"
                            onClick={() => canEditMessage && setEditMessageId(msg.id)}
                            title={canEditMessage ? "Click to edit message" : ""}
                          >
                            {msg.title}
                          </button>
                          <div className="message-cell-preview" title={msg.content}>
                            {msg.content}
                          </div>
                        </td>

                        {/* Target Branch */}
                        <td>
                          {isCommon ? (
                            <span className="branch-badge branch-badge-common" title="Applies across all branches in gym">
                              <Globe size={12} /> All Branches (Common)
                            </span>
                          ) : (
                            <span className="branch-badge branch-badge-specific" title={msg.branch_name}>
                              <Building2 size={12} /> {msg.branch_name || "Branch"}
                            </span>
                          )}
                        </td>

                        {/* Category */}
                        <td>
                          <span className={`cat-badge ${catClass}`}>
                            {msg.category || "General"}
                          </span>
                        </td>

                        {/* Priority */}
                        <td>
                          <span className={`priority-badge ${priorityClass}`}>
                            <span className={`priority-dot ${dotClass}`}></span>
                            {msg.priority || "Normal"}
                          </span>
                        </td>

                        {/* Effective Dates */}
                        <td>
                          <div style={{ fontSize: "12px", color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "4px" }}>
                            <Calendar size={12} style={{ color: "var(--text-muted)" }} />
                            <span>
                              {msg.start_date ? new Date(msg.start_date).toLocaleDateString() : "Immediate"}
                              {msg.end_date && ` → ${new Date(msg.end_date).toLocaleDateString()}`}
                            </span>
                          </div>
                          {msg.sent_count > 0 && (
                            <div style={{ fontSize: "11px", color: "var(--accent-blue, #2563eb)", marginTop: "3px", display: "flex", alignItems: "center", gap: "4px" }}>
                              <Mail size={11} /> Sent ({msg.sent_count} members)
                            </div>
                          )}
                        </td>

                        {/* Status */}
                        <td>
                          <span className={`status-pill ${msg.is_active ? "active" : "inactive"}`}>
                            {msg.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <CreatedAtCell value={msg.created_at} />
                        <td style={{ whiteSpace: "nowrap", color: "var(--text-secondary)", fontSize: "13px" }}>
                          {msg.created_by_name || "—"}
                        </td>

                        {/* Actions */}
                        <td style={{ textAlign: "right", paddingRight: "16px" }}>
                          <ActionMenu
                            isOpen={activeDropdownId === msg.id}
                            onToggle={() => setActiveDropdownId(activeDropdownId === msg.id ? null : msg.id)}
                            onClose={() => setActiveDropdownId(null)}
                            rowIndex={index}
                            rowCount={messages.length}
                          >
                            {canAddMessage && (
                              <ActionMenuItem
                                icon={Copy}
                                onClick={() => {
                                  setActiveDropdownId(null);
                                  setDuplicateData(msg);
                                  setIsCreateOpen(true);
                                }}
                              >
                                Duplicate
                              </ActionMenuItem>
                            )}

                            {canEditMessage && (
                              <ActionMenuItem
                                icon={Mail}
                                onClick={() => {
                                  setActiveDropdownId(null);
                                  setSendMessage(msg);
                                }}
                              >
                                Send to Members
                              </ActionMenuItem>
                            )}

                            {canEditMessage && (
                              <ActionMenuItem
                                icon={Pencil}
                                onClick={() => {
                                  setActiveDropdownId(null);
                                  setEditMessageId(msg.id);
                                }}
                              >
                                Edit Notice
                              </ActionMenuItem>
                            )}

                            {canEditMessage && (
                              <ActionMenuItem
                                icon={msg.is_active ? PauseCircle : Play}
                                onClick={() => {
                                  setActiveDropdownId(null);
                                  handleToggleStatus(msg.id);
                                }}
                              >
                                {msg.is_active ? "Deactivate" : "Activate"}
                              </ActionMenuItem>
                            )}

                            {canDeleteMessage && <ActionMenuDivider />}

                            {canDeleteMessage && (
                              <ActionMenuItem
                                icon={Trash2}
                                danger
                                onClick={() => {
                                  setActiveDropdownId(null);
                                  handleDelete(msg.id);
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

            {/* Table Footer / Pagination */}
            <div className="table-footer">
              <div className="footer-info">
                Showing {startEntry}–{endEntry} of {totalItems} entries
                <select
                  className="limit-select"
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  title="Items per page"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>

              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="pg-btn"
                    disabled={currentPage === 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                    title="Previous page"
                  >
                    <ChevronLeft size={14} />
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
                    title="Next page"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Create Modal */}
      <CreateMessage
        isOpen={isCreateOpen}
        initialData={duplicateData}
        onClose={() => {
          setIsCreateOpen(false);
          setDuplicateData(null);
        }}
        onSuccess={() => fetchMessages(currentPage, limit, debouncedSearch)}
        defaultBranchId={selectedBranch && selectedBranch !== "all" ? selectedBranch : ""}
      />

      {/* Edit Modal */}
      <EditMessage
        isOpen={Boolean(editMessageId)}
        messageId={editMessageId}
        onClose={() => setEditMessageId(null)}
        onSuccess={() => fetchMessages(currentPage, limit, debouncedSearch)}
      />

      {/* Send Message to Members Modal (SMTP Broadcast) */}
      <SendMessageModal
        isOpen={Boolean(sendMessage)}
        message={sendMessage}
        onClose={() => setSendMessage(null)}
        onSuccess={() => fetchMessages(currentPage, limit, debouncedSearch)}
      />

      {/* Confirmation Popup */}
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

export default Messages;
