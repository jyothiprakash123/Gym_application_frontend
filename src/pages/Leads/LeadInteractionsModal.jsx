import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import {
  Phone,
  Mail,
  MessageSquare,
  Calendar,
  FileText,
  Clock,
  User,
  Trash2,
  Send,
} from "lucide-react";
import {
  FormPage,
  FormSection,
  Select,
  TextArea,
  Button,
  Badge,
  Skeleton,
} from "../../components/ui";

const formatDateTime = (dateStr) => {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatTimeAgo = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const seconds = Math.floor((new Date() - d) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
};

const getTypeIcon = (type) => {
  const t = String(type || "note").toLowerCase();
  switch (t) {
    case "call":
      return <Phone size={14} />;
    case "whatsapp":
    case "message":
      return <MessageSquare size={14} />;
    case "email":
      return <Mail size={14} />;
    case "meeting":
      return <Calendar size={14} />;
    default:
      return <FileText size={14} />;
  }
};

const getTypeLabel = (type) => {
  const t = String(type || "note").toLowerCase();
  switch (t) {
    case "call":
      return "Phone Call";
    case "whatsapp":
      return "WhatsApp";
    case "email":
      return "Email";
    case "meeting":
      return "Meeting / Visit";
    case "other":
      return "Other";
    default:
      return "Note";
  }
};

const LeadInteractionsModal = ({ isOpen, lead, onClose }) => {
  const [interactions, setInteractions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formNotes, setFormNotes] = useState("");
  const [formType, setFormType] = useState("note");

  useEffect(() => {
    if (isOpen && lead?.id) {
      fetchInteractions();
      setFormNotes("");
      setFormType("note");
      setError("");
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, lead?.id]);

  const fetchInteractions = async () => {
    if (!lead?.id) return;
    try {
      setLoading(true);
      setError("");
      const res = await api.get(`/leads/${lead.id}/interactions`);
      setInteractions(res.data.data.interactions || []);
    } catch (err) {
      console.error("Failed to fetch lead interactions", err);
      setError(
        err.response?.data?.message || "Failed to load interaction notes"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (!formNotes.trim()) {
      setError("Please enter a note");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      const res = await api.post(`/leads/${lead.id}/interactions`, {
        notes: formNotes.trim(),
        interaction_type: formType,
      });

      if (res.data?.data?.interaction) {
        setInteractions((prev) => [res.data.data.interaction, ...prev]);
        setFormNotes("");
        setFormType("note");
      }
    } catch (err) {
      console.error("Failed to add interaction note", err);
      setError(err.response?.data?.message || "Failed to save note");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (interactionId) => {
    if (
      !window.confirm("Are you sure you want to delete this interaction note?")
    ) {
      return;
    }

    try {
      await api.delete(`/leads/${lead.id}/interactions/${interactionId}`);
      setInteractions((prev) => prev.filter((i) => i.id !== interactionId));
      toast.success("Interaction note deleted");
    } catch (err) {
      console.error("Failed to delete interaction note", err);
      toast.error(err.response?.data?.message || "Failed to delete note");
    }
  };

  if (!lead) return null;

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Notes & Timeline"
      subtitle={`${lead.full_name}${lead.phone ? ` · ${lead.phone}` : ""}`}
      badge={lead.status ? <Badge variant="info">{lead.status}</Badge> : null}
      onSubmit={handleAddNote}
      onCancel={onClose}
      hideFooter={true}
      loading={submitting}
      error={error}
    >
      <FormSection title="Add Note / Activity">
        <Select
          label="Activity Type"
          value={formType}
          onChange={(e) => setFormType(e.target.value)}
          options={[
            { value: "note", label: "Note" },
            { value: "call", label: "Phone Call" },
            { value: "whatsapp", label: "WhatsApp" },
            { value: "email", label: "Email" },
            { value: "meeting", label: "Meeting" },
            { value: "other", label: "Other" },
          ]}
        />

        <TextArea
          label="Notes"
          placeholder="Record details about this interaction (e.g. Called lead, interested in annual membership, scheduled trial visit)..."
          value={formNotes}
          onChange={(e) => setFormNotes(e.target.value)}
          rows={3}
          disabled={submitting}
        />

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            icon={<Send size={13} />}
            loading={submitting}
            disabled={!formNotes.trim()}
          >
            {submitting ? "Adding..." : "Add Note"}
          </Button>
        </div>
      </FormSection>

      <FormSection
        title={
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Clock size={15} /> Activity History ({interactions.length})
          </span>
        }
      >
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Skeleton style={{ height: 64, width: "100%" }} />
            <Skeleton style={{ height: 64, width: "100%" }} />
            <Skeleton style={{ height: 64, width: "100%" }} />
          </div>
        ) : interactions.length === 0 ? (
          <div className="lead-timeline-empty">
            <FileText size={32} />
            <p>No interaction notes recorded yet.</p>
            <span>
              Add the first phone call, meeting, or follow-up note using the
              form above.
            </span>
          </div>
        ) : (
          <div className="lead-timeline-list">
            {interactions.map((item) => (
              <div key={item.id} className="lead-timeline-item">
                <div
                  className={`lead-timeline-badge type-${item.interaction_type || "note"}`}
                >
                  {getTypeIcon(item.interaction_type)}
                </div>
                <div className="lead-timeline-body">
                  <div className="lead-timeline-meta">
                    <div className="lead-timeline-author">
                      <span className="lead-timeline-type-tag">
                        {getTypeLabel(item.interaction_type)}
                      </span>
                      <span className="lead-timeline-dot">·</span>
                      <span className="lead-timeline-author-name">
                        <User size={12} />
                        {item.done_by_name || "Staff"}
                        {item.done_by_role && (
                          <span className="lead-timeline-author-role">
                            ({item.done_by_role})
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="lead-timeline-time-group">
                      <span
                        className="lead-timeline-time"
                        title={formatDateTime(item.interaction_date)}
                      >
                        {formatDateTime(item.interaction_date)}
                      </span>
                      {formatTimeAgo(item.interaction_date) && (
                        <span className="lead-timeline-ago">
                          ({formatTimeAgo(item.interaction_date)})
                        </span>
                      )}
                      <button
                        type="button"
                        className="lead-timeline-delete-btn"
                        title="Delete note"
                        onClick={() => handleDelete(item.id)}
                        aria-label="Delete note"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="lead-timeline-notes-text">{item.notes}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </FormSection>
    </FormPage>
  );
};

export default LeadInteractionsModal;
