import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { validateEmail } from "../../utils/validation";
import {
  FormPage,
  FormSection,
  FieldRow,
  Input,
  Select,
  Checkbox,
} from "../../components/ui";

const EditUser = ({ isOpen, onClose, onSuccess, userToEdit }) => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || user?.role_name || "";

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
    if (!isOpen) return;
    const fetchData = async () => {
      try {
        const rolesRes = await api.get("/users/roles");
        setRoles(rolesRes.data.data.roles || []);

        if (userRole === "system-admin" || userRole === "super-admin") {
          const branchesRes = await api.get("/branches").catch(() => null);
          if (branchesRes?.data?.data) {
            setBranches(branchesRes.data.data.branches || branchesRes.data.data);
          }
        }
        if (userRole === "system-admin") {
          const gymsRes = await api.get("/gyms").catch(() => null);
          if (gymsRes?.data?.data) {
            setGyms(gymsRes.data.data.gyms || gymsRes.data.data);
          }
        }
      } catch (err) {
        console.error("Failed to fetch data", err);
      }
    };
    fetchData();
  }, [isOpen, userRole]);

  useEffect(() => {
    if (formData.gym_id && branches.length > 0) {
      const filtered = branches.filter((b) => b.gym_id === formData.gym_id);
      setFilteredBranches(filtered);
      setFormData((prev) => {
        if (prev.branch_id && !filtered.find((b) => b.id === prev.branch_id)) {
          return { ...prev, branch_id: filtered.length > 0 ? filtered[0].id : "" };
        }
        return prev;
      });
    } else {
      setFilteredBranches(userRole === "system-admin" ? [] : branches);
    }
  }, [formData.gym_id, branches, userRole]);

  useEffect(() => {
    if (!isOpen || !userToEdit) return;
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
  }, [isOpen, userToEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let finalValue = type === "checkbox" ? checked : value;
    if (name === "phone") {
      finalValue = value.replace(/\D/g, "").slice(0, 15);
    }
    setFormData((prev) => {
      const next = { ...prev, [name]: finalValue };
      if (name === "role_id") {
        next.gym_id = "";
        next.branch_id = "";
        const selectedRole = roles.find((r) => r.id === value);
        if (selectedRole?.name?.toLowerCase() !== "super-admin") {
          next.can_create_gym = false;
        }
      }
      if (name === "gym_id") {
        next.branch_id = "";
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    setError("");

    if (!formData.fullName.trim() || !formData.email.trim() || !formData.role_id) {
      setError("Full name, email, and role are required.");
      return;
    }

    if (!validateEmail(formData.email.trim())) {
      setError("Please enter a valid email address");
      return;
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
    } catch (err) {
      console.error("Failed to update user:", err);
      setError(err.response?.data?.message || "Failed to update user");
    } finally {
      setLoading(false);
    }
  };

  const isSelectedSuperAdmin =
    roles.find((r) => r.id === formData.role_id)?.name?.toLowerCase() === "super-admin";

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Edit User"
      subtitle="System Administration — Update user details"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Cancel"
      submitLabel="Save Changes"
      loading={loading}
      error={error}
    >
      <FormSection title="Account Details">
        <Input
          label="Full Name"
          name="fullName"
          required
          value={formData.fullName}
          onChange={handleChange}
        />

        <FieldRow>
          <Input
            label="Email"
            name="email"
            type="email"
            required
            value={formData.email}
            onChange={handleChange}
          />
          <Input
            label="Phone"
            name="phone"
            type="tel"
            maxLength={15}
            placeholder="9876543210"
            value={formData.phone}
            onChange={handleChange}
          />
        </FieldRow>

        <Select
          label="Role"
          name="role_id"
          required
          placeholder="Select Role"
          value={formData.role_id}
          options={roles
            .filter(
              (r) =>
                r.name?.toLowerCase() !== "system-admin" ||
                userToEdit?.role_name?.toLowerCase() === "system-admin"
            )
            .map((r) => ({ value: r.id, label: r.name }))}
          onChange={handleChange}
        />

        {userRole === "system-admin" && isSelectedSuperAdmin && (
          <Checkbox
            name="can_create_gym"
            label="Allow Gym Creation"
            description="Super Admin can create additional gyms"
            checked={Boolean(formData.can_create_gym)}
            onChange={handleChange}
          />
        )}

        {userRole === "system-admin" && (
          <Select
            label="Assign Gym (Optional)"
            name="gym_id"
            placeholder="None / All Gyms"
            value={formData.gym_id}
            options={Array.isArray(gyms) ? gyms.map((g) => ({ value: g.id, label: g.name })) : []}
            onChange={handleChange}
          />
        )}

        {(userRole === "system-admin" || userRole === "super-admin") && (
          <Select
            label="Assign Branch (Optional)"
            name="branch_id"
            placeholder="Select Branch"
            disabled={userRole === "system-admin" && !formData.gym_id}
            value={formData.branch_id}
            options={
              Array.isArray(filteredBranches)
                ? filteredBranches.map((b) => ({ value: b.id, label: b.name }))
                : []
            }
            onChange={handleChange}
          />
        )}

        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder="Leave blank to keep current password"
          value={formData.password}
          onChange={handleChange}
        />
      </FormSection>
    </FormPage>
  );
};

export default EditUser;
