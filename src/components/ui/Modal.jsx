import React from "react";
import { X } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";

export const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  size = "md",
  footer,
  loading = false,
  closeOnBackdrop = true,
  children,
  className = "",
}) => {
  useEscapeKey(() => {
    if (!loading && onClose) onClose();
  }, Boolean(isOpen));

  if (!isOpen) return null;

  return (
    <div
      className="ui-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Dialog"}
      onClick={(e) => {
        if (closeOnBackdrop && !loading && e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      <div className={`ui-modal size-${size} ${className}`.trim()}>
        {(title || onClose) && (
          <div className="ui-modal-header">
            <div>
              {title && <h2 className="ui-modal-title">{title}</h2>}
              {subtitle && <p className="ui-modal-subtitle">{subtitle}</p>}
            </div>
            {onClose && (
              <button
                type="button"
                className="ui-modal-close"
                aria-label="Close modal"
                disabled={loading}
                onClick={onClose}
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}
        <div className="ui-modal-body">{children}</div>
        {footer && <div className="ui-modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

export default Modal;
