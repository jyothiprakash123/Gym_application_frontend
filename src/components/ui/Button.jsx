import React from "react";

export const Button = ({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  icon,
  loading = false,
  fullWidth = false,
  className = "",
  disabled = false,
  ...props
}) => {
  const classes = [
    "ui-button",
    `variant-${variant}`,
    `size-${size}`,
    fullWidth ? "full-width" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="ui-spinner" aria-hidden="true" />
      ) : (
        icon && <span className="ui-button-icon">{icon}</span>
      )}
      {children}
    </button>
  );
};

export default Button;
