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
  Checkbox,
  Button,
  Skeleton,
} from "../../components/ui";
import GymLogoField from "../Gyms/GymLogoField";
import { sanitizePhone, isValidPhone, validateEmail } from "../../utils/validation";
import { getTodayDateStr, toLocalDateStr, formatDisplayDate } from "../../utils/dateUtils";

const EditMember = ({ isOpen, onClose, onSuccess, memberId }) => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    fullName: "",
    email: "",
    phone: "",
    joinDate: "",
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
    isActive: true,
  });

  const [branches, setBranches] = useState([]);
  const [gyms, setGyms] = useState([]);
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [activeTab, setActiveTab] = useState("details");

  const [achievements, setAchievements] = useState([]);
  const [stats, setStats] = useState(null);
  const [fetchingAchievements, setFetchingAchievements] = useState(false);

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
    setActiveTab("details");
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

  useEffect(() => {
    const fetchMember = async () => {
      if (!memberId) return;
      try {
        setFetching(true);
        setError("");
        setErrors({});
        const response = await api.get(`/members/${memberId}`);
        const member = response.data.data.member;

        setFormData({
          gymId: member.gym_id || "",
          branchId: member.branch_id || "",
          fullName: member.full_name || "",
          email: member.email || "",
          phone: member.phone || "",
          joinDate: member.join_date ? toLocalDateStr(member.join_date) : "",
          dateOfBirth: member.date_of_birth ? toLocalDateStr(member.date_of_birth) : "",
          gender: member.gender || "",
          country: member.country || "India",
          state: member.state || "",
          city: member.city || "",
          address: member.address || "",
          pincode: member.pincode || "",
          profilePhotoUrl: member.profile_photo_url || "",
          emergencyContactName: member.emergency_contact_name || "",
          emergencyContactPhone: member.emergency_contact_phone || "",
          healthNotes: member.health_notes || "",
          isActive: member.is_active,
        });
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load member details");
      } finally {
        setFetching(false);
      }
    };

    if (isOpen && memberId) {
      fetchMember();
    }
  }, [isOpen, memberId]);

  useEffect(() => {
    const fetchAchievements = async () => {
      if (!memberId || activeTab !== "achievements") return;
      try {
        setFetchingAchievements(true);
        const res = await api.get(`/members/${memberId}/achievements`);
        setAchievements(res.data.data.achievements || []);
        setStats(res.data.data.stats || null);
      } catch (err) {
        console.error("Failed to fetch achievements", err);
      } finally {
        setFetchingAchievements(false);
      }
    };

    fetchAchievements();
  }, [activeTab, memberId]);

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
    const { name, value, type, checked } = e.target;
    let finalValue = type === "checkbox" ? checked : value;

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
    if (activeTab !== "details") return;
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

    if (formData.dateOfBirth && formData.dateOfBirth > getTodayDateStr()) {
      newErrors.dateOfBirth = "Date of birth cannot be in the future";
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

      await api.put(`/members/${memberId}`, {
        gymId: userRole === "system-admin" ? formData.gymId : undefined,
        branchId:
          userRole === "system-admin" || userRole === "super-admin"
            ? formData.branchId
            : undefined,
        fullName: formData.fullName.trim(),
        email: formData.email.trim() || null,
        phone: cleanPhone,
        joinDate: formData.joinDate || null,
        dateOfBirth: formData.dateOfBirth || null,
        gender: formData.gender || null,
        country: formData.country.trim() || "India",
        state: formData.state.trim(),
        city: formData.city.trim(),
        address: formData.address.trim(),
        pincode: formData.pincode.trim(),
        profilePhotoUrl: formData.profilePhotoUrl,
        emergencyContactName: formData.emergencyContactName.trim() || null,
        emergencyContactPhone: cleanEmerPhone || null,
        healthNotes: formData.healthNotes.trim() || null,
        isActive: formData.isActive,
      });

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to update member:", err);
      setError(err.response?.data?.message || "Failed to update member");
    } finally {
      setLoading(false);
    }
  };

  const availableBranches = branches.filter((b) =>
    userRole === "system-admin" ? b.gym_id === formData.gymId : true
  );

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title={formData.fullName || "Member Details"}
      subtitle={
        activeTab === "details"
          ? "Update member profile and status"
          : "Attendance stats and earned badges"
      }
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel={loading ? "Updating..." : "Save"}
      cancelLabel="Close"
      loading={loading}
      submitDisabled={fetching}
      hideFooter={activeTab !== "details"}
      error={activeTab === "details" ? error : ""}
    >
      <div
        role="tablist"
        aria-label="Member sections"
        style={{
          display: "flex",
          gap: "8px",
          borderBottom: "1px solid var(--border-subtle, #e2e8f0)",
          paddingBottom: "8px",
        }}
      >
        <Button
          size="sm"
          variant={activeTab === "details" ? "primary" : "ghost"}
          onClick={() => setActiveTab("details")}
        >
          Details
        </Button>
        <Button
          size="sm"
          variant={activeTab === "achievements" ? "primary" : "ghost"}
          onClick={() => setActiveTab("achievements")}
        >
          Achievements
        </Button>
      </div>

      {activeTab === "details" &&
        (fetching ? (
          <FormSection>
            <Skeleton style={{ height: 64, width: "100%" }} />
            <Skeleton style={{ height: 40, width: "100%" }} />
            <Skeleton style={{ height: 40, width: "100%" }} />
            <Skeleton style={{ height: 40, width: "100%" }} />
          </FormSection>
        ) : (
          <>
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

              {(userRole === "system-admin" || userRole === "super-admin") && (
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
                      value={formData.state || ""}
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
                    value={formData.state || ""}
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

            <FormSection title="Emergency, Health & Status">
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

              <Checkbox
                label="Is Active"
                name="isActive"
                checked={Boolean(formData.isActive)}
                onChange={handleChange}
              />
            </FormSection>
          </>
        ))}

      {activeTab === "achievements" &&
        (fetchingAchievements ? (
          <FormSection>
            <Skeleton style={{ height: 72, width: "100%" }} />
            <Skeleton style={{ height: 64, width: "100%" }} />
          </FormSection>
        ) : (
          <>
            <FormSection title="Attendance Stats">
              <FieldRow cols={2}>
                <div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    Total Visits
                  </div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 600,
                      color: "var(--text-primary)",
                    }}
                  >
                    {stats?.totalAttendance || 0}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    Last Visit
                  </div>
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: 600,
                      color: "var(--text-primary)",
                    }}
                  >
                    {stats?.lastCheckIn
                      ? formatDisplayDate(stats.lastCheckIn)
                      : "Never"}
                  </div>
                </div>
              </FieldRow>
            </FormSection>

            <FormSection title="Earned Badges">
              {achievements.length === 0 ? (
                <p
                  style={{
                    color: "var(--text-muted)",
                    fontStyle: "italic",
                    margin: 0,
                  }}
                >
                  No achievements earned yet.
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {achievements.map((ach) => (
                    <div
                      key={ach.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 14,
                        padding: 14,
                        backgroundColor: "var(--bg-surface, var(--card-bg))",
                        border: "1px solid var(--border-subtle, var(--border))",
                        borderRadius: 10,
                      }}
                    >
                      <div style={{ fontSize: 30 }}>{ach.icon}</div>
                      <div>
                        <h4
                          style={{
                            margin: "0 0 4px 0",
                            color: "var(--text-primary)",
                            fontSize: 15,
                          }}
                        >
                          {ach.title}
                        </h4>
                        <p
                          style={{
                            margin: 0,
                            color: "var(--text-secondary)",
                            fontSize: 13,
                          }}
                        >
                          {ach.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </FormSection>
          </>
        ))}
    </FormPage>
  );
};

export default EditMember;
