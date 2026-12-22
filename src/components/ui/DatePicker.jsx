/* oxlint-disable react/only-export-components */
import React, { useState, useEffect, useRef } from "react";
import "./DatePicker.css";

// Helper: Format a Date object to "YYYY-MM-DD"
export const formatDateKey = (date) => {
  if (!date) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// Helper: Parse "YYYY-MM-DD" to Date object at local midnight
export const parseDateKey = (str) => {
  if (!str) return null;
  if (typeof str !== "string") {
    if (str instanceof Date && !isNaN(str.getTime())) return str;
    return null;
  }
  const cleanStr = str.includes("T") ? str.split("T")[0] : str.trim();
  const parts = cleanStr.split("-");
  if (parts.length !== 3) return null;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return isNaN(d.getTime()) ? null : d;
};

// Helper: Format date for inputs (MM / DD / YYYY)
const formatInputDisplay = (date) => {
  if (!date) return "";
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const y = date.getFullYear();
  return `${m} / ${d} / ${y}`;
};

// Helper: Format date for trigger button (e.g. "Jan 8, 2027")
const formatTriggerDate = (date) => {
  if (!date) return "";
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
};

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const SHORT_MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const WEEK_DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export default function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  allowRange = true,
  allowClear = null,
  dots = [], // array of "YYYY-MM-DD" strings or function
  align = "left",
  className = "",
  disabled = false,
  maxDate = null,
  minDate = null,
  fullWidth = false,
  asString = false,
  displayFormat = null,
  showPresets = true,
  showInputs = true,
  showQuickRanges = false,
  closeOnSelect: _closeOnSelect = false,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const shouldAllowClear = allowClear !== null ? allowClear : allowRange;

  // Helper to test if a date is disabled
  const isDateDisabled = (dateObj) => {
    if (!dateObj) return false;
    const time = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate()).getTime();
    if (maxDate) {
      const maxD = typeof maxDate === "string" ? parseDateKey(maxDate) : maxDate;
      if (maxD) {
        const maxTime = new Date(maxD.getFullYear(), maxD.getMonth(), maxD.getDate()).getTime();
        if (time > maxTime) return true;
      }
    }
    if (minDate) {
      const minD = typeof minDate === "string" ? parseDateKey(minDate) : minDate;
      if (minD) {
        const minTime = new Date(minD.getFullYear(), minD.getMonth(), minD.getDate()).getTime();
        if (time < minTime) return true;
      }
    }
    return false;
  };

  // Helper: custom trigger formatting
  const formatCustomDate = (date) => {
    if (!date) return "";
    if (displayFormat === "DD-MM-YYYY") {
      const d = String(date.getDate()).padStart(2, "0");
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const y = date.getFullYear();
      return `${d}-${m}-${y}`;
    }
    if (displayFormat === "DD/MM/YYYY") {
      const d = String(date.getDate()).padStart(2, "0");
      const m = String(date.getMonth() + 1).padStart(2, "0");
      const y = date.getFullYear();
      return `${d}/${m}/${y}`;
    }
    if (displayFormat === "YYYY-MM-DD") {
      return formatDateKey(date);
    }
    return formatTriggerDate(date);
  };

  // Parse incoming value into startDate and endDate
  const getInitialDates = () => {
    if (!value) return { start: null, end: null };
    if (typeof value === "string") {
      const d = parseDateKey(value);
      return { start: d, end: d };
    }
    if (typeof value === "object") {
      const s = parseDateKey(value.startDate);
      const e = parseDateKey(value.endDate || value.startDate);
      return { start: s, end: e };
    }
    return { start: null, end: null };
  };

  const { start: propStart, end: propEnd } = getInitialDates();

  const [startDate, setStartDate] = useState(propStart);
  const [endDate, setEndDate] = useState(propEnd);
  const [hoverDate, setHoverDate] = useState(null);
  const isPickingRangeRef = useRef(false);

  // Month & Year being viewed in calendar
  const initialViewDate = propStart || new Date();
  const [viewYear, setViewYear] = useState(initialViewDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialViewDate.getMonth());
  const [pickerMode, setPickerMode] = useState(showQuickRanges ? "quick" : "days"); // "quick" | "days" | "months"

  // Sync internal state with external value changes
  useEffect(() => {
    if (!value) {
      isPickingRangeRef.current = false;
      setStartDate(null);
      setEndDate(null);
      return;
    }
    if (isPickingRangeRef.current) {
      // Preserve in-progress range selection (startDate set, awaiting second click for endDate)
      return;
    }
    const { start, end } = getInitialDates();
    setStartDate(start);
    setEndDate(end);
    if (start) {
      setViewYear(start.getFullYear());
      setViewMonth(start.getMonth());
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Close popup on outside click
  useEffect(() => {
    const closeAndFinalize = () => {
      if (isPickingRangeRef.current && startDate) {
        setEndDate(startDate);
        isPickingRangeRef.current = false;
        const key = formatDateKey(startDate);
        const payload = {
          startDate: key,
          endDate: key,
          isSingle: true,
          formatted: formatCustomDate(startDate),
        };
        if (onChange) onChange(asString ? key : payload);
      }
      setIsOpen(false);
      setHoverDate(null);
      setPickerMode(showQuickRanges ? "quick" : "days");
    };

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        closeAndFinalize();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        closeAndFinalize();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, startDate]);

  // Navigate months (or years in month-wise mode)
  const handlePrevMonth = (e) => {
    e.stopPropagation();
    if (pickerMode === "months") {
      setViewYear((y) => y - 1);
      return;
    }
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (e) => {
    e.stopPropagation();
    if (pickerMode === "months") {
      setViewYear((y) => y + 1);
      return;
    }
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Build calendar matrix (Monday to Sunday)
  const getCalendarDays = () => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const lastDayOfMonth = new Date(viewYear, viewMonth + 1, 0);

    // Day of week: 0=Sun, 1=Mon ... 6=Sat -> Convert to 0=Mon, ..., 6=Sun
    let startDayOfWeek = firstDayOfMonth.getDay() - 1;
    if (startDayOfWeek === -1) startDayOfWeek = 6;

    const days = [];
    const todayKey = formatDateKey(new Date());

    // Previous month trailing days
    const prevMonthLastDay = new Date(viewYear, viewMonth, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthLastDay - i;
      const dateObj = new Date(viewYear, viewMonth - 1, d);
      const key = formatDateKey(dateObj);
      days.push({
        date: dateObj,
        dayNumber: d,
        isCurrentMonth: false,
        key,
        isToday: key === todayKey,
        isDisabled: isDateDisabled(dateObj),
      });
    }

    // Current month days
    for (let d = 1; d <= lastDayOfMonth.getDate(); d++) {
      const dateObj = new Date(viewYear, viewMonth, d);
      const key = formatDateKey(dateObj);
      days.push({
        date: dateObj,
        dayNumber: d,
        isCurrentMonth: true,
        key,
        isToday: key === todayKey,
        isDisabled: isDateDisabled(dateObj),
      });
    }

    // Next month leading days to complete full 7-day rows
    const remaining = (7 - (days.length % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const dateObj = new Date(viewYear, viewMonth + 1, d);
      const key = formatDateKey(dateObj);
      days.push({
        date: dateObj,
        dayNumber: d,
        isCurrentMonth: false,
        key,
        isToday: key === todayKey,
        isDisabled: isDateDisabled(dateObj),
      });
    }

    return days;
  };

  // Handle Day Click
  const handleDateClick = (dateObj) => {
    if (isDateDisabled(dateObj)) return;

    if (!allowRange) {
      // Single date mode
      setStartDate(dateObj);
      setEndDate(dateObj);
      const key = formatDateKey(dateObj);
      const payload = {
        startDate: key,
        endDate: key,
        isSingle: true,
        formatted: formatCustomDate(dateObj)
      };
      if (onChange) onChange(asString ? key : payload);
      setIsOpen(false);
      return;
    }

    // Range mode:
    // 1st click sets startDate and keeps calendar open; defer onChange until 2nd click (or close)
    if (!isPickingRangeRef.current) {
      isPickingRangeRef.current = true;
      setStartDate(dateObj);
      setEndDate(null);
      setHoverDate(null);
    } else if (startDate) {
      isPickingRangeRef.current = false;
      let finalStart = startDate;
      let finalEnd = dateObj;

      if (dateObj.getTime() < startDate.getTime()) {
        finalStart = dateObj;
        finalEnd = startDate;
      }

      setStartDate(finalStart);
      setEndDate(finalEnd);
      setHoverDate(null);

      const startKey = formatDateKey(finalStart);
      const endKey = formatDateKey(finalEnd);
      const isSingle = startKey === endKey;

      const payload = {
        startDate: startKey,
        endDate: endKey,
        isSingle,
        formatted: isSingle
          ? formatCustomDate(finalStart)
          : `${formatCustomDate(finalStart)} – ${formatCustomDate(finalEnd)}`
      };

      if (onChange) onChange(asString && isSingle ? startKey : payload);
      setIsOpen(false);
    }
  };

  // Preset shortcuts
  const handlePreset = (type) => {
    const today = new Date();
    let s = new Date(today);
    let e = new Date(today);

    if (type === "today") {
      // Today
    } else if (type === "yesterday") {
      s.setDate(today.getDate() - 1);
      e.setDate(today.getDate() - 1);
    } else if (type === "prev_day") {
      s.setDate(today.getDate() - 2);
      e.setDate(today.getDate() - 2);
    } else if (type === "last_7_days") {
      s.setDate(today.getDate() - 6);
    } else if (type === "last_30_days") {
      s.setDate(today.getDate() - 29);
    } else if (type === "this_week") {
      const dayOfWeek = (today.getDay() + 6) % 7; // Mon = 0 ... Sun = 6
      s.setDate(today.getDate() - dayOfWeek);
    } else if (type === "this_month") {
      s = new Date(today.getFullYear(), today.getMonth(), 1);
      e = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    } else if (type === "this_quarter") {
      const qStartMonth = Math.floor(today.getMonth() / 3) * 3;
      s = new Date(today.getFullYear(), qStartMonth, 1);
    } else if (type === "this_year") {
      s = new Date(today.getFullYear(), 0, 1);
    } else if (type === "last_week") {
      const dayOfWeek = (today.getDay() + 6) % 7;
      s.setDate(today.getDate() - dayOfWeek - 7);
      e.setDate(today.getDate() - dayOfWeek - 1);
    } else if (type === "last_month") {
      s = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      e = new Date(today.getFullYear(), today.getMonth(), 0);
    } else if (type === "last_quarter") {
      const curQ = Math.floor(today.getMonth() / 3);
      const prevQStartMonth = (curQ - 1) * 3;
      s = new Date(today.getFullYear(), prevQStartMonth, 1);
      e = new Date(today.getFullYear(), prevQStartMonth + 3, 0);
    } else if (type === "last_year") {
      s = new Date(today.getFullYear() - 1, 0, 1);
      e = new Date(today.getFullYear() - 1, 11, 31);
    }

    if (maxDate) {
      const maxD = typeof maxDate === "string" ? parseDateKey(maxDate) : new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate());
      if (maxD && e.getTime() > maxD.getTime()) e = maxD;
    }

    if (isDateDisabled(s) || isDateDisabled(e)) return;

    isPickingRangeRef.current = false;
    setStartDate(s);
    setEndDate(e);
    setViewYear(s.getFullYear());
    setViewMonth(s.getMonth());
    setPickerMode(showQuickRanges ? "quick" : "days");

    const startKey = formatDateKey(s);
    const endKey = formatDateKey(e);
    const isSingle = startKey === endKey;

    const payload = {
      startDate: startKey,
      endDate: endKey,
      isSingle,
      formatted: isSingle
        ? formatCustomDate(s)
        : `${formatCustomDate(s)} – ${formatCustomDate(e)}`
    };

    if (onChange) onChange(asString && isSingle ? startKey : payload);
    setIsOpen(false);
  };

  // Month-wise selection: select an entire month (clamped to minDate/maxDate)
  const isMonthDisabled = (year, monthIdx) => {
    const monthStart = new Date(year, monthIdx, 1);
    const monthEnd = new Date(year, monthIdx + 1, 0);
    if (minDate) {
      const minD = typeof minDate === "string" ? parseDateKey(minDate) : new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate());
      if (minD && monthEnd.getTime() < minD.getTime()) return true;
    }
    if (maxDate) {
      const maxD = typeof maxDate === "string" ? parseDateKey(maxDate) : new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate());
      if (maxD && monthStart.getTime() > maxD.getTime()) return true;
    }
    return false;
  };

  const handleMonthSelect = (monthIdx) => {
    if (isMonthDisabled(viewYear, monthIdx)) return;

    let s = new Date(viewYear, monthIdx, 1);
    let e = new Date(viewYear, monthIdx + 1, 0);

    if (minDate) {
      const minD = typeof minDate === "string" ? parseDateKey(minDate) : new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate());
      if (minD && s.getTime() < minD.getTime()) s = minD;
    }
    if (maxDate) {
      const maxD = typeof maxDate === "string" ? parseDateKey(maxDate) : new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate());
      if (maxD && e.getTime() > maxD.getTime()) e = maxD;
    }

    isPickingRangeRef.current = false;
    setStartDate(s);
    setEndDate(e);
    setHoverDate(null);
    setViewMonth(monthIdx);
    setPickerMode("days");

    const startKey = formatDateKey(s);
    const endKey = formatDateKey(e);
    const isSingle = startKey === endKey;

    const payload = {
      startDate: startKey,
      endDate: endKey,
      isSingle,
      formatted: isSingle
        ? formatCustomDate(s)
        : `${formatCustomDate(s)} – ${formatCustomDate(e)}`
    };

    if (onChange) onChange(asString && isSingle ? startKey : payload);
    setIsOpen(false);
  };

  // Clear selection
  const handleClear = (e) => {
    e.stopPropagation();
    setStartDate(null);
    setEndDate(null);
    setHoverDate(null);
    if (onChange) onChange(asString ? "" : null);
  };

  // Check if a date has dot indicator
  const checkHasDot = (key, dateObj) => {
    const todayKey = formatDateKey(new Date());
    if (key === todayKey) return true;
    if (typeof dots === "function") return dots(key, dateObj);
    if (Array.isArray(dots)) return dots.includes(key);
    return false;
  };

  // Trigger label text
  const getTriggerText = () => {
    if (!startDate && !endDate) return placeholder;
    if (startDate && (!endDate || formatDateKey(startDate) === formatDateKey(endDate))) {
      return formatCustomDate(startDate);
    }
    if (startDate && endDate) {
      return `${formatCustomDate(startDate)} – ${formatCustomDate(endDate)}`;
    }
    return placeholder;
  };

  const hasSelectedDate = Boolean(startDate || endDate);

  // Range helper calculations
  const effectiveEnd = endDate || (startDate && hoverDate && hoverDate.getTime() >= startDate.getTime() ? hoverDate : null);
  const effectiveStart = startDate && hoverDate && hoverDate.getTime() < startDate.getTime() && !endDate ? hoverDate : startDate;
  const rangeHigh = effectiveEnd && effectiveStart && effectiveEnd.getTime() > effectiveStart.getTime() ? effectiveEnd : null;

  // Year select options
  const currentYear = new Date().getFullYear();
  const minYearCalculated = minDate ? (typeof minDate === "string" ? parseDateKey(minDate)?.getFullYear() : minDate.getFullYear()) || 1920 : 1920;
  const maxYearCalculated = maxDate ? (typeof maxDate === "string" ? parseDateKey(maxDate)?.getFullYear() : maxDate.getFullYear()) || (currentYear + 10) : (currentYear + 10);
  const startYr = Math.min(minYearCalculated, viewYear);
  const endYr = Math.max(maxYearCalculated, viewYear, currentYear);

  const yearOptions = [];
  for (let y = endYr; y >= startYr; y--) {
    yearOptions.push(y);
  }

  const getPresetDates = (type) => {
    const today = new Date();
    let s = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let e = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (type === "today") {
      // today
    } else if (type === "yesterday") {
      s.setDate(today.getDate() - 1);
      e.setDate(today.getDate() - 1);
    } else if (type === "last_7_days") {
      s.setDate(today.getDate() - 6);
    } else if (type === "last_30_days") {
      s.setDate(today.getDate() - 29);
    } else if (type === "this_week") {
      const dayOfWeek = (today.getDay() + 6) % 7;
      s.setDate(today.getDate() - dayOfWeek);
    } else if (type === "this_month") {
      s = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (type === "this_quarter") {
      s = new Date(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3, 1);
    } else if (type === "this_year") {
      s = new Date(today.getFullYear(), 0, 1);
    } else if (type === "last_week") {
      const dayOfWeek = (today.getDay() + 6) % 7;
      s.setDate(today.getDate() - dayOfWeek - 7);
      e.setDate(today.getDate() - dayOfWeek - 1);
    } else if (type === "last_month") {
      s = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      e = new Date(today.getFullYear(), today.getMonth(), 0);
    } else if (type === "last_quarter") {
      const curQ = Math.floor(today.getMonth() / 3);
      s = new Date(today.getFullYear(), (curQ - 1) * 3, 1);
      e = new Date(today.getFullYear(), curQ * 3, 0);
    } else if (type === "last_year") {
      s = new Date(today.getFullYear() - 1, 0, 1);
      e = new Date(today.getFullYear() - 1, 11, 31);
    }
    return { sKey: formatDateKey(s), eKey: formatDateKey(e) };
  };

  const isPresetActive = (type) => {
    if (!startDate || !endDate) return false;
    const { sKey, eKey } = getPresetDates(type);
    return formatDateKey(startDate) === sKey && formatDateKey(endDate) === eKey;
  };

  return (
    <div
      className={`p-datepicker-wrapper ${fullWidth ? "p-datepicker-full-width" : ""} ${className}`}
      ref={containerRef}
    >
      {/* Trigger Button */}
      <button
        type="button"
        className={`p-datepicker-trigger ${isOpen ? "active" : ""} ${hasSelectedDate ? "has-value" : ""}`}
        onClick={() => {
          if (disabled) return;
          if (!isOpen && showQuickRanges) setPickerMode("quick");
          setIsOpen(!isOpen);
        }}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <div className="p-datepicker-trigger-left">
          <svg
            className="p-datepicker-cal-icon compact-icon"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
            <line x1="16" x2="16" y1="2" y2="6" />
            <line x1="8" x2="8" y1="2" y2="6" />
            <line x1="3" x2="21" y1="10" y2="10" />
          </svg>
          <span className="p-datepicker-trigger-text">{getTriggerText()}</span>
        </div>

        <div className="p-datepicker-trigger-right">
          {shouldAllowClear && hasSelectedDate && (
            <span
              className="p-datepicker-clear-btn"
              title="Clear date"
              onClick={handleClear}
            >
              ✕
            </span>
          )}
          <svg
            className="p-datepicker-cal-icon full-width-icon"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
            <line x1="16" x2="16" y1="2" y2="6" />
            <line x1="8" x2="8" y1="2" y2="6" />
            <line x1="3" x2="21" y1="10" y2="10" />
          </svg>
        </div>
      </button>

      {/* Floating Popover Calendar */}
      {isOpen && (
        <div className={`p-datepicker-popover align-${align} ${pickerMode === "quick" ? "is-quick-hub" : ""}`}>
          {pickerMode === "quick" ? (
            <div className="p-datepicker-quick-hub">
              <div className="p-quick-hub-header">
                <span className="p-quick-hub-title">Filter Period</span>
                {hasSelectedDate && (
                  <span className="p-quick-hub-badge">{getTriggerText()}</span>
                )}
              </div>

              <div className="p-quick-hub-section">
                <div className="p-quick-hub-section-label">Recent</div>
                <div className="p-quick-hub-grid">
                  {[
                    { id: "today", label: "Today" },
                    { id: "yesterday", label: "Yesterday" },
                    { id: "last_7_days", label: "Last 7 Days" },
                    { id: "last_30_days", label: "Last 30 Days" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`p-quick-chip ${isPresetActive(item.id) ? "active" : ""}`}
                      onClick={() => handlePreset(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-quick-hub-section">
                <div className="p-quick-hub-section-label">Current Period</div>
                <div className="p-quick-hub-grid">
                  {[
                    { id: "this_week", label: "This Week" },
                    { id: "this_month", label: "This Month" },
                    { id: "this_quarter", label: "This Quarter" },
                    { id: "this_year", label: "This Year" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`p-quick-chip ${isPresetActive(item.id) ? "active" : ""}`}
                      onClick={() => handlePreset(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-quick-hub-section">
                <div className="p-quick-hub-section-label">Previous Period</div>
                <div className="p-quick-hub-grid">
                  {[
                    { id: "last_week", label: "Last Week" },
                    { id: "last_month", label: "Last Month" },
                    { id: "last_quarter", label: "Last Quarter" },
                    { id: "last_year", label: "Last Year" },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`p-quick-chip ${isPresetActive(item.id) ? "active" : ""}`}
                      onClick={() => handlePreset(item.id)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-quick-hub-actions">
                <button
                  type="button"
                  className="p-quick-action-btn secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPickerMode("months");
                  }}
                >
                  By Month
                </button>
                <button
                  type="button"
                  className="p-quick-action-btn primary"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPickerMode("days");
                  }}
                >
                  <span>Custom Range</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
            </div>
          ) : (
            <>
              {showQuickRanges && (
                <div className="p-datepicker-back-bar">
                  <button
                    type="button"
                    className="p-datepicker-back-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPickerMode("quick");
                    }}
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                    <span>Quick Ranges</span>
                  </button>
                  <span className="p-datepicker-mode-tag">
                    {pickerMode === "months" ? "Select Month" : "Custom Range"}
                  </span>
                </div>
              )}

              {/* Header with Navigation and Quick Selectors */}
          <div className="p-datepicker-header">
            <button
              type="button"
              className="p-datepicker-nav-btn"
              onClick={handlePrevMonth}
              title="Previous month"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <div className="p-datepicker-title">
              {pickerMode === "days" && (
                <select
                  className="p-datepicker-header-select p-datepicker-month-select"
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  onClick={(e) => e.stopPropagation()}
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
              )}

              <select
                className="p-datepicker-header-select p-datepicker-year-select"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                onClick={(e) => e.stopPropagation()}
              >
                {yearOptions.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="p-datepicker-nav-btn"
              onClick={handleNextMonth}
              title="Next month"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          {/* Date Input Box(es) */}
          {showInputs && (
            <div className="p-datepicker-inputs-row">
              <div className={`p-datepicker-input-box ${startDate ? "filled" : ""}`}>
                {startDate ? formatInputDisplay(effectiveStart) : "MM / DD / YYYY"}
              </div>
              {allowRange && (
                <>
                  <span className="p-datepicker-input-sep">–</span>
                  <div className={`p-datepicker-input-box ${endDate || (startDate && hoverDate) ? "filled" : ""}`}>
                    {effectiveEnd ? formatInputDisplay(rangeHigh || effectiveEnd) : (startDate && !endDate ? "MM / DD / YYYY" : "MM / DD / YYYY")}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Quick Preset Links */}
          {showPresets && (
            allowRange ? (
              <div className="p-datepicker-presets-row p-datepicker-presets-wrap">
                <button
                  type="button"
                  className="p-datepicker-preset-btn"
                  onClick={() => handlePreset("this_month")}
                >
                  This month
                </button>
                <button
                  type="button"
                  className="p-datepicker-preset-btn"
                  onClick={() => handlePreset("last_week")}
                >
                  Last week
                </button>
                <button
                  type="button"
                  className="p-datepicker-preset-btn"
                  onClick={() => handlePreset("last_month")}
                >
                  Last month
                </button>
                <button
                  type="button"
                  className="p-datepicker-preset-btn"
                  onClick={() => handlePreset("last_year")}
                >
                  Last year
                </button>
                <button
                  type="button"
                  className={`p-datepicker-preset-btn p-datepicker-mode-btn ${pickerMode === "months" ? "active" : ""}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setPickerMode((m) => (m === "months" ? "days" : "months"));
                  }}
                >
                  {pickerMode === "months" ? "By Day" : "By Month"}
                </button>
              </div>
            ) : (
              <div className="p-datepicker-presets-row">
                <button
                  type="button"
                  className="p-datepicker-preset-btn"
                  onClick={() => handlePreset("today")}
                >
                  Today
                </button>
                <button
                  type="button"
                  className="p-datepicker-preset-btn"
                  onClick={() => handlePreset("yesterday")}
                >
                  Yesterday
                </button>
                <button
                  type="button"
                  className="p-datepicker-preset-btn"
                  onClick={() => handlePreset("prev_day")}
                >
                  2 days ago
                </button>
              </div>
            )
          )}

          {pickerMode === "months" ? (
            <div className="p-datepicker-months-grid">
              {SHORT_MONTH_NAMES.map((mName, idx) => {
                const disabled = isMonthDisabled(viewYear, idx);
                const isSelectedMonth =
                  startDate &&
                  endDate &&
                  startDate.getFullYear() === viewYear &&
                  endDate.getFullYear() === viewYear &&
                  startDate.getMonth() <= idx &&
                  endDate.getMonth() >= idx &&
                  startDate.getDate() === 1;
                const isCurrentMonth =
                  new Date().getFullYear() === viewYear &&
                  new Date().getMonth() === idx;

                return (
                  <button
                    key={mName}
                    type="button"
                    disabled={disabled}
                    className={`p-datepicker-month-cell ${isSelectedMonth ? "selected" : ""} ${isCurrentMonth ? "current" : ""} ${disabled ? "disabled" : ""}`}
                    onClick={() => handleMonthSelect(idx)}
                  >
                    {mName}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              {/* Weekday Headers */}
              <div className="p-datepicker-weekdays">
                {WEEK_DAYS.map((day) => (
                  <div key={day} className="p-datepicker-weekday">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Days Grid */}
              <div className="p-datepicker-grid">
                {getCalendarDays().map((cell, idx) => {
                  const dayTime = cell.date.getTime();
                  const startTime = effectiveStart ? effectiveStart.getTime() : null;
                  const endTime = rangeHigh ? rangeHigh.getTime() : (endDate ? endDate.getTime() : null);

                  const isStart = startTime && dayTime === startTime;
                  const isEnd = endTime && dayTime === endTime;
                  const isSingleDay = isStart && (isEnd || !endTime);
                  const isInRange = startTime && endTime && dayTime > startTime && dayTime < endTime;
                  const isRangeActive = Boolean(startTime && endTime && startTime !== endTime);

                  const hasDot = checkHasDot(cell.key, cell.date);

                  // Position in week (0 = Monday, 6 = Sunday)
                  const colIndex = idx % 7;
                  const isWeekStart = colIndex === 0;
                  const isWeekEnd = colIndex === 6;

                  let cellClasses = "p-datepicker-cell";
                  if (!cell.isCurrentMonth) cellClasses += " out-month";
                  if (cell.isDisabled) cellClasses += " cell-disabled";
                  if (isInRange) cellClasses += " in-range";
                  if (isStart && isRangeActive) cellClasses += " range-start";
                  if (isEnd && isRangeActive) cellClasses += " range-end";
                  if (isWeekStart) cellClasses += " row-start";
                  if (isWeekEnd) cellClasses += " row-end";

                  let dayBtnClasses = "p-datepicker-day";
                  if (isStart || isEnd) dayBtnClasses += " selected";
                  if (isSingleDay) dayBtnClasses += " single-selected";
                  if (cell.isToday && !isStart && !isEnd) dayBtnClasses += " today";
                  if (hasDot) dayBtnClasses += " has-dot";
                  if (cell.isDisabled) dayBtnClasses += " disabled";

                  return (
                    <div
                      key={cell.key + idx}
                      className={cellClasses}
                      onMouseEnter={() => {
                        if (allowRange && startDate && !endDate && !cell.isDisabled) {
                          setHoverDate(cell.date);
                        }
                      }}
                    >
                      <button
                        type="button"
                        className={dayBtnClasses}
                        onClick={() => handleDateClick(cell.date)}
                        disabled={cell.isDisabled}
                      >
                        <span className="p-day-num">{cell.dayNumber}</span>
                        {hasDot && !cell.isDisabled && <span className="p-day-dot"></span>}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
