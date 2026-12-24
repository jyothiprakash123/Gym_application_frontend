import React, { useState, useEffect } from "react";
import api from "../../api/axios";
import {
  FormPage,
  FormSection,
  Field,
  FieldRow,
  Input,
  Select,
  TextArea,
  Calendar,
  Button,
} from "../../components/ui";
import ReceiptModal from "../../components/ReceiptModal";
import {
  toLocalDateStr,
  getTodayDateStr,
  getNextDayStr,
  formatDisplayDate,
  getExpiryDiffDays,
  calculatePlanEndDate,
} from "../../utils/dateUtils";
import { validateMoneyAmount } from "../../utils/validation";
import "./SelectPaymentModal.css";

const SelectPaymentModal = ({
  isOpen,
  memberId,
  branchId,
  gymId,
  activePlanId,
  activeExpiryDate,
  activeMembershipStatus,
  onClose,
  onSuccess,
}) => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [receiptData, setReceiptData] = useState(null);

  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [paymentMode, setPaymentMode] = useState("cash");
  const [paymentRef, setPaymentRef] = useState("");
  const [amount, setAmount] = useState("");
  const [startDate, setStartDate] = useState(getTodayDateStr());
  const [startDatePreset, setStartDatePreset] = useState("continuous");
  const [notes, setNotes] = useState("");

  const todayStr = getTodayDateStr();
  const continuousStartStr = activeExpiryDate
    ? getNextDayStr(activeExpiryDate)
    : todayStr;
  const diffDays = activeExpiryDate ? getExpiryDiffDays(activeExpiryDate) : 0;
  const isExpired = diffDays > 0;

  useEffect(() => {
    if (!isOpen) return;
    setReceiptData(null);
    setPaymentMode("cash");
    setPaymentRef("");
    setNotes("");
    setError("");

    if (activeExpiryDate) {
      if (diffDays > 0) {
        setStartDate(todayStr);
        setStartDatePreset("today");
      } else {
        setStartDate(getNextDayStr(activeExpiryDate));
        setStartDatePreset("continuous");
      }
    } else {
      setStartDate(todayStr);
      setStartDatePreset("today");
    }

    const fetchPlans = async () => {
      try {
        setLoading(true);
        const params = { limit: 100 };
        if (gymId) params.gymId = gymId;
        const res = await api.get("/plans", { params });
        const plansData = res.data.data?.plans || [];
        setPlans(plansData);

        if (plansData.length === 0) {
          setError("No membership plans found for this gym. Please create a plan in Membership Plans first.");
        }

        if (activePlanId) {
          setSelectedPlanId(activePlanId);
          const activePlan = plansData.find((p) => p.id === activePlanId);
          setAmount(activePlan ? activePlan.price : "");
        } else {
          setSelectedPlanId("");
          setAmount("");
        }
      } catch {
        setError("Failed to fetch membership plans");
      } finally {
        setLoading(false);
      }
    };

    fetchPlans();
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeExpiryDate, activePlanId]);

  const handlePlanChange = (e) => {
    const planId = e.target.value;
    setSelectedPlanId(planId);
    const selectedPlan = plans.find((p) => p.id === planId);
    setAmount(selectedPlan ? selectedPlan.price : "");
  };

  const getProjectedExpiry = () => {
    if (!startDate || !selectedPlanId) return null;
    const plan = plans.find((p) => p.id === selectedPlanId);
    if (!plan || !plan.duration_days) return null;

    const calculatedEndStr = calculatePlanEndDate(
      startDate,
      plan.duration_days,
      plan.name
    );
    if (!calculatedEndStr) return null;

    return {
      displayDate: formatDisplayDate(calculatedEndStr),
      endDateStr: calculatedEndStr,
      days: plan.duration_days,
    };
  };

  const projectedExpiry = getProjectedExpiry();

  const handleSubmit = async () => {
    setError("");

    if (!selectedPlanId || !amount) {
      setError("Please select a plan and specify an amount.");
      return;
    }

    const moneyCheck = validateMoneyAmount(amount, {
      fieldName: "Payment amount",
      allowZero: false,
    });
    if (!moneyCheck.isValid) {
      setError(moneyCheck.error);
      return;
    }

    if (activeExpiryDate && !isExpired) {
      const cleanStartDate = toLocalDateStr(startDate);
      const cleanActiveExpiry = toLocalDateStr(activeExpiryDate);
      if (cleanStartDate <= cleanActiveExpiry) {
        setError(
          `Renewal start date must be after current active membership expiry (${formatDisplayDate(activeExpiryDate)}). Next valid start date is ${formatDisplayDate(continuousStartStr)}.`
        );
        return;
      }
    }

    const isRenewal = Boolean(
      activePlanId || (activeExpiryDate && diffDays <= 0)
    );

    try {
      setLoading(true);
      const response = await api.post("/payments", {
        memberId,
        planId: selectedPlanId,
        branchId,
        gymId,
        amount,
        paymentMode,
        paymentRef,
        startDate,
        notes,
        isRenewal,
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
    } catch (err) {
      setError(err.response?.data?.message || "Failed to process payment");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen && !receiptData) return null;

  return (
    <>
      <FormPage
        mode="drawer"
        isOpen={isOpen}
        title={activePlanId ? "Renew Membership" : "Select Payment"}
        subtitle={
          activePlanId
            ? "Renew existing plan or upgrade"
            : "Assign a Membership Plan"
        }
        onSubmit={handleSubmit}
        onCancel={onClose}
        submitLabel={loading ? "Processing..." : "Submit Payment"}
        cancelLabel="Cancel"
        loading={loading}
        error={error}
      >
        {activeMembershipStatus === "on_hold" && (
          <div className="renewal-alert-banner warning">
            <div className="alert-icon">⏸️</div>
            <div className="alert-text">
              <strong>Membership Currently on Hold</strong>
              <span>
                This member's fees are currently paused. Processing a payment or
                renewal will assign the selected plan and update their
                membership.
              </span>
            </div>
          </div>
        )}

        {activeExpiryDate && (
          <div
            className={`renewal-alert-banner ${isExpired ? "warning" : "info"}`}
          >
            <div className="alert-icon">{isExpired ? "⚠️" : "ℹ️"}</div>
            <div className="alert-text">
              <strong>
                {isExpired ? "Membership Expired" : "Active Membership"}
              </strong>
              <span>
                {isExpired
                  ? `Expired on ${formatDisplayDate(activeExpiryDate)} (${diffDays} ${diffDays === 1 ? "day" : "days"} ago). Choose whether to continue from the previous expiry or start a fresh term from today.`
                  : `Current plan expires on ${formatDisplayDate(activeExpiryDate)}. Renewal will automatically continue from the next day.`}
              </span>
            </div>
          </div>
        )}

        <FormSection title="Plan & Amount">
          <Select
            label="Membership Plan"
            required
            value={selectedPlanId}
            onChange={handlePlanChange}
            placeholder="-- Select a Plan --"
            options={plans.map((plan) => ({
              value: plan.id,
              label: `${plan.name} - ₹${plan.price} (${plan.duration_days} days)`,
            }))}
          />

          <Input
            label="Amount (₹)"
            type="number"
            step="0.01"
            min="0.01"
            max="10000000"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />
        </FormSection>

        <FormSection title="Schedule">
          {activeExpiryDate && (
            <Field label="Choose Renewal Starting Option">
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Button
                  size="sm"
                  variant={
                    startDatePreset === "continuous" ? "primary" : "secondary"
                  }
                  onClick={() => {
                    setStartDate(continuousStartStr);
                    setStartDatePreset("continuous");
                  }}
                >
                  Continue from {formatDisplayDate(continuousStartStr)}
                </Button>
                {isExpired && (
                  <Button
                    size="sm"
                    variant={
                      startDatePreset === "today" ? "primary" : "secondary"
                    }
                    onClick={() => {
                      setStartDate(todayStr);
                      setStartDatePreset("today");
                    }}
                  >
                    Start from Today ({formatDisplayDate(todayStr)})
                  </Button>
                )}
              </div>
            </Field>
          )}

          <Field label="Start Date" required>
            <Calendar
              value={startDate}
              onChange={(val) => {
                setStartDate(val);
                if (val === continuousStartStr)
                  setStartDatePreset("continuous");
                else if (val === todayStr) setStartDatePreset("today");
                else setStartDatePreset("custom");
              }}
              allowRange={false}
              allowClear={false}
              asString={true}
              fullWidth={true}
              displayFormat="DD-MM-YYYY"
              placeholder="dd-mm-yyyy"
            />
          </Field>

          {projectedExpiry && (
            <div className="new-expiry-preview">
              <span className="preview-label">Projected Expiry Date:</span>
              <span className="preview-val">
                <strong>{projectedExpiry.displayDate}</strong> (
                {projectedExpiry.days} days)
              </span>
            </div>
          )}
        </FormSection>

        <FormSection title="Payment Details">
          <FieldRow
            cols={
              paymentMode === "card" ||
              paymentMode === "upi" ||
              paymentMode === "bank_transfer"
                ? 2
                : 1
            }
          >
            <Select
              label="Payment Mode"
              required
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              options={[
                { value: "cash", label: "Cash" },
                { value: "card", label: "Card" },
                { value: "upi", label: "UPI" },
                { value: "bank_transfer", label: "Bank Transfer" },
                { value: "on_hold", label: "Hold Fees / Pay Later" },
              ]}
            />
            {(paymentMode === "card" ||
              paymentMode === "upi" ||
              paymentMode === "bank_transfer") && (
              <Input
                label="Payment Reference / Transaction ID"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="e.g. UPI Ref / Card Last 4"
              />
            )}
          </FieldRow>

          <TextArea
            label="Notes (Optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Optional payment note"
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

export default SelectPaymentModal;
