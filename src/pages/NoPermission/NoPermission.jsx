import React, { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldAlert, ArrowLeft, Home, Lock } from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import "./NoPermission.css";

const NoPermission = ({ requiredRoles = [], requiredPermission: _requiredPermission = null }) => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const roleName = user?.role?.name || user?.role_name || user?.role || "your role";

  return (
    <div className="no-permission-container" id="no-permission-view">
      <div className="no-permission-card">
        <div className="no-permission-icon-wrapper">
          <ShieldAlert className="no-permission-icon" size={48} />
          <div className="no-permission-glow" />
        </div>

        <span className="no-permission-badge">
          <Lock size={12} className="inline-lock-icon" /> 403 Forbidden
        </span>

        <h1 className="no-permission-title">Access Restricted</h1>

        <p className="no-permission-desc">
          You do not have permission to access this page with your current role (
          <strong className="no-permission-role">{roleName}</strong>).
        </p>

        {requiredRoles.length > 0 && (
          <p className="no-permission-hint">
            Authorized roles: <span className="authorized-roles-list">{requiredRoles.join(", ")}</span>
          </p>
        )}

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
