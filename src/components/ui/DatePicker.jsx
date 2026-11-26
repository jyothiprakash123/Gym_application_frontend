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
  closeOnSelect = false,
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

  // Month & Year being viewed in calendar
  const initialViewDate = propStart || new Date();
  const [viewYear, setViewYear] = useState(initialViewDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialViewDate.getMonth());

  // Sync internal state with external value changes
  useEffect(() => {
    const { start, end } = getInitialDates();
    setStartDate(start);
    setEndDate(end);
    if (start) {
      setViewYear(start.getFullYear());
      setViewMonth(start.getMonth());
    }
  }, [value]);

  // Close popup on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setHoverDate(null);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        setHoverDate(null);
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
  }, [isOpen]);

  // Navigate months
  const handlePrevMonth = (e) => {
    e.stopPropagation();
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = (e) => {
    e.stopPropagation();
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
      onChange && onChange(asString ? key : payload);
      setIsOpen(false);
      return;
    }

    // Range mode
    if (!startDate || (startDate && endDate)) {
      // Starting fresh selection
      setStartDate(dateObj);
      setEndDate(null);
      setHoverDate(null);
      const key = formatDateKey(dateObj);
      const payload = {
        startDate: key,
        endDate: key,
        isSingle: true,
        formatted: formatCustomDate(dateObj)
      };
      onChange && onChange(asString ? key : payload);
      if (closeOnSelect) {
        setIsOpen(false);
      }
    } else if (startDate && !endDate) {
      // Completing the range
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

      onChange && onChange(asString && isSingle ? startKey : payload);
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
    } else if (type === "last_week") {
      s.setDate(today.getDate() - 7);
      e.setDate(today.getDate() - 1);
    } else if (type === "last_month") {
      s = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      e = new Date(today.getFullYear(), today.getMonth(), 0);
    } else if (type === "last_year") {
      s = new Date(today.getFullYear() - 1, 0, 1);
      e = new Date(today.getFullYear() - 1, 11, 31);
    }

    if (isDateDisabled(s) || isDateDisabled(e)) return;

    setStartDate(s);
    setEndDate(e);
    setViewYear(s.getFullYear());
    setViewMonth(s.getMonth());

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

    onChange && onChange(asString && isSingle ? startKey : payload);
    setIsOpen(false);
  };

  // Clear selection
  const handleClear = (e) => {
    e.stopPropagation();
    setStartDate(null);
    setEndDate(null);
    setHoverDate(null);
    onChange && onChange(asString ? "" : null);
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

  return (
    <div
      className={`p-datepicker-wrapper ${fullWidth ? "p-datepicker-full-width" : ""} ${className}`}
      ref={containerRef}
    >
      {/* Trigger Button */}
      <button
        type="button"
        className={`p-datepicker-trigger ${isOpen ? "active" : ""} ${hasSelectedDate ? "has-value" : ""}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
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
        <div className={`p-datepicker-popover align-${align}`}>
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
              <div className="p-datepicker-presets-row">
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
        </div>
      )}
    </div>
  );
}
