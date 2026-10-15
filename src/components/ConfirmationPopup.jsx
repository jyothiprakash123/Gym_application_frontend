import React, { useEffect } from "react";
import { Trash2, AlertTriangle, HelpCircle } from "lucide-react";
import "./ConfirmationPopup.css";

const ConfirmationPopup = ({
  isOpen,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmText = "Delete",
  cancelText = "Cancel",
  variant = "danger", // 'danger' | 'warning' | 'primary'
  icon = null,
  isLoading = false,
  onConfirm,
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === "Escape" && !isLoading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const defaultIcon = () => {
    if (variant === "danger") return <Trash2 size={24} />;
    if (variant === "warning") return <AlertTriangle size={24} />;
    return <HelpCircle size={24} />;
  };

  return (
    <div className="confirm-popup-overlay" onClick={isLoading ? undefined : onClose}>
      <div
        className="confirm-popup-container"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <button
          className="confirm-popup-close"
          onClick={onClose}
          disabled={isLoading}
          title="Close"
          type="button"
        >
          ✕
        </button>

        <div className="confirm-popup-body">
          <div className={`confirm-icon-badge ${variant}`}>
            {icon || defaultIcon()}
          </div>
          <h3 className="confirm-popup-title">{title}</h3>
          <p className="confirm-popup-message">{message}</p>
        </div>

        <div className="confirm-popup-footer">
          <button
            type="button"
            className="confirm-btn cancel"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`confirm-btn ${variant}`}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <i className="fa-solid fa-spinner fa-spin"></i> Processing...
              </>
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationPopup;
export { ConfirmationPopup };
