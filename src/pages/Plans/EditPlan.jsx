import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { validateMoneyAmount } from "../../utils/validation";
import {
  FormPage,
  FormSection,
  FieldRow,
  Input,
  Select,
  Checkbox,
} from "../../components/ui";

const EditPlan = ({ isOpen, onClose, onSuccess, planId }) => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || user?.role_name || "";

  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    name: "",
    description: "",
    durationDays: "",
    price: "",
    maxFreezeDays: "0",
    isActive: true,
  });

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !planId) return;
    const fetchData = async () => {
      try {
        setFetching(true);
        setError("");

        const [planRes, gymsRes, branchesRes] = await Promise.all([
          api.get(`/plans/${planId}`),
          userRole === "system-admin"
            ? api.get("/gyms", { params: { limit: 1000 } })
            : Promise.resolve({ data: { data: { gyms: [] } } }),
          userRole === "system-admin" || userRole === "super-admin"
            ? api.get("/branches", { params: { limit: 1000 } })
            : Promise.resolve({ data: { data: { branches: [] } } }),
        ]);

        const plan = planRes.data.data.plan;
        const loadedGyms = gymsRes.data.data.gyms || [];
        const loadedBranches = branchesRes.data.data.branches || [];

        setGyms(loadedGyms);
        setBranches(loadedBranches);

        const planBranch = loadedBranches.find((b) => b.id === plan.branch_id);
        const planGymId = planBranch ? planBranch.gym_id : "";

        setFormData({
          gymId: planGymId,
          branchId: plan.branch_id || "",
          name: plan.name || "",
          description: plan.description || "",
          durationDays: plan.duration_days ?? "",
          price: plan.price ?? "",
          maxFreezeDays: plan.max_freeze_days ?? "0",
          isActive: plan.is_active,
        });
      } catch (err) {
        console.error("Failed to fetch plan details", err);
        setError("Failed to load plan details");
      } finally {
        setFetching(false);
      }
    };

    fetchData();
  }, [isOpen, planId, userRole]);

  const availableBranches = branches.filter((b) =>
    userRole === "system-admin" ? b.gym_id === formData.gymId : true
  );

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => {
      const next = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
      if (name === "gymId") {
        const gymBranches = branches.filter((b) => b.gym_id === value);
        next.branchId = gymBranches.length === 1 ? gymBranches[0].id : "";
      }
      return next;
    });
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

    if (!formData.name.trim() || !formData.durationDays || !formData.price) {
      setError("Name, Duration, and Price are required");
      return;
    }

    const numDuration = parseInt(formData.durationDays, 10);
    if (isNaN(numDuration) || numDuration <= 0) {
      setError("Duration must be at least 1 day");
      return;
    }

    const priceCheck = validateMoneyAmount(formData.price, {
      fieldName: "Plan price",
      allowZero: true,
    });
    if (!priceCheck.isValid) {
      setError(priceCheck.error);
      return;
    }

    try {
      setLoading(true);
      await api.put(`/plans/${planId}`, {
        gymId: userRole === "system-admin" ? formData.gymId : undefined,
        branchId:
          userRole === "system-admin" || userRole === "super-admin"
            ? formData.branchId
            : undefined,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        durationDays: numDuration,
        price: parseFloat(formData.price),
        maxFreezeDays: parseInt(formData.maxFreezeDays, 10) || 0,
        isActive: formData.isActive,
      });

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to update plan:", err);
      setError(err.response?.data?.message || "Failed to update membership plan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Edit Plan"
      subtitle="Update membership plan details"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save Changes"
      loading={loading || fetching}
      error={error}
    >
      {fetching ? (
        <div style={{ padding: "24px", textAlign: "center", color: "var(--text-secondary)" }}>
          Loading plan details...
        </div>
      ) : (
        <FormSection title="Plan Details">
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

          {(userRole === "system-admin" || userRole === "super-admin") &&
            availableBranches.length > 1 && (
              <Select
                label="Branch"
                name="branchId"
                required
                placeholder="Select a Branch"
                disabled={userRole === "system-admin" && !formData.gymId}
                value={formData.branchId}
                options={availableBranches.map((b) => ({ value: b.id, label: b.name }))}
                onChange={handleChange}
              />
            )}

          <Input
            label="Plan Name"
            name="name"
            required
            placeholder="e.g. Monthly Basic"
            value={formData.name}
            onChange={handleChange}
          />

          <Input
            label="Description"
            name="description"
            placeholder="Plan details..."
            value={formData.description}
            onChange={handleChange}
          />

          <FieldRow>
            <Input
              label="Duration (Days)"
              name="durationDays"
              type="number"
              min="1"
              required
              placeholder="30"
              value={formData.durationDays}
              onChange={handleChange}
            />
            <Input
              label="Price (₹)"
              name="price"
              type="number"
              step="0.01"
              min="0"
              max="10000000"
              required
              placeholder="999.00"
              value={formData.price}
              onChange={handleChange}
            />
          </FieldRow>

          <Input
            label="Max Freeze Days"
            name="maxFreezeDays"
            type="number"
            min="0"
            placeholder="0"
            value={formData.maxFreezeDays}
            onChange={handleChange}
          />

          <Checkbox
            name="isActive"
            label="Is Active"
            description="Allow assigning this plan to new members"
            checked={Boolean(formData.isActive)}
            onChange={handleChange}
          />
        </FormSection>
      )}
    </FormPage>
  );
};

export default EditPlan;
