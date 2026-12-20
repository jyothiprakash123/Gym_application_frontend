import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../api/axios";
import "./MemberPortal.css";

const MemberPortalLogin = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // 'login' | 'activate'
  const [loading, setLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({ identifier: "", password: "" });
  const [activateForm, setActivateForm] = useState({
    email: "",
    phone: "",
    password: "",
  });

  useEffect(() => {
    try {
      const msg = sessionStorage.getItem("flexaura_auth_error");
      if (msg) {
        sessionStorage.removeItem("flexaura_auth_error");
        toast.error(msg);
      }
    } catch {}
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginForm.identifier.trim() || !loginForm.password) {
      toast.error("Please enter your email/mobile and password.");
      return;
    }
    try {
      setLoading(true);
      await api.post("/member-portal/auth/login", loginForm);
      toast.success("Welcome back!");
      navigate("/member/portal", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to sign in.");
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async (e) => {
    e.preventDefault();
    if (!activateForm.email.trim() || activateForm.phone.replace(/\D/g, "").length < 10) {
      toast.error("Enter your registered email and 10-digit mobile number.");
      return;
    }
    if (activateForm.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    try {
      setLoading(true);
      await api.post("/member-portal/auth/activate", activateForm);
      toast.success("Member portal activated!");
      navigate("/member/portal", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Activation failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mp-auth-page">
      <div className="mp-auth-card">
        <div className="mp-auth-brand">
          <img src="/flexaura-mark.svg?v=3" alt="FlexAura" />
          <span>FlexAura Member Portal</span>
        </div>

        <h1 className="mp-auth-title">
          {mode === "login" ? "Member Sign In" : "Activate Member Access"}
        </h1>
        <p className="mp-auth-sub">
          {mode === "login"
            ? "View your membership status, payments, attendance, and documents."
            : "First time here? Verify your registered email and mobile number to set a password."}
        </p>

        <div className="mp-auth-tabs">
          <button
            type="button"
            className={`mp-auth-tab ${mode === "login" ? "active" : ""}`}
            onClick={() => setMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`mp-auth-tab ${mode === "activate" ? "active" : ""}`}
            onClick={() => setMode("activate")}
          >
            Activate Account
          </button>
        </div>

        {mode === "login" ? (
          <form onSubmit={handleLogin}>
            <div className="mp-field">
              <label>Email or Mobile Number</label>
              <input
                type="text"
                placeholder="member@email.com or 9876543210"
                value={loginForm.identifier}
                onChange={(e) => setLoginForm((p) => ({ ...p, identifier: e.target.value }))}
              />
            </div>
            <div className="mp-field">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={loginForm.password}
                onChange={(e) => setLoginForm((p) => ({ ...p, password: e.target.value }))}
              />
            </div>
            <button type="submit" className="mp-btn-primary" disabled={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleActivate}>
            <div className="mp-field">
              <label>Registered Email</label>
              <input
                type="email"
                placeholder="member@email.com"
                value={activateForm.email}
                onChange={(e) => setActivateForm((p) => ({ ...p, email: e.target.value }))}
              />
            </div>
            <div className="mp-field">
              <label>Registered 10-Digit Mobile</label>
              <input
                type="tel"
                placeholder="9876543210"
                value={activateForm.phone}
                onChange={(e) =>
                  setActivateForm((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))
                }
              />
            </div>
            <div className="mp-field">
              <label>Create Portal Password</label>
              <input
                type="password"
                placeholder="Min 6 characters"
                value={activateForm.password}
                onChange={(e) => setActivateForm((p) => ({ ...p, password: e.target.value }))}
              />
            </div>
            <button type="submit" className="mp-btn-primary" disabled={loading}>
              {loading ? "Activating..." : "Activate & Sign In"}
            </button>
          </form>
        )}

        <div className="mp-auth-footer">
          Staff or Gym Admin? <Link to="/login">Sign in to Admin Portal</Link>
        </div>
      </div>
    </div>
  );
};

export default MemberPortalLogin;
