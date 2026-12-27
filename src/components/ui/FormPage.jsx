import React, { useEffect, useRef } from "react";
import { ArrowLeft, X, AlertCircle } from "lucide-react";
import { Button } from "./Button";
import useEscapeKey from "../../hooks/useEscapeKey";

/**
 * Common parent layout for Create / Edit forms across FlexAura.
 * Supports both full-page mode (`mode="page"`) and slide-over drawer mode (`mode="drawer"`).
 */
export const FormPage = ({
  mode = "page",
  isOpen = true,
  title,
  subtitle,
  badge,
  onSubmit,
  onCancel,
  onBack,
  submitLabel = "Save",
  cancelLabel = "Cancel",
  loading = false,
  submitDisabled = false,
  isDirty = false,
  dirtyMessage = "You have unsaved changes. Are you sure you want to leave?",
  error,
  headerExtra,
  footerExtra,
  maxWidth = "920px",
  hideFooter = false,
  className = "",
  children,
}) => {
  const isDrawer = mode === "drawer";
  const bodyRef = useRef(null);

  useEffect(() => {
    if (error && bodyRef.current) {
      bodyRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [error]);

  const handleClose = () => {
    if (loading) return;
    if (isDirty && !window.confirm(dirtyMessage)) {
      return;
    }
    if (onCancel) onCancel();
    else if (onBack) onBack();
  };

  useEscapeKey(handleClose, Boolean(isDrawer && isOpen && !loading));

  if (isDrawer && !isOpen) return null;

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (loading || submitDisabled) return;
    onSubmit?.(e);
  };

  const innerContent = (
    <form
      className={`ui-form-page ${isDrawer ? "is-drawer" : "is-page"} ${className}`.trim()}
      style={!isDrawer ? { maxWidth } : undefined}
      onSubmit={handleFormSubmit}
      noValidate
    >
      {/* Header */}
      <div className="ui-form-header">
        <div className="ui-form-header-left">
          {!isDrawer && onBack && (
            <button
              type="button"
              className="ui-form-back-btn"
              aria-label="Go back"
              disabled={loading}
              onClick={handleClose}
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div className="ui-form-title-group">
            <div className="ui-form-title-row">
              {title && <h1 className="ui-form-title">{title}</h1>}
              {badge}
            </div>
            {subtitle && <p className="ui-form-subtitle">{subtitle}</p>}
          </div>
        </div>
        <div className="ui-form-header-right">
          {headerExtra}
          {isDrawer && (onCancel || onBack) && (
            <button
              type="button"
              className="ui-modal-close"
              aria-label="Close form"
              disabled={loading}
              onClick={handleClose}
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="ui-form-body" ref={bodyRef}>
        {error && (
          <div className="ui-form-error-banner" role="alert">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}
        <div className="ui-form-sections">{children}</div>
      </div>

      {/* Footer */}
      {!hideFooter && (
        <FormActions
          cancelLabel={cancelLabel}
          submitLabel={submitLabel}
          onCancel={onCancel || onBack ? handleClose : undefined}
          loading={loading}
          submitDisabled={submitDisabled}
          extra={footerExtra}
        />
      )}
    </form>
  );

  if (!isDrawer) {
    return innerContent;
  }

  return (
    <div
      className="ui-form-drawer-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Form"}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          handleClose();
        }
      }}
    >
      {innerContent}
    </div>
  );
};

/**
 * Grouped section card inside FormPage.
 */
export const FormSection = ({
  title,
  description,
  action,
  children,
  className = "",
}) => {
  return (
    <section className={`ui-form-section ${className}`.trim()}>
      {(title || description || action) && (
        <div className="ui-form-section-header">
          <div>
            {title && <h2 className="ui-form-section-title">{title}</h2>}
            {description && (
              <p className="ui-form-section-desc">{description}</p>
            )}
          </div>
          {action && <div className="ui-form-section-action">{action}</div>}
        </div>
      )}
      <div className="ui-form-section-body">{children}</div>
    </section>
  );
};

/**
 * Sticky footer action row (Cancel + Submit) inside FormPage.
 */
export const FormActions = ({
  cancelLabel = "Cancel",
  submitLabel = "Save",
  onCancel,
  loading = false,
  submitDisabled = false,
  extra,
  className = "",
}) => {
  return (
    <div className={`ui-form-footer ${className}`.trim()}>
      <div className="ui-form-footer-extra">{extra}</div>
      <div className="ui-form-footer-buttons">
        {onCancel && (
          <Button
            variant="secondary"
            disabled={loading}
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
        )}
        <Button
          type="submit"
          variant="primary"
          loading={loading}
          disabled={submitDisabled}
        >
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};

export default FormPage;
