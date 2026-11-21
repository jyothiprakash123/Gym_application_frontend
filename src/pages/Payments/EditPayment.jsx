import { useState, useEffect } from "react";
import api from "../../api/axios";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const EditPayment = ({ isOpen, onClose, onSuccess, paymentId }) => {
  useEscapeKey(onClose, isOpen);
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

  // Fetch payment details when panel opens
  useEffect(() => {
    if (isOpen && paymentId) {
      const fetchPayment = async () => {
        try {
          setFetching(true);
          setError("");
          const res = await api.get(`/payments/${paymentId}`);
          const payment = res.data.data.payment;
          setPaymentDetails(payment);
          
          setFormData({
            amount: payment.amount || "",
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
    }
  }, [isOpen, paymentId]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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
        amount: parseFloat(formData.amount),
        paymentMode: formData.paymentMode,
        paymentRef: formData.paymentRef.trim() || null,
        status: formData.status,
        notes: formData.notes.trim() || null,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to update payment:", error);
      setError(
        error.response?.data?.message || "Failed to update payment"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div 
        className={`side-panel-container ${isOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>Edit Payment</h2>
            <p>Update member payment details</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {fetching ? (
            <div style={{ padding: '20px' }}>Loading payment details...</div>
          ) : (
            <form id="edit-payment-form" onSubmit={handleSubmit}>
              {error && <div className="form-error">{error}</div>}

              {paymentDetails && (
                <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f3f4f6', borderRadius: '8px' }}>
                  <p style={{ margin: '0 0 5px 0' }}><strong>Member:</strong> {paymentDetails.member_name}</p>
                  <p style={{ margin: '0 0 5px 0' }}><strong>Branch:</strong> {paymentDetails.branch_name}</p>
                  <p style={{ margin: '0' }}><strong>Date:</strong> {new Date(paymentDetails.payment_date).toLocaleDateString()}</p>
                </div>
              )}

              <div className="form-grid">
                
                <div style={{ display: 'flex', gap: '15px' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Amount (₹) <span>*</span></label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      name="amount"
                      value={formData.amount}
                      onChange={handleChange}
                      placeholder="999.00"
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Payment Mode</label>
                    <select 
                      name="paymentMode" 
                      value={formData.paymentMode} 
                      onChange={handleChange}
                      className="form-select"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Debit Card">Debit Card</option>
                      <option value="UPI">UPI</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                    </select>
                  </div>
                </div>

                <div className="form-group full-width">
                  <label>Status</label>
                  <select 
                    name="status" 
                    value={formData.status} 
                    onChange={handleChange}
                    className="form-select"
                  >
                    <option value="completed">Completed</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Reference Number</label>
                  <input
                    type="text"
                    name="paymentRef"
                    value={formData.paymentRef}
                    onChange={handleChange}
                    placeholder="Txn ID, Cheque No..."
                  />
                </div>

                <div className="form-group full-width">
                  <label>Notes</label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    placeholder="Payment details..."
                    style={{ width: '100%', padding: '11px 13px', border: '1px solid #d1d5db', borderRadius: '7px', boxSizing: 'border-box', minHeight: '80px', fontFamily: 'inherit' }}
                  />
                </div>
              </div>
            </form>
          )}
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading || fetching}>
            Close
          </button>
          <button type="submit" form="edit-payment-form" className="submit-button" disabled={loading || fetching}>
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditPayment;
