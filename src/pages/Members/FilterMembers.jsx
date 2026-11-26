import React from "react";
import DatePicker from "../../components/ui/DatePicker";
import "../Gyms/CreateGym.css";

const FilterMembers = ({ isOpen, onClose, filters, setFilters, onApply }) => {
  if (!isOpen) return null;

  const handleApply = (e) => {
    e.preventDefault();
    onApply();
    onClose();
  };

  const handleClear = () => {
    setFilters({ status: "all", joinDate: "all", createdDate: null });
  };

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div 
        className={`side-panel-container ${isOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>Filter Members</h2>
            <p>Filter the members list</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="filter-member-form" onSubmit={handleApply}>
            <div className="form-grid">
              <div className="form-group full-width">
                <label>Status</label>
                <select 
                  className="form-select"
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                >
                  <option value="all">All Members</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="form-group full-width">
                <label>Join Date</label>
                <select 
                  className="form-select"
                  value={filters.joinDate}
                  onChange={(e) => setFilters({ ...filters, joinDate: e.target.value })}
                >
                  <option value="all">All Time</option>
                  <option value="last30">Last 30 Days</option>
                  <option value="thisYear">This Year</option>
                </select>
              </div>

              <div className="form-group full-width">
                <label>Created Date</label>
                <DatePicker
                  value={filters.createdDate || null}
                  onChange={(val) => setFilters({ ...filters, createdDate: val })}
                  placeholder="Specific date or range"
                  allowRange={true}
                  allowClear={true}
                  align="right"
                  fullWidth={true}
                  maxDate={new Date()}
                />
              </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={handleClear}>
            Clear Filters
          </button>
          <button type="submit" form="filter-member-form" className="submit-button">
            Apply
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterMembers;
