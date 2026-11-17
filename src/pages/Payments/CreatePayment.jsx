import { useState, useEffect } from "react";
import api from "../../api/axios";
import ReceiptModal from "../../components/ReceiptModal";
import { validateMoneyAmount } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const CreatePayment = ({ isOpen, onClose, onSuccess }) => {
  useEscapeKey(onClose, isOpen);
  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    memberId: "",
    amount: "",
    paymentMode: "Cash",
    paymentRef: "",
    notes: "",
  });

  const [receiptData, setReceiptData] = useState(null);
  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [filteredBranches, setFilteredBranches] = useState([]);
  const [members, setMembers] = useState([]);
  const [filteredMembers, setFilteredMembers] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch gyms, branches, and members
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          const [gymsRes, branchesRes, membersRes] = await Promise.all([
            api.get("/gyms", { params: { limit: 1000 } }),
            api.get("/branches", { params: { limit: 1000 } }),
            api.get("/members", { params: { limit: 2000 } })
          ]);
          setGyms(gymsRes.data.data.gyms || []);
          setBranches(branchesRes.data.data.branches || []);
          setMembers(membersRes.data.data.members || []);
        } catch (err) {
          console.error("Failed to fetch data", err);
        }
      };
      fetchData();
    }
  }, [isOpen]);

  // Filter branches when gymId changes
  useEffect(() => {
    if (formData.gymId) {
      const filtered = branches.filter(b => b.gym_id === formData.gymId);
      setFilteredBranches(filtered);
      
      if (formData.branchId && !filtered.find(b => b.id === formData.branchId)) {
        setFormData(prev => ({ ...prev, branchId: filtered.length > 0 ? filtered[0].id : "", memberId: "" }));
      }
    } else {
      setFilteredBranches([]);
      setFormData(prev => ({ ...prev, branchId: "", memberId: "" }));
    }
  }, [formData.gymId, branches]);

  // Filter members when branchId changes
  useEffect(() => {
    if (formData.branchId) {
      const filtered = members.filter(m => m.branch_id === formData.branchId);
      setFilteredMembers(filtered);
      
      if (formData.memberId && !filtered.find(m => m.id === formData.memberId)) {
        setFormData(prev => ({ ...prev, memberId: filtered.length > 0 ? filtered[0].id : "" }));
      }
    } else {
      setFilteredMembers([]);
      setFormData(prev => ({ ...prev, memberId: "" }));
    }
  }, [formData.branchId, members]);

  // Reset form when panel opens
  useEffect(() => {
    if (isOpen) {
      setFormData({
        gymId: "",
        branchId: "",
        memberId: "",
        amount: "",
        paymentMode: "Cash",
        paymentRef: "",
        notes: "",
      });
      setReceiptData(null);
      setError("");
    }
  }, [isOpen]);

  if (!isOpen && !receiptData) return null;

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

    if (!formData.gymId || !formData.branchId || !formData.memberId) {
      setError("Please select a Gym, Branch, and Member");
      return;
    }

    const moneyCheck = validateMoneyAmount(formData.amount, { fieldName: "Payment amount", allowZero: false });
    if (!moneyCheck.isValid) {
      setError(moneyCheck.error);
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/payments", {
        memberId: formData.memberId,
        branchId: formData.branchId,
        amount: parseFloat(formData.amount),
        paymentMode: formData.paymentMode,
        paymentRef: formData.paymentRef.trim() || null,
        notes: formData.notes.trim() || null,
      });

      const createdPayment = response.data?.data?.payment;
      const createdInvoice = response.data?.data?.invoice;

      if (createdInvoice || createdPayment) {
        setReceiptData({
          invoice: createdInvoice,
          paymentId: createdPayment?.id,
        });
      } else {
        onSuccess();
        onClose();
      }
    } catch (error) {
      console.error("Failed to create payment:", error);
      setError(
        error.response?.data?.message || "Failed to record payment"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {isOpen && (
        <div className="side-panel-overlay" onClick={onClose}>
          <div 
            className={`side-panel-container ${isOpen ? 'open' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
        <div className="side-panel-header">
          <div>
            <h2>Record Payment</h2>
            <p>Add a new member payment</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="create-payment-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}

            <div className="form-grid">
              <div className="form-group full-width">
                <label>Gym <span>*</span></label>
                <select 
                  name="gymId" 
                  value={formData.gymId} 
                  onChange={handleChange}
                  className="form-select"
                >
                  <option value="">Select a Gym</option>
                  {gyms.map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group full-width">
                <label>Branch <span>*</span></label>
                <select 
                  name="branchId" 
                  value={formData.branchId} 
                  onChange={handleChange}
                  className="form-select"
                  disabled={!formData.gymId}
                >
                  <option value="">Select a Branch</option>
                  {filteredBranches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group full-width">
                <label>Member <span>*</span></label>
                <select 
                  name="memberId" 
                  value={formData.memberId} 
                  onChange={handleChange}
                  className="form-select"
                  disabled={!formData.branchId}
                >
                  <option value="">Select a Member</option>
                  {filteredMembers.map(m => (
                    <option key={m.id} value={m.id}>{m.full_name}</option>
                  ))}
                </select>
              </div>
              
              <div style={{ display: 'flex', gap: '15px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Amount (₹) <span>*</span></label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    max="10000000"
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
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="create-payment-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : "Record Payment"}
          </button>
        </div>
      </div>
    </div>
    )}

    <ReceiptModal
      isOpen={Boolean(receiptData)}
      invoice={receiptData?.invoice}
      paymentId={receiptData?.paymentId}
      onClose={() => {
        setReceiptData(null);
        onSuccess();
        onClose();
      }}
    />
  </>
  );
};

export default CreatePayment;
