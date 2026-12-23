import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import {
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Building2,
  Trash2,
  Ban,
  RotateCw,
  UserPlus,
} from "lucide-react";
import EmptyState from "../../components/EmptyState";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ConvertRequestModal from "./ConvertRequestModal";
import {
  Button,
  Badge,
  Input,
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
import "./AccessRequests.css";

const AccessRequests = () => {
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);

  const [convertModalReq, setConvertModalReq] = useState(null);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    variant: "danger",
    isLoading: false,
    onConfirm: null,
  });

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchRequests(currentPage, limit, debouncedSearch, statusFilter, createdDateFilter);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, debouncedSearch, statusFilter, createdDateFilter]);

  const fetchRequests = async (
    page = 1,
    pageLimit = 10,
    searchQuery = "",
    status = "all",
    dateFilter = createdDateFilter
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
      if (status && status !== "all") {
        params.status = status;
      }

      const response = await api.get("/access-requests", { params });
      const data = response.data?.data || {};

      setRequests(data.requests || []);
      if (data.summary) setSummary(data.summary);
      if (data.pagination) {
        setTotalPages(data.pagination.totalPages || 1);
        setTotalItems(data.pagination.totalItems ?? data.pagination.total ?? 0);
        setCurrentPage(data.pagination.currentPage ?? page);
      }
    } catch (err) {
      console.error("Failed to fetch access requests:", err);
      setError(err.response?.data?.message || "Failed to load access requests.");
    } finally {
      setLoading(false);
    }
  };

  const handleReject = (reqItem) => {
    setConfirmModal({
      isOpen: true,
      title: "Reject Access Request",
      message: `Are you sure you want to mark the request from "${reqItem.gym_name}" as rejected?`,
      confirmText: "Reject Request",
      variant: "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.put(`/access-requests/${reqItem.id}/status`, { status: "rejected" });
          toast.success("Request marked as rejected.");
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          fetchRequests(currentPage, limit, debouncedSearch, statusFilter);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to update request.");
        }
      },
    });
  };

  const handleDelete = (reqItem) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Access Request",
      message: `Permanently delete the inquiry from "${reqItem.gym_name}"? This action cannot be undone.`,
      confirmText: "Delete Permanently",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/access-requests/${reqItem.id}`);
          toast.success("Access request deleted.");
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          fetchRequests(currentPage, limit, debouncedSearch, statusFilter);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete request.");
        }
      },
    });
  };

  const statusTabs = [
    { key: "all", label: `All (${summary.total})` },
    { key: "pending", label: `Pending (${summary.pending})` },
    { key: "approved", label: `Approved (${summary.approved})` },
    { key: "rejected", label: `Rejected (${summary.rejected})` },
  ];

  return (
    <div className="members-page access-requests-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Pricing Plan Access Requests</h1>
          <div className="page-sub">
            Review inbound website inquiries and provision new gym tenant accounts
          </div>
        </div>
        <Button
          variant="secondary"
          icon={<RotateCw size={15} />}
          onClick={() => fetchRequests(currentPage, limit, debouncedSearch, statusFilter)}
          title="Refresh list"
        >
          Refresh
        </Button>
      </div>

      <div className="ar-kpi-grid">
        <div
          className={`ar-kpi-card ${statusFilter === "all" ? "active" : ""}`}
          onClick={() => {
            setStatusFilter("all");
            setCurrentPage(1);
          }}
        >
          <div className="ar-kpi-label">Total Inquiries</div>
          <div className="ar-kpi-val">{summary.total}</div>
        </div>

        <div
          className={`ar-kpi-card ar-kpi-pending ${statusFilter === "pending" ? "active" : ""}`}
          onClick={() => {
            setStatusFilter("pending");
            setCurrentPage(1);
          }}
        >
          <div className="ar-kpi-label">Pending Approval</div>
          <div className="ar-kpi-val text-amber">{summary.pending}</div>
        </div>

        <div
          className={`ar-kpi-card ar-kpi-approved ${statusFilter === "approved" ? "active" : ""}`}
          onClick={() => {
            setStatusFilter("approved");
            setCurrentPage(1);
          }}
        >
          <div className="ar-kpi-label">Provisioned Accounts</div>
          <div className="ar-kpi-val text-green">{summary.approved}</div>
        </div>

        <div
          className={`ar-kpi-card ar-kpi-rejected ${statusFilter === "rejected" ? "active" : ""}`}
          onClick={() => {
            setStatusFilter("rejected");
            setCurrentPage(1);
          }}
        >
          <div className="ar-kpi-label">Rejected</div>
          <div className="ar-kpi-val text-gray">{summary.rejected}</div>
        </div>
      </div>

      <div className="table-card">
        <div
          className="toolbar"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}
        >
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", flex: 1 }}>
            <div style={{ minWidth: 240, flex: "0 1 320px" }}>
              <Input
                type="text"
                size="sm"
                leftIcon={<Search size={14} />}
                placeholder="Search by gym name, email, phone, or plan..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <Calendar
              value={createdDateFilter}
              onChange={(val) => {
                setCreatedDateFilter(val);
                setCurrentPage(1);
              }}
              placeholder="Created date"
              allowRange={true}
              allowClear={true}
              maxDate={new Date()}
            />
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {statusTabs.map((tab) => (
              <Button
                key={tab.key}
                size="sm"
                variant={statusFilter === tab.key ? "primary" : "ghost"}
                onClick={() => {
                  setStatusFilter(tab.key);
                  setCurrentPage(1);
                }}
              >
                {tab.label}
              </Button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="gyms-message">Loading access requests...</div>
        ) : error ? (
          <div className="gyms-message error">{error}</div>
        ) : requests.length === 0 ? (
          <EmptyState
            icon="fa-inbox"
            searchQuery={search}
            message="No access requests match your current filters."
          />
        ) : (
          <>
            <Table className="table-access-requests" cardClassName="ui-table-embedded">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>S.No</TableHeaderCell>
                  <TableHeaderCell>Gym Business</TableHeaderCell>
                  <TableHeaderCell>Contact Person</TableHeaderCell>
                  <TableHeaderCell>Selected Plan</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Requested Date</TableHeaderCell>
                  <TableHeaderCell align="right">Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {requests.map((item, index) => {
                  const isPending = item.status === "pending";
                  const isApproved = item.status === "approved";
                  const isRejected = item.status === "rejected";

                  return (
                    <TableRow key={item.id}>
                      <TableCell>{(currentPage - 1) * limit + index + 1}</TableCell>

                      <TableCell>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <div className="ar-table-icon">
                            <Building2 size={18} />
                          </div>
                          <div>
                            <div className="m-name" style={{ fontWeight: 700 }}>
                              {item.gym_name}
                            </div>
                            {item.notes && (
                              <div
                                style={{
                                  fontSize: "11px",
                                  color: "var(--text-muted)",
                                  maxWidth: "220px",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                                title={item.notes}
                              >
                                {item.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                          <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                            {item.full_name || "Gym Owner"}
                          </span>
                          <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                            {item.email}
                          </span>
                          <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                            {item.phone}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <Badge variant="info">{item.plan_name}</Badge>
                            <Badge variant="neutral">{item.billing_cycle || "Yearly"}</Badge>
                          </div>
                          {item.price && (
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight: 700,
                                color: "var(--text-primary)",
                              }}
                            >
                              ₹{item.price}/month
                            </span>
                          )}
                        </div>
                      </TableCell>

                      <TableCell>
                        {isPending && (
                          <Badge variant="warning">
                            <Clock size={12} /> Pending Review
                          </Badge>
                        )}
                        {isApproved && (
                          <Badge variant="success" title="Account created">
                            <CheckCircle2 size={12} /> Approved
                          </Badge>
                        )}
                        {isRejected && (
                          <Badge variant="danger">
                            <XCircle size={12} /> Rejected
                          </Badge>
                        )}
                      </TableCell>

                      <TableCell>
                        <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleTimeString("en-IN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : ""}
                        </div>
                      </TableCell>

                      <TableCell align="right">
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          {isPending && (
                            <>
                              <Button
                                size="sm"
                                variant="primary"
                                icon={<UserPlus size={14} />}
                                onClick={() => setConvertModalReq(item)}
                                title="Create Gym and User account"
                              >
                                Create Account
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                icon={<Ban size={14} style={{ color: "var(--accent-red)" }} />}
                                onClick={() => handleReject(item)}
                                title="Reject this inquiry"
                                aria-label="Reject inquiry"
                              />
                            </>
                          )}

                          {isApproved && <Badge variant="success">Account Active</Badge>}

                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<Trash2 size={14} style={{ color: "var(--accent-red)" }} />}
                            onClick={() => handleDelete(item)}
                            title="Delete record"
                            aria-label="Delete request"
                          />
                        </div>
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

      {convertModalReq && (
        <ConvertRequestModal
          isOpen={Boolean(convertModalReq)}
          request={convertModalReq}
          onClose={() => setConvertModalReq(null)}
          onSuccess={() => {
            fetchRequests(currentPage, limit, debouncedSearch, statusFilter);
          }}
        />
      )}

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

export default AccessRequests;
