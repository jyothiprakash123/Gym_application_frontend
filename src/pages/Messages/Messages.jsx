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
  Calendar as CalendarIcon,
  Mail,
  Copy,
} from "lucide-react";
import CreateMessage from "./CreateMessage";
import EditMessage from "./EditMessage";
import SendMessageModal from "./SendMessageModal";
import EmptyState from "../../components/EmptyState";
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

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [scopeFilter, setScopeFilter] = useState("all");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);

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
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 400);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, categoryFilter, statusFilter, scopeFilter, createdDateFilter, limit, selectedGym, selectedBranch]);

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
      if (scopeFilter === "common") params.branchId = "common";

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

  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Message",
      message:
        "Are you sure you want to delete this message? This action will remove it from all branch views.",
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

  const activeCount = messages.filter((m) => m.is_active).length;
  const commonCount = messages.filter((m) => !m.branch_id).length;
  const closureCount = messages.filter(
    (m) => m.category === "Closure / Holiday" || m.priority === "Urgent"
  ).length;

  return (
    <div className="members-page messages-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Messages & Notices</h1>
          <div className="page-sub">
            {totalItems} total announcements and branch notices
          </div>
        </div>

        {canAddMessage && (
          <Button icon={<Plus size={15} />} onClick={() => setIsCreateOpen(true)}>
            New Message
          </Button>
        )}
      </div>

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

      <div className="table-card" style={{ flex: 1, minWidth: 0 }}>
        <div
          className="toolbar"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}
        >
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ minWidth: 240, flex: "0 1 300px" }}>
              <Input
                type="text"
                size="sm"
                leftIcon={<Search size={14} />}
                placeholder="Search messages by title, content, branch..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div style={{ minWidth: 160 }}>
              <Select
                size="sm"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                options={[
                  { value: "all", label: "All Categories" },
                  { value: "Closure / Holiday", label: "Closure / Holiday" },
                  { value: "Maintenance", label: "Maintenance" },
                  { value: "Urgent Alert", label: "Urgent Alert" },
                  { value: "Announcement", label: "Announcement" },
                  { value: "General", label: "General" },
                ]}
              />
            </div>

            <div style={{ minWidth: 135 }}>
              <Select
                size="sm"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: "all", label: "All Statuses" },
                  { value: "active", label: "Active" },
                  { value: "inactive", label: "Inactive" },
                ]}
              />
            </div>

            <div style={{ minWidth: 160 }}>
              <Select
                size="sm"
                value={scopeFilter}
                onChange={(e) => setScopeFilter(e.target.value)}
                options={[
                  { value: "all", label: "All Branch Scopes" },
                  { value: "common", label: "Gym-Wide (Common)" },
                ]}
              />
            </div>

            <Calendar
              value={createdDateFilter}
              onChange={(val) => setCreatedDateFilter(val)}
              placeholder="Created date"
              allowRange={true}
              allowClear={true}
              maxDate={new Date()}
            />
          </div>
        </div>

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
            <Table className="table-messages" cardClassName="ui-table-embedded">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>S.No</TableHeaderCell>
                  <TableHeaderCell>Title & Content</TableHeaderCell>
                  <TableHeaderCell>Target Branch</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Priority</TableHeaderCell>
                  <TableHeaderCell>Effective Dates</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Created At</TableHeaderCell>
                  <TableHeaderCell>Created By</TableHeaderCell>
                  <TableHeaderCell align="right">Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {messages.map((msg, index) => {
                  const isCommon = !msg.branch_id;
                  const catVariant =
                    msg.category === "Closure / Holiday" || msg.category === "Urgent Alert"
                      ? "danger"
                      : msg.category === "Maintenance"
                        ? "warning"
                        : msg.category === "Announcement"
                          ? "info"
                          : "neutral";

                  const priorityVariant =
                    msg.priority === "Urgent"
                      ? "danger"
                      : msg.priority === "High"
                        ? "warning"
                        : "neutral";

                  return (
                    <TableRow key={msg.id}>
                      <TableCell>
                        <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                          {(currentPage - 1) * limit + index + 1}
                        </span>
                      </TableCell>

                      <TableCell>
                        <button
                          type="button"
                          className="message-cell-title"
                          onClick={() => canEditMessage && setEditMessageId(msg.id)}
                          title={canEditMessage ? "Click to edit message" : ""}
                        >
                          {msg.title}
                        </button>
                        <div className="message-cell-preview" title={msg.content}>
                          {msg.content}
                        </div>
                      </TableCell>

                      <TableCell>
                        <Badge variant={isCommon ? "info" : "neutral"}>
                          {isCommon ? (
                            <>
                              <Globe size={12} /> All Branches (Common)
                            </>
                          ) : (
                            <>
                              <Building2 size={12} /> {msg.branch_name || "Branch"}
                            </>
                          )}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <Badge variant={catVariant}>{msg.category || "General"}</Badge>
                      </TableCell>

                      <TableCell>
                        <Badge variant={priorityVariant}>{msg.priority || "Normal"}</Badge>
                      </TableCell>

                      <TableCell>
                        <div
                          style={{
                            fontSize: "12px",
                            color: "var(--text-primary)",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <CalendarIcon size={12} style={{ color: "var(--text-muted)" }} />
                          <span>
                            {msg.start_date
                              ? new Date(msg.start_date).toLocaleDateString()
                              : "Immediate"}
                            {msg.end_date && ` → ${new Date(msg.end_date).toLocaleDateString()}`}
                          </span>
                        </div>
                        {msg.sent_count > 0 && (
                          <div
                            style={{
                              fontSize: "11px",
                              color: "var(--accent-blue)",
                              marginTop: "3px",
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Mail size={11} /> Sent ({msg.sent_count} members)
                          </div>
                        )}
                      </TableCell>

                      <TableCell>
                        <Badge variant={msg.is_active ? "success" : "danger"}>
                          {msg.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>

                      <CreatedAtCell value={msg.created_at} />
                      <TableCell
                        style={{
                          whiteSpace: "nowrap",
                          color: "var(--text-secondary)",
                          fontSize: "13px",
                        }}
                      >
                        {msg.created_by_name || "—"}
                      </TableCell>

                      <TableCell align="right">
                        <ActionMenu
                          isOpen={activeDropdownId === msg.id}
                          onToggle={() =>
                            setActiveDropdownId(activeDropdownId === msg.id ? null : msg.id)
                          }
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
              limitOptions={[10, 25, 50]}
              onPageChange={(p) => setCurrentPage(p)}
              onLimitChange={(n) => {
                setLimit(n);
                setCurrentPage(1);
              }}
            />
          </>
        )}
      </div>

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

      <EditMessage
        isOpen={Boolean(editMessageId)}
        messageId={editMessageId}
        onClose={() => setEditMessageId(null)}
        onSuccess={() => fetchMessages(currentPage, limit, debouncedSearch)}
      />

      <SendMessageModal
        isOpen={Boolean(sendMessage)}
        message={sendMessage}
        onClose={() => setSendMessage(null)}
        onSuccess={() => fetchMessages(currentPage, limit, debouncedSearch)}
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

export default Messages;
