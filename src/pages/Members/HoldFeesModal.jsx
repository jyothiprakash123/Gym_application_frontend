import React, { useState, useEffect } from "react";
import api from "../../api/axios";
import DatePicker from "../../components/ui/DatePicker";
import "./HoldFeesModal.css";

const toLocalDateStr = (dateInput) => {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDisplayDate = (dateInput) => {
  if (!dateInput) return "—";
  const d = new Date(
    dateInput.includes && !dateInput.includes("T")
      ? dateInput + "T00:00:00"
      : dateInput
  );
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB"); // DD/MM/YYYY
};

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
  const todayStr = toLocalDateStr(new Date());

  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState("");
  const [preset, setPreset] = useState("15"); // '7', '15', '30', 'custom'
  const [reason, setReason] = useState("Travel / Vacation");
  const [notes, setNotes] = useState("");
  const [resumeDate, setResumeDate] = useState(todayStr);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isResumeMode = mode === "resume";

  useEffect(() => {
    if (isOpen) {
      setError("");
      setLoading(false);
      setNotes("");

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
  }, [isOpen, isResumeMode]);

  // Handle Preset Change
  const handlePresetSelect = (days) => {
    setPreset(days);
    if (days !== "custom") {
      const numDays = parseInt(days, 10);
      setEndDate(addDaysToDateStr(startDate, numDays));
    }
  };

  const handleStartDateChange = (newStart) => {
    setStartDate(newStart);
    if (preset !== "custom") {
      const numDays = parseInt(preset, 10);
      setEndDate(addDaysToDateStr(newStart, numDays));
    }
  };

  const handleEndDateChange = (newEnd) => {
    setEndDate(newEnd);
    setPreset("custom");
  };

  const durationDays = diffInDays(startDate, endDate);

  // Projected New Expiry Calculation
  const currentExpiryStr = member?.expiry_date ? toLocalDateStr(member.expiry_date) : "";
  const projectedNewExpiryStr = currentExpiryStr
    ? addDaysToDateStr(currentExpiryStr, durationDays)
    : "";

  // Resume Mode Calculations
  const freezeStartStr = member?.freeze_start ? toLocalDateStr(member.freeze_start) : todayStr;
  const freezeEndStr = member?.freeze_end ? toLocalDateStr(member.freeze_end) : todayStr;
  const plannedFreezeDays = diffInDays(freezeStartStr, freezeEndStr);
  const actualHeldDays = diffInDays(freezeStartStr, resumeDate);
  const unusedDays = Math.max(0, plannedFreezeDays - actualHeldDays);
  const adjustedResumeExpiryStr = currentExpiryStr && unusedDays > 0
    ? addDaysToDateStr(currentExpiryStr, -unusedDays)
    : currentExpiryStr;

  const handleSubmit = async (e) => {
    e.preventDefault();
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
          setError("End date must be after start date.");
          setLoading(false);
          return;
        }

        await api.post(`/members/${member.id}/hold-fees`, {
          startDate,
          endDate,
          durationDays,
          reason: notes ? `${reason}: ${notes}` : reason,
        });
      }

      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err) {
      console.error("Hold/Resume action failed:", err);
      setError(
        err.response?.data?.message || "Failed to update membership status."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !member) return null;

  return (
    <div className="hold-modal-overlay" onClick={loading ? undefined : onClose}>
      <div
        className="hold-modal-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="hold-modal-header">
          <div className="hold-modal-header-content">
            <div
              className={`hold-modal-icon-badge ${
                isResumeMode ? "resume" : ""
              }`}
            >
              <i
                className={`fa-solid ${
                  isResumeMode ? "fa-play" : "fa-pause"
                }`}
              ></i>
            </div>
            <div>
              <h2 className="hold-modal-title">
                {isResumeMode ? "Resume Membership Fees" : "Hold Membership Fees"}
              </h2>
              <p className="hold-modal-sub">
                {isResumeMode
                  ? "Re-activate membership access and finalize extended expiry"
                  : "Pause member's plan and extend their expiry date accordingly"}
              </p>
            </div>
          </div>
          <button
            className="hold-modal-close"
            onClick={onClose}
            disabled={loading}
            title="Close"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="hold-modal-body">
            {error && <div className="hold-error-message">{error}</div>}

            {/* Member Info Card */}
            <div className="hold-member-card">
              <div>
                <div className="hold-member-name">{member.full_name}</div>
                <div className="hold-member-expiry">
                  Current Expiry:{" "}
                  <strong>{formatDisplayDate(member.expiry_date)}</strong>
                </div>
              </div>
              <div>
                <span className="hold-member-plan-badge">
                  <i className="fa-regular fa-calendar"></i>{" "}
                  {member.plan_name || "Active Plan"}
                </span>
              </div>
            </div>

            {/* HOLD MODE */}
            {!isResumeMode && (
              <>
                {/* Presets */}
                <div>
                  <div className="hold-presets-label">Hold Duration Presets</div>
                  <div className="hold-presets-group">
                    <button
                      type="button"
                      className={`hold-preset-btn ${
                        preset === "7" ? "active" : ""
                      }`}
                      onClick={() => handlePresetSelect("7")}
                    >
                      7 Days
                    </button>
                    <button
                      type="button"
                      className={`hold-preset-btn ${
                        preset === "15" ? "active" : ""
                      }`}
                      onClick={() => handlePresetSelect("15")}
                    >
                      15 Days
                    </button>
                    <button
                      type="button"
                      className={`hold-preset-btn ${
                        preset === "30" ? "active" : ""
                      }`}
                      onClick={() => handlePresetSelect("30")}
                    >
                      30 Days
                    </button>
                    <button
                      type="button"
                      className={`hold-preset-btn ${
                        preset === "custom" ? "active" : ""
                      }`}
                      onClick={() => handlePresetSelect("custom")}
                    >
                      Custom
                    </button>
                  </div>
                </div>

                {/* Date Selection */}
                <div className="hold-dates-grid">
                  <div className="hold-form-group">
                    <label>Hold Start Date</label>
                    <DatePicker
                      value={startDate}
                      onChange={handleStartDateChange}
                    />
                  </div>
                  <div className="hold-form-group">
                    <label>Hold End Date</label>
                    <DatePicker
                      value={endDate}
                      onChange={handleEndDateChange}
                    />
                  </div>
                </div>

                {/* Impact Calculation Preview */}
                <div className="hold-impact-box">
                  <div className="hold-impact-title">
                    <i className="fa-solid fa-clock-rotate-left"></i> Extension
                    Preview
                  </div>
                  <div className="hold-impact-dates">
                    <span>
                      {formatDisplayDate(startDate)} ➔{" "}
                      {formatDisplayDate(endDate)}
                    </span>
                    <span
                      style={{
                        background: "rgba(217, 119, 6, 0.2)",
                        padding: "2px 8px",
                        borderRadius: "12px",
                        fontSize: "11px",
                      }}
                    >
                      {durationDays} Days Pause
                    </span>
                  </div>
                  {projectedNewExpiryStr && (
                    <div className="hold-impact-extension">
                      New Extended Expiry Date:{" "}
                      <strong>
                        {formatDisplayDate(projectedNewExpiryStr)}
                      </strong>{" "}
                      (+{durationDays} days added)
                    </div>
                  )}
                  {member.max_freeze_days > 0 && (
                    <div style={{ fontSize: "11px", opacity: 0.85 }}>
                      <i className="fa-solid fa-circle-info"></i> Plan freeze
                      limit: {member.max_freeze_days} days.
                    </div>
                  )}
                </div>

                {/* Reason & Notes */}
                <div className="hold-form-group">
                  <label>Reason for Hold</label>
                  <select
                    className="hold-select"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  >
                    <option value="Travel / Vacation">Travel / Vacation</option>
                    <option value="Medical / Injury">Medical / Injury</option>
                    <option value="Exams / Studies">Exams / Studies</option>
                    <option value="Work / Out of Station">
                      Work / Out of Station
                    </option>
                    <option value="Personal Reasons">Personal Reasons</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="hold-form-group">
                  <label>Additional Notes (Optional)</label>
                  <textarea
                    className="hold-textarea"
                    rows="2"
                    placeholder="e.g. Member traveling abroad until end of month"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  ></textarea>
                </div>
              </>
            )}

            {/* RESUME MODE */}
            {isResumeMode && (
              <>
                <div className="hold-impact-box" style={{ background: "#ecfdf5", borderColor: "#a7f3d0", color: "#065f46" }}>
                  <div className="hold-impact-title">
                    <i className="fa-solid fa-circle-check"></i> Hold History
                  </div>
                  <div className="hold-impact-dates">
                    <span>
                      Paused since:{" "}
                      <strong>{formatDisplayDate(freezeStartStr)}</strong>
                    </span>
                  </div>
                  <div className="hold-impact-extension">
                    Originally scheduled until:{" "}
                    <strong>{formatDisplayDate(freezeEndStr)}</strong> (
                    {plannedFreezeDays} days planned)
                  </div>
                </div>

                <div className="hold-form-group">
                  <label>Resume Date</label>
                  <DatePicker
                    value={resumeDate}
                    onChange={(val) => setResumeDate(val)}
                  />
                  <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "4px" }}>
                    Resuming on this date records {actualHeldDays} day{actualHeldDays === 1 ? "" : "s"} on hold.
                    {unusedDays > 0 && ` ${unusedDays} unused hold days will be adjusted.`}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer */}
          <div className="hold-modal-footer">
            <button
              type="button"
              className="hold-btn-cancel"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`hold-btn-submit ${isResumeMode ? "resume" : ""}`}
              disabled={loading}
            >
              {loading ? (
                <>
                  <i className="fa-solid fa-spinner fa-spin"></i> Processing...
                </>
              ) : isResumeMode ? (
                <>
                  <i className="fa-solid fa-play"></i> Resume Membership
                </>
              ) : (
                <>
                  <i className="fa-solid fa-pause"></i> Hold Membership Fees
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default HoldFeesModal;
