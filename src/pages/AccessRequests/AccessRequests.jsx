import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import {
  Inbox,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  Building2,
  User,
  Mail,
  Phone,
  ArrowRight,
  ShieldCheck,
  Trash2,
  Ban,
  RotateCw,
  ExternalLink,
  UserPlus
} from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import EmptyState from "../../components/EmptyState";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ConvertRequestModal from "./ConvertRequestModal";
import DatePicker from "../../components/ui/DatePicker";
import { buildDateFilterParams } from "../../utils/dateUtils";
import "../Members/Members.css";
import "./AccessRequests.css";

const AccessRequests = () => {
  const { user } = useContext(AuthContext);

  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter & Search states
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);

  // Modals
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

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch on change
  useEffect(() => {
    fetchRequests(currentPage, limit, debouncedSearch, statusFilter, createdDateFilter);
  }, [currentPage, limit, debouncedSearch, statusFilter, createdDateFilter]);

  const fetchRequests = async (page = 1, pageLimit = 10, searchQuery = "", status = "all", dateFilter = createdDateFilter) => {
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
      if (data.summary) {
        setSummary(data.summary);
      }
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

  return (
    <div className="members-page access-requests-page">
      {/* Top Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Pricing Plan Access Requests</h1>
          <div className="page-sub">
            Review inbound website inquiries and provision new gym tenant accounts
          </div>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => fetchRequests(currentPage, limit, debouncedSearch, statusFilter)}
            title="Refresh list"
            style={{ display: "flex", alignItems: "center", gap: "6px" }}
          >
            <RotateCw size={15} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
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

      {/* Main Table Card */}
      <div className="table-card">
        {/* Toolbar */}
        <div className="toolbar" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <div className="search-bar">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search by gym name, email, phone, or plan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <DatePicker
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

          {/* Status Tabs */}
          <div className="ar-status-tabs">
            <button
              type="button"
              className={`ar-status-tab ${statusFilter === "all" ? "active" : ""}`}
              onClick={() => {
                setStatusFilter("all");
                setCurrentPage(1);
              }}
            >
              All ({summary.total})
            </button>
            <button
              type="button"
              className={`ar-status-tab ${statusFilter === "pending" ? "active" : ""}`}
              onClick={() => {
                setStatusFilter("pending");
                setCurrentPage(1);
              }}
            >
              Pending ({summary.pending})
            </button>
            <button
              type="button"
              className={`ar-status-tab ${statusFilter === "approved" ? "active" : ""}`}
              onClick={() => {
                setStatusFilter("approved");
                setCurrentPage(1);
              }}
            >
              Approved ({summary.approved})
            </button>
            <button
              type="button"
              className={`ar-status-tab ${statusFilter === "rejected" ? "active" : ""}`}
              onClick={() => {
                setStatusFilter("rejected");
                setCurrentPage(1);
              }}
            >
              Rejected ({summary.rejected})
            </button>
          </div>
        </div>

        {/* Content State */}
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
          <div className="table-wrapper">
            <table className="table-access-requests">
              <thead>
                <tr>
                  <th style={{ width: "50px" }}>S.No</th>
                  <th>Gym Business</th>
                  <th>Contact Person</th>
                  <th>Selected Plan</th>
                  <th>Status</th>
                  <th>Requested Date</th>
                  <th style={{ textAlign: "right", minWidth: "160px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((item, index) => {
                  const isPending = item.status === "pending";
                  const isApproved = item.status === "approved";
                  const isRejected = item.status === "rejected";

                  return (
                    <tr key={item.id}>
                      <td>{(currentPage - 1) * limit + index + 1}</td>

                      {/* Gym Details */}
                      <td>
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
                                  color: "#64748b",
                                  maxWidth: "220px",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                                title={item.notes}
                              >
                                📝 {item.notes}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Contact Details */}
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                          <span style={{ fontWeight: 600, color: "#0f172a" }}>
                            {item.full_name || "Gym Owner"}
                          </span>
                          <span style={{ fontSize: "12px", color: "#475569" }}>{item.email}</span>
                          <span style={{ fontSize: "11px", color: "#64748b" }}>{item.phone}</span>
                        </div>
                      </td>

                      {/* Selected Plan */}
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span className="ar-plan-pill">{item.plan_name}</span>
                            <span className="ar-cycle-pill">
                              {item.billing_cycle || "Yearly"}
                            </span>
                          </div>
                          {item.price && (
                            <span style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>
                              ₹{item.price}/month
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td>
                        {isPending && (
                          <span className="badge" style={{ background: "#fef3c7", color: "#92400e" }}>
                            <Clock size={12} style={{ marginRight: "4px" }} />
                            Pending Review
                          </span>
                        )}
                        {isApproved && (
                          <span className="badge b-active" title="Account created">
                            <CheckCircle2 size={12} style={{ marginRight: "4px" }} />
                            Approved
                          </span>
                        )}
                        {isRejected && (
                          <span className="badge b-inactive">
                            <XCircle size={12} style={{ marginRight: "4px" }} />
                            Rejected
                          </span>
                        )}
                      </td>

                      {/* Created At */}
                      <td>
                        <div style={{ fontSize: "12px", color: "#475569" }}>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </div>
                        <div style={{ fontSize: "11px", color: "#94a3b8" }}>
                          {item.created_at
                            ? new Date(item.created_at).toLocaleTimeString("en-IN", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : ""}
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                          {isPending && (
                            <>
                              <button
                                type="button"
                                className="ar-btn-action-primary"
                                onClick={() => setConvertModalReq(item)}
                                title="Create Gym and User account"
                              >
                                <UserPlus size={14} />
                                <span>Create Account</span>
                              </button>
                              <button
                                type="button"
                                className="ar-btn-action-danger"
                                onClick={() => handleReject(item)}
                                title="Reject this inquiry"
                              >
                                <Ban size={14} />
                              </button>
                            </>
                          )}

                          {isApproved && (
                            <span
                              style={{
                                fontSize: "12px",
                                color: "#166534",
                                fontWeight: 600,
                                background: "#dcfce7",
                                padding: "4px 8px",
                                borderRadius: "6px",
                              }}
                            >
                              Account Active
                            </span>
                          )}

                          <button
                            type="button"
                            className="ar-btn-action-icon"
                            onClick={() => handleDelete(item)}
                            title="Delete record"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "16px 20px",
              borderTop: "1px solid #e2e8f0",
              fontSize: "13px",
              color: "#64748b",
            }}
          >
            <div>
              Showing {(currentPage - 1) * limit + 1} to{" "}
              {Math.min(currentPage * limit, totalItems)} of {totalItems} entries
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                style={{ padding: "6px 12px", fontSize: "12px" }}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-secondary"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                style={{ padding: "6px 12px", fontSize: "12px" }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Provisioning Convert Modal */}
      {convertModalReq && (
        <ConvertRequestModal
          isOpen={!!convertModalReq}
          request={convertModalReq}
          onClose={() => setConvertModalReq(null)}
          onSuccess={() => {
            fetchRequests(currentPage, limit, debouncedSearch, statusFilter);
          }}
        />
      )}

      {/* Confirmation Modal */}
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
