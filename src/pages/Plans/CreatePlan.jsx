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
} from "../../components/ui";

const CreatePlan = ({ isOpen, onClose, onSuccess, initialData = null }) => {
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
  });

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const fetchData = async () => {
      try {
        if (userRole === "system-admin" || userRole === "super-admin") {
          const branchesRes = await api.get("/branches", { params: { limit: 1000 } });
          setBranches(branchesRes.data.data.branches || []);
        }
        if (userRole === "system-admin") {
          const gymsRes = await api.get("/gyms", { params: { limit: 1000 } });
          setGyms(gymsRes.data.data.gyms || []);
        }
      } catch (err) {
        console.error("Failed to fetch data", err);
      }
    };
    fetchData();
  }, [isOpen, userRole]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialData) {
      let gymId = initialData.gym_id || initialData.gymId || "";
      const branchId = initialData.branch_id || initialData.branchId || "";
      if (!gymId && branchId && branches.length > 0) {
        const b = branches.find((item) => item.id === branchId);
        if (b) gymId = b.gym_id;
      }

      setFormData({
        gymId,
        branchId,
        name: initialData.name || "",
        description: initialData.description || "",
        durationDays:
          initialData.duration_days !== undefined && initialData.duration_days !== null
            ? String(initialData.duration_days)
            : initialData.durationDays !== undefined && initialData.durationDays !== null
            ? String(initialData.durationDays)
            : "",
        price:
          initialData.price !== undefined && initialData.price !== null
            ? String(initialData.price)
            : "",
        maxFreezeDays:
          initialData.max_freeze_days !== undefined && initialData.max_freeze_days !== null
            ? String(initialData.max_freeze_days)
            : initialData.maxFreezeDays !== undefined && initialData.maxFreezeDays !== null
            ? String(initialData.maxFreezeDays)
            : "0",
      });
    } else {
      setFormData({
        gymId: "",
        branchId: "",
        name: "",
        description: "",
        durationDays: "",
        price: "",
        maxFreezeDays: "0",
      });
    }
    setError("");
  }, [isOpen, initialData]); // eslint-disable-line react-hooks/exhaustive-deps

  const availableBranches = branches.filter((b) =>
    userRole === "system-admin" ? b.gym_id === formData.gymId : true
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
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

    if (
      (userRole === "system-admin" || userRole === "super-admin") &&
      availableBranches.length > 1 &&
      !formData.branchId
    ) {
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
      await api.post("/plans", {
        gymId: userRole === "system-admin" ? formData.gymId : undefined,
        branchId: formData.branchId || (availableBranches.length === 1 ? availableBranches[0].id : undefined),
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        durationDays: numDuration,
        price: parseFloat(formData.price),
        maxFreezeDays: parseInt(formData.maxFreezeDays, 10) || 0,
      });

      onSuccess();
      onClose();
    } catch (err) {
      console.error("Failed to create plan:", err);
      setError(err.response?.data?.message || "Failed to create membership plan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title={initialData ? "Duplicate Plan" : "Add Plan"}
      subtitle={
        initialData
          ? "Duplicate an existing membership plan"
          : "Create a new membership plan"
      }
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel={initialData ? "Duplicate Plan" : "Save"}
      loading={loading}
      error={error}
    >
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
      </FormSection>
    </FormPage>
  );
};

export default CreatePlan;
