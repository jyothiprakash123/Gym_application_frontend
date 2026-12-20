import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import DatePicker from "../../components/ui/DatePicker";
import SearchableSelect from "../../components/ui/SearchableSelect";
import GymLogoField from "../Gyms/GymLogoField";
import { sanitizePhone, isValidPhone } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const EditMember = ({ isOpen, onClose, onSuccess, memberId }) => {
  useEscapeKey(onClose, isOpen);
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
  const [activeTab, setActiveTab] = useState("details"); // 'details' or 'achievements'
  
  const [achievements, setAchievements] = useState([]);
  const [stats, setStats] = useState(null);
  const [fetchingAchievements, setFetchingAchievements] = useState(false);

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
      setActiveTab("details");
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

  useEffect(() => {
    const fetchMember = async () => {
      if (!memberId) return;
      try {
        setFetching(true);
        setError("");
        setErrors({});
        const response = await api.get(`/members/${memberId}`);
        const member = response.data.data.member;
        
        let formattedDate = "";
        if (member.date_of_birth) {
            const d = new Date(member.date_of_birth);
            formattedDate = d.toISOString().split('T')[0];
        }

        let formattedJoinDate = "";
        if (member.join_date) {
            const dj = new Date(member.join_date);
            formattedJoinDate = dj.toISOString().split('T')[0];
        }

        setFormData({
          gymId: member.gym_id || "",
          branchId: member.branch_id || "",
          fullName: member.full_name || "",
          email: member.email || "",
          phone: member.phone || "",
          joinDate: formattedJoinDate,
          dateOfBirth: formattedDate,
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
        setAchievements(res.data.data.achievements);
        setStats(res.data.data.stats);
      } catch (err) {
        console.error("Failed to fetch achievements", err);
      } finally {
        setFetchingAchievements(false);
      }
    };
    
    fetchAchievements();
  }, [activeTab, memberId]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let finalValue = type === "checkbox" ? checked : value;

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
      const newData = {
        ...prev,
        [name]: finalValue,
      };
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

      await api.put(`/members/${memberId}`, {
        gymId: userRole === "system-admin" ? formData.gymId : undefined,
        branchId: (userRole === "system-admin" || userRole === "super-admin") ? formData.branchId : undefined,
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
    } catch (error) {
      console.error("Failed to update member:", error);
      setError(
        error.response?.data?.message || "Failed to update member"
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
            <h2>{formData.fullName || 'Member Details'}</h2>
            <div style={{ display: 'flex', gap: '15px', marginTop: '10px' }}>
              <button 
                type="button"
                onClick={() => setActiveTab('details')}
                style={{ 
                  background: 'none', border: 'none', padding: '5px 0', cursor: 'pointer',
                  borderBottom: activeTab === 'details' ? '2px solid #4f46e5' : '2px solid transparent',
                  color: activeTab === 'details' ? '#4f46e5' : '#6b7280',
                  fontWeight: activeTab === 'details' ? '600' : 'normal'
                }}
              >
                Details
              </button>
              <button 
                type="button"
                onClick={() => setActiveTab('achievements')}
                style={{ 
                  background: 'none', border: 'none', padding: '5px 0', cursor: 'pointer',
                  borderBottom: activeTab === 'achievements' ? '2px solid #4f46e5' : '2px solid transparent',
                  color: activeTab === 'achievements' ? '#4f46e5' : '#6b7280',
                  fontWeight: activeTab === 'achievements' ? '600' : 'normal'
                }}
              >
                Achievements
              </button>
            </div>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {activeTab === 'details' && (
            fetching ? (
              <div className="fetching-msg">Loading member details...</div>
            ) : (
              <form id="edit-member-form" onSubmit={handleSubmit}>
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
                        value={formData.state || ""}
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
                        value={formData.state || ""}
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
  
                  <div className="form-group checkbox-group full-width">
                    <label>
                      <input
                        type="checkbox"
                        name="isActive"
                        checked={formData.isActive}
                        onChange={handleChange}
                      />
                      Is Active
                    </label>
                  </div>
                </div>
              </form>
            )
          )}
          
          {activeTab === 'achievements' && (
            fetchingAchievements ? (
              <div className="fetching-msg">Loading achievements...</div>
            ) : (
              <div style={{ padding: '10px 0' }}>
                <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f9fafb', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                  <h3 style={{ margin: '0 0 10px 0', fontSize: '16px' }}>Attendance Stats</h3>
                  <p style={{ margin: '0 0 5px 0' }}><strong>Total Visits:</strong> {stats?.totalAttendance || 0}</p>
                  <p style={{ margin: 0 }}><strong>Last Visit:</strong> {stats?.lastCheckIn ? new Date(stats.lastCheckIn).toLocaleDateString() : 'Never'}</p>
                </div>
                
                <h3 style={{ margin: '0 0 15px 0', fontSize: '16px' }}>Earned Badges</h3>
                
                {achievements.length === 0 ? (
                  <p style={{ color: '#6b7280', fontStyle: 'italic' }}>No achievements earned yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {achievements.map((ach) => (
                      <div key={ach.id} style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '15px', backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                        <div style={{ fontSize: '32px' }}>{ach.icon}</div>
                        <div>
                          <h4 style={{ margin: '0 0 5px 0', color: '#111827' }}>{ach.title}</h4>
                          <p style={{ margin: 0, color: '#6b7280', fontSize: '14px' }}>{ach.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          )}
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          {activeTab === 'details' && (
            <button type="submit" form="edit-member-form" className="submit-button" disabled={loading || fetching}>
              {loading ? "Updating..." : "Save"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default EditMember;
