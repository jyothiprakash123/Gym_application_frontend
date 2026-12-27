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
} from "../../components/ui";

const STAFF_ROLES = [
  { value: "trainer", label: "Trainer" },
  { value: "front-desk", label: "Front-desk" },
  { value: "admin", label: "Admin" },
];

const CreateStaff = ({ isOpen, onClose, onSuccess, initialData = null }) => {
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
  });

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, userRole]);

  useEffect(() => {
    if (!isOpen || userRole !== "system-admin" || !formData.gymId) return;
    api
      .get("/branches", { params: { limit: 1000, gymId: formData.gymId } })
      .then((res) => {
        const branchList = res.data.data.branches || [];
        setBranches(branchList);
        if (branchList.length > 0) {
          setFormData((prev) => ({ ...prev, branchId: branchList[0].id }));
        }
      })
      .catch((err) => console.error("Failed to fetch branches", err));
  }, [formData.gymId, isOpen, userRole]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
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
        joiningDate: initialData.joining_date ? toLocalDateStr(initialData.joining_date) : "",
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
  }, [isOpen, initialData, user?.branch_id]);

  const validatePassword = (pwd) => {
    if (!pwd) return "Password is required";
    if (pwd.length < 8) return "Password must be at least 8 characters long";
    if (!/[A-Z]/.test(pwd)) return "Must contain at least one uppercase letter (A-Z)";
    if (!/[a-z]/.test(pwd)) return "Must contain at least one lowercase letter (a-z)";
    if (!/[0-9]/.test(pwd)) return "Must contain at least one number (0-9)";
    if (!/[^A-Za-z0-9]/.test(pwd)) return "Must contain at least one special character (!@#$%^&*)";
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
    const newErrors = {};

    const targetBranchId = formData.branchId || user?.branch_id;
    if (!targetBranchId) newErrors.branchId = "Please select a branch";
    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required";

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!validateEmail(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    const cleanPhone = sanitizePhone(formData.phone);
    if (!cleanPhone) {
      newErrors.phone = "Phone number is required";
    } else if (cleanPhone.length < 10) {
      newErrors.phone = "Phone number must be exactly 10 digits";
    } else if (!isValidPhone(cleanPhone)) {
      newErrors.phone = "Phone number must start with 6, 7, 8, or 9";
    }

    if (!formData.role) newErrors.role = "Role is required";

    const pwdError = validatePassword(formData.password);
    if (pwdError) newErrors.password = pwdError;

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
    } catch (err) {
      console.error("Failed to create staff:", err);
      setError(err.response?.data?.message || "Failed to create staff");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Add Staff"
      subtitle="Create staff and configure login credentials"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save Staff"
      loading={loading}
      error={error}
    >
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
            error={errors.branchId}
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
          error={errors.fullName}
          onChange={handleChange}
        />

        <FieldRow>
          <Input
            label="Email (Login ID)"
            name="email"
            type="email"
            required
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
            required
            value={formData.role}
            error={errors.role}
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
          label="Password (Login Credentials)"
          htmlFor="create-staff-password"
          required
          error={errors.password}
          hint="Min 8 chars with uppercase, lowercase, number, and symbol."
        >
          <div style={{ position: "relative" }}>
            <input
              id="create-staff-password"
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              placeholder="Enter strong password"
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
      </FormSection>
    </FormPage>
  );
};

export default CreateStaff;
