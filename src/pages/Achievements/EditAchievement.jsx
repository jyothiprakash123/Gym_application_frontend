import { useState, useEffect } from "react";
import api from "../../api/axios";
import { toLocalDateStr } from "../../utils/dateUtils";
import {
  FormPage,
  FormSection,
  Field,
  Input,
  Select,
  TextArea,
  Calendar,
} from "../../components/ui";

const EditAchievement = ({ achievementId, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    member_id: "",
    title: "",
    description: "",
    date_earned: "",
    badge_icon: "trophy",
  });

  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [membersRes, achievementRes] = await Promise.all([
          api.get("/members?limit=100"),
          api.get(`/achievements/${achievementId}`),
        ]);

        setMembers(membersRes.data.data.members || []);

        const ach = achievementRes.data.data;
        setFormData({
          member_id: ach.member_id || "",
          title: ach.title || "",
          description: ach.description || "",
          date_earned: ach.date_earned ? toLocalDateStr(ach.date_earned) : "",
          badge_icon: ach.badge_icon || "trophy",
        });
      } catch (err) {
        console.error("Failed to fetch data:", err);
        setError("Failed to load achievement data");
      } finally {
        setInitialLoading(false);
      }
    };

    fetchData();
  }, [achievementId]);

  const handleSubmit = async () => {
    setError("");
    if (!formData.member_id || !formData.title.trim() || !formData.date_earned) {
      setError("Member, title, and date earned are required.");
      return;
    }

    setLoading(true);
    try {
      await api.put(`/achievements/${achievementId}`, formData);
      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update achievement");
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={true}
      title="Edit Achievement"
      subtitle="Update milestone details"
      onSubmit={handleSubmit}
      onCancel={onClose}
      submitLabel="Save Changes"
      loading={loading || initialLoading}
      error={error}
    >
      {initialLoading ? (
        <div style={{ padding: "24px", textAlign: "center", color: "var(--text-secondary)" }}>
          Loading achievement details...
        </div>
      ) : (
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
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          />

          <TextArea
            label="Description"
            rows={3}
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
      )}
    </FormPage>
  );
};

export default EditAchievement;
