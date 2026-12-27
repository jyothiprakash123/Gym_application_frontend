import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import {
  FormPage,
  FormSection,
  Field,
  FieldRow,
  Input,
  TextArea,
  Select,
  SearchableSelect,
  Calendar,
} from "../../components/ui";
import GymLogoField from "../Gyms/GymLogoField";
import { sanitizePhone, isValidPhone, validateEmail } from "../../utils/validation";
import { getTodayDateStr, toLocalDateStr } from "../../utils/dateUtils";

const CreateMember = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    fullName: "",
    email: "",
    phone: "",
    joinDate: getTodayDateStr(),
    dateOfBirth: "",
    gender: "",
    country: "India",
    state: "",
    city: "",
    address: "",
    pincode: "",
    profilePhotoUrl: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    healthNotes: "",
  });

  const [branches, setBranches] = useState([]);
  const [gyms, setGyms] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    const fetchData = async () => {
      try {
        if (userRole === "system-admin" || userRole === "super-admin") {
          const resBranches = await api.get("/branches", { params: { limit: 1000 } });
          setBranches(resBranches.data.data?.branches || []);
        }
        if (userRole === "system-admin") {
          const resGyms = await api.get("/gyms", { params: { limit: 1000 } });
          setGyms(resGyms.data.data?.gyms || []);
        }
        const resCountries = await api.get("/locations/countries");
        setCountries(resCountries.data.data?.countries || []);
      } catch (err) {
        console.error("Failed to fetch data", err);
      }
    };
    fetchData();
  }, [isOpen, userRole]);

  useEffect(() => {
    if (!isOpen || !formData.country) {
      setStates([]);
      return;
    }
    const fetchStates = async () => {
      try {
        const res = await api.get("/locations/states", {
          params: { countryName: formData.country },
        });
        setStates(res.data.data?.states || []);
      } catch (err) {
        console.error("Failed to fetch states:", err);
        setStates([]);
      }
    };
    fetchStates();
  }, [isOpen, formData.country]);

  // Reset or prefill only when modal opens or initialData changes (not when options load)
  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      const rawDob = initialData.dateOfBirth || initialData.date_of_birth || "";
      const rawJoin = initialData.joinDate || initialData.join_date || "";
      setFormData({
        gymId: initialData.gymId || initialData.gym_id || "",
        branchId: initialData.branchId || initialData.branch_id || "",
        fullName: initialData.fullName || initialData.full_name || "",
        email: initialData.email || "",
        phone: initialData.phone || "",
        joinDate: rawJoin ? toLocalDateStr(rawJoin) : getTodayDateStr(),
        dateOfBirth: rawDob ? toLocalDateStr(rawDob) : "",
        gender: initialData.gender || "",
        country: initialData.country || "India",
        state: initialData.state || "",
        city: initialData.city || "",
        address: initialData.address || "",
        pincode: initialData.pincode || "",
        profilePhotoUrl: initialData.profilePhotoUrl || initialData.profile_photo_url || "",
        emergencyContactName: initialData.emergencyContactName || initialData.emergency_contact_name || "",
        emergencyContactPhone: initialData.emergencyContactPhone || initialData.emergency_contact_phone || "",
        healthNotes: initialData.healthNotes || initialData.health_notes || "",
      });
    } else {
      setFormData({
        gymId: "",
        branchId: "",
        fullName: "",
        email: "",
        phone: "",
        joinDate: getTodayDateStr(),
        dateOfBirth: "",
        gender: "",
        country: "India",
        state: "",
        city: "",
        address: "",
        pincode: "",
        profilePhotoUrl: "",
        emergencyContactName: "",
        emergencyContactPhone: "",
        healthNotes: "",
      });
    }
    setError("");
    setErrors({});
  }, [isOpen, initialData]);

  // Auto-select default gym / single branch when options arrive without wiping user input
  useEffect(() => {
    if (!isOpen) return;
    setFormData((prev) => {
      let nextGymId = prev.gymId;
      if (userRole === "system-admin" && !nextGymId && gyms.length > 0) {
        nextGymId = gyms[0].id;
      }
      const availableBranches = branches.filter((b) =>
        userRole === "system-admin" ? b.gym_id === nextGymId : true
      );
      let nextBranchId = prev.branchId;
      if (!nextBranchId && availableBranches.length === 1) {
        nextBranchId = availableBranches[0].id;
      }
      if (nextGymId === prev.gymId && nextBranchId === prev.branchId) {
        return prev;
      }
      return { ...prev, gymId: nextGymId, branchId: nextBranchId };
    });
  }, [isOpen, userRole, gyms, branches, formData.gymId]);

  const validatePhoneField = (name, value) => {
    const label = name === "phone" ? "Phone number" : "Emergency contact phone";
    if (!value) {
      return name === "phone" ? `${label} is required` : null;
    }
    if (value.length < 10) {
      return `${label} must be exactly 10 digits`;
    }
    if (!isValidPhone(value)) {
      return `${label} must start with 6, 7, 8, or 9`;
    }
    return null;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;

    if (name === "phone" || name === "emergencyContactPhone") {
      finalValue = sanitizePhone(value);
      const errMsg = validatePhoneField(name, finalValue);
      setErrors((prev) => {
        const next = { ...prev };
        if (errMsg) next[name] = errMsg;
        else delete next[name];
        return next;
      });
    }

    setFormData((prev) => {
      const next = { ...prev, [name]: finalValue };
      if (name === "gymId") {
        next.branchId = "";
      }
      return next;
    });
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (name === "phone" || name === "emergencyContactPhone") {
      const errMsg = validatePhoneField(name, value);
      if (errMsg) {
        setErrors((prev) => ({ ...prev, [name]: errMsg }));
      }
    }
  };

  const handleSubmit = async () => {
    setError("");

    if (userRole === "system-admin" && !formData.gymId) {
      setError("Please select a gym");
      return;
    }

    if ((userRole === "system-admin" || userRole === "super-admin") && !formData.branchId) {
      setError("Please select a branch");
      return;
    }

    if (!formData.fullName.trim()) {
      setError("Full name is required");
      return;
    }

    if (!formData.joinDate) {
      setError("Date of join is required");
      return;
    }

    const newErrors = {};

    const cleanPhone = sanitizePhone(formData.phone);
    const phoneErr = validatePhoneField("phone", cleanPhone);
    if (phoneErr) newErrors.phone = phoneErr;

    let cleanEmerPhone = "";
    if (formData.emergencyContactPhone && formData.emergencyContactPhone.trim()) {
      cleanEmerPhone = sanitizePhone(formData.emergencyContactPhone);
      const emerErr = validatePhoneField("emergencyContactPhone", cleanEmerPhone);
      if (emerErr) newErrors.emergencyContactPhone = emerErr;
    }

    if (formData.dateOfBirth) {
      const todayStr = getTodayDateStr();
      if (formData.dateOfBirth > todayStr) {
        newErrors.dateOfBirth = "Date of birth cannot be in the future";
      }
    }

    if (formData.email && formData.email.trim() && !validateEmail(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setError("Please fix the validation error(s) below");
      return;
    }

    try {
      setLoading(true);

      const payload = {
        gymId: userRole === "system-admin" ? formData.gymId : undefined,
        branchId: formData.branchId || undefined,
        fullName: formData.fullName.trim(),
        email: formData.email.trim() || null,
        phone: cleanPhone,
        joinDate: formData.joinDate || null,
        dateOfBirth: formData.dateOfBirth || null,
        gender: formData.gender || null,
        country: formData.country.trim() || "India",
        state: formData.state.trim() || null,
        city: formData.city.trim() || null,
        address: formData.address.trim() || null,
        pincode: formData.pincode.trim() || null,
        profilePhotoUrl: formData.profilePhotoUrl || null,
        emergencyContactName: formData.emergencyContactName.trim() || null,
        emergencyContactPhone: cleanEmerPhone || null,
        healthNotes: formData.healthNotes.trim() || null,
      };

      if (initialData?.leadId) {
        await api.post(`/leads/${initialData.leadId}/convert`, payload);
      } else {
        await api.post("/members", payload);
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to create member:", err);
      setError(err.response?.data?.message || "Failed to create member");
    } finally {
      setLoading(false);
    }
  };

  const availableBranches = branches.filter((b) =>
    userRole === "system-admin" ? b.gym_id === formData.gymId : true
  );

  const title = initialData?.leadId
    ? "Convert Lead to Member"
    : initialData
      ? "Duplicate Member"
      : "Add Member";

  const subtitle = initialData?.leadId
    ? "Review lead details and complete member registration"
    : initialData
      ? "Review prefilled details and create member"
      : "Create a new member";

  const submitLabel = loading
    ? "Saving..."
    : initialData?.leadId
      ? "Convert to Member"
      : initialData
        ? "Duplicate Member"
        : "Save";

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title={title}
      subtitle={subtitle}
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={submitLabel}
      cancelLabel="Close"
      loading={loading}
      error={error}
    >
      <FormSection title="Member Profile">
        <GymLogoField
          label="Profile Photo"
          placeholderIcon="fa-solid fa-user"
          uploadLabel="Upload Photo"
          changeLabel="Change Photo"
          value={formData.profilePhotoUrl}
          onChange={(profilePhotoUrl) =>
            setFormData((prev) => ({ ...prev, profilePhotoUrl }))
          }
          disabled={loading}
        />

        {userRole === "system-admin" && (
          <Select
            label="Gym"
            name="gymId"
            required
            value={formData.gymId}
            onChange={handleChange}
            placeholder="Select a Gym"
            options={gyms.map((g) => ({ value: g.id, label: g.name }))}
          />
        )}

        {(userRole === "system-admin" || userRole === "super-admin") &&
          availableBranches.length > 1 && (
            <Select
              label="Branch"
              name="branchId"
              required
              value={formData.branchId}
              onChange={handleChange}
              disabled={userRole === "system-admin" && !formData.gymId}
              placeholder="Select a Branch"
              options={availableBranches.map((b) => ({
                value: b.id,
                label: b.name,
              }))}
            />
          )}

        <Input
          label="Full Name"
          name="fullName"
          required
          value={formData.fullName}
          onChange={handleChange}
          placeholder="Enter full name"
        />

        <FieldRow cols={2}>
          <Input
            label="Email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="member@example.com"
            error={errors.email}
          />
          <Input
            label="Phone"
            type="tel"
            name="phone"
            required
            value={formData.phone}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="10-digit mobile number"
            error={errors.phone}
          />
        </FieldRow>

        <FieldRow cols={2}>
          <Field label="Date of Join" required>
            <Calendar
              value={formData.joinDate}
              onChange={(val) =>
                setFormData((prev) => ({ ...prev, joinDate: val }))
              }
              allowRange={false}
              allowClear={false}
              asString={true}
              fullWidth={true}
              displayFormat="DD-MM-YYYY"
              placeholder="dd-mm-yyyy"
            />
          </Field>
          <Field label="Date of Birth" error={errors.dateOfBirth}>
            <Calendar
              value={formData.dateOfBirth}
              onChange={(val) =>
                setFormData((prev) => ({ ...prev, dateOfBirth: val }))
              }
              allowRange={false}
              allowClear={true}
              asString={true}
              fullWidth={true}
              align="right"
              maxDate={getTodayDateStr()}
              displayFormat="DD-MM-YYYY"
              placeholder="dd-mm-yyyy"
              showPresets={false}
            />
          </Field>
        </FieldRow>

        <Select
          label="Gender"
          name="gender"
          value={formData.gender}
          onChange={handleChange}
          placeholder="Select..."
          options={[
            { value: "Male", label: "Male" },
            { value: "Female", label: "Female" },
            { value: "Other", label: "Other" },
          ]}
        />
      </FormSection>

      <FormSection title="Address">
        <FieldRow cols={2}>
          <Field label="Country">
            <SearchableSelect
              value={formData.country}
              onChange={(val) =>
                setFormData((prev) => ({ ...prev, country: val, state: "" }))
              }
              options={countries.map((c) => ({ value: c.name, label: c.name }))}
              placeholder="Select a Country"
              searchPlaceholder="Search country..."
            />
          </Field>
          {states.length > 0 ? (
            <Field label="State">
              <SearchableSelect
                value={formData.state}
                onChange={(val) =>
                  setFormData((prev) => ({ ...prev, state: val }))
                }
                options={states.map((s) => ({ value: s.name, label: s.name }))}
                placeholder="Select a State"
                searchPlaceholder="Search state..."
              />
            </Field>
          ) : (
            <Input
              label="State"
              name="state"
              value={formData.state}
              onChange={handleChange}
              placeholder="Enter state / province"
            />
          )}
        </FieldRow>

        <FieldRow cols={2}>
          <Input
            label="City"
            name="city"
            value={formData.city}
            onChange={handleChange}
            placeholder="Madurai"
          />
          <Input
            label="Pincode / Postal Code"
            name="pincode"
            value={formData.pincode}
            onChange={handleChange}
            placeholder="e.g. 636001"
            maxLength={10}
          />
        </FieldRow>

        <TextArea
          label="Address"
          name="address"
          rows={2}
          value={formData.address}
          onChange={handleChange}
          placeholder="Street, building, landmark..."
        />
      </FormSection>

      <FormSection title="Emergency & Health">
        <FieldRow cols={2}>
          <Input
            label="Emergency Contact Name"
            name="emergencyContactName"
            value={formData.emergencyContactName}
            onChange={handleChange}
            placeholder="Contact Name"
          />
          <Input
            label="Emergency Contact Phone"
            type="tel"
            name="emergencyContactPhone"
            value={formData.emergencyContactPhone}
            onChange={handleChange}
            onBlur={handleBlur}
            placeholder="10-digit mobile (optional)"
            error={errors.emergencyContactPhone}
          />
        </FieldRow>

        <TextArea
          label="Health Notes"
          name="healthNotes"
          rows={2}
          value={formData.healthNotes}
          onChange={handleChange}
          placeholder="Any medical conditions or notes"
        />
      </FormSection>
    </FormPage>
  );
};

export default CreateMember;
