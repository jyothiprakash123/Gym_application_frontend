import { useState, useEffect } from "react";
import api from "../../api/axios";
import { formatDisplayDate } from "../../utils/dateUtils";
import {
  FormPage,
  FormSection,
  FieldRow,
  Input,
  Select,
  TextArea,
} from "../../components/ui";

const PAYMENT_MODES = [
  { value: "Cash", label: "Cash" },
  { value: "Credit Card", label: "Credit Card" },
  { value: "Debit Card", label: "Debit Card" },
  { value: "UPI", label: "UPI" },
  { value: "Bank Transfer", label: "Bank Transfer" },
];

const PAYMENT_STATUSES = [
  { value: "completed", label: "Completed" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
];

const EditPayment = ({ isOpen, onClose, onSuccess, paymentId }) => {
  const [formData, setFormData] = useState({
    amount: "",
    paymentMode: "Cash",
    paymentRef: "",
    status: "completed",
    notes: "",
  });

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [paymentDetails, setPaymentDetails] = useState(null);

  useEffect(() => {
    if (!isOpen || !paymentId) return;
    const fetchPayment = async () => {
      try {
        setFetching(true);
        setError("");
        const res = await api.get(`/payments/${paymentId}`);
        const payment = res.data.data.payment;
        setPaymentDetails(payment);

        setFormData({
          amount: payment.amount ?? "",
          paymentMode: payment.payment_mode || "Cash",
          paymentRef: payment.payment_ref || "",
          status: payment.status || "completed",
          notes: payment.notes || "",
        });
      } catch (err) {
        console.error("Failed to fetch payment details", err);
        setError("Failed to load payment details");
      } finally {
        setFetching(false);
      }
    };

    fetchPayment();
  }, [isOpen, paymentId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    setError("");

    if (formData.amount === "" || formData.amount === undefined || formData.amount === null) {
      setError("Amount is required");
      return;
    }

    const numAmount = parseFloat(formData.amount);
    if (isNaN(numAmount) || numAmount < 0) {
      setError("Payment amount cannot be negative");
      return;
    }

    try {
      setLoading(true);
      await api.put(`/payments/${paymentId}`, {
        amount: numAmount,
        paymentMode: formData.paymentMode,
        paymentRef: formData.paymentRef.trim() || null,
        status: formData.status,
        notes: formData.notes.trim() || null,
      });

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to update payment:", err);
      setError(err.response?.data?.message || "Failed to update payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Edit Payment"
      subtitle="Update member payment details"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save Changes"
      loading={loading || fetching}
      error={error}
    >
      {fetching ? (
        <div style={{ padding: "24px", textAlign: "center", color: "var(--text-secondary)" }}>
          Loading payment details...
        </div>
      ) : (
        <FormSection title="Payment Details">
          {paymentDetails && (
            <div
              style={{
                padding: "12px 14px",
                backgroundColor: "var(--bg-subtle)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "8px",
                color: "var(--text-primary)",
                fontSize: "13px",
                lineHeight: 1.6,
              }}
            >
              <div>
                <strong>Member:</strong> {paymentDetails.member_name}
              </div>
              <div>
                <strong>Branch:</strong> {paymentDetails.branch_name}
              </div>
              <div>
                <strong>Date:</strong>{" "}
                {paymentDetails.payment_date
                  ? formatDisplayDate(paymentDetails.payment_date)
                  : "—"}
              </div>
            </div>
          )}

          <FieldRow>
            <Input
              label="Amount (₹)"
              name="amount"
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="999.00"
              value={formData.amount}
              onChange={handleChange}
            />
            <Select
              label="Payment Mode"
              name="paymentMode"
              value={formData.paymentMode}
              options={PAYMENT_MODES}
              onChange={handleChange}
            />
          </FieldRow>

          <Select
            label="Status"
            name="status"
            value={formData.status}
            options={PAYMENT_STATUSES}
            onChange={handleChange}
          />

          <Input
            label="Reference Number"
            name="paymentRef"
            placeholder="Txn ID, Cheque No..."
            value={formData.paymentRef}
            onChange={handleChange}
          />

          <TextArea
            label="Notes"
            name="notes"
            rows={3}
            placeholder="Payment details..."
            value={formData.notes}
            onChange={handleChange}
          />
        </FormSection>
      )}
    </FormPage>
  );
};

export default EditPayment;
