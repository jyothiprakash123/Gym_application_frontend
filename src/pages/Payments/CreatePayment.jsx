import { useState, useEffect } from "react";
import api from "../../api/axios";
import ReceiptModal from "../../components/ReceiptModal";
import { validateMoneyAmount } from "../../utils/validation";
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

const GST_SLABS = [
  { value: "18", label: "18% GST" },
  { value: "12", label: "12% GST" },
  { value: "5", label: "5% GST" },
  { value: "28", label: "28% GST" },
  { value: "0", label: "0% (Exempt)" },
];

const GST_TYPES = [
  { value: "intra", label: "Intra-State (CGST + SGST)" },
  { value: "inter", label: "Inter-State (IGST)" },
];

const CreatePayment = ({ isOpen, onClose, onSuccess, initialData = null }) => {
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

  useEffect(() => {
    if (!isOpen) return;
    const fetchData = async () => {
      try {
        const [gymsResult, branchesResult, membersResult, plansResult] = await Promise.allSettled([
          api.get("/gyms", { params: { limit: 1000 } }),
          api.get("/branches", { params: { limit: 1000 } }),
          api.get("/members", { params: { limit: 2000 } }),
          api.get("/plans", { params: { limit: 1000 } }),
        ]);
        const gymsList = gymsResult.status === "fulfilled" ? gymsResult.value.data?.data?.gyms || [] : [];
        const branchesList = branchesResult.status === "fulfilled" ? branchesResult.value.data?.data?.branches || [] : [];
        const membersList = membersResult.status === "fulfilled" ? membersResult.value.data?.data?.members || [] : [];
        const plansList = plansResult.status === "fulfilled" ? plansResult.value.data?.data?.plans || [] : [];

        setGyms(gymsList);
        setBranches(branchesList);
        setMembers(membersList);
        setPlans(plansList);
        if (gymsList.length === 1) {
          setFormData((prev) => ({ ...prev, gymId: prev.gymId || gymsList[0].id }));
        } else if (gymsList.length === 0 && branchesList.length > 0) {
          setFormData((prev) => ({
            ...prev,
            gymId: prev.gymId || branchesList[0].gym_id || "",
            branchId: branchesList.length === 1 ? branchesList[0].id : prev.branchId,
          }));
        }
      } catch (err) {
        console.error("Failed to fetch data", err);
      }
    };
    fetchData();
  }, [isOpen]);

  useEffect(() => {
    if (formData.gymId) {
      const filtered = branches.filter((b) => b.gym_id === formData.gymId);
      setFilteredBranches(filtered);
      setFormData((prev) => {
        if (!prev.branchId || !filtered.find((b) => b.id === prev.branchId)) {
          return { ...prev, branchId: filtered.length === 1 ? filtered[0].id : "", memberId: "" };
        }
        return prev;
      });
    } else if (branches.length === 1) {
      setFilteredBranches(branches);
      setFormData((prev) => ({ ...prev, branchId: branches[0].id }));
    } else {
      setFilteredBranches([]);
      setFormData((prev) => ({ ...prev, branchId: "", memberId: "" }));
    }
  }, [formData.gymId, branches]);

  useEffect(() => {
    if (formData.branchId) {
      const filtered = members.filter((m) => m.branch_id === formData.branchId);
      setFilteredMembers(filtered);

      const branchPlans = plans.filter(
        (p) => (!p.branch_id || p.branch_id === formData.branchId) && p.is_active !== false
      );
      setFilteredPlans(branchPlans);

      setFormData((prev) => {
        let next = prev;
        if (prev.memberId && !filtered.find((m) => m.id === prev.memberId)) {
          next = { ...next, memberId: "" };
        }
        if (prev.planId && !branchPlans.find((p) => p.id === prev.planId)) {
          next = { ...next, planId: "", amount: "" };
        }
        return next;
      });
    } else {
      setFilteredMembers([]);
      setFilteredPlans([]);
      setFormData((prev) => ({ ...prev, memberId: "", planId: "" }));
    }
  }, [formData.branchId, members, plans]);

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, initialData]);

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
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    setError("");

    if (!formData.gymId || !formData.branchId || !formData.memberId) {
      setError("Please select a Gym, Branch, and Member");
      return;
    }

    const moneyCheck = validateMoneyAmount(formData.amount, {
      fieldName: "Payment amount",
      allowZero: false,
    });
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
    } catch (err) {
      console.error("Failed to create payment:", err);
      setError(err.response?.data?.message || "Failed to record payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <FormPage
        mode="drawer"
        isOpen={isOpen}
        title="Record Payment"
        subtitle="Add a new member payment"
        onSubmit={handleSubmit}
        onCancel={onClose}
        cancelLabel="Close"
        submitLabel="Record Payment"
        loading={loading}
        error={error}
      >
        <FormSection title="Payment Details">
          {gyms.length > 1 && (
            <Select
              label="Gym"
              name="gymId"
              required
              placeholder="Select a Gym"
              value={formData.gymId}
              options={gyms.map((g) => ({ value: g.id, label: g.name }))}
              onChange={handleChange}
            />
          )}

          {filteredBranches.length > 1 && (
            <Select
              label="Branch"
              name="branchId"
              required
              placeholder="Select a Branch"
              disabled={!formData.gymId}
              value={formData.branchId}
              options={filteredBranches.map((b) => ({ value: b.id, label: b.name }))}
              onChange={handleChange}
            />
          )}

          <Select
            label="Member"
            name="memberId"
            required
            placeholder="Select a Member"
            disabled={!formData.branchId}
            value={formData.memberId}
            options={filteredMembers.map((m) => ({ value: m.id, label: m.full_name }))}
            onChange={handleChange}
          />

          <Select
            label="Membership Plan"
            name="planId"
            placeholder="Select a Membership Plan"
            disabled={!formData.branchId}
            value={formData.planId}
            options={filteredPlans.map((p) => ({
              value: p.id,
              label: `${p.name} — ₹${Number(p.price || 0).toLocaleString("en-IN")} (${p.duration_days} days)`,
            }))}
            onChange={handleChange}
          />

          <FieldRow>
            <Input
              label="Amount (₹)"
              name="amount"
              type="number"
              step="0.01"
              min="0.01"
              max="10000000"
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

          <FieldRow>
            <Select
              label="GST Slab (%)"
              value={String(gstConfig.gstRate)}
              options={GST_SLABS}
              onChange={(e) =>
                setGstConfig((prev) => ({ ...prev, gstRate: Number(e.target.value) }))
              }
            />
            <Select
              label="Supply Type"
              value={gstConfig.gstType}
              options={GST_TYPES}
              onChange={(e) => setGstConfig((prev) => ({ ...prev, gstType: e.target.value }))}
            />
          </FieldRow>

          {Number(formData.amount) > 0 &&
            Number(gstConfig.gstRate) > 0 &&
            (() => {
              const rawAmt = Number(formData.amount) || 0;
              const rate = Number(gstConfig.gstRate) || 0;
              const taxable = gstConfig.taxInclusive
                ? Math.round((rawAmt / (1 + rate / 100)) * 100) / 100
                : Math.round(rawAmt * 100) / 100;
              const totalTax = gstConfig.taxInclusive
                ? Math.round((rawAmt - taxable) * 100) / 100
                : Math.round(((rawAmt * rate) / 100) * 100) / 100;
              const grandTotal = gstConfig.taxInclusive
                ? rawAmt
                : Math.round((taxable + totalTax) * 100) / 100;
              return (
                <div
                  style={{
                    background: "var(--bg-subtle)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "8px",
                    padding: "10px 12px",
                    fontSize: "12.5px",
                    color: "var(--text-primary)",
                    display: "flex",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <span>
                    Taxable: <strong>₹{taxable.toFixed(2)}</strong>
                  </span>
                  {gstConfig.gstType === "inter" ? (
                    <span>
                      IGST ({rate}%): <strong>₹{totalTax.toFixed(2)}</strong>
                    </span>
                  ) : (
                    <span>
                      CGST+SGST ({rate / 2}%+{rate / 2}%):{" "}
                      <strong>₹{totalTax.toFixed(2)}</strong>
                    </span>
                  )}
                  <span>
                    Total: <strong>₹{grandTotal.toFixed(2)}</strong>
                  </span>
                </div>
              );
            })()}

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
      </FormPage>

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
