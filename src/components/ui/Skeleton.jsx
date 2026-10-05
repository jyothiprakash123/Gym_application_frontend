import React from 'react';

export const Skeleton = ({ className = '', style = {}, variant = 'rectangular' }) => {
  return (
    <div 
      className={`ui-skeleton variant-${variant} ${className}`}
      style={style}
    />
  );
};
