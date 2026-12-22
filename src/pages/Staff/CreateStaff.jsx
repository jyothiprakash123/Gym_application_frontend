import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import DatePicker from "../../components/ui/DatePicker";
import { sanitizePhone, isValidPhone } from "../../utils/validation";
import { Eye, EyeOff } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const CreateStaff = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  useEscapeKey(onClose, isOpen);
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    fullName: "",
    email: "",
    phone: "",
    role: "trainer",
    password: "",
    designation: "",
    salary: "",
    joiningDate: "",
  });

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  // Fetch Gyms & Branches when modal opens based on user role
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          if (userRole === "system-admin") {
            const resGyms = await api.get("/gyms", { params: { limit: 1000 } });
            const gymList = resGyms.data.data.gyms || [];
            setGyms(gymList);
            if (gymList.length > 0) {
              setFormData((prev) => ({ ...prev, gymId: prev.gymId || gymList[0].id }));
            }
          }

          if (userRole === "system-admin" || userRole === "super-admin") {
            const resBranches = await api.get("/branches", { params: { limit: 1000 } });
            const branchList = resBranches.data.data.branches || [];
            setBranches(branchList);
            if (branchList.length > 0) {
              setFormData((prev) => ({ ...prev, branchId: prev.branchId || branchList[0].id }));
            }
          }
        } catch (err) {
          console.error("Failed to fetch initial gyms/branches", err);
        }
      };
      fetchData();
    }
  }, [isOpen, userRole]);

  // Fetch branches when Gym is selected (system-admin)
  useEffect(() => {
    if (isOpen && userRole === "system-admin" && formData.gymId) {
      const fetchBranches = async () => {
        try {
          const res = await api.get("/branches", { 
            params: { limit: 1000, gymId: formData.gymId } 
          });
          const branchList = res.data.data.branches || [];
          setBranches(branchList);
          if (branchList.length > 0) {
            setFormData((prev) => ({ ...prev, branchId: branchList[0].id }));
          }
        } catch (err) {
          console.error("Failed to fetch branches", err);
        }
      };
      fetchBranches();
    }
  }, [formData.gymId, isOpen, userRole]);

  // Reset or prefill form when panel opens
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        const rawJoin = initialData.joining_date || "";
        const formattedJoin = rawJoin.includes("T") ? rawJoin.split("T")[0] : rawJoin;
        setFormData({
          gymId: initialData.gym_id || "",
          branchId: initialData.branch_id || user?.branch_id || "",
          fullName: initialData.full_name ? `${initialData.full_name} (Copy)` : "",
          email: "",
          phone: "",
          role: initialData.role_name || "trainer",
          password: "",
          designation: initialData.designation || "",
          salary: initialData.salary ? String(initialData.salary) : "",
          joiningDate: formattedJoin,
        });
      } else {
        setFormData({
          gymId: "",
          branchId: user?.branch_id || "",
          fullName: "",
          email: "",
          phone: "",
          role: "trainer",
          password: "",
          designation: "",
          salary: "",
          joiningDate: "",
        });
      }
      setShowPassword(false);
      setError("");
      setErrors({});
    }
  }, [isOpen, initialData, user?.branch_id]);

  if (!isOpen) return null;

  const validatePassword = (pwd) => {
    if (!pwd) return "Password is required";
    if (pwd.length < 8) return "Password must be at least 8 characters long";
    if (!/[A-Z]/.test(pwd)) return "Password must contain at least one uppercase letter (A-Z)";
    if (!/[a-z]/.test(pwd)) return "Password must contain at least one lowercase letter (a-z)";
    if (!/[0-9]/.test(pwd)) return "Password must contain at least one number (0-9)";
    if (!/[^A-Za-z0-9]/.test(pwd)) return "Password must contain at least one special character (!@#$%^&*)";
    return null;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;

    if (name === "phone") {
      finalValue = sanitizePhone(value);
      if (!finalValue) {
        setErrors((prev) => ({ ...prev, phone: "Phone number is required" }));
      } else if (finalValue.length < 10) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must be exactly 10 digits" }));
      } else if (!isValidPhone(finalValue)) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must start with 6, 7, 8, or 9" }));
      } else {
        setErrors((prev) => {
          const next = { ...prev };
          delete next.phone;
          return next;
        });
      }
    }

    if (name === "password") {
      const pwdError = validatePassword(value);
      if (pwdError) {
        setErrors((prev) => ({ ...prev, password: pwdError }));
      } else {
        setErrors((prev) => {
          const next = { ...prev };
          delete next.password;
          return next;
        });
      }
    }

    setFormData((prev) => ({
      ...prev,
      [name]: finalValue,
      ...(name === "gymId" ? { branchId: "" } : {})
    }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (name === "phone") {
      if (!value) {
        setErrors((prev) => ({ ...prev, phone: "Phone number is required" }));
      } else if (value.length < 10) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must be exactly 10 digits" }));
      } else if (!isValidPhone(value)) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must start with 6, 7, 8, or 9" }));
      }
    } else if (name === "password") {
      const pwdErr = validatePassword(value);
      if (pwdErr) {
        setErrors((prev) => ({ ...prev, password: pwdErr }));
      }
    } else if (name === "email") {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!value.trim()) {
        setErrors((prev) => ({ ...prev, email: "Email is required" }));
      } else if (!emailRegex.test(value.trim())) {
        setErrors((prev) => ({ ...prev, email: "Please enter a valid email address" }));
      } else {
        setErrors((prev) => {
          const next = { ...prev };
          delete next.email;
          return next;
        });
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const newErrors = {};

    const targetBranchId = formData.branchId || user?.branch_id;
    if (!targetBranchId) {
      newErrors.branchId = "Please select a branch";
    }

    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        newErrors.email = "Please enter a valid email address";
      }
    }

    const cleanPhone = sanitizePhone(formData.phone);
    if (!cleanPhone) {
      newErrors.phone = "Phone number is required";
    } else if (cleanPhone.length < 10) {
      newErrors.phone = "Phone number must be exactly 10 digits";
    } else if (!isValidPhone(cleanPhone)) {
      newErrors.phone = "Phone number must start with 6, 7, 8, or 9";
    }

    if (!formData.role) {
      newErrors.role = "Role is required";
    }

    const pwdError = validatePassword(formData.password);
    if (pwdError) {
      newErrors.password = pwdError;
    }

    if (formData.salary !== "" && formData.salary !== null && formData.salary !== undefined) {
      const numSalary = Number(formData.salary);
      if (isNaN(numSalary) || numSalary < 0) {
        newErrors.salary = "Salary cannot be negative";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setError("Please fix the validation error(s) below");
      return;
    }

    try {
      setLoading(true);

      await api.post("/staff", {
        gymId: userRole === "system-admin" ? formData.gymId : undefined,
        branchId: targetBranchId,
        fullName: formData.fullName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: cleanPhone,
        role: formData.role,
        password: formData.password,
        designation: formData.designation.trim() || undefined,
        salary: formData.salary || null,
        joiningDate: formData.joiningDate || null,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to create staff:", error);
      setError(
        error.response?.data?.message || "Failed to create staff"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div 
        className={`side-panel-container ${isOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>Add Staff</h2>
            <p>Create staff and configure login credentials</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="create-staff-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}

            <div className="form-grid">
              
              {userRole === "system-admin" && (
                <div className="form-group full-width">
                  <label>Gym <span>*</span></label>
                  <select 
                    name="gymId" 
                    value={formData.gymId} 
                    onChange={handleChange}
                    className="form-select"
                  >
                    <option value="">Select a Gym</option>
                    {gyms.map(g => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {(userRole === "system-admin" || userRole === "super-admin") && (
                <div className="form-group full-width">
                  <label>Branch <span>*</span></label>
                  <select 
                    name="branchId" 
                    value={formData.branchId} 
                    onChange={handleChange}
                    className={`form-select ${errors.branchId ? "error" : ""}`}
                    disabled={userRole === "system-admin" && !formData.gymId}
                  >
                    <option value="">Select a Branch</option>
                    {branches
                      .filter(b => userRole === "system-admin" ? b.gym_id === formData.gymId : true)
                      .map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                  {errors.branchId && <span className="field-error-message">{errors.branchId}</span>}
                </div>
              )}

              <div className="form-group full-width">
                <label>Full Name <span>*</span></label>
                <input
                  type="text"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  className={errors.fullName ? "error" : ""}
                />
                {errors.fullName && <span className="field-error-message">{errors.fullName}</span>}
              </div>

              <div className="form-group full-width">
                <label>Email (Login ID) <span>*</span></label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="staff@example.com"
                  className={errors.email ? "error" : ""}
                />
                {errors.email && <span className="field-error-message">{errors.email}</span>}
              </div>

              <div className="form-group full-width">
                <label>Phone <span>*</span></label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="10-digit mobile number (e.g. 9876543210)"
                  className={errors.phone ? "error" : ""}
                />
                {errors.phone && <span className="field-error-message">{errors.phone}</span>}
              </div>

              <div className="form-group full-width">
                <label>Role <span>*</span></label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  className={`form-select ${errors.role ? "error" : ""}`}
                >
                  <option value="trainer">Trainer</option>
                  <option value="front-desk">Front-desk</option>
                  <option value="admin">Admin</option>
                </select>
                {errors.role && <span className="field-error-message">{errors.role}</span>}
              </div>

              <div className="form-group full-width">
                <label>Password (Login Credentials) <span>*</span></label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    placeholder="Enter strong password"
                    className={errors.password ? "error" : ""}
                    autoComplete="new-password"
                    style={{ paddingRight: "40px" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute",
                      right: "10px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "var(--text-secondary, #64748b)",
                      padding: "4px",
                    }}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password ? (
                  <span className="field-error-message">{errors.password}</span>
                ) : (
                  <span style={{ fontSize: "11px", color: "var(--text-secondary, #64748b)", marginTop: "4px", display: "block" }}>
                    Must be at least 8 characters with uppercase, lowercase, number, and special character.
                  </span>
                )}
              </div>
              
              <div className="form-group full-width">
                <label>Designation</label>
                <input
                  type="text"
                  name="designation"
                  value={formData.designation}
                  onChange={handleChange}
                  placeholder="e.g. Senior Trainer, Receptionist, Branch Manager"
                />
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Salary</label>
                  <input
                    type="number"
                    name="salary"
                    min="0"
                    value={formData.salary}
                    onChange={handleChange}
                    placeholder="Monthly Salary"
                    className={errors.salary ? "error" : ""}
                    style={{ width: '100%', padding: '11px 13px', border: '1px solid #d1d5db', borderRadius: '7px', boxSizing: 'border-box' }}
                  />
                  {errors.salary && <span className="field-error-message">{errors.salary}</span>}
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Joining Date</label>
                  <DatePicker
                    value={formData.joiningDate}
                    onChange={(val) => setFormData((prev) => ({ ...prev, joiningDate: val }))}
                    allowRange={false}
                    allowClear={true}
                    asString={true}
                    fullWidth={true}
                    align="right"
                    displayFormat="DD-MM-YYYY"
                    placeholder="dd-mm-yyyy"
                  />
                </div>
              </div>

            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="create-staff-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : "Save Staff"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateStaff;
