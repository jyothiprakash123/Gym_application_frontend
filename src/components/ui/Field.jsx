import React from "react";

export const Field = ({
  label,
  htmlFor,
  required = false,
  error,
  hint,
  actions,
  children,
  className = "",
}) => {
  return (
    <div className={`ui-field ${className}`.trim()}>
      {(label || actions) && (
        <div className="ui-field-label-row">
          {label && (
            <label htmlFor={htmlFor} className="ui-field-label">
              {label}
              {required && <span className="ui-field-required">*</span>}
            </label>
          )}
          {actions}
        </div>
      )}
      {children}
      {error ? (
        <span className="ui-field-error" role="alert">
          {error}
        </span>
      ) : (
        hint && <span className="ui-field-hint">{hint}</span>
      )}
    </div>
  );
};

export const FieldRow = ({ cols = 2, children, className = "" }) => {
  return (
    <div className={`ui-field-row ${cols === 3 ? "cols-3" : ""} ${className}`.trim()}>
      {children}
    </div>
  );
};

export default Field;
