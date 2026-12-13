import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import { usePermissions, normalizeRoleName } from "../../context/PermissionContext";
import { Ban, Trash2, Printer, Copy } from "lucide-react";
import "../Members/Members.css";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import CreatePayment from "./CreatePayment";
import EditPayment from "./EditPayment";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import ReceiptModal from "../../components/ReceiptModal";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
import { buildDateFilterParams } from "../../utils/dateUtils";
import { formatCurrencyINR } from "../../utils/validation";
import { exportToExcel } from "../../utils/excelExport";

const Payments = () => {
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const { user } = useContext(AuthContext);
  const { hasPermission } = usePermissions();
  const normalizedRole = normalizeRoleName(user?.role?.name || user?.role_name || user?.role || "");
  const isOwnerRole = normalizedRole === "system-admin" || normalizedRole === "super-admin";
  const canCreatePayment = hasPermission("payments:collect");
  const canEditPayment = isOwnerRole;
  const canDeletePayment = hasPermission("payments:delete");
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [duplicateData, setDuplicateData] = useState(null);
  const [editPaymentId, setEditPaymentId] = useState(null);
  const [receiptPaymentId, setReceiptPaymentId] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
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
    fetchPayments(currentPage, limit, debouncedSearch, createdDateFilter);
  }, [currentPage, limit, debouncedSearch, createdDateFilter, selectedGym, selectedBranch]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  const fetchPayments = async (page = 1, pageLimit = 10, searchQuery = "", dateFilter = createdDateFilter) => {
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

      const response = await api.get('/payments', { params });
      setPayments(response.data.data.payments || []);
      setTotalPages(response.data.data.pagination?.totalPages || 1);
      setTotalItems(response.data.data.pagination?.totalItems || 0);
    } catch (err) {
      console.error("Failed to fetch payments:", err);
      setError(err.response?.data?.message || "Failed to load payments");
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const handleExport = async () => {
    try {
      const params = {
        page: 1,
        limit: 1000,
        search: debouncedSearch,
      };
      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch) params.branchId = selectedBranch;

      const response = await api.get("/payments", { params });
      const exportPayments = response.data.data?.payments || payments;

      if (!exportPayments || exportPayments.length === 0) {
        toast.error("No payments found to export");
        return;
      }

      exportToExcel({
        data: exportPayments,
        fileName: "FlexAura_Payments_Export",
        sheetName: "Payments",
        columns: [
          { header: "Invoice #", key: "invoice_number" },
          { header: "Member Name", key: "member_name" },
          { header: "Phone", key: "member_phone" },
          {
            header: "Amount (₹)",
            key: "amount",
            formatter: (val) => Number(val || 0).toFixed(2),
          },
          {
            header: "Payment Method",
            key: "payment_method",
            formatter: (val) => (val || "").toUpperCase(),
          },
          { header: "Status", key: "payment_status" },
          {
            header: "Payment Date",
            key: "payment_date",
            formatter: (val) => (val ? new Date(val).toLocaleDateString() : ""),
          },
          { header: "Gym", key: "gym_name" },
          { header: "Branch", key: "branch_name" },
        ],
      });

      toast.success("Payments exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export payments to Excel");
    }
  };

  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Cancel Payment",
      message: "Are you sure you want to cancel this payment?",
      confirmText: "Cancel Payment",
      variant: "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/payments/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Payment cancelled successfully");
          fetchPayments(currentPage, limit, debouncedSearch);
        } catch (error) {
          console.error("Failed to cancel payment:", error);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(error.response?.data?.message || "Failed to cancel payment");
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Payment",
      message: "Are you sure you want to PERMANENTLY delete this payment? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/payments/${id}/hard`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Payment permanently deleted");
          fetchPayments(currentPage, limit, debouncedSearch);
        } catch (error) {
          console.error("Failed to delete payment:", error);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(error.response?.data?.message || "Failed to delete payment");
        }
      },
    });
  };

  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endEntry = Math.min(currentPage * limit, totalItems);

  // Generate page numbers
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

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Payments</h1>
          <div className="page-sub">
            Record and manage member payments &nbsp;·&nbsp; {totalItems} total entries
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="payments"
            ctaText={canCreatePayment ? "Record Payment" : undefined}
            onCtaClick={canCreatePayment ? () => setIsCreateOpen(true) : undefined}
          />
          {canCreatePayment && (
            <button className="btn-primary" onClick={() => setIsCreateOpen(true)}>
              <i className="fa-solid fa-plus"></i> New
            </button>
          )}
        </div>
      </div>

      <div className="table-card">
        <div className="toolbar">
          <div className="search-bar">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="Search payments..."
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
          <button className="tool-btn" onClick={handleExport} title="Download as Excel">
            <i className="fa-solid fa-download"></i> Export
          </button>
        </div>


        {loading && payments.length === 0 ? (
          <div className="gyms-message">Loading payments...</div>
        ) : error ? (
          <div className="gyms-message error">{error}</div>
        ) : payments.length === 0 && !loading ? (
          <EmptyState 
            icon="fa-folder-open" 
            searchQuery={search}
            moduleKey="payments"
            hasActiveFilters={Boolean(createdDateFilter)}
            buttonText="Record Payment"
            onButtonClick={() => setIsCreateOpen(true)}
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table-payments">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Date</th>
                    <th>Member</th>
                    <th>Gym / Branch</th>
                    <th>Amount</th>
                    <th>Mode</th>
                    <th>Ref #</th>
                    <th>Status</th>
                    <th>Receipt</th>
                    <th>Created At</th>
                    <th>Created By</th>
                    <th className="col-actions" style={{ width: "80px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment, index) => {
                    const isNearBottom = index >= Math.max(1, payments.length - 3);
                    return (
                      <tr key={payment.id}>
                        <td>{(currentPage - 1) * limit + index + 1}</td>
                        <td>
                          <div className="c-email">{new Date(payment.payment_date).toLocaleDateString()}</div>
                        </td>
                        <td>
                          <div className="member-cell">
                            <div className="av av-green">
                              {payment.member_name ? payment.member_name.charAt(0).toUpperCase() : '?'}
                            </div>
                            {canEditPayment ? (
                              <button
                                className="m-name"
                                onClick={() => setEditPaymentId(payment.id)}
                              >
                                {payment.member_name}
                              </button>
                            ) : (
                              <span className="m-name" style={{ cursor: "default", color: "var(--text-primary)" }}>
                                {payment.member_name}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className="gym-cell">
                            {payment.gym_name || "-"} {payment.branch_name ? `· ${payment.branch_name}` : ""}
                          </span>
                        </td>
                        <td>
                          <div style={{fontWeight: 600}}>{formatCurrencyINR(payment.amount)}</div>
                          {Number(payment.total_tax) > 0 && (
                            <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                              {payment.gst_type === "inter"
                                ? `IGST ${Number(payment.gst_rate || 0)}%: ${formatCurrencyINR(payment.igst_amount)}`
                                : `CGST+SGST ${Number(payment.gst_rate || 0)}%: ${formatCurrencyINR(payment.total_tax)}`}
                            </div>
                          )}
                        </td>
                        <td><span className="badge b-plan">{payment.payment_mode || "-"}</span></td>
                        <td>{payment.payment_ref || "-"}</td>
                        <td>
                          <span className={`badge ${payment.status === 'completed' ? "b-active" : "b-expired"}`}>
                            {payment.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn-icon-receipt"
                            onClick={() => setReceiptPaymentId(payment.id)}
                            title="Print Receipt / View Invoice"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              padding: "4px 8px",
                              borderRadius: "6px",
                              background: "rgba(37, 99, 235, 0.08)",
                              border: "1px solid rgba(37, 99, 235, 0.2)",
                              color: "var(--accent-blue, #2563eb)",
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            <Printer size={13} />
                            <span>Receipt</span>
                          </button>
                        </td>
                        <CreatedAtCell value={payment.created_at} />
                        <td style={{ whiteSpace: "nowrap", color: "var(--text-secondary)", fontSize: "13px" }}>
                          {payment.created_by_name || "—"}
                        </td>
                        <td className="col-actions">
                          <ActionMenu
                            isOpen={activeDropdownId === payment.id}
                            onToggle={() =>
                              setActiveDropdownId(
                                activeDropdownId === payment.id ? null : payment.id
                              )
                            }
                            onClose={() => setActiveDropdownId(null)}
                            rowIndex={index}
                            rowCount={payments.length}
                            onEdit={canEditPayment ? () => setEditPaymentId(payment.id) : undefined}
                          >
                            {canCreatePayment && (
                              <ActionMenuItem
                                icon={Copy}
                                onClick={() => {
                                  setDuplicateData(payment);
                                  setIsCreateOpen(true);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Duplicate
                              </ActionMenuItem>
                            )}
                            <ActionMenuItem
                              icon={Printer}
                              onClick={() => {
                                setReceiptPaymentId(payment.id);
                                setActiveDropdownId(null);
                              }}
                            >
                              Print Receipt / Invoice
                            </ActionMenuItem>
                            {canDeletePayment && payment.status === 'completed' && (
                              <ActionMenuItem
                                icon={Ban}
                                onClick={() => {
                                  handleDelete(payment.id);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Cancel
                              </ActionMenuItem>
                            )}
                            {canDeletePayment && (
                              <>
                                <ActionMenuDivider />
                                <ActionMenuItem
                                  icon={Trash2}
                                  danger
                                  onClick={() => {
                                    handleHardDelete(payment.id);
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
            
            <div className="table-footer">
              <div className="footer-info">
                Showing {startEntry}–{endEntry} of {totalItems} entries
                <select className="limit-select" value={limit} onChange={(e) => setLimit(Number(e.target.value))}>
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              {totalPages > 1 && (
                <div className="pagination">
                  <button className="pg-btn" disabled={currentPage === 1} onClick={() => handlePageChange(currentPage - 1)}>
                    <i className="fa-solid fa-chevron-left" style={{fontSize: "10px"}}></i>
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

                  <button className="pg-btn" disabled={currentPage === totalPages} onClick={() => handlePageChange(currentPage + 1)}>
                    <i className="fa-solid fa-chevron-right" style={{fontSize: "10px"}}></i>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <CreatePayment
        isOpen={isCreateOpen}
        initialData={duplicateData}
        onClose={() => {
          setIsCreateOpen(false);
          setDuplicateData(null);
        }}
        onSuccess={() => fetchPayments(currentPage, limit, debouncedSearch)}
      />

      <EditPayment
        isOpen={!!editPaymentId}
        paymentId={editPaymentId}
        onClose={() => setEditPaymentId(null)}
        onSuccess={() => fetchPayments(currentPage, limit, debouncedSearch)}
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

      <ReceiptModal
        isOpen={Boolean(receiptPaymentId)}
        paymentId={receiptPaymentId}
        onClose={() => setReceiptPaymentId(null)}
      />
    </div>
  );
};

export default Payments;
