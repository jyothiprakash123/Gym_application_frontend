import React, { useRef, useEffect } from "react";
import "./ActionMenu.css";

export const ActionMenuItem = ({
  icon: Icon,
  onClick,
  children,
  danger = false,
  className = "",
  disabled = false,
  ...props
}) => {
  const renderIcon = () => {
    if (!Icon) return null;
    if (React.isValidElement(Icon)) return Icon;
    if (typeof Icon === "string") return <i className={Icon}></i>;
    const IconComponent = Icon;
    return <IconComponent size={15} />;
  };

  return (
    <button
      type="button"
      className={`dropdown-item ${danger ? "delete" : ""} ${className}`}
      onClick={onClick}
      disabled={disabled}
      {...props}
    >
      {renderIcon()}
      <span>{children}</span>
    </button>
  );
};

export const ActionMenuDivider = () => <div className="dropdown-divider" />;

export const ActionMenu = ({
  isOpen = false,
  onToggle,
  onClose,
  rowIndex,
  rowCount,
  isNearBottom,
  onEdit,
  editTitle = "Edit",
  moreTitle = "More",
  triggerIcon,
  children,
  className = "",
}) => {
  const containerRef = useRef(null);

  // Automatically determine if menu should open upwards when near the bottom of a table
  const shouldOpenUp =
    isNearBottom !== undefined
      ? isNearBottom
      : rowIndex !== undefined && rowCount !== undefined
      ? rowIndex >= Math.max(1, rowCount - 3)
      : false;

  useEffect(() => {
    if (!isOpen || !onClose) return;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onClose]);

  // Elevate parent table cell (td) and row (tr) stacking context when dropdown is open
  // This prevents sticky action columns or sibling rows below from rendering on top of the menu
  useEffect(() => {
    if (!containerRef.current) return;
    const td = containerRef.current.closest("td");
    const tr = containerRef.current.closest("tr");

    if (isOpen) {
      if (td) {
        td.classList.add("has-open-dropdown");
        td.style.zIndex = "60";
      }
      if (tr) {
        tr.classList.add("has-open-dropdown");
        tr.style.zIndex = "50";
      }
    } else {
      if (td) {
        td.classList.remove("has-open-dropdown");
        td.style.zIndex = "";
      }
      if (tr) {
        tr.classList.remove("has-open-dropdown");
        tr.style.zIndex = "";
      }
    }

    return () => {
      if (td) {
        td.classList.remove("has-open-dropdown");
        td.style.zIndex = "";
      }
      if (tr) {
        tr.classList.remove("has-open-dropdown");
        tr.style.zIndex = "";
      }
    };
  }, [isOpen]);

  return (
    <div
      className={`row-actions action-menu-container ${isOpen ? "open is-open" : ""} ${className}`}
      ref={containerRef}
      style={{ zIndex: isOpen ? 100 : undefined }}
    >
      {onEdit && (
        <button
          type="button"
          className="ra-btn"
          title={editTitle}
          onClick={(e) => {
            e.stopPropagation();
            onEdit(e);
          }}
        >
          <i className="fa-solid fa-pen"></i>
        </button>
      )}

      {onToggle && (
        <button
          type="button"
          className={`ra-btn ${isOpen ? "active" : ""}`}
          title={moreTitle}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(e);
          }}
        >
          {triggerIcon ? (
            React.isValidElement(triggerIcon) ? (
              triggerIcon
            ) : typeof triggerIcon === "string" ? (
              <i className={triggerIcon}></i>
            ) : (
              React.createElement(triggerIcon, { size: 16 })
            )
          ) : (
            <i className="fa-solid fa-ellipsis-vertical"></i>
          )}
        </button>
      )}

      {isOpen && (
        <div className={`action-dropdown-menu ${shouldOpenUp ? "dropdown-up" : ""}`}>
          {children}
        </div>
      )}
    </div>
  );
};

export default ActionMenu;
