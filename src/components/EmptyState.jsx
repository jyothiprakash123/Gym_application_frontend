import React from 'react';

const EmptyState = ({ 
  icon = "fa-folder-open", 
  title = "No data found", 
  message = "Add your first entry to get started.",
  buttonText, 
  onButtonClick, 
  searchQuery 
}) => {
  return (
    <div className="gyms-empty">
      <div className="empty-icon">
        <i className={`fa-solid ${icon}`}></i>
      </div>
      <h3>{title}</h3>
      <p>{searchQuery ? `No records found matching "${searchQuery}". Try a different keyword.` : message}</p>

      {!searchQuery && buttonText && onButtonClick && (
        <button
          className="btn-primary"
          onClick={onButtonClick}
        >
          <i className="fa-solid fa-plus"></i> {buttonText}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
