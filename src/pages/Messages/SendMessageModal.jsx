import { useState, useEffect } from "react";
import api from "../../api/axios";
import { 
  X, 
  Mail, 
  Send, 
  Users, 
  Globe, 
  Building2, 
  CheckCircle, 
  AlertCircle, 
  MessageSquare, 
  Sparkles,
  ShieldCheck
} from "lucide-react";
import useEscapeKey from "../../hooks/useEscapeKey";
import "./Messages.css";

const SendMessageModal = ({ isOpen, message, onClose, onSuccess }) => {
  useEscapeKey(onClose, isOpen);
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
          setError(err.response?.data?.message || "Failed to load recipient details");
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

  if (!isOpen || !message) return null;

  const isCommon = !message.branch_id;

  return (
    <div className="side-panel-overlay" onClick={onClose} style={{ zIndex: 1100 }}>
      <div 
        className="send-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="send-modal-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div className="send-modal-icon-badge">
              <Mail size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: "17px", color: "var(--text-primary)" }}>
                Send Message to Members
              </h3>
              <p style={{ margin: "2px 0 0 0", fontSize: "12.5px", color: "var(--text-muted)" }}>
                Broadcast announcement directly to member inboxes via SMTP Email
              </p>
            </div>
          </div>
          <button className="close-panel-btn" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="send-modal-body">
          {error && (
            <div className="send-modal-alert danger">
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
            <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--text-secondary)" }}>
              <div className="spinner" style={{ margin: "0 auto 12px" }}></div>
              Loading member audience & recipient preview...
            </div>
          ) : (
            <>
              {/* Target Audience Banner */}
              <div className="send-audience-banner">
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  {isCommon ? <Globe size={18} color="#2563eb" /> : <Building2 size={18} color="#7c3aed" />}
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

              {/* Recipient Stats Grid */}
              <div className="send-stats-grid">
                <div className="send-stat-box primary">
                  <div className="send-stat-num">{previewData?.emailRecipientsCount || 0}</div>
                  <div className="send-stat-title">
                    <Mail size={13} style={{ marginRight: 4 }} />
                    Email Recipients (SMTP)
                  </div>
                  <div className="send-stat-hint">Active members with valid emails</div>
                </div>

                <div className="send-stat-box neutral">
                  <div className="send-stat-num">{previewData?.smsRecipientsCount || 0}</div>
                  <div className="send-stat-title">
                    <MessageSquare size={13} style={{ marginRight: 4 }} />
                    Phone / SMS Audience
                  </div>
                  <div className="send-stat-hint">Available when converting to SMS later</div>
                </div>
              </div>

              {/* Message Details Preview Card */}
              <div className="send-preview-card">
                <div className="preview-card-header">
                  <span className="preview-label">Email Subject & Notice</span>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <span className="cat-badge cat-badge-closure" style={{ fontSize: "10.5px" }}>
                      {message.category || "Notice"}
                    </span>
                    <span className="priority-badge priority-normal" style={{ fontSize: "10.5px" }}>
                      {message.priority || "Normal"}
                    </span>
                  </div>
                </div>

                <div className="preview-card-title">
                  {message.title}
                </div>

                <div className="preview-card-content">
                  {message.content}
                </div>

                <div className="preview-card-footer">
                  <ShieldCheck size={14} color="#16a34a" />
                  <span>Branded FlexAura email template with header & footer applied automatically</span>
                </div>
              </div>

              {/* Sample Recipients Chips */}
              {previewData?.sampleRecipients?.length > 0 && (
                <div style={{ marginTop: "14px" }}>
                  <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "6px" }}>
                    Sample Recipients:
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                    {previewData.sampleRecipients.map((rec, i) => (
                      <span key={i} className="recipient-pill" title={`${rec.name} (${rec.email})`}>
                        {rec.name} <span style={{ opacity: 0.65 }}>({rec.email})</span>
                      </span>
                    ))}
                    {previewData.emailRecipientsCount > previewData.sampleRecipients.length && (
                      <span className="recipient-pill more">
                        +{previewData.emailRecipientsCount - previewData.sampleRecipients.length} more
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Optional Test Email Checkbox */}
              <div className="test-email-section">
                <label className="test-email-toggle">
                  <input
                    type="checkbox"
                    checked={includeTestCopy}
                    onChange={(e) => setIncludeTestCopy(e.target.checked)}
                  />
                  <span>Send a test copy to a specific email</span>
                </label>

                {includeTestCopy && (
                  <input
                    type="email"
                    className="test-email-input"
                    placeholder="Enter email address (e.g. admin@gym.com)"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                  />
                )}
              </div>
            </>
          )}
        </div>

        {/* Modal Actions Footer */}
        <div className="send-modal-footer">
          <button 
            type="button" 
            className="btn-secondary" 
            onClick={onClose} 
            disabled={loading}
          >
            Cancel
          </button>

          <button
            type="button"
            className="btn-primary"
            onClick={handleSend}
            disabled={loading || fetching || (previewData?.emailRecipientsCount === 0 && !testEmail)}
            style={{ display: "flex", alignItems: "center", gap: "7px" }}
          >
            <Send size={14} />
            {loading ? "Sending Broadcast..." : `Send Email to ${previewData?.emailRecipientsCount || 0} Members`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SendMessageModal;
