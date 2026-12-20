import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import DatePicker from "../../components/ui/DatePicker";
import SearchableSelect from "../../components/ui/SearchableSelect";
import GymLogoField from "../Gyms/GymLogoField";
import { sanitizePhone, isValidPhone } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const CreateMember = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  useEscapeKey(onClose, isOpen);
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    fullName: "",
    email: "",
    phone: "",
    joinDate: new Date().toISOString().split('T')[0],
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

  // Fetch branches and gyms
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          if (userRole === "system-admin" || userRole === "super-admin") {
            const resBranches = await api.get("/branches", { params: { limit: 1000 } });
            setBranches(resBranches.data.data.branches || []);
          }
          if (userRole === "system-admin") {
            const resGyms = await api.get("/gyms", { params: { limit: 1000 } });
            setGyms(resGyms.data.data.gyms || []);
          }
          const resCountries = await api.get("/locations/countries");
          setCountries(resCountries.data.data?.countries || []);
        } catch (err) {
          console.error("Failed to fetch data", err);
        }
      };
      fetchData();
    }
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

  // Reset or prefill form when panel opens
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        let formattedDob = "";
        if (initialData.dateOfBirth || initialData.date_of_birth) {
          const raw = initialData.dateOfBirth || initialData.date_of_birth;
          formattedDob = raw.includes("T") ? raw.split("T")[0] : raw;
        }

        let formattedJoin = new Date().toISOString().split('T')[0];
        if (initialData.joinDate || initialData.join_date) {
          const rawJ = initialData.joinDate || initialData.join_date;
          formattedJoin = rawJ.includes("T") ? rawJ.split("T")[0] : rawJ;
        }

        setFormData({
          gymId: initialData.gymId || initialData.gym_id || (gyms.length > 0 ? gyms[0].id : ""),
          branchId: initialData.branchId || initialData.branch_id || (branches.length > 0 ? branches[0].id : ""),
          fullName: initialData.fullName || initialData.full_name || "",
          email: initialData.email || "",
          phone: initialData.phone || "",
          joinDate: formattedJoin,
          dateOfBirth: formattedDob,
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
          gymId: gyms.length > 0 ? gyms[0].id : "",
          branchId: branches.length > 0 ? branches[0].id : "",
          fullName: "",
          email: "",
          phone: "",
          joinDate: new Date().toISOString().split('T')[0],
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
    }
  }, [isOpen, branches, gyms, initialData]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;

    // Sanitize mobile / phone to digits only and cap at 10 digits
    if (name === "phone" || name === "emergencyContactPhone") {
      finalValue = sanitizePhone(value);

      if (name === "phone") {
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

      if (name === "emergencyContactPhone") {
        if (finalValue && finalValue.length < 10) {
          setErrors((prev) => ({ ...prev, emergencyContactPhone: "Emergency contact phone must be exactly 10 digits" }));
        } else if (finalValue && !isValidPhone(finalValue)) {
          setErrors((prev) => ({ ...prev, emergencyContactPhone: "Emergency contact phone must start with 6, 7, 8, or 9" }));
        } else {
          setErrors((prev) => {
            const next = { ...prev };
            delete next.emergencyContactPhone;
            return next;
          });
        }
      }
    }

    setFormData((prev) => {
      const newData = { ...prev, [name]: finalValue };
      if (name === "gymId") {
        newData.branchId = ""; // Reset branch when gym changes
      }
      return newData;
    });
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
    } else if (name === "emergencyContactPhone") {
      if (value && value.length < 10) {
        setErrors((prev) => ({ ...prev, emergencyContactPhone: "Emergency contact phone must be exactly 10 digits" }));
      } else if (value && !isValidPhone(value)) {
        setErrors((prev) => ({ ...prev, emergencyContactPhone: "Emergency contact phone must start with 6, 7, 8, or 9" }));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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
    if (!cleanPhone) {
      newErrors.phone = "Phone number is required";
    } else if (cleanPhone.length < 10) {
      newErrors.phone = "Phone number must be exactly 10 digits";
    } else if (!isValidPhone(cleanPhone)) {
      newErrors.phone = "Phone number must start with 6, 7, 8, or 9";
    }

    let cleanEmerPhone = "";
    if (formData.emergencyContactPhone && formData.emergencyContactPhone.trim()) {
      cleanEmerPhone = sanitizePhone(formData.emergencyContactPhone);
      if (cleanEmerPhone.length < 10) {
        newErrors.emergencyContactPhone = "Emergency contact phone must be exactly 10 digits";
      } else if (!isValidPhone(cleanEmerPhone)) {
        newErrors.emergencyContactPhone = "Emergency contact phone must start with 6, 7, 8, or 9";
      }
    }

    if (formData.dateOfBirth) {
      const dob = new Date(formData.dateOfBirth);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (isNaN(dob.getTime()) || dob > today) {
        newErrors.dateOfBirth = "Date of birth cannot be in the future";
      }
    }

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        newErrors.email = "Please enter a valid email address";
      }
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
    } catch (error) {
      console.error("Failed to create member:", error);
      setError(
        error.response?.data?.message || "Failed to create member"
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
            <h2>{initialData?.leadId ? "Convert Lead to Member" : (initialData ? "Duplicate Member" : "Add Member")}</h2>
            <p>{initialData?.leadId ? "Review lead details and complete member registration" : (initialData ? "Review prefilled details and create member" : "Create a new member")}</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="create-member-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}

            <div className="form-grid">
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

              {(userRole === "system-admin" || userRole === "super-admin") && (() => {
                const availableBranches = branches.filter((b) =>
                  userRole === "system-admin" ? b.gym_id === formData.gymId : true
                );
                if (availableBranches.length <= 1) {
                  return null;
                }
                return (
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
                      {availableBranches.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                );
              })()}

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
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="member@example.com"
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
              <div style={{ display: 'flex', gap: '15px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Date of Join <span>*</span></label>
                  <DatePicker
                    value={formData.joinDate}
                    onChange={(val) => setFormData((prev) => ({ ...prev, joinDate: val }))}
                    allowRange={false}
                    allowClear={false}
                    asString={true}
                    fullWidth={true}
                    displayFormat="DD-MM-YYYY"
                    placeholder="dd-mm-yyyy"
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Date of Birth</label>
                  <DatePicker
                    value={formData.dateOfBirth}
                    onChange={(val) => setFormData((prev) => ({ ...prev, dateOfBirth: val }))}
                    allowRange={false}
                    allowClear={true}
                    asString={true}
                    fullWidth={true}
                    align="right"
                    maxDate={new Date().toISOString().split('T')[0]}
                    displayFormat="DD-MM-YYYY"
                    placeholder="dd-mm-yyyy"
                    showPresets={false}
                  />
                  {errors.dateOfBirth && <span className="field-error-message">{errors.dateOfBirth}</span>}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>Gender</label>
                  <select 
                    name="gender" 
                    value={formData.gender} 
                    onChange={handleChange}
                  >
                    <option value="">Select...</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="form-group full-width">
                <label>Country</label>
                <SearchableSelect
                  value={formData.country}
                  onChange={(val) =>
                    setFormData((prev) => ({ ...prev, country: val, state: "" }))
                  }
                  options={countries.map((c) => ({ value: c.name, label: c.name }))}
                  placeholder="Select a Country"
                  searchPlaceholder="Search country..."
                />
              </div>

              <div className="form-group full-width">
                <label>State</label>
                {states.length > 0 ? (
                  <SearchableSelect
                    value={formData.state}
                    onChange={(val) =>
                      setFormData((prev) => ({ ...prev, state: val }))
                    }
                    options={states.map((s) => ({ value: s.name, label: s.name }))}
                    placeholder="Select a State"
                    searchPlaceholder="Search state..."
                  />
                ) : (
                  <input
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="Enter state / province"
                  />
                )}
              </div>

              <div className="form-group full-width">
                <label>City</label>
                <input
                  type="text"
                  name="city"
                  value={formData.city}
                  onChange={handleChange}
                  placeholder="Madurai"
                />
              </div>

              <div className="form-group full-width">
                <label>Address</label>
                <textarea
                  name="address"
                  rows={2}
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Street, building, landmark..."
                />
              </div>

              <div className="form-group full-width">
                <label>Pincode / Postal Code</label>
                <input
                  type="text"
                  name="pincode"
                  value={formData.pincode}
                  onChange={handleChange}
                  placeholder="e.g. 636001"
                  maxLength={10}
                />
              </div>

              <div className="form-group full-width">
                <label>Emergency Contact Name</label>
                <input
                  type="text"
                  name="emergencyContactName"
                  value={formData.emergencyContactName}
                  onChange={handleChange}
                  placeholder="Contact Name"
                />
              </div>

              <div className="form-group full-width">
                <label>Emergency Contact Phone</label>
                <input
                  type="tel"
                  name="emergencyContactPhone"
                  value={formData.emergencyContactPhone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="10-digit mobile number (optional)"
                  className={errors.emergencyContactPhone ? "error" : ""}
                />
                {errors.emergencyContactPhone && (
                  <span className="field-error-message">{errors.emergencyContactPhone}</span>
                )}
              </div>
              
              <div className="form-group full-width">
                <label>Health Notes</label>
                <input
                  type="text"
                  name="healthNotes"
                  value={formData.healthNotes}
                  onChange={handleChange}
                  placeholder="Any medical conditions or notes"
                />
              </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="create-member-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : (initialData?.leadId ? "Convert to Member" : (initialData ? "Duplicate Member" : "Save"))}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateMember;
