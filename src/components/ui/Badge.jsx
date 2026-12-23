import React from "react";

export const Badge = ({
  children,
  variant = "default",
  className = "",
  ...props
}) => {
  return (
    <span
      className={`ui-badge variant-${variant} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
};

export default Badge;
