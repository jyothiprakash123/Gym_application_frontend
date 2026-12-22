import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const EditUser = ({ isOpen, onClose, onSuccess, userToEdit }) => {
  useEscapeKey(onClose, isOpen);
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    role_id: "",
    gym_id: "",
    branch_id: "",
    can_create_gym: false,
  });

  const [roles, setRoles] = useState([]);
  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [filteredBranches, setFilteredBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          const rolesRes = await api.get("/users/roles");
          setRoles(rolesRes.data.data.roles || []);

          if (userRole === "system-admin" || userRole === "super-admin") {
            const branchesRes = await api.get("/branches").catch(() => null);
            if (branchesRes && branchesRes.data.data) {
              setBranches(branchesRes.data.data.branches || branchesRes.data.data);
            }
          }
          if (userRole === "system-admin") {
            const gymsRes = await api.get("/gyms").catch(() => null);
            if (gymsRes && gymsRes.data.data) {
              setGyms(gymsRes.data.data.gyms || gymsRes.data.data);
            }
          }
        } catch (err) {
          console.error("Failed to fetch data", err);
        }
      };
      fetchData();
    }
  }, [isOpen, userRole]);

  useEffect(() => {
    if (formData.gym_id && branches.length > 0) {
      const filtered = branches.filter(b => b.gym_id === formData.gym_id);
      setFilteredBranches(filtered);
      setFormData(prev => {
        if (prev.branch_id && !filtered.find(b => b.id === prev.branch_id)) {
          return { ...prev, branch_id: filtered.length > 0 ? filtered[0].id : "" };
        }
        return prev;
      });
    } else {
      setFilteredBranches(userRole === "system-admin" ? [] : branches);
    }
  }, [formData.gym_id, branches, userRole]);

  useEffect(() => {
    if (isOpen && userToEdit) {
      setFormData({
        fullName: userToEdit.full_name || "",
        email: userToEdit.email || "",
        phone: userToEdit.phone || "",
        password: "",
        role_id: userToEdit.role_id || "",
        gym_id: userToEdit.gym_id || "",
        branch_id: userToEdit.branch_id || "",
        can_create_gym: Boolean(userToEdit.can_create_gym),
      });
      setError("");
    }
  }, [isOpen, userToEdit]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let finalValue = type === "checkbox" ? checked : value;
    if (name === "phone") {
      finalValue = value.replace(/\D/g, "").slice(0, 15);
    }
    setFormData((prev) => {
      const newData = { ...prev, [name]: finalValue };
      if (name === "role_id") {
        newData.gym_id = "";
        newData.branch_id = "";
        const selectedRole = roles.find((r) => r.id === value);
        if (selectedRole?.name?.toLowerCase() !== "super-admin") {
          newData.can_create_gym = false;
        }
      }
      if (name === "gym_id") {
        newData.branch_id = "";
      }
      return newData;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email.trim())) {
        setError("Please enter a valid email address");
        return;
      }
    }

    if (formData.phone && formData.phone.trim()) {
      const cleanPhone = formData.phone.trim();
      if (cleanPhone.length < 10 || cleanPhone.length > 15) {
        setError("Phone number must be between 10 and 15 digits");
        return;
      }
    }

    try {
      setLoading(true);
      const payload = {
        ...formData,
        gym_id: formData.gym_id || null,
        branch_id: formData.branch_id || null,
        role_id: formData.role_id || null,
        ...(userRole === "system-admin" ? { can_create_gym: Boolean(formData.can_create_gym) } : {}),
      };
      await api.put(`/users/manage/${userToEdit.id}`, payload);
      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to update user:", error);
      setError(error.response?.data?.message || "Failed to update user");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div className={`side-panel-container ${isOpen ? 'open' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="side-panel-header">
          <div>
            <h2>Edit User</h2>
            <p>System Administration - Update user details</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="edit-user-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}

            <div className="form-grid">
              <div className="form-group full-width">
                <label>Full Name <span>*</span></label>
                <input
                  type="text"
                  name="fullName"
                  required
                  value={formData.fullName}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group full-width">
                <label>Email <span>*</span></label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group full-width">
                <label>Phone</label>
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
                <label>Role <span>*</span></label>
                <select
                  name="role_id"
                  required
                  value={formData.role_id}
                  onChange={handleChange}
                  className="form-select"
                >
                  <option value="">Select Role</option>
                  {roles
                    .filter(
                      (r) =>
                        r.name?.toLowerCase() !== "system-admin" ||
                        userToEdit?.role_name?.toLowerCase() === "system-admin"
                    )
                    .map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                </select>
              </div>

              {userRole === "system-admin" &&
                roles.find((r) => r.id === formData.role_id)?.name?.toLowerCase() === "super-admin" && (
                  <div className="form-group checkbox-group full-width">
                    <label>
                      <input
                        type="checkbox"
                        name="can_create_gym"
                        checked={Boolean(formData.can_create_gym)}
                        onChange={handleChange}
                      />
                      Allow Gym Creation (Super Admin can create gyms)
                    </label>
                  </div>
                )}

              {userRole === "system-admin" && (
                <div className="form-group full-width">
                  <label>Assign Gym (Optional)</label>
                  <select
                    name="gym_id"
                    value={formData.gym_id}
                    onChange={handleChange}
                    className="form-select"
                  >
                    <option value="">None / All Gyms</option>
                    {Array.isArray(gyms) && gyms.map(g => (
                      <option key={g.id} value={g.id}>{g.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {(userRole === "system-admin" || userRole === "super-admin") && (
                <div className="form-group full-width">
                  <label>Assign Branch (Optional)</label>
                  <select
                    name="branch_id"
                    value={formData.branch_id}
                    onChange={handleChange}
                    className="form-select"
                    disabled={userRole === "system-admin" && !formData.gym_id}
                  >
                    <option value="">Select Branch</option>
                    {Array.isArray(filteredBranches) && filteredBranches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-group full-width">
                <label>Password</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Leave blank to keep current password"
                />
              </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" form="edit-user-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditUser;
