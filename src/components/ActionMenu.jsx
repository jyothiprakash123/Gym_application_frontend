import React, { useRef, useEffect, useState, useLayoutEffect, useCallback, useContext, createContext } from "react";
import { createPortal } from "react-dom";
import "./ActionMenu.css";

const ActionMenuContext = createContext(null);

export const ActionMenuItem = ({
  icon: Icon,
  onClick,
  children,
  danger = false,
  className = "",
  disabled = false,
  ...props
}) => {
  const closeMenu = useContext(ActionMenuContext);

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
      onClick={(e) => {
        onClick?.(e);
        closeMenu?.();
      }}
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
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [menuStyle, setMenuStyle] = useState(null);
  const [openUp, setOpenUp] = useState(false);

  // Automatically determine if menu should open upwards when near the bottom of a table or viewport
  const shouldOpenUpHint =
    isNearBottom !== undefined
      ? isNearBottom
      : rowIndex !== undefined && rowCount !== undefined
      ? rowCount > 2 && rowIndex >= Math.max(1, rowCount - 3)
      : false;

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const menuHeight = menuRef.current?.offsetHeight || 160;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    // Open upwards only if explicitly near bottom / tight below AND there is room above
    const placeUp =
      (shouldOpenUpHint || spaceBelow < menuHeight + 12) && spaceAbove >= menuHeight + 12;

    const right = Math.max(8, window.innerWidth - rect.right);

    setOpenUp(placeUp);
    if (placeUp) {
      setMenuStyle({
        position: "fixed",
        top: Math.max(8, rect.top - menuHeight - 4),
        right,
        bottom: "auto",
        left: "auto",
        zIndex: 9999,
      });
    } else {
      setMenuStyle({
        position: "fixed",
        top: Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 4),
        right,
        bottom: "auto",
        left: "auto",
        zIndex: 9999,
      });
    }
  }, [shouldOpenUpHint]);

  useLayoutEffect(() => {
    if (!isOpen) {
      setMenuStyle(null);
      return;
    }
    updatePosition();
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleScrollOrResize = () => updatePosition();
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen || !onClose) return;

    const handleClickOutside = (e) => {
      const inContainer = containerRef.current && containerRef.current.contains(e.target);
      const inMenu = menuRef.current && menuRef.current.contains(e.target);
      if (!inContainer && !inMenu) {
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
            onClose?.();
            onEdit(e);
          }}
        >
          <i className="fa-solid fa-pen"></i>
        </button>
      )}

      {onToggle && (
        <button
          ref={triggerRef}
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

      {isOpen &&
        createPortal(
          <ActionMenuContext.Provider value={onClose}>
            <div
              ref={menuRef}
              className={`action-dropdown-menu action-dropdown-portal ${
                openUp ? "dropdown-up-portal" : ""
              }`}
              style={menuStyle || { position: "fixed", visibility: "hidden", zIndex: 9999 }}
            >
              {children}
            </div>
          </ActionMenuContext.Provider>,
          document.body
        )}
    </div>
  );
};

export default ActionMenu;
