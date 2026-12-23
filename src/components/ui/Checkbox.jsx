import React, { forwardRef, useId } from "react";

export const Checkbox = forwardRef(
  (
    { label, description, id, disabled = false, className = "", ...props },
    ref
  ) => {
    const autoId = useId();
    const checkboxId = id || props.name || autoId;

    return (
      <label
        htmlFor={checkboxId}
        className={`ui-checkbox-label ${disabled ? "disabled" : ""} ${className}`.trim()}
      >
        <input
          ref={ref}
          id={checkboxId}
          type="checkbox"
          disabled={disabled}
          className="ui-checkbox"
          {...props}
        />
        {(label || description) && (
          <span className="ui-checkbox-text">
            {label && <span>{label}</span>}
            {description && (
              <span className="ui-checkbox-desc">{description}</span>
            )}
          </span>
        )}
      </label>
    );
  }
);

Checkbox.displayName = "Checkbox";
export default Checkbox;
