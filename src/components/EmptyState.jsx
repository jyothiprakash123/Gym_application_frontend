import React from 'react';
import { ModuleWorkflowFlow } from './ModuleWorkflowGuide';
import { MODULE_WORKFLOWS } from '../config/moduleWorkflows';

const EmptyState = ({ 
  icon = "fa-folder-open", 
  title = "No data found", 
  message = "Add your first entry to get started.",
  buttonText, 
  onButtonClick, 
  searchQuery,
  moduleKey,
  hasActiveFilters = false,
}) => {
  const showWorkflow = Boolean(moduleKey && MODULE_WORKFLOWS[moduleKey] && !searchQuery && !hasActiveFilters);

  if (showWorkflow) {
    const workflow = MODULE_WORKFLOWS[moduleKey];
    return (
      <div className="workflow-empty-container">
        <div className="workflow-empty-cta-wrap">
          {buttonText && onButtonClick && (
            <button
              type="button"
              className="btn-primary"
              onClick={onButtonClick}
            >
              <i className="fa-solid fa-plus"></i> {buttonText}
            </button>
          )}
          <p className="workflow-empty-subtitle">{workflow.subtitle}</p>
        </div>

        <ModuleWorkflowFlow moduleKey={moduleKey} />
      </div>
    );
  }

  return (
    <div className="gyms-empty">
      <div className="empty-icon">
        <i className={`fa-solid ${icon}`}></i>
      </div>
      <h3>{title}</h3>
      <p>
        {searchQuery
          ? `No records found matching "${searchQuery}". Try a different keyword.`
          : hasActiveFilters
          ? "No records match the selected filters. Try adjusting or clearing your filters."
          : message}
      </p>

      {!searchQuery && !hasActiveFilters && buttonText && onButtonClick && (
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
