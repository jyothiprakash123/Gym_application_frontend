import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { sanitizePhone, isValidPhone, validateEmail } from "../../utils/validation";
import { toLocalDateStr } from "../../utils/dateUtils";
import { Eye, EyeOff } from "lucide-react";
import {
  FormPage,
  FormSection,
  Field,
  FieldRow,
  Input,
  Select,
  Calendar,
  Checkbox,
} from "../../components/ui";

const STAFF_ROLES = [
  { value: "trainer", label: "Trainer" },
  { value: "front-desk", label: "Front-desk" },
  { value: "admin", label: "Admin" },
];

const EditStaff = ({ isOpen, staffId, onClose, onSuccess }) => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || user?.role_name || "";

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

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, userRole]);

  useEffect(() => {
    if (!formData.gymId || userRole !== "system-admin") return;
    api
      .get("/branches", { params: { limit: 1000, gymId: formData.gymId } })
      .then((res) => setBranches(res.data.data.branches || []))
      .catch((err) => console.error("Failed to fetch branches", err));
  }, [formData.gymId, userRole]);

  useEffect(() => {
    if (!isOpen || !staffId) return;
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
          salary: staff.salary ?? "",
          joiningDate: staff.joining_date ? toLocalDateStr(staff.joining_date) : "",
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
  }, [isOpen, staffId]);

  const validatePassword = (pwd) => {
    if (!pwd) return null;
    if (pwd.length < 8) return "Password must be at least 8 characters long";
    if (!/[A-Z]/.test(pwd)) return "Must contain at least one uppercase letter (A-Z)";
    if (!/[a-z]/.test(pwd)) return "Must contain at least one lowercase letter (a-z)";
    if (!/[0-9]/.test(pwd)) return "Must contain at least one number (0-9)";
    if (!/[^A-Za-z0-9]/.test(pwd)) return "Must contain at least one special character (!@#$%^&*)";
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
    } else if (name === "password") {
      const pwdError = validatePassword(value);
      setErrors((prev) => {
        const next = { ...prev };
        if (pwdError) next.password = pwdError;
        else delete next.password;
        return next;
      });
    } else if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    setFormData((prev) => ({
      ...prev,
      [name]: finalValue,
      ...(name === "gymId" ? { branchId: "" } : {}),
    }));
  };

  const handleSubmit = async () => {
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

    if (formData.email && formData.email.trim() && !validateEmail(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    if (formData.password) {
      const pwdError = validatePassword(formData.password);
      if (pwdError) newErrors.password = pwdError;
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
    } catch (err) {
      console.error("Failed to update staff:", err);
      setError(err.response?.data?.message || "Failed to update staff");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Edit Staff"
      subtitle="Update staff details and access roles"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save Changes"
      loading={loading || fetching}
      error={error}
    >
      {fetching ? (
        <div style={{ padding: "24px", textAlign: "center", color: "var(--text-secondary)" }}>
          Loading details...
        </div>
      ) : (
        <FormSection title="Staff Profile & Login">
          {userRole === "system-admin" && (
            <Select
              label="Gym"
              name="gymId"
              required
              placeholder="Select a Gym"
              value={formData.gymId}
              options={gyms.map((g) => ({ value: g.id, label: g.name }))}
              onChange={handleChange}
            />
          )}

          {(userRole === "system-admin" || userRole === "super-admin") && (
            <Select
              label="Branch"
              name="branchId"
              required
              placeholder="Select a Branch"
              disabled={userRole === "system-admin" && !formData.gymId}
              value={formData.branchId}
              options={branches
                .filter((b) => (userRole === "system-admin" ? b.gym_id === formData.gymId : true))
                .map((b) => ({ value: b.id, label: b.name }))}
              onChange={handleChange}
            />
          )}

          <Input
            label="Full Name"
            name="fullName"
            required
            placeholder="Enter full name"
            value={formData.fullName}
            onChange={handleChange}
          />

          <FieldRow>
            <Input
              label="Email (Login ID)"
              name="email"
              type="email"
              placeholder="staff@example.com"
              value={formData.email}
              error={errors.email}
              onChange={handleChange}
            />
            <Input
              label="Phone"
              name="phone"
              type="tel"
              required
              maxLength={10}
              placeholder="10-digit mobile number"
              value={formData.phone}
              error={errors.phone}
              onChange={handleChange}
            />
          </FieldRow>

          <FieldRow>
            <Select
              label="Role"
              name="role"
              value={formData.role}
              options={STAFF_ROLES}
              onChange={handleChange}
            />
            <Input
              label="Designation"
              name="designation"
              placeholder="e.g. Senior Trainer"
              value={formData.designation}
              onChange={handleChange}
            />
          </FieldRow>

          <Field
            label="Reset Password (optional)"
            htmlFor="edit-staff-password"
            error={errors.password}
          >
            <div style={{ position: "relative" }}>
              <input
                id="edit-staff-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="new-password"
                placeholder="Leave blank to keep existing password"
                value={formData.password}
                onChange={handleChange}
                className={`ui-input ${errors.password ? "is-error" : ""}`}
                style={{ paddingRight: "40px" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: "10px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--text-secondary)",
                  padding: "4px",
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>

          <FieldRow>
            <Input
              label="Salary (₹)"
              name="salary"
              type="number"
              min="0"
              placeholder="Monthly Salary"
              value={formData.salary}
              error={errors.salary}
              onChange={handleChange}
            />
            <Field label="Joining Date">
              <Calendar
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
            </Field>
          </FieldRow>

          <Checkbox
            name="isActive"
            label="Staff is Active (login enabled)"
            checked={Boolean(formData.isActive)}
            onChange={handleChange}
          />
        </FormSection>
      )}
    </FormPage>
  );
};

export default EditStaff;
