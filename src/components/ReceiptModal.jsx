import React, { useState, useEffect } from "react";
import api from "../api/axios";
import { Printer, X, Receipt, CheckCircle, Calendar, CreditCard, Building2, User, Phone, Mail, FileText } from "lucide-react";
import "./ReceiptModal.css";

const ReceiptModal = ({
  isOpen,
  onClose,
  invoice: initialInvoice = null,
  paymentId = null,
  invoiceId = null,
}) => {
  const [invoice, setInvoice] = useState(initialInvoice);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [printFormat, setPrintFormat] = useState("standard"); // "standard" (A4) or "thermal" (80mm)

  useEffect(() => {
    if (!isOpen) {
      setInvoice(null);
      setError("");
      return;
    }

    if (initialInvoice) {
      setInvoice(initialInvoice);
      return;
    }

    if (paymentId) {
      fetchInvoiceByPayment(paymentId);
    } else if (invoiceId) {
      fetchInvoiceById(invoiceId);
    }
  }, [isOpen, initialInvoice, paymentId, invoiceId]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const fetchInvoiceByPayment = async (pId) => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get(`/invoices/payment/${pId}`);
      if (res.data?.success && res.data?.data?.invoice) {
        setInvoice(res.data.data.invoice);
      } else {
        setError("Receipt details could not be found for this payment.");
      }
    } catch (err) {
      console.error("Failed to fetch receipt by payment ID:", err);
      setError(err.response?.data?.message || "Failed to load receipt details");
    } finally {
      setLoading(false);
    }
  };

  const fetchInvoiceById = async (invId) => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get(`/invoices/${invId}`);
      if (res.data?.success && res.data?.data?.invoice) {
        setInvoice(res.data.data.invoice);
      } else {
        setError("Invoice details could not be found.");
      }
    } catch (err) {
      console.error("Failed to fetch invoice:", err);
      setError(err.response?.data?.message || "Failed to load invoice details");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatCurrency = (val) => {
    const num = parseFloat(val);
    if (isNaN(num)) return "₹0.00";
    return `₹${num.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (!isOpen) return null;

  return (
    <div className="receipt-modal-overlay" onClick={onClose}>
      <div
        className="receipt-modal-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-modal-title"
      >
        {/* Modal Controls / Header Bar (Hidden in Print) */}
        <div className="receipt-modal-header no-print">
          <div className="receipt-modal-title-wrap">
            <Receipt className="receipt-title-icon" size={20} />
            <span id="receipt-modal-title" className="receipt-modal-title">
              Payment Receipt / Tax Invoice
            </span>
            {invoice?.invoice_number && (
              <span className="receipt-modal-num-badge">{invoice.invoice_number}</span>
            )}
          </div>
          
          <div className="receipt-modal-actions">
            {/* Format toggle: Standard vs 80mm Thermal */}
            <div className="receipt-format-toggle">
              <button
                type="button"
                className={`format-toggle-btn ${printFormat === "standard" ? "active" : ""}`}
                onClick={() => setPrintFormat("standard")}
                title="Standard A4 Invoice view"
              >
                A4 Standard
              </button>
              <button
                type="button"
                className={`format-toggle-btn ${printFormat === "thermal" ? "active" : ""}`}
                onClick={() => setPrintFormat("thermal")}
                title="80mm Thermal POS Receipt view"
              >
                80mm Thermal
              </button>
            </div>

            <button
              type="button"
              className="receipt-btn receipt-btn-primary"
              onClick={handlePrint}
              disabled={loading || !invoice}
            >
              <Printer size={16} />
              <span>Print Receipt</span>
            </button>

            <button
              type="button"
              className="receipt-btn receipt-btn-close"
              onClick={onClose}
              aria-label="Close receipt"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="receipt-modal-body">
          {loading ? (
            <div className="receipt-loading-state">
              <div className="receipt-spinner"></div>
              <p>Loading invoice receipt...</p>
            </div>
          ) : error ? (
            <div className="receipt-error-state">
              <p className="error-msg">{error}</p>
              <button
                type="button"
                className="receipt-btn receipt-btn-primary"
                onClick={() => {
                  if (paymentId) fetchInvoiceByPayment(paymentId);
                  else if (invoiceId) fetchInvoiceById(invoiceId);
                }}
              >
                Retry
              </button>
            </div>
          ) : invoice ? (
            /* Printable Document Wrapper */
            <div
              className={`receipt-document ${
                printFormat === "thermal" ? "receipt-thermal" : "receipt-standard"
              }`}
              id="printable-receipt-card"
            >
              {/* Gym & Branch Branding Header */}
              <div className="receipt-header-section">
                <div className="receipt-brand">
                  {invoice.gym_logo ? (
                    <img
                      src={invoice.gym_logo}
                      alt={invoice.gym_name || "Gym Logo"}
                      className="receipt-gym-logo"
                    />
                  ) : null}
                  <div className="receipt-brand-text">
                    <h1 className="receipt-gym-name">
                      {invoice.gym_name || "FITNESS CENTER"}
                    </h1>
                    {invoice.branch_name && (
                      <div className="receipt-branch-name">
                        <Building2 size={13} className="inline-icon" />
                        <span>{invoice.branch_name} Branch</span>
                      </div>
                    )}
                    <div className="receipt-contact-info">
                      {invoice.branch_address && <span>{invoice.branch_address}</span>}
                      {(invoice.gym_city || invoice.gym_state) && (
                        <span>
                          {[invoice.gym_city, invoice.gym_state].filter(Boolean).join(", ")}
                        </span>
                      )}
                      {(invoice.branch_phone || invoice.gym_phone) && (
                        <span>
                          Phone: {invoice.branch_phone || invoice.gym_phone}
                        </span>
                      )}
                      {invoice.gym_email && <span>Email: {invoice.gym_email}</span>}
                      {invoice.gstin && <span>GSTIN: {invoice.gstin}</span>}
                    </div>
                  </div>
                </div>

                <div className="receipt-invoice-meta">
                  <div className={`receipt-badge-status ${invoice.status?.toLowerCase() === "cancelled" ? "cancelled" : ""}`}>
                    <CheckCircle size={14} className="inline-icon" />
                    <span>{invoice.status ? invoice.status.toUpperCase() : "COMPLETED"}</span>
                  </div>
                  <div className="meta-row">
                    <span className="meta-label">Invoice No:</span>
                    <strong className="meta-val">{invoice.invoice_number || "—"}</strong>
                  </div>
                  <div className="meta-row">
                    <span className="meta-label">Date:</span>
                    <span className="meta-val">
                      {formatDate(invoice.issued_date || invoice.issued_at || invoice.payment_date)}
                    </span>
                  </div>
                  {invoice.payment_ref && (
                    <div className="meta-row">
                      <span className="meta-label">Ref #:</span>
                      <span className="meta-val">{invoice.payment_ref}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="receipt-divider"></div>

              {/* Bill To / Member Details Section */}
              <div className="receipt-member-section">
                <div className="section-label">Billed To</div>
                <div className="member-info-grid">
                  <div className="member-name-row">
                    <User size={15} className="inline-icon" />
                    <strong>{invoice.member_name || "Valued Member"}</strong>
                  </div>
                  {invoice.member_phone && (
                    <div className="member-detail-row">
                      <Phone size={13} className="inline-icon" />
                      <span>{invoice.member_phone}</span>
                    </div>
                  )}
                  {invoice.member_email && (
                    <div className="member-detail-row">
                      <Mail size={13} className="inline-icon" />
                      <span>{invoice.member_email}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Membership & Items Table */}
              <div className="receipt-items-section">
                <table className="receipt-table">
                  <thead>
                    <tr>
                      <th className="th-desc">Description</th>
                      <th className="th-validity">Validity Period</th>
                      <th className="th-mode">Mode</th>
                      <th className="th-amount">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="td-desc">
                        <div className="item-title">
                          <FileText size={14} className="inline-icon" />
                          <span>{invoice.plan_name || "Gym Membership Subscription"}</span>
                        </div>
                        {invoice.payment_notes && (
                          <div className="item-subtext">{invoice.payment_notes}</div>
                        )}
                      </td>
                      <td className="td-validity">
                        {invoice.membership_start_date && invoice.membership_end_date ? (
                          <div className="validity-badge">
                            <Calendar size={12} className="inline-icon" />
                            <span>
                              {formatDate(invoice.membership_start_date)} – {formatDate(invoice.membership_end_date)}
                            </span>
                          </div>
                        ) : (
                          <span className="muted-text">—</span>
                        )}
                      </td>
                      <td className="td-mode">
                        <span className="payment-mode-pill">
                          <CreditCard size={12} className="inline-icon" />
                          <span>{invoice.payment_mode || "CASH"}</span>
                        </span>
                      </td>
                      <td className="td-amount">
                        <strong>{formatCurrency(invoice.amount)}</strong>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Totals & Breakdown */}
              <div className="receipt-totals-section">
                <div className="receipt-payment-info">
                  <div className="pay-summary-item">
                    <span className="summary-label">Payment Method:</span>
                    <span className="summary-val">{invoice.payment_mode || "Cash"}</span>
                  </div>
                  {invoice.payment_ref && (
                    <div className="pay-summary-item">
                      <span className="summary-label">Transaction Ref:</span>
                      <span className="summary-val">{invoice.payment_ref}</span>
                    </div>
                  )}
                  <div className="pay-summary-item">
                    <span className="summary-label">Payment Date:</span>
                    <span className="summary-val">
                      {formatDate(invoice.payment_date || invoice.issued_date || invoice.issued_at)}
                    </span>
                  </div>
                </div>

                <div className="receipt-totals-box">
                  <div className="total-row subtotal">
                    <span>{Number(invoice.total_tax) > 0 ? "Taxable Amount:" : "Subtotal:"}</span>
                    <span>{formatCurrency(invoice.taxable_amount ?? invoice.subtotal ?? invoice.amount)}</span>
                  </div>
                  {Number(invoice.total_tax) > 0 && invoice.gst_type === "inter" && (
                    <div className="total-row subtotal">
                      <span>IGST ({Number(invoice.gst_rate || 0)}%):</span>
                      <span>{formatCurrency(invoice.igst_amount)}</span>
                    </div>
                  )}
                  {Number(invoice.total_tax) > 0 && invoice.gst_type !== "inter" && (
                    <>
                      <div className="total-row subtotal">
                        <span>CGST ({Number(invoice.gst_rate || 0) / 2}%):</span>
                        <span>{formatCurrency(invoice.cgst_amount)}</span>
                      </div>
                      <div className="total-row subtotal">
                        <span>SGST ({Number(invoice.gst_rate || 0) / 2}%):</span>
                        <span>{formatCurrency(invoice.sgst_amount)}</span>
                      </div>
                    </>
                  )}
                  <div className="total-row grand-total">
                    <span>Amount Paid:</span>
                    <span className="grand-val">{formatCurrency(invoice.total ?? invoice.amount)}</span>
                  </div>
                </div>
              </div>

              {/* Footer / Thank You Note */}
              <div className="receipt-footer-section">
                <div className="receipt-divider"></div>
                <div className="thank-you-line">
                  ✨ Thank you for your payment and commitment to your fitness! ✨
                </div>
                <div className="footer-subtext">
                  This is a computer-generated receipt/tax invoice. For inquiries or support, please reach out to our front desk team.
                </div>
              </div>
            </div>
          ) : (
            <div className="receipt-error-state">
              <p>No receipt data available.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReceiptModal;
