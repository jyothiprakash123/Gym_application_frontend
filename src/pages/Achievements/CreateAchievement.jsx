import { useState, useEffect } from "react";
import api from "../../api/axios";
import { getTodayDateStr } from "../../utils/dateUtils";
import {
  FormPage,
  FormSection,
  Field,
  Input,
  Select,
  TextArea,
  Calendar,
} from "../../components/ui";

const CreateAchievement = ({ onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    member_id: "",
    title: "",
    description: "",
    date_earned: getTodayDateStr(),
    badge_icon: "trophy",
  });

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/members?limit=100")
      .then((res) => setMembers(res.data.data.members || []))
      .catch((err) => console.error("Failed to load members", err));
  }, []);

  const handleSubmit = async () => {
    setError("");
    if (!formData.member_id || !formData.title.trim() || !formData.date_earned) {
      setError("Member, title, and date earned are required.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/achievements", formData);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create achievement");
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={true}
      title="New Achievement"
      subtitle="Assign a new milestone"
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel="Save Achievement"
      loading={loading}
      error={error}
    >
      <FormSection title="Milestone Details">
        <Select
          label="Member"
          required
          placeholder="Select Member"
          value={formData.member_id}
          options={members.map((m) => ({ value: m.id, label: m.full_name }))}
          onChange={(e) => setFormData({ ...formData, member_id: e.target.value })}
        />

        <Input
          label="Title"
          required
          placeholder="e.g., Lost 5kg"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
        />

        <TextArea
          label="Description"
          rows={3}
          placeholder="Milestone notes..."
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        />

        <Field label="Date Earned" required>
          <Calendar
            value={formData.date_earned}
            onChange={(val) => setFormData((prev) => ({ ...prev, date_earned: val }))}
            allowRange={false}
            allowClear={false}
            asString={true}
            fullWidth={true}
            displayFormat="DD-MM-YYYY"
            placeholder="dd-mm-yyyy"
          />
        </Field>
      </FormSection>
    </FormPage>
  );
};

export default CreateAchievement;
