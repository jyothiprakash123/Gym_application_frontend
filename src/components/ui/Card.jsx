import React from 'react';

export const Card = ({ children, className = '', noPadding = false, ...props }) => {
  return (
    <div 
      className={`ui-card ${noPadding ? 'no-padding' : ''} ${className}`} 
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ title, subtitle, action, className = '', ...props }) => {
  return (
    <div className={`ui-card-header ${className}`} {...props}>
      <div className="ui-card-title-group">
        <h3 className="ui-card-title">{title}</h3>
        {subtitle && <p className="ui-card-subtitle">{subtitle}</p>}
      </div>
      {action && <div className="ui-card-action">{action}</div>}
    </div>
  );
};

export const CardContent = ({ children, className = '', ...props }) => {
  return (
    <div className={`ui-card-content ${className}`} {...props}>
      {children}
    </div>
  );
};
