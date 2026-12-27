import { useState, useContext, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { Button, Input, Checkbox } from "../../components/ui";
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_HREF } from "../../config/supportConfig";
import "./Login.css";

const Login = () => {
  const { user, login, isLoading } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(() => {
    try {
      const msg = sessionStorage.getItem("flexaura_auth_error");
      if (msg) {
        sessionStorage.removeItem("flexaura_auth_error");
        return msg;
      }
    } catch {}
    return "";
  });

  if (isLoading || user) {
    return null;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      setError("Email and password are required");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setError("Please enter a valid email address");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const response = await api.post("/auth/login", formData);
      if (response.data.success) {
        login(response.data.data.user);
        navigate("/dashboard");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <section className="hero">
        <div className="photo" role="img" aria-label="Rows of dumbbells in a gym"></div>

        <div className="brand">
          <div
            className="logo"
            aria-hidden="true"
            style={{
              background: "transparent",
              padding: 0,
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
            }}
          >
            <img
              src="/flexaura-mark.svg?v=3"
              alt="FlexAura"
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "11px",
                boxShadow: "0 6px 20px rgba(212, 175, 55, 0.35)",
              }}
            />
          </div>
          <b>FlexAura</b>
        </div>

        <div className="pitch">
          <h1>Train harder. Run your gym better.</h1>
          <p>Members, attendance and payments for every branch, in one dashboard.</p>
        </div>

        <div>
          <p className="copy">© 2026 FlexAura</p>
        </div>
      </section>

      <main className="side">
        <div className="card">
          <span className="badge">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M6 4V20M2 7V17M18 4V20M22 7V17"
                stroke="var(--blue)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M6 12H18" stroke="var(--blue)" strokeWidth="3" strokeLinecap="round" />
              <path
                d="M14 2L8 13H12.5L11 22L18 11H13.5L14 2Z"
                fill="#d4af37"
                stroke="#f5ecd2"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
            Gym management portal
          </span>
          <h2>Welcome back</h2>
          <p className="sub">Sign in to manage members, plans and attendance.</p>

          <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {error && (
              <div className="msg show" role="alert">
                {error}
              </div>
            )}

            <Input
              id="email"
              name="email"
              type="email"
              label="Email address"
              placeholder="admin@gym.com"
              autoComplete="username"
              leftIcon={<Mail size={16} />}
              value={formData.email}
              onChange={handleChange}
            />

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label htmlFor="password" className="ui-field-label">
                Password
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ flex: 1 }}>
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    leftIcon={<Lock size={16} />}
                    value={formData.password}
                    onChange={handleChange}
                  />
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  icon={showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  onClick={() => setShowPassword(!showPassword)}
                />
              </div>
            </div>

            <div className="row">
              <Checkbox
                label="Remember me"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <a href="#">Forgot password?</a>
            </div>

            <Button type="submit" variant="primary" size="lg" fullWidth loading={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>
        </div>

        <p className="help">
          Gym member? <Link to="/member/login">Go to Member Portal</Link>
        </p>
        {(SUPPORT_EMAIL || SUPPORT_PHONE) && (
          <p className="help">
            Need help?{" "}
            {SUPPORT_EMAIL && <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>}
            {SUPPORT_EMAIL && SUPPORT_PHONE && " · "}
            {SUPPORT_PHONE && <a href={SUPPORT_PHONE_HREF}>{SUPPORT_PHONE}</a>}
          </p>
        )}
      </main>
    </div>
  );
};

export default Login;
