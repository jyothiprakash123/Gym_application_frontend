import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { toLocalDateStr } from "../../utils/dateUtils";
import { Building2, Globe } from "lucide-react";
import {
  FormPage,
  FormSection,
  Field,
  FieldRow,
  Input,
  Select,
  TextArea,
  Calendar,
  Checkbox,
} from "../../components/ui";
import "./Messages.css";

const MESSAGE_CATEGORIES = [
  { value: "Closure / Holiday", label: "Closure / Holiday" },
  { value: "Maintenance", label: "Maintenance" },
  { value: "Urgent Alert", label: "Urgent Alert" },
  { value: "Announcement", label: "Announcement" },
  { value: "General", label: "General" },
];

const MESSAGE_PRIORITIES = [
  { value: "Normal", label: "Normal" },
  { value: "High", label: "High" },
  { value: "Urgent", label: "Urgent" },
];

const EditMessage = ({ isOpen, onClose, onSuccess, messageId }) => {
  const { selectedGym } = useContext(AppContext);

  const [scope, setScope] = useState("common");
  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    title: "",
    content: "",
    category: "Closure / Holiday",
    priority: "Normal",
    startDate: "",
    endDate: "",
    isActive: true,
  });

  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen || !messageId) return;
    const fetchData = async () => {
      try {
        setFetching(true);
        setError("");

        const res = await api.get(`/messages/${messageId}`);
        const msg = res.data.data.message;

        const targetGymId = msg.gym_id || selectedGym;
        if (targetGymId) {
          const resBranches = await api.get("/branches", {
            params: { gymId: targetGymId, limit: 100 },
          });
          setBranches((resBranches.data.data.branches || []).filter((b) => b.is_active));
        }

        setScope(msg.branch_id ? "specific" : "common");

        setFormData({
          gymId: msg.gym_id,
          branchId: msg.branch_id || "",
          title: msg.title || "",
          content: msg.content || "",
          category: msg.category || "Closure / Holiday",
          priority: msg.priority || "Normal",
          startDate: msg.start_date ? toLocalDateStr(msg.start_date) : "",
          endDate: msg.end_date ? toLocalDateStr(msg.end_date) : "",
          isActive: msg.is_active !== undefined ? msg.is_active : true,
        });
      } catch (err) {
        console.error("Failed to load message details", err);
        setError("Failed to load message details");
      } finally {
        setFetching(false);
      }
    };

    fetchData();
  }, [isOpen, messageId, selectedGym]);

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      setError("Please enter a message title");
      return;
    }
    if (!formData.content.trim()) {
      setError("Please enter message content");
      return;
    }
    if (scope === "specific" && !formData.branchId) {
      setError("Please choose a branch");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await api.put(`/messages/${messageId}`, {
        branchId: scope === "common" ? null : formData.branchId || null,
        title: formData.title.trim(),
        content: formData.content.trim(),
        category: formData.category,
        priority: formData.priority,
        startDate: formData.startDate || null,
        endDate: formData.endDate || null,
        isActive: formData.isActive,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      console.error("Failed to update message", err);
      setError(err.response?.data?.message || "Failed to update message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Edit Message"
      subtitle="Update branch announcement, closure or alert"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Cancel"
      submitLabel="Save Changes"
      loading={loading || fetching}
      error={error}
    >
      {fetching ? (
        <div style={{ padding: "24px", textAlign: "center", color: "var(--text-secondary)" }}>
          Loading message details...
        </div>
      ) : (
        <FormSection title="Notice Details">
          <Field label="Target Audience / Branch Scope" required>
            <div className="branch-scope-selector">
              <button
                type="button"
                className={`branch-scope-option ${scope === "common" ? "selected" : ""}`}
                onClick={() => {
                  setScope("common");
                  setFormData((prev) => ({ ...prev, branchId: "" }));
                }}
              >
                <Globe size={16} />
                <div style={{ textAlign: "left" }}>
                  <div>All Branches (Common)</div>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "normal" }}>
                    Applies to all branches in this gym
                  </div>
                </div>
              </button>

              <button
                type="button"
                className={`branch-scope-option ${scope === "specific" ? "selected" : ""}`}
                onClick={() => setScope("specific")}
              >
                <Building2 size={16} />
                <div style={{ textAlign: "left" }}>
                  <div>Specific Branch</div>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "normal" }}>
                    Target a single branch
                  </div>
                </div>
              </button>
            </div>
          </Field>

          {scope === "specific" && (
            <Select
              label="Select Branch"
              required
              placeholder="-- Choose Branch --"
              value={formData.branchId}
              options={branches.map((b) => ({ value: b.id, label: b.name }))}
              onChange={(e) => setFormData((prev) => ({ ...prev, branchId: e.target.value }))}
            />
          )}

          <Input
            label="Message Title / Subject"
            required
            placeholder="e.g. Gym will be closed today"
            value={formData.title}
            onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
          />

          <FieldRow>
            <Select
              label="Category"
              value={formData.category}
              options={MESSAGE_CATEGORIES}
              onChange={(e) => setFormData((prev) => ({ ...prev, category: e.target.value }))}
            />
            <Select
              label="Priority"
              value={formData.priority}
              options={MESSAGE_PRIORITIES}
              onChange={(e) => setFormData((prev) => ({ ...prev, priority: e.target.value }))}
            />
          </FieldRow>

          <TextArea
            label="Message Content / Details"
            required
            rows={4}
            value={formData.content}
            onChange={(e) => setFormData((prev) => ({ ...prev, content: e.target.value }))}
          />

          <FieldRow>
            <Field label="Start Date">
              <Calendar
                value={formData.startDate}
                onChange={(val) => setFormData((prev) => ({ ...prev, startDate: val }))}
                allowRange={false}
                allowClear={true}
                asString={true}
                fullWidth={true}
                displayFormat="DD-MM-YYYY"
                placeholder="dd-mm-yyyy"
              />
            </Field>
            <Field label="End Date (Optional)">
              <Calendar
                value={formData.endDate}
                onChange={(val) => setFormData((prev) => ({ ...prev, endDate: val }))}
                allowRange={false}
                allowClear={true}
                asString={true}
                fullWidth={true}
                align="right"
                displayFormat="DD-MM-YYYY"
                placeholder="dd-mm-yyyy"
              />
            </Field>
          </FieldRow>

          <Checkbox
            label="Active (display notice to staff and members)"
            checked={Boolean(formData.isActive)}
            onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
          />
        </FormSection>
      )}
    </FormPage>
  );
};

export default EditMessage;
