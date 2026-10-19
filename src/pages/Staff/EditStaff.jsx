import { useState, useEffect } from "react";
import api from "../../api/axios";
import DatePicker from "../../components/ui/DatePicker";

const EditStaff = ({ isOpen, staffId, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    fullName: "",
    email: "",
    phone: "",
    designation: "",
    salary: "",
    joiningDate: "",
    isActive: true,
  });

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  // Fetch Gyms on open
  useEffect(() => {
    if (isOpen) {
      const fetchGyms = async () => {
        try {
          const res = await api.get("/gyms", { params: { limit: 1000 } });
          setGyms(res.data.data.gyms || []);
        } catch (err) {
          console.error("Failed to fetch gyms", err);
        }
      };
      fetchGyms();
    }
  }, [isOpen]);

  // Fetch branches when Gym is selected or loaded
  useEffect(() => {
    if (formData.gymId) {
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
    } else {
      setBranches([]);
    }
  }, [formData.gymId]);

  // Fetch Staff Details
  useEffect(() => {
    if (isOpen && staffId) {
      const fetchStaff = async () => {
        try {
          setFetching(true);
          setError("");
          const res = await api.get(`/staff/${staffId}`);
          const staff = res.data.data.staff;
          
          setFormData({
            gymId: staff.gym_id || "",
            branchId: staff.branch_id || "",
            fullName: staff.full_name || "",
            email: staff.email || "",
            phone: staff.phone || "",
            designation: staff.designation || "",
            salary: staff.salary || "",
            joiningDate: staff.joining_date ? staff.joining_date.split('T')[0] : "",
            isActive: staff.is_active,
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

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let finalValue = type === "checkbox" ? checked : value;
    if (name === "phone") {
      finalValue = String(value).replace(/\D/g, "").slice(0, 15);
    }
    setFormData((prev) => ({
      ...prev,
      [name]: finalValue,
      // If gym changes, reset branch
      ...(name === "gymId" ? { branchId: "" } : {})
    }));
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

    const cleanPhone = formData.phone ? formData.phone.trim() : "";
    if (!cleanPhone) {
      setError("Phone number is required");
      return;
    }

    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      setError("Phone number must be between 10 and 15 digits");
      return;
    }

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        setError("Please enter a valid email address");
        return;
      }
    }

    try {
      setLoading(true);

      await api.put(`/staff/${staffId}`, {
        branchId: formData.branchId,
        fullName: formData.fullName.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim(),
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
            <p>Update staff details</p>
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

                <div className="form-group full-width">
                  <label>Branch <span>*</span></label>
                  <select 
                    name="branchId" 
                    value={formData.branchId} 
                    onChange={handleChange}
                    className="form-select"
                    disabled={!formData.gymId}
                  >
                    <option value="">{formData.gymId ? "Select a Branch" : "Select Gym First"}</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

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
                    placeholder="staff@example.com"
                  />
                </div>

                <div className="form-group full-width">
                  <label>Phone <span>*</span></label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="9876543210 (10-15 digits)"
                    maxLength={15}
                  />
                </div>
                
                <div className="form-group full-width">
                  <label>Designation</label>
                  <input
                    type="text"
                    name="designation"
                    value={formData.designation}
                    onChange={handleChange}
                    placeholder="e.g. Trainer, Manager"
                  />
                </div>

                <div style={{ display: 'flex', gap: '15px' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Salary</label>
                    <input
                      type="number"
                      name="salary"
                      value={formData.salary}
                      onChange={handleChange}
                      placeholder="Monthly Salary"
                      style={{ width: '100%', padding: '11px 13px', border: '1px solid #d1d5db', borderRadius: '7px', boxSizing: 'border-box' }}
                    />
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
                    <span style={{ fontSize: '14px', fontWeight: '500', color: '#374151' }}>Staff is Active</span>
                  </label>
                </div>

              </div>
            </form>
          )}
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading || fetching}>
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
