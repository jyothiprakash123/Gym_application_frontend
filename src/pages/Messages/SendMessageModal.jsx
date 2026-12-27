import { useState, useEffect } from "react";
import api from "../../api/axios";
import {
  Mail,
  Send,
  Globe,
  Building2,
  CheckCircle,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import {
  Modal,
  Button,
  Badge,
  Checkbox,
  Input,
  Skeleton,
} from "../../components/ui";
import "./Messages.css";

const SendMessageModal = ({ isOpen, message, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [previewData, setPreviewData] = useState(null);
  const [testEmail, setTestEmail] = useState("");
  const [includeTestCopy, setIncludeTestCopy] = useState(false);

  useEffect(() => {
    if (isOpen && message?.id) {
      const fetchPreview = async () => {
        try {
          setFetching(true);
          setError("");
          setSuccessMsg("");
          const res = await api.get(`/messages/${message.id}/recipients`);
          setPreviewData(res.data.data);
        } catch (err) {
          console.error("Failed to load recipients preview:", err);
          setError(
            err.response?.data?.message || "Failed to load recipient details"
          );
        } finally {
          setFetching(false);
        }
      };

      fetchPreview();
    }
  }, [isOpen, message]);

  const handleSend = async () => {
    try {
      setLoading(true);
      setError("");

      const payload = {};
      if (includeTestCopy && testEmail.trim()) {
        payload.testEmail = testEmail.trim();
      }

      const res = await api.post(`/messages/${message.id}/send`, payload);

      setSuccessMsg(res.data.message || "Message broadcast sent successfully!");
      setLoading(false);
      onSuccess?.();

      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      console.error("Failed to send broadcast:", err);
      setError(err.response?.data?.message || "Failed to send broadcast email");
      setLoading(false);
    }
  };

  if (!message) return null;

  const isCommon = !message.branch_id;
  const emailCount = previewData?.emailRecipientsCount || 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Send Message to Members"
      subtitle="Broadcast announcement directly to member inboxes via SMTP Email"
      size="lg"
      loading={loading}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            icon={<Send size={14} />}
            loading={loading}
            disabled={
              fetching || (emailCount === 0 && !(includeTestCopy && testEmail.trim()))
            }
            onClick={handleSend}
          >
            {loading
              ? "Sending Broadcast..."
              : `Send Email to ${emailCount} Members`}
          </Button>
        </>
      }
    >
      {error && (
        <div className="send-modal-alert danger" role="alert">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="send-modal-alert success">
          <CheckCircle size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {fetching ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <Skeleton style={{ height: 52, width: "100%" }} />
          <Skeleton style={{ height: 84, width: "100%" }} />
          <Skeleton style={{ height: 112, width: "100%" }} />
        </div>
      ) : (
        <>
          <div className="send-audience-banner">
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {isCommon ? (
                <Globe size={18} color="var(--accent-blue, #2563eb)" />
              ) : (
                <Building2 size={18} color="var(--brand-gold-bright, #3b82f6)" />
              )}
              <div>
                <span className="audience-target-label">Target Audience:</span>
                <strong className="audience-target-name">
                  {isCommon
                    ? `All Active Members of ${previewData?.message?.gym_name || "Gym"} (Common across all branches)`
                    : `Active Members of ${previewData?.message?.branch_name || "Selected Branch"}`}
                </strong>
              </div>
            </div>
          </div>

          <div className="send-stats-grid">
            <div className="send-stat-box primary">
              <div className="send-stat-num">{emailCount}</div>
              <div className="send-stat-title">
                <Mail size={13} style={{ marginRight: 4 }} />
                Email Recipients (SMTP)
              </div>
              <div className="send-stat-hint">
                Active members with valid emails
              </div>
            </div>

            <div className="send-stat-box neutral">
              <div className="send-stat-num">
                {previewData?.smsRecipientsCount || 0}
              </div>
              <div className="send-stat-title">
                <MessageSquare size={13} style={{ marginRight: 4 }} />
                Phone / SMS Audience
              </div>
              <div className="send-stat-hint">
                Available when converting to SMS later
              </div>
            </div>
          </div>

          <div className="send-preview-card">
            <div className="preview-card-header">
              <span className="preview-label">Email Subject & Notice</span>
              <div style={{ display: "flex", gap: 6 }}>
                <Badge variant="info">{message.category || "Notice"}</Badge>
                <Badge variant="neutral">{message.priority || "Normal"}</Badge>
              </div>
            </div>

            <div className="preview-card-title">{message.title}</div>
            <div className="preview-card-content">{message.content}</div>

            <div className="preview-card-footer">
              <ShieldCheck size={14} color="#16a34a" />
              <span>
                Branded FlexAura email template with header & footer applied
                automatically
              </span>
            </div>
          </div>

          {previewData?.sampleRecipients?.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                  marginBottom: 6,
                }}
              >
                Sample Recipients:
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {previewData.sampleRecipients.map((rec, i) => (
                  <span
                    key={i}
                    className="recipient-pill"
                    title={`${rec.name} (${rec.email})`}
                  >
                    {rec.name}{" "}
                    <span style={{ opacity: 0.65 }}>({rec.email})</span>
                  </span>
                ))}
                {emailCount > previewData.sampleRecipients.length && (
                  <span className="recipient-pill more">
                    +{emailCount - previewData.sampleRecipients.length} more
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="test-email-section">
            <Checkbox
              label="Send a test copy to a specific email"
              checked={includeTestCopy}
              onChange={(e) => setIncludeTestCopy(e.target.checked)}
            />

            {includeTestCopy && (
              <div style={{ marginTop: 10 }}>
                <Input
                  type="email"
                  placeholder="Enter email address (e.g. admin@gym.com)"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                />
              </div>
            )}
          </div>
        </>
      )}
    </Modal>
  );
};

export default SendMessageModal;
