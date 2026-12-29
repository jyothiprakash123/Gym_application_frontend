import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Search, Check, X } from "lucide-react";
import "./SearchableSelect.css";

export default function SearchableSelect({
  id,
  value = "",
  onChange,
  options = [],
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  hasError = false,
  disabled = false,
  clearable = true,
  className = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [openUp, setOpenUp] = useState(false);
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      return;
    }

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setOpenUp(spaceBelow < 230 && rect.top > spaceBelow);
    }

    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const normalizedOptions = options.map((opt) =>
    typeof opt === "string" ? { value: opt, label: opt } : opt
  );

  // Include current value if it's not yet in options (e.g. legacy free-text value)
  const hasCurrentInOptions = normalizedOptions.some((o) => o.value === value);
  const allOptions =
    value !== "" && value !== null && value !== undefined && !hasCurrentInOptions
      ? [{ value, label: String(value) }, ...normalizedOptions]
      : normalizedOptions;

  const filteredOptions = allOptions.filter((opt) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      String(opt.label ?? "").toLowerCase().includes(q) ||
      (opt.group && String(opt.group).toLowerCase().includes(q))
    );
  });

  const selectedOption = allOptions.find((o) => o.value === value);
  const canClear =
    clearable &&
    !disabled &&
    value !== "" &&
    value !== null &&
    value !== undefined;

  const handleClear = (e) => {
    e.stopPropagation();
    onChange?.("");
    setIsOpen(false);
  };

  return (
    <div className={`ss-container ${className}`.trim()} ref={containerRef}>
      <button
        id={id}
        type="button"
        aria-invalid={hasError}
        className={`ss-trigger ${isOpen ? "open" : ""} ${hasError ? "error" : ""}`}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        disabled={disabled}
      >
        <span className={`ss-value ${!selectedOption ? "placeholder" : ""}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className="ss-actions">
          {canClear && (
            <span
              role="button"
              tabIndex={0}
              className="ss-clear-btn"
              aria-label="Clear selection"
              title="Clear"
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleClear(e);
                }
              }}
            >
              <X size={13} />
            </span>
          )}
          <ChevronDown size={15} className={`ss-chevron ${isOpen ? "rotated" : ""}`} />
        </span>
      </button>

      {isOpen && (
        <div className={`ss-menu ${openUp ? "open-up" : ""}`}>
          <div className="ss-search-wrap">
            <Search size={13} className="ss-search-icon" />
            <input
              ref={searchInputRef}
              type="text"
              className="ss-search-input"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="ss-options-list">
            {filteredOptions.length === 0 ? (
              <div className="ss-empty">No matches found</div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const prevGroup = idx > 0 ? filteredOptions[idx - 1].group : null;
                const showGroupHeader = opt.group && opt.group !== prevGroup;
                return (
                  <React.Fragment key={String(opt.value)}>
                    {showGroupHeader && (
                      <div className="ss-group-label">{opt.group}</div>
                    )}
                    <button
                      type="button"
                      disabled={Boolean(opt.disabled)}
                      className={`ss-option ${isSelected ? "selected" : ""}`}
                      onClick={() => {
                        if (opt.disabled) return;
                        onChange?.(opt.value);
                        setIsOpen(false);
                      }}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check size={14} />}
                    </button>
                  </React.Fragment>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
