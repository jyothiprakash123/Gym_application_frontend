import React, { forwardRef, useId } from "react";
import { ChevronDown } from "lucide-react";
import { Field } from "./Field";

export const Select = forwardRef(
  (
    {
      label,
      error,
      hint,
      required = false,
      options = [],
      placeholder,
      size = "md",
      id,
      children,
      className = "",
      wrapperClassName = "",
      ...props
    },
    ref
  ) => {
    const autoId = useId();
    const selectId = id || props.name || autoId;

    const selectEl = (
      <div className="ui-control-wrap">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={Boolean(error)}
          className={[
            "ui-select",
            `size-${size}`,
            error ? "is-error" : "",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option
              key={String(opt.value)}
              value={opt.value}
              disabled={opt.disabled}
            >
              {opt.label}
            </option>
          ))}
          {children}
        </select>
        <span className="ui-control-icon right" aria-hidden="true">
          <ChevronDown size={15} />
        </span>
      </div>
    );

    if (!label && !error && !hint) {
      return selectEl;
    }

    return (
      <Field
        label={label}
        htmlFor={selectId}
        required={required}
        error={error}
        hint={hint}
        className={wrapperClassName}
      >
        {selectEl}
      </Field>
    );
  }
);

Select.displayName = "Select";
export default Select;
