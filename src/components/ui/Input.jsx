import React, { forwardRef, useId } from "react";
import { Field } from "./Field";

export const Input = forwardRef(
  (
    {
      label,
      error,
      hint,
      required = false,
      size = "md",
      leftIcon,
      rightIcon,
      id,
      className = "",
      wrapperClassName = "",
      ...props
    },
    ref
  ) => {
    const autoId = useId();
    const inputId = id || props.name || autoId;

    const inputEl = (
      <div className="ui-control-wrap">
        {leftIcon && <span className="ui-control-icon left">{leftIcon}</span>}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={[
            "ui-input",
            `size-${size}`,
            leftIcon ? "has-left-icon" : "",
            rightIcon ? "has-right-icon" : "",
            error ? "is-error" : "",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          required={required}
          {...props}
        />
        {rightIcon && <span className="ui-control-icon right">{rightIcon}</span>}
      </div>
    );

    if (!label && !error && !hint) {
      return inputEl;
    }

    return (
      <Field
        label={label}
        htmlFor={inputId}
        required={required}
        error={error}
        hint={hint}
        className={wrapperClassName}
      >
        {inputEl}
      </Field>
    );
  }
);

Input.displayName = "Input";
export default Input;
