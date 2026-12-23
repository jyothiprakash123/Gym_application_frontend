import React, { forwardRef, useId } from "react";
import { Field } from "./Field";

export const TextArea = forwardRef(
  (
    {
      label,
      error,
      hint,
      required = false,
      rows = 3,
      maxLength,
      showCount = false,
      id,
      value,
      className = "",
      wrapperClassName = "",
      ...props
    },
    ref
  ) => {
    const autoId = useId();
    const fieldId = id || props.name || autoId;
    const currentLength = typeof value === "string" ? value.length : 0;

    return (
      <Field
        label={label}
        htmlFor={fieldId}
        required={required}
        error={error}
        hint={!showCount ? hint : undefined}
        className={wrapperClassName}
      >
        <textarea
          ref={ref}
          id={fieldId}
          rows={rows}
          maxLength={maxLength}
          value={value}
          required={required}
          aria-invalid={Boolean(error)}
          className={["ui-textarea", error ? "is-error" : "", className]
            .filter(Boolean)
            .join(" ")}
          {...props}
        />
        {showCount && (
          <div className="ui-textarea-footer">
            {hint && <span className="ui-field-hint">{hint}</span>}
            <span className="ui-char-count">
              {currentLength}
              {maxLength ? ` / ${maxLength}` : ""}
            </span>
          </div>
        )}
      </Field>
    );
  }
);

TextArea.displayName = "TextArea";
export default TextArea;
