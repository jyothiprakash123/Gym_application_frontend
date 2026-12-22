import { useState, useEffect } from "react";
import api from "../../api/axios";
import ReceiptModal from "../../components/ReceiptModal";
import { validateMoneyAmount } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const CreatePayment = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  useEscapeKey(onClose, isOpen);
  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    memberId: "",
    planId: "",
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
  const [plans, setPlans] = useState([]);
  const [filteredPlans, setFilteredPlans] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [gstConfig, setGstConfig] = useState({
    gstRate: 18,
    gstType: "intra",
    taxInclusive: true,
  });

  useEffect(() => {
    if (!isOpen || !formData.gymId) return;
    api
      .get("/settings", { params: { gymId: formData.gymId } })
      .then((res) => {
        const rows = res.data?.data?.settings || [];
        const gstRow = rows.find((r) => r.key === "gst_config");
        if (gstRow?.value) {
          const parsed = typeof gstRow.value === "string" ? JSON.parse(gstRow.value) : gstRow.value;
          setGstConfig({
            gstRate: parsed.defaultTaxRate !== undefined ? Number(parsed.defaultTaxRate) : 18,
            gstType: parsed.defaultGstType === "inter" ? "inter" : "intra",
            taxInclusive: parsed.taxInclusive !== undefined ? Boolean(parsed.taxInclusive) : true,
          });
        }
      })
      .catch(() => {});
  }, [isOpen, formData.gymId]);

  // Fetch gyms, branches, and members
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          const [gymsResult, branchesResult, membersResult, plansResult] = await Promise.allSettled([
            api.get("/gyms", { params: { limit: 1000 } }),
            api.get("/branches", { params: { limit: 1000 } }),
            api.get("/members", { params: { limit: 2000 } }),
            api.get("/plans", { params: { limit: 1000 } }),
          ]);
          const gymsList = gymsResult.status === "fulfilled" ? (gymsResult.value.data?.data?.gyms || []) : [];
          const branchesList = branchesResult.status === "fulfilled" ? (branchesResult.value.data?.data?.branches || []) : [];
          const membersList = membersResult.status === "fulfilled" ? (membersResult.value.data?.data?.members || []) : [];
          const plansList = plansResult.status === "fulfilled" ? (plansResult.value.data?.data?.plans || []) : [];

          setGyms(gymsList);
          setBranches(branchesList);
          setMembers(membersList);
          setPlans(plansList);
          if (gymsList.length === 1) {
            setFormData((prev) => ({ ...prev, gymId: gymsList[0].id }));
          } else if (gymsList.length === 0 && branchesList.length > 0) {
            setFormData((prev) => ({
              ...prev,
              gymId: branchesList[0].gym_id || "",
              branchId: branchesList.length === 1 ? branchesList[0].id : prev.branchId,
            }));
          }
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

      setFormData(prev => {
        if (!prev.branchId || !filtered.find(b => b.id === prev.branchId)) {
          return { ...prev, branchId: filtered.length === 1 ? filtered[0].id : "", memberId: "" };
        }
        return prev;
      });
    } else if (branches.length === 1) {
      setFilteredBranches(branches);
      setFormData(prev => ({ ...prev, branchId: branches[0].id }));
    } else {
      setFilteredBranches([]);
      setFormData(prev => ({ ...prev, branchId: "", memberId: "" }));
    }
  }, [formData.gymId, branches]);

  // Filter members and plans when branchId changes
  useEffect(() => {
    if (formData.branchId) {
      const filtered = members.filter(m => m.branch_id === formData.branchId);
      setFilteredMembers(filtered);

      const branchPlans = plans.filter(
        p => (!p.branch_id || p.branch_id === formData.branchId) && p.is_active !== false
      );
      setFilteredPlans(branchPlans);

      setFormData(prev => {
        let next = prev;
        if (prev.memberId && !filtered.find(m => m.id === prev.memberId)) {
          next = { ...next, memberId: filtered.length > 0 ? filtered[0].id : "" };
        }
        if (prev.planId && !branchPlans.find(p => p.id === prev.planId)) {
          next = { ...next, planId: "", amount: "" };
        }
        return next;
      });
    } else {
      setFilteredMembers([]);
      setFilteredPlans([]);
      setFormData(prev => ({ ...prev, memberId: "", planId: "" }));
    }
  }, [formData.branchId, members, plans]);

  // Reset or prefill form when panel opens
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          gymId: initialData.gym_id || "",
          branchId: initialData.branch_id || "",
          memberId: initialData.member_id || "",
          planId: initialData.plan_id || "",
          amount: initialData.amount ? String(initialData.amount) : "",
          paymentMode: initialData.payment_mode || "Cash",
          paymentRef: "",
          notes: initialData.notes || "",
        });
      } else {
        setFormData({
          gymId: "",
          branchId: "",
          memberId: "",
          planId: "",
          amount: "",
          paymentMode: "Cash",
          paymentRef: "",
          notes: "",
        });
      }
      setReceiptData(null);
      setError("");
    }
  }, [isOpen, initialData]);

  if (!isOpen && !receiptData) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "planId") {
      const selectedPlan = filteredPlans.find((p) => p.id === value);
      setFormData((prev) => ({
        ...prev,
        planId: value,
        amount: selectedPlan && selectedPlan.price !== undefined ? String(selectedPlan.price) : "",
      }));
      return;
    }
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

      const selectedMember = filteredMembers.find((m) => m.id === formData.memberId);
      const isRenewal = Boolean(
        formData.planId && selectedMember?.membership_status === "active"
      );

      const response = await api.post("/payments", {
        memberId: formData.memberId,
        branchId: formData.branchId,
        planId: formData.planId || undefined,
        isRenewal,
        amount: parseFloat(formData.amount),
        paymentMode: formData.paymentMode,
        paymentRef: formData.paymentRef.trim() || null,
        notes: formData.notes.trim() || null,
        gstRate: Number(gstConfig.gstRate),
        gstType: gstConfig.gstType,
        taxInclusive: gstConfig.taxInclusive,
      });

      const createdPayment = response.data?.data?.payment;
      const createdInvoice = response.data?.data?.invoice;

      if (createdPayment?.id || createdInvoice) {
        setReceiptData({
          invoice: createdPayment?.id ? null : createdInvoice,
          paymentId: createdPayment?.id || null,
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
              {gyms.length > 1 && (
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
              )}

              {filteredBranches.length > 1 && (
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
              )}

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

              <div className="form-group full-width">
                <label>Membership Plan</label>
                <select
                  name="planId"
                  value={formData.planId}
                  onChange={handleChange}
                  className="form-select"
                  disabled={!formData.branchId}
                >
                  <option value="">Select a Membership Plan</option>
                  {filteredPlans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ₹{Number(p.price || 0).toLocaleString("en-IN")} ({p.duration_days} days)
                    </option>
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

              <div style={{ display: 'flex', gap: '15px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>GST Slab (%)</label>
                  <select
                    value={String(gstConfig.gstRate)}
                    onChange={(e) => setGstConfig((prev) => ({ ...prev, gstRate: Number(e.target.value) }))}
                    className="form-select"
                  >
                    <option value="18">18% GST</option>
                    <option value="12">12% GST</option>
                    <option value="5">5% GST</option>
                    <option value="28">28% GST</option>
                    <option value="0">0% (Exempt)</option>
                  </select>
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Supply Type</label>
                  <select
                    value={gstConfig.gstType}
                    onChange={(e) => setGstConfig((prev) => ({ ...prev, gstType: e.target.value }))}
                    className="form-select"
                  >
                    <option value="intra">Intra-State (CGST + SGST)</option>
                    <option value="inter">Inter-State (IGST)</option>
                  </select>
                </div>
              </div>

              {Number(formData.amount) > 0 && Number(gstConfig.gstRate) > 0 && (() => {
                const rawAmt = Number(formData.amount) || 0;
                const rate = Number(gstConfig.gstRate) || 0;
                const taxable = gstConfig.taxInclusive
                  ? Math.round((rawAmt / (1 + rate / 100)) * 100) / 100
                  : Math.round(rawAmt * 100) / 100;
                const totalTax = gstConfig.taxInclusive
                  ? Math.round((rawAmt - taxable) * 100) / 100
                  : Math.round(((rawAmt * rate) / 100) * 100) / 100;
                const grandTotal = gstConfig.taxInclusive ? rawAmt : Math.round((taxable + totalTax) * 100) / 100;
                return (
                  <div
                    className="form-group full-width"
                    style={{
                      background: "var(--bg-subtle, #f8fafc)",
                      border: "1px solid var(--border-subtle, #e2e8f0)",
                      borderRadius: "8px",
                      padding: "10px 12px",
                      fontSize: "12.5px",
                      display: "flex",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    <span>Taxable: <strong>₹{taxable.toFixed(2)}</strong></span>
                    {gstConfig.gstType === "inter" ? (
                      <span>IGST ({rate}%): <strong>₹{totalTax.toFixed(2)}</strong></span>
                    ) : (
                      <span>CGST+SGST ({rate / 2}%+{rate / 2}%): <strong>₹{totalTax.toFixed(2)}</strong></span>
                    )}
                    <span>Total: <strong>₹{grandTotal.toFixed(2)}</strong></span>
                  </div>
                );
              })()}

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
