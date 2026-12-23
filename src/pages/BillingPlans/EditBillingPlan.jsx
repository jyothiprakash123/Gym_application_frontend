import { useState, useEffect } from "react";
import api from "../../api/axios";
import {
  FormPage,
  FormSection,
  FieldRow,
  Input,
  Checkbox,
} from "../../components/ui";

const EditBillingPlan = ({ isOpen, onClose, onSuccess, planId }) => {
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
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !planId) return;
    setFetching(true);
    setError("");
    api
      .get(`/billing-plans/${planId}`)
      .then((res) => {
        const plan = res.data.data.billingPlan;
        setFormData({
          name: plan.name ?? "",
          price_monthly: plan.price_monthly ?? "",
          price_yearly: plan.price_yearly ?? "",
          max_gyms: plan.max_gyms ?? 1,
          max_branches: plan.max_branches ?? -1,
          max_members: plan.max_members ?? -1,
          is_active: Boolean(plan.is_active),
        });
      })
      .catch((err) => setError(err.response?.data?.message || "Failed to load billing plan"))
      .finally(() => setFetching(false));
  }, [isOpen, planId]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async () => {
    setError("");
    if (!formData.name.trim()) {
      setError("Name is required");
      return;
    }

    const monthly = parseFloat(formData.price_monthly);
    if (formData.price_monthly === "" || isNaN(monthly) || monthly < 0) {
      setError("Enter a valid non-negative monthly price");
      return;
    }

    const yearly = formData.price_yearly === "" ? 0 : parseFloat(formData.price_yearly);
    if (isNaN(yearly) || yearly < 0) {
      setError("Enter a valid non-negative yearly price");
      return;
    }

    try {
      setLoading(true);
      await api.put(`/billing-plans/${planId}`, {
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
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update billing plan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Edit Billing Plan"
      subtitle="Update subscription tier"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save"
      loading={loading || fetching}
      error={error}
    >
      {fetching ? (
        <div style={{ padding: "24px", textAlign: "center", color: "var(--text-secondary)" }}>
          Loading billing plan...
        </div>
      ) : (
        <FormSection title="Plan Pricing & Limits">
          <Input
            label="Plan Name"
            name="name"
            required
            value={formData.name}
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
              onChange={handleChange}
            />
            <Input
              label="Yearly Price (₹)"
              name="price_yearly"
              type="number"
              min="0"
              step="0.01"
              value={formData.price_yearly}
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
      )}
    </FormPage>
  );
};

export default EditBillingPlan;
