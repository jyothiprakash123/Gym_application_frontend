import { useState, useContext, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_HREF } from "../../config/supportConfig";
import "./Login.css";

const Login = () => {
  const { user, login, isLoading } = useContext(AuthContext);
  const navigate = useNavigate();

  // Redirect to dashboard immediately if user is already authenticated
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

  // Prevent flicker of the login form while checking auth or if already logged in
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
        const { user } = response.data.data;
        login(user);
        navigate("/dashboard");
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      {/* Left: brand panel */}
      <section className="hero">
        <div className="photo" role="img" aria-label="Rows of dumbbells in a gym"></div>

        <div className="brand">
          <div className="logo" aria-hidden="true" style={{ background: 'transparent', padding: 0, overflow: 'hidden', display: 'flex', alignItems: 'center' }}>
            <img src="/flexaura-mark.svg?v=3" alt="FlexAura" style={{ width: '44px', height: '44px', borderRadius: '11px', boxShadow: '0 6px 20px rgba(0, 180, 255, 0.35)' }} />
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

      {/* Right: sign-in form */}
      <main className="side">
        <div className="card">
          <span className="badge">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M6 4V20M2 7V17M18 4V20M22 7V17" stroke="var(--blue)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M6 12H18" stroke="var(--blue)" strokeWidth="3" strokeLinecap="round"/>
              <path d="M14 2L8 13H12.5L11 22L18 11H13.5L14 2Z" fill="#38bdf8" stroke="var(--blue-tint)" strokeWidth="2.5" strokeLinejoin="round"/>
            </svg>
            Gym management portal
          </span>
          <h2>Welcome back</h2>
          <p className="sub">Sign in to manage members, plans and attendance.</p>

          <form onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="msg show" role="alert">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email">Email address</label>
              <div className="field">
                <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7.5 8.5 6 8.5-6"/></svg>
                <input 
                  id="email" 
                  name="email"
                  type="email" 
                  placeholder="admin@gym.com" 
                  autoComplete="username"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div>
              <label htmlFor="password">Password</label>
              <div className="field">
                <svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>
                <input 
                  id="password" 
                  name="password"
                  type={showPassword ? "text" : "password"} 
                  placeholder="Enter your password" 
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                />
                <button 
                  type="button" 
                  className="eye" 
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  <svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>
                </button>
              </div>
            </div>

            <div className="row">
              <label className="check"><input type="checkbox" /> Remember me</label>
              <a href="#">Forgot password?</a>
            </div>

            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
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