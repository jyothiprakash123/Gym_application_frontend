import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { getTodayDateStr, toLocalDateStr } from "../../utils/dateUtils";
import { Sparkles, Building2, Globe } from "lucide-react";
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

const QUICK_SUGGESTIONS = [
  {
    title: "Gym will be closed today",
    category: "Closure / Holiday",
    priority: "Urgent",
    content:
      "The gym will remain closed today due to scheduled maintenance and sanitization. Regular operational hours resume tomorrow at 6:00 AM.",
  },
  {
    title: "Equipment Maintenance Notice",
    category: "Maintenance",
    priority: "High",
    content:
      "Certain cardio and resistance machines will be undergoing scheduled maintenance between 11:00 AM and 3:00 PM. All other workout zones remain open.",
  },
  {
    title: "Holiday Schedule Notice",
    category: "Closure / Holiday",
    priority: "Normal",
    content:
      "Please note our modified holiday hours: The gym will be open from 7:00 AM to 1:00 PM on the upcoming public holiday. Normal hours resume the following day.",
  },
  {
    title: "Upcoming Fitness Workshop / Masterclass",
    category: "Announcement",
    priority: "Normal",
    content:
      "Join our trainers for an exclusive interactive fitness and strength workshop this weekend! Free entry for all active members. Reserve your slot at the reception.",
  },
];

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

const CreateMessage = ({ isOpen, onClose, onSuccess, defaultBranchId = "", initialData = null }) => {
  const { user } = useContext(AuthContext);
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const userRole = user?.role?.name || user?.role_name || "";

  const [scope, setScope] = useState("common");
  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    title: "",
    content: "",
    category: "Closure / Holiday",
    priority: "Normal",
    startDate: getTodayDateStr(),
    endDate: "",
    isActive: true,
  });

  const [branches, setBranches] = useState([]);
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const fetchData = async () => {
      try {
        let activeGyms = [];
        if (userRole === "system-admin" || userRole === "super-admin") {
          try {
            const resGyms = await api.get("/gyms", { params: { limit: 100 } });
            activeGyms = (resGyms.data?.data?.gyms || []).filter((g) => g.is_active);
          } catch {
            activeGyms = [];
          }
        }
        setGyms(activeGyms);

        let targetGymId =
          selectedGym || user?.gym_id || (activeGyms.length > 0 ? activeGyms[0].id : "");

        const branchParams = { limit: 100 };
        if (targetGymId) branchParams.gymId = targetGymId;
        const resBranches = await api.get("/branches", { params: branchParams });
        const activeBranches = (resBranches.data?.data?.branches || []).filter((b) => b.is_active);
        setBranches(activeBranches);

        if (!targetGymId && activeBranches.length > 0) {
          targetGymId = activeBranches[0].gym_id || "";
        }

        const initialBranch =
          initialData?.branch_id ||
          defaultBranchId ||
          (selectedBranch && selectedBranch !== "all" ? selectedBranch : "");
        setScope(initialBranch ? "specific" : "common");

        if (initialData) {
          setFormData({
            gymId: initialData.gym_id || targetGymId,
            branchId: initialBranch,
            title: initialData.title ? `${initialData.title} (Copy)` : "",
            content: initialData.content || "",
            category: initialData.category || "Closure / Holiday",
            priority: initialData.priority || "Normal",
            startDate: initialData.start_date
              ? toLocalDateStr(initialData.start_date)
              : getTodayDateStr(),
            endDate: initialData.end_date ? toLocalDateStr(initialData.end_date) : "",
            isActive: initialData.is_active !== false,
          });
        } else {
          setFormData({
            gymId: targetGymId,
            branchId: initialBranch,
            title: "",
            content: "",
            category: "Closure / Holiday",
            priority: "Normal",
            startDate: getTodayDateStr(),
            endDate: "",
            isActive: true,
          });
        }
      } catch (err) {
        console.error("Failed to load gyms/branches", err);
      }
    };

    fetchData();
    setError("");
  }, [isOpen, selectedGym, selectedBranch, defaultBranchId, initialData, user?.gym_id, userRole]);

  const handleGymChange = async (newGymId) => {
    setFormData((prev) => ({ ...prev, gymId: newGymId, branchId: "" }));
    try {
      const res = await api.get("/branches", { params: { gymId: newGymId, limit: 100 } });
      setBranches((res.data.data.branches || []).filter((b) => b.is_active));
    } catch (e) {
      console.error("Failed to fetch branches for gym", e);
    }
  };

  const applySuggestion = (s) => {
    setFormData((prev) => ({
      ...prev,
      title: s.title,
      category: s.category,
      priority: s.priority,
      content: s.content,
    }));
  };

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

      await api.post("/messages", {
        gymId: formData.gymId || selectedGym,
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
      console.error("Failed to create message", err);
      setError(err.response?.data?.message || "Failed to create message");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="New Message & Notice"
      subtitle="Publish an announcement, closure, or alert for branches"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Cancel"
      submitLabel="Publish Message"
      loading={loading}
      error={error}
    >
      <FormSection title="Quick Suggestions" description="Click any template to auto-fill">
        <div className="suggestion-chips-container">
          {QUICK_SUGGESTIONS.map((s, idx) => (
            <button
              type="button"
              key={idx}
              className="suggestion-chip"
              onClick={() => applySuggestion(s)}
            >
              <Sparkles size={12} style={{ marginRight: "4px" }} />
              {s.title}
            </button>
          ))}
        </div>
      </FormSection>

      <FormSection title="Notice Details">
        {(userRole === "system-admin" || userRole === "super-admin") && gyms.length > 1 && (
          <Select
            label="Gym"
            required
            value={formData.gymId}
            options={gyms.map((g) => ({ value: g.id, label: g.name }))}
            onChange={(e) => handleGymChange(e.target.value)}
          />
        )}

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
          placeholder="Write the full notice or announcement details here..."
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
    </FormPage>
  );
};

export default CreateMessage;
