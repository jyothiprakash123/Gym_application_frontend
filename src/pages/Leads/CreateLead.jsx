import { useState, useContext, useEffect } from "react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import { sanitizePhone, isValidPhone, validateEmail } from "../../utils/validation";
import { toLocalDateStr } from "../../utils/dateUtils";
import {
  FormPage,
  FormSection,
  Field,
  FieldRow,
  Input,
  Select,
  TextArea,
  Calendar,
} from "../../components/ui";

const LEAD_STATUS_OPTIONS = [
  { value: "New", label: "New" },
  { value: "Contacted", label: "Contacted" },
  { value: "Follow-up", label: "Follow-up" },
  { value: "Trial", label: "Trial" },
  { value: "Converted", label: "Converted" },
  { value: "Lost", label: "Lost" },
];

const LEAD_SOURCE_OPTIONS = [
  { value: "Website", label: "Website" },
  { value: "Walk-in", label: "Walk-in" },
  { value: "Referral", label: "Referral" },
  { value: "Social Media", label: "Social Media" },
];

const CreateLead = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || user?.role_name || "";
  const { selectedGym, selectedBranch } = useContext(AppContext);

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedGymForBranch, setSelectedGymForBranch] = useState(selectedGym || "");

  const [formData, setFormData] = useState({
    branch_id: selectedBranch || "",
    full_name: "",
    email: "",
    phone: "",
    status: "New",
    source: "Website",
    interest_in: "",
    notes: "",
    follow_up_date: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      setFormData({
        branch_id: initialData.branch_id || selectedBranch || "",
        full_name: initialData.full_name ? `${initialData.full_name} (Copy)` : "",
        email: initialData.email || "",
        phone: initialData.phone || "",
        status: "New",
        source: initialData.source || "Website",
        interest_in: initialData.interest_in || "",
        notes: initialData.notes || "",
        follow_up_date: initialData.follow_up_date ? toLocalDateStr(initialData.follow_up_date) : "",
      });
      if (initialData.gym_id) setSelectedGymForBranch(initialData.gym_id);
    } else {
      setFormData({
        branch_id: selectedBranch || "",
        full_name: "",
        email: "",
        phone: "",
        status: "New",
        source: "Website",
        interest_in: "",
        notes: "",
        follow_up_date: "",
      });
      setSelectedGymForBranch(selectedGym || "");
    }
    setError("");
    setErrors({});
    if (userRole === "system-admin" || userRole === "super-admin") {
      api
        .get("/gyms?limit=100")
        .then((res) => setGyms(res.data.data.gyms || []))
        .catch((err) => console.error(err));
    }
  }, [isOpen, selectedBranch, selectedGym, initialData, userRole]);

  useEffect(() => {
    if (!isOpen) return;
    if (selectedGymForBranch) {
      api
        .get(`/branches?gymId=${selectedGymForBranch}&limit=100`)
        .then((res) => setBranches(res.data.data.branches || []))
        .catch((err) => console.error(err));
    } else {
      setBranches([]);
    }
  }, [isOpen, selectedGymForBranch]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;
    if (name === "phone") {
      finalValue = sanitizePhone(value);
      if (finalValue && finalValue.length < 10) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must be exactly 10 digits" }));
      } else if (finalValue && !isValidPhone(finalValue)) {
        setErrors((prev) => ({ ...prev, phone: "Phone number must start with 6, 7, 8, or 9" }));
      } else {
        setErrors((prev) => {
          const next = { ...prev };
          delete next.phone;
          return next;
        });
      }
    } else if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    setFormData((prev) => ({ ...prev, [name]: finalValue }));
  };

  const handleSubmit = async () => {
    setError("");
    const newErrors = {};

    if (!formData.full_name || !formData.full_name.trim()) {
      newErrors.full_name = "Full name is required";
    }

    const cleanPhone = sanitizePhone(formData.phone);
    if (!cleanPhone) {
      newErrors.phone = "Phone number is required";
    } else if (cleanPhone.length < 10) {
      newErrors.phone = "Phone number must be exactly 10 digits";
    } else if (!isValidPhone(cleanPhone)) {
      newErrors.phone = "Phone number must start with 6, 7, 8, or 9";
    }

    if (formData.email && formData.email.trim() && !validateEmail(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setError("Please fix the validation error(s) below");
      return;
    }

    setLoading(true);
    try {
      await api.post("/leads", {
        ...formData,
        phone: cleanPhone || null,
        follow_up_date: formData.follow_up_date || null,
      });
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to create lead");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title={initialData ? "Duplicate Lead" : "Add Lead"}
      subtitle="Create a new lead"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save"
      loading={loading}
      error={error}
    >
      <FormSection title="Lead Information">
        {(userRole === "system-admin" || userRole === "super-admin") && (
          <Select
            label="Gym"
            required
            placeholder="Select a Gym"
            value={selectedGymForBranch}
            options={gyms.map((g) => ({ value: g.id, label: g.name }))}
            onChange={(e) => {
              setSelectedGymForBranch(e.target.value);
              setFormData((prev) => ({ ...prev, branch_id: "" }));
            }}
          />
        )}

        <Select
          label="Branch"
          name="branch_id"
          required
          placeholder="Select a Branch"
          value={formData.branch_id}
          options={branches.map((b) => ({ value: b.id, label: b.name }))}
          onChange={handleChange}
        />

        <Input
          label="Full Name"
          name="full_name"
          required
          placeholder="Enter full name"
          value={formData.full_name}
          error={errors.full_name}
          onChange={handleChange}
        />

        <FieldRow>
          <Input
            label="Email"
            name="email"
            type="email"
            placeholder="lead@example.com"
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
            label="Status"
            name="status"
            value={formData.status}
            options={LEAD_STATUS_OPTIONS}
            onChange={handleChange}
          />
          <Select
            label="Source"
            name="source"
            value={formData.source}
            options={LEAD_SOURCE_OPTIONS}
            onChange={handleChange}
          />
        </FieldRow>

        <Field label="Follow-up Date">
          <Calendar
            value={formData.follow_up_date}
            onChange={(val) => setFormData((prev) => ({ ...prev, follow_up_date: val }))}
            allowRange={false}
            allowClear={true}
            asString={true}
            fullWidth={true}
            displayFormat="DD-MM-YYYY"
            placeholder="Select follow-up date"
          />
        </Field>

        <Input
          label="Interest In"
          name="interest_in"
          placeholder="e.g. Yoga, Weightlifting"
          value={formData.interest_in}
          onChange={handleChange}
        />

        <TextArea
          label="Notes"
          name="notes"
          rows={3}
          placeholder="Additional details..."
          value={formData.notes}
          onChange={handleChange}
        />
      </FormSection>
    </FormPage>
  );
};

export default CreateLead;
