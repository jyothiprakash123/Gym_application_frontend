import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Mail, Phone, Lock } from "lucide-react";
import api from "../../api/axios";
import { Button, Input } from "../../components/ui";
import "./MemberPortal.css";

const MemberPortalLogin = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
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
    if (
      !activateForm.email.trim() ||
      activateForm.phone.replace(/\D/g, "").length < 10
    ) {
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

        <div className="mp-auth-tabs" style={{ display: "flex", gap: 8, marginBottom: 18 }}>
          <Button
            variant={mode === "login" ? "primary" : "secondary"}
            size="sm"
            fullWidth
            onClick={() => setMode("login")}
          >
            Sign In
          </Button>
          <Button
            variant={mode === "activate" ? "primary" : "secondary"}
            size="sm"
            fullWidth
            onClick={() => setMode("activate")}
          >
            Activate Account
          </Button>
        </div>

        {mode === "login" ? (
          <form
            onSubmit={handleLogin}
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            <Input
              label="Email or Mobile Number"
              type="text"
              leftIcon={<Mail size={15} />}
              placeholder="member@email.com or 9876543210"
              value={loginForm.identifier}
              onChange={(e) =>
                setLoginForm((p) => ({ ...p, identifier: e.target.value }))
              }
            />
            <Input
              label="Password"
              type="password"
              leftIcon={<Lock size={15} />}
              placeholder="Enter your password"
              value={loginForm.password}
              onChange={(e) =>
                setLoginForm((p) => ({ ...p, password: e.target.value }))
              }
            />
            <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
              {loading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        ) : (
          <form
            onSubmit={handleActivate}
            style={{ display: "flex", flexDirection: "column", gap: 14 }}
          >
            <Input
              label="Registered Email"
              type="email"
              leftIcon={<Mail size={15} />}
              placeholder="member@email.com"
              value={activateForm.email}
              onChange={(e) =>
                setActivateForm((p) => ({ ...p, email: e.target.value }))
              }
            />
            <Input
              label="Registered 10-Digit Mobile"
              type="tel"
              leftIcon={<Phone size={15} />}
              placeholder="9876543210"
              value={activateForm.phone}
              onChange={(e) =>
                setActivateForm((p) => ({
                  ...p,
                  phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                }))
              }
            />
            <Input
              label="Create Portal Password"
              type="password"
              leftIcon={<Lock size={15} />}
              placeholder="Min 6 characters"
              value={activateForm.password}
              onChange={(e) =>
                setActivateForm((p) => ({ ...p, password: e.target.value }))
              }
            />
            <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
              {loading ? "Activating..." : "Activate & Sign In"}
            </Button>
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
