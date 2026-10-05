import React from 'react';

export const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  icon,
  className = '',
  disabled = false,
  ...props 
}) => {
  return (
    <button 
      className={`ui-button variant-${variant} size-${size} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="ui-button-icon">{icon}</span>}
      {children}
    </button>
  );
};
