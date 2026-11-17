import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import DatePicker from "../../components/ui/DatePicker";
import { sanitizePhone, isValidPhone } from "../../utils/validation";
import { Eye, EyeOff } from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const EditStaff = ({ isOpen, staffId, onClose, onSuccess }) => {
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
    isActive: true,
  });

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  // Fetch Gyms on open
  useEffect(() => {
    if (isOpen) {
      const fetchInitial = async () => {
        try {
          if (userRole === "system-admin") {
            const res = await api.get("/gyms", { params: { limit: 1000 } });
            setGyms(res.data.data.gyms || []);
          }
          if (userRole === "system-admin" || userRole === "super-admin") {
            const resBranches = await api.get("/branches", { params: { limit: 1000 } });
            setBranches(resBranches.data.data.branches || []);
          }
        } catch (err) {
          console.error("Failed to fetch gyms/branches", err);
        }
      };
      fetchInitial();
    }
  }, [isOpen, userRole]);

  // Fetch branches when Gym is selected or loaded
  useEffect(() => {
    if (formData.gymId && userRole === "system-admin") {
      const fetchBranches = async () => {
        try {
          const res = await api.get("/branches", { 
            params: { limit: 1000, gymId: formData.gymId } 
          });
          setBranches(res.data.data.branches || []);
        } catch (err) {
          console.error("Failed to fetch branches", err);
        }
      };
      fetchBranches();
    }
  }, [formData.gymId, userRole]);

  // Fetch Staff Details
  useEffect(() => {
    if (isOpen && staffId) {
      const fetchStaff = async () => {
        try {
          setFetching(true);
          setError("");
          setErrors({});
          const res = await api.get(`/staff/${staffId}`);
          const staff = res.data.data.staff;
          
          setFormData({
            gymId: staff.gym_id || "",
            branchId: staff.branch_id || "",
            fullName: staff.full_name || "",
            email: staff.email || "",
            phone: staff.phone || "",
            role: staff.role_name ? staff.role_name.toLowerCase() : "trainer",
            password: "",
            designation: staff.designation || "",
            salary: staff.salary || "",
            joiningDate: staff.joining_date ? staff.joining_date.split('T')[0] : "",
            isActive: Boolean(staff.is_active),
          });
        } catch (err) {
          console.error("Failed to fetch staff details:", err);
          setError("Failed to load staff details");
        } finally {
          setFetching(false);
        }
      };
      fetchStaff();
    }
  }, [isOpen, staffId]);

  if (!isOpen) return null;

  const validatePassword = (pwd) => {
    if (!pwd) return null; // Optional on edit
    if (pwd.length < 8) return "Password must be at least 8 characters long";
    if (!/[A-Z]/.test(pwd)) return "Password must contain at least one uppercase letter (A-Z)";
    if (!/[a-z]/.test(pwd)) return "Password must contain at least one lowercase letter (a-z)";
    if (!/[0-9]/.test(pwd)) return "Password must contain at least one number (0-9)";
    if (!/[^A-Za-z0-9]/.test(pwd)) return "Password must contain at least one special character (!@#$%^&*)";
    return null;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let finalValue = type === "checkbox" ? checked : value;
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
    }
    if (name === "password" && value) {
      const pwdError = validatePassword(value);
      if (pwdError) {
        setErrors((prev) => ({ ...prev, password: pwdError }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.branchId) {
      setError("Please select a branch");
      return;
    }

    if (!formData.fullName.trim()) {
      setError("Full name is required");
      return;
    }

    const newErrors = {};

    const cleanPhone = sanitizePhone(formData.phone);
    if (!cleanPhone) {
      newErrors.phone = "Phone number is required";
    } else if (cleanPhone.length < 10) {
      newErrors.phone = "Phone number must be exactly 10 digits";
    } else if (!isValidPhone(cleanPhone)) {
      newErrors.phone = "Phone number must start with 6, 7, 8, or 9";
    }

    if (formData.salary !== "" && formData.salary !== null && formData.salary !== undefined) {
      const numSalary = Number(formData.salary);
      if (isNaN(numSalary) || numSalary < 0) {
        newErrors.salary = "Salary cannot be negative";
      }
    }

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        newErrors.email = "Please enter a valid email address";
      }
    }

    if (formData.password) {
      const pwdError = validatePassword(formData.password);
      if (pwdError) {
        newErrors.password = pwdError;
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setError("Please fix the validation error(s) below");
      return;
    }

    try {
      setLoading(true);

      await api.put(`/staff/${staffId}`, {
        branchId: formData.branchId,
        fullName: formData.fullName.trim(),
        email: formData.email.trim() ? formData.email.trim().toLowerCase() : null,
        phone: cleanPhone,
        role: formData.role,
        password: formData.password ? formData.password : undefined,
        designation: formData.designation.trim() || null,
        salary: formData.salary || null,
        joiningDate: formData.joiningDate || null,
        isActive: formData.isActive,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to update staff:", error);
      setError(
        error.response?.data?.message || "Failed to update staff"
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
            <h2>Edit Staff</h2>
            <p>Update staff details and access roles</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {fetching ? (
            <div className="loading-message">Loading details...</div>
          ) : (
            <form id="edit-staff-form" onSubmit={handleSubmit}>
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
                      className="form-select"
                      disabled={userRole === "system-admin" && !formData.gymId}
                    >
                      <option value="">Select a Branch</option>
                      {branches
                        .filter(b => userRole === "system-admin" ? b.gym_id === formData.gymId : true)
                        .map(b => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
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
                  />
                </div>

                <div className="form-group full-width">
                  <label>Email (Login ID)</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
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
                  <label>Role</label>
                  <select
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    className="form-select"
                  >
                    <option value="trainer">Trainer</option>
                    <option value="front-desk">Front-desk</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Reset Password (optional)</label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="Leave blank to keep existing password"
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
                  {errors.password && <span className="field-error-message">{errors.password}</span>}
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

                <div className="form-group full-width" style={{ marginTop: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleChange}
                      style={{ width: '18px', height: '18px' }}
                    />
                    <span style={{ fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>Staff is Active (login enabled)</span>
                  </label>
                </div>

              </div>
            </form>
          )}
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="edit-staff-form" className="submit-button" disabled={loading || fetching}>
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditStaff;
