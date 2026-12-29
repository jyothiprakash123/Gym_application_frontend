import React from "react";
import { useNavigate } from "react-router-dom";
import { ShieldAlert, ArrowLeft, Home } from "lucide-react";
import "./NoPermission.css";

const NoPermission = ({ blockedByPlan = false }) => {
  const navigate = useNavigate();

  return (
    <div className="no-permission-container" id="no-permission-view">
      <div className="no-permission-card">
        <div className="no-permission-icon-wrapper">
          <ShieldAlert className="no-permission-icon" size={28} />
        </div>

        <h1 className="no-permission-title">Access Denied</h1>

        <p className="no-permission-desc">
          {blockedByPlan
            ? "This feature is not available on your current plan."
            : "You do not have permission to access this page."}
        </p>

        <div className="no-permission-actions">
          <button
            type="button"
            className="btn-no-permission-back"
            onClick={() => navigate(-1)}
            id="btn-forbidden-go-back"
          >
            <ArrowLeft size={16} /> Go Back
          </button>

          <button
            type="button"
            className="btn-no-permission-home"
            onClick={() => navigate("/dashboard")}
            id="btn-forbidden-dashboard"
          >
            <Home size={16} /> Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default NoPermission;
