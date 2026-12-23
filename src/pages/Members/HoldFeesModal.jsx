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
  Badge,
} from "../../components/ui";
import { toLocalDateStr, getTodayDateStr, formatDisplayDate } from "../../utils/dateUtils";
import "./HoldFeesModal.css";

const addDaysToDateStr = (dateStr, days) => {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + Number(days));
  return toLocalDateStr(date);
};

const diffInDays = (startStr, endStr) => {
  if (!startStr || !endStr) return 0;
  const s = new Date(startStr);
  const e = new Date(endStr);
  const diffTime = e.getTime() - s.getTime();
  return Math.max(0, Math.round(diffTime / (1000 * 60 * 60 * 24)));
};

const HoldFeesModal = ({
  isOpen,
  member,
  mode = "hold", // "hold" | "resume"
  onClose,
  onSuccess,
}) => {
  const todayStr = getTodayDateStr();

  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState("");
  const [preset, setPreset] = useState("15");
  const [reason, setReason] = useState("Travel / Vacation");
  const [notes, setNotes] = useState("");
  const [freezeFee, setFreezeFee] = useState(0);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [resumeDate, setResumeDate] = useState(todayStr);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isResumeMode = mode === "resume";

  useEffect(() => {
    if (isOpen) {
      setError("");
      setLoading(false);
      setNotes("");
      setFreezeFee(member?.plan_freeze_fee ? Number(member.plan_freeze_fee) : 0);
      setPaymentMode("Cash");

      if (isResumeMode) {
        setResumeDate(todayStr);
      } else {
        const initialStart = todayStr;
        const initialEnd = addDaysToDateStr(initialStart, 15);
        setStartDate(initialStart);
        setEndDate(initialEnd);
        setPreset("15");
        setReason("Travel / Vacation");
      }
    }
  }, [isOpen, isResumeMode, member, todayStr]);

  const handlePresetSelect = (days) => {
    setPreset(days);
    if (days !== "custom") {
      setEndDate(addDaysToDateStr(startDate, parseInt(days, 10)));
    }
  };

  const handleStartDateChange = (newStart) => {
    setStartDate(newStart);
    if (preset !== "custom") {
      setEndDate(addDaysToDateStr(newStart, parseInt(preset, 10)));
    }
  };

  const handleEndDateChange = (newEnd) => {
    setEndDate(newEnd);
    setPreset("custom");
  };

  const durationDays = diffInDays(startDate, endDate);
  const currentExpiryStr = member?.expiry_date ? toLocalDateStr(member.expiry_date) : "";
  const projectedNewExpiryStr = currentExpiryStr
    ? addDaysToDateStr(currentExpiryStr, durationDays)
    : "";

  const freezeStartStr = member?.freeze_start ? toLocalDateStr(member.freeze_start) : todayStr;
  const actualHeldDays = Math.max(1, diffInDays(freezeStartStr, resumeDate));
  const projectedResumeExpiryStr = currentExpiryStr
    ? addDaysToDateStr(currentExpiryStr, actualHeldDays)
    : "";

  const handleSubmit = async () => {
    if (!member) return;

    try {
      setLoading(true);
      setError("");

      if (isResumeMode) {
        await api.post(`/members/${member.id}/resume-fees`, {
          resumeDate,
        });
      } else {
        if (!startDate || !endDate) {
          setError("Start and end dates are required.");
          setLoading(false);
          return;
        }

        if (new Date(endDate) <= new Date(startDate)) {
          setError(
            "Hold end date must be after hold start date. Frozen days cannot be negative or zero."
          );
          setLoading(false);
          return;
        }

        if (durationDays <= 0) {
          setError(
            "Hold duration must be greater than 0 days. Frozen days cannot be negative or zero."
          );
          setLoading(false);
          return;
        }

        if (member.max_freeze_days > 0 && durationDays > member.max_freeze_days) {
          setError(
            `Hold duration (${durationDays} days) exceeds maximum allowed freeze limit of ${member.max_freeze_days} days for this plan.`
          );
          setLoading(false);
          return;
        }

        const feeNum = Number(freezeFee);
        if (isNaN(feeNum) || feeNum < 0) {
          setError("Freeze fee cannot be negative.");
          setLoading(false);
          return;
        }

        await api.post(`/members/${member.id}/hold-fees`, {
          startDate,
          endDate,
          durationDays,
          reason: notes ? `${reason}: ${notes}` : reason,
          freezeFee: feeNum,
          paymentMode: feeNum > 0 ? paymentMode : undefined,
        });
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error("Hold/Resume action failed:", err);
      setError(err.response?.data?.message || "Failed to update membership status.");
    } finally {
      setLoading(false);
    }
  };

  if (!member) return null;

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title={isResumeMode ? "Resume Membership Fees" : "Hold Membership Fees"}
      subtitle={
        isResumeMode
          ? "Re-activate membership access and finalize extended expiry"
          : "Pause member's plan and extend their expiry date accordingly"
      }
      badge={
        <Badge variant={isResumeMode ? "success" : "warning"}>
          {isResumeMode ? "Resume" : "Freeze"}
        </Badge>
      }
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={
        loading
          ? "Processing..."
          : isResumeMode
            ? "Resume Membership"
            : "Hold Membership Fees"
      }
      cancelLabel="Cancel"
      loading={loading}
      error={error}
    >
      <FormSection>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <div
              style={{
                fontWeight: 600,
                fontSize: 15,
                color: "var(--text-primary)",
              }}
            >
              {member.full_name}
            </div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>
              Current Expiry:{" "}
              <strong>{formatDisplayDate(member.expiry_date) || "—"}</strong>
            </div>
          </div>
          <Badge variant="info">{member.plan_name || "Active Plan"}</Badge>
        </div>
      </FormSection>

      {!isResumeMode ? (
        <>
          <FormSection title="Hold Duration">
            <Field label="Presets">
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {[
                  { key: "7", label: "7 Days" },
                  { key: "15", label: "15 Days" },
                  { key: "30", label: "30 Days" },
                  { key: "custom", label: "Custom" },
                ].map((item) => (
                  <Button
                    key={item.key}
                    size="sm"
                    variant={preset === item.key ? "primary" : "secondary"}
                    onClick={() => handlePresetSelect(item.key)}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </Field>

            <FieldRow cols={2}>
              <Field label="Hold Start Date" required>
                <Calendar
                  value={startDate}
                  onChange={handleStartDateChange}
                  allowRange={false}
                  allowClear={false}
                  asString={true}
                  fullWidth={true}
                  displayFormat="DD-MM-YYYY"
                />
              </Field>
              <Field label="Hold End Date" required>
                <Calendar
                  value={endDate}
                  onChange={handleEndDateChange}
                  allowRange={false}
                  allowClear={false}
                  asString={true}
                  fullWidth={true}
                  align="right"
                  displayFormat="DD-MM-YYYY"
                />
              </Field>
            </FieldRow>

            <div className="hold-impact-box">
              <div className="hold-impact-title">
                <i className="fa-solid fa-clock-rotate-left"></i> Extension Preview
              </div>
              <div className="hold-impact-dates">
                <span>
                  {formatDisplayDate(startDate) || "—"} ➔{" "}
                  {formatDisplayDate(endDate) || "—"}
                </span>
                <Badge variant="warning">{durationDays} Days Pause</Badge>
              </div>
              {projectedNewExpiryStr && (
                <div className="hold-impact-extension">
                  New Extended Expiry Date:{" "}
                  <strong>{formatDisplayDate(projectedNewExpiryStr)}</strong> (+
                  {durationDays} days added)
                </div>
              )}
              {member.max_freeze_days > 0 && (
                <div style={{ fontSize: 12, opacity: 0.85 }}>
                  Plan freeze limit: {member.max_freeze_days} days.
                </div>
              )}
            </div>
          </FormSection>

          <FormSection title="Fee & Reason">
            <FieldRow cols={Number(freezeFee) > 0 ? 2 : 1}>
              <Input
                label="Freeze Fee (₹)"
                type="number"
                min="0"
                step="0.01"
                value={freezeFee}
                onChange={(e) => setFreezeFee(e.target.value)}
                placeholder="0.00"
                hint={
                  member.plan_freeze_fee > 0
                    ? `Standard plan freeze fee: ₹${member.plan_freeze_fee}`
                    : undefined
                }
              />
              {Number(freezeFee) > 0 && (
                <Select
                  label="Payment Mode"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  options={[
                    { value: "Cash", label: "Cash" },
                    { value: "UPI", label: "UPI" },
                    { value: "Card", label: "Card" },
                    { value: "NetBanking", label: "Net Banking" },
                  ]}
                />
              )}
            </FieldRow>

            <Select
              label="Reason for Hold"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              options={[
                { value: "Travel / Vacation", label: "Travel / Vacation" },
                { value: "Medical / Injury", label: "Medical / Injury" },
                { value: "Exams / Studies", label: "Exams / Studies" },
                { value: "Work / Out of Station", label: "Work / Out of Station" },
                { value: "Personal Reasons", label: "Personal Reasons" },
                { value: "Other", label: "Other" },
              ]}
            />

            <TextArea
              label="Additional Notes (Optional)"
              rows={2}
              placeholder="e.g. Member traveling abroad until end of month"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </FormSection>
        </>
      ) : (
        <FormSection title="Resume Details">
          <div
            className="hold-impact-box"
            style={{
              background: "rgba(16, 185, 129, 0.12)",
              borderColor: "rgba(16, 185, 129, 0.35)",
              color: "var(--text-primary)",
            }}
          >
            <div className="hold-impact-title" style={{ color: "#10b981" }}>
              <i className="fa-solid fa-circle-check"></i> Hold History & Resume Impact
            </div>
            <div className="hold-impact-dates">
              <span>
                Paused since:{" "}
                <strong>{formatDisplayDate(freezeStartStr) || "—"}</strong>
              </span>
              <Badge variant="success">{actualHeldDays} Days Frozen</Badge>
            </div>
            <div className="hold-impact-extension">
              Original Expiry:{" "}
              <strong>{formatDisplayDate(currentExpiryStr) || "—"}</strong>
            </div>
            {projectedResumeExpiryStr && (
              <div
                className="hold-impact-extension"
                style={{ marginTop: 4, fontWeight: 600 }}
              >
                New Resumed Expiry:{" "}
                <strong>{formatDisplayDate(projectedResumeExpiryStr)}</strong> (+
                {actualHeldDays} days extended)
              </div>
            )}
          </div>

          <Field
            label="Resume Date"
            hint={`Resuming on this date unblocks attendance and extends membership by ${actualHeldDays} day${actualHeldDays === 1 ? "" : "s"}.`}
          >
            <Calendar
              value={resumeDate}
              onChange={(val) => setResumeDate(val)}
              allowRange={false}
              allowClear={false}
              asString={true}
              fullWidth={true}
              displayFormat="DD-MM-YYYY"
            />
          </Field>
        </FormSection>
      )}
    </FormPage>
  );
};

export default HoldFeesModal;
