import { useState, useEffect } from "react";
import api from "../../api/axios";
import {
  FormPage,
  FormSection,
  FieldRow,
  Input,
  Checkbox,
} from "../../components/ui";

const CreateBillingPlan = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    name: "",
    price_monthly: "",
    price_yearly: "",
    max_gyms: "1",
    max_branches: "-1",
    max_members: "-1",
    is_active: true,
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setFormData({
        name: "",
        price_monthly: "",
        price_yearly: "",
        max_gyms: "1",
        max_branches: "-1",
        max_members: "-1",
        is_active: true,
      });
      setErrors({});
      setServerError("");
    }
  }, [isOpen]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async () => {
    setErrors({});
    setServerError("");

    const nextErrors = {};
    if (!formData.name.trim()) nextErrors.name = "Name is required";
    const monthly = parseFloat(formData.price_monthly);
    if (formData.price_monthly === "" || isNaN(monthly) || monthly < 0) {
      nextErrors.price_monthly = "Enter a valid non-negative monthly price";
    }
    const yearly = formData.price_yearly === "" ? null : parseFloat(formData.price_yearly);
    if (yearly !== null && (isNaN(yearly) || yearly < 0)) {
      nextErrors.price_yearly = "Enter a valid non-negative yearly price";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      setLoading(true);
      await api.post("/billing-plans", {
        name: formData.name.trim(),
        price_monthly: monthly,
        price_yearly: yearly,
        max_gyms: Number.isNaN(parseInt(formData.max_gyms, 10)) ? 1 : parseInt(formData.max_gyms, 10),
        max_branches: Number.isNaN(parseInt(formData.max_branches, 10)) ? -1 : parseInt(formData.max_branches, 10),
        max_members: Number.isNaN(parseInt(formData.max_members, 10)) ? -1 : parseInt(formData.max_members, 10),
        is_active: formData.is_active,
      });
      onSuccess();
      onClose();
    } catch (error) {
      setServerError(error.response?.data?.message || "Failed to create billing plan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Add Billing Plan"
      subtitle="Create a new subscription tier"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save"
      loading={loading}
      error={serverError}
    >
      <FormSection title="Plan Pricing & Limits">
        <Input
          label="Plan Name"
          name="name"
          required
          placeholder="e.g. Growth"
          value={formData.name}
          error={errors.name}
          onChange={handleChange}
        />

        <FieldRow>
          <Input
            label="Monthly Price (₹)"
            name="price_monthly"
            type="number"
            min="0"
            step="0.01"
            required
            value={formData.price_monthly}
            error={errors.price_monthly}
            onChange={handleChange}
          />
          <Input
            label="Yearly Price (₹)"
            name="price_yearly"
            type="number"
            min="0"
            step="0.01"
            value={formData.price_yearly}
            error={errors.price_yearly}
            onChange={handleChange}
          />
        </FieldRow>

        <FieldRow cols={3}>
          <Input
            label="Max Gyms"
            name="max_gyms"
            type="number"
            hint="-1 = unlimited"
            value={formData.max_gyms}
            onChange={handleChange}
          />
          <Input
            label="Max Branches"
            name="max_branches"
            type="number"
            hint="-1 = unlimited"
            value={formData.max_branches}
            onChange={handleChange}
          />
          <Input
            label="Max Members"
            name="max_members"
            type="number"
            hint="-1 = unlimited"
            value={formData.max_members}
            onChange={handleChange}
          />
        </FieldRow>

        <Checkbox
          name="is_active"
          label="Is Active"
          description="Show this billing plan for tenant assignment"
          checked={Boolean(formData.is_active)}
          onChange={handleChange}
        />
      </FormSection>
    </FormPage>
  );
};

export default CreateBillingPlan;
