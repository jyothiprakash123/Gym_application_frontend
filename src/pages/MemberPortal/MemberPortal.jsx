import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { LogOut, FileText, ExternalLink } from "lucide-react";
import api from "../../api/axios";
import "./MemberPortal.css";

const formatDate = (val) => {
  if (!val) return "—";
  const d = new Date(val);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN");
};

const formatINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const MemberPortal = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("subscriptions"); // 'subscriptions' | 'attendance' | 'profile'
  const [data, setData] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    address: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
    health_notes: "",
  });

  useEffect(() => {
    const loadOverview = async () => {
      try {
        setLoading(true);
        const res = await api.get("/member-portal/overview");
        const payload = res.data?.data;
        setData(payload);
        if (payload?.profile) {
          setProfileForm({
            address: payload.profile.address || "",
            emergency_contact_name: payload.profile.emergency_contact_name || "",
            emergency_contact_phone: payload.profile.emergency_contact_phone || "",
            health_notes: payload.profile.health_notes || "",
          });
        }
      } catch (err) {
        if (err.response?.status === 401 || err.response?.status === 403) {
          navigate("/member/login", { replace: true });
          return;
        }
        toast.error("Failed to load member portal.");
      } finally {
        setLoading(false);
      }
    };
    loadOverview();
  }, [navigate]);

  const handleLogout = async () => {
    try {
      await api.post("/member-portal/auth/logout");
    } finally {
      navigate("/member/login", { replace: true });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      await api.put("/member-portal/profile", profileForm);
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleOpenDocument = async (docId) => {
    try {
      const res = await api.get(`/member-portal/documents/${docId}/access`);
      const fileUrl = res.data?.data?.document?.file_url;
      if (fileUrl) {
        window.open(fileUrl, "_blank", "noopener,noreferrer");
      } else {
        toast.error("Document URL is unavailable.");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to access document.");
    }
  };

  if (loading) {
    return <div style={{ padding: "40px", textAlign: "center" }}>Loading Member Portal...</div>;
  }

  if (!data) return null;

  const { profile, activeMembership, memberships = [], payments = [], attendance = [], documents = [] } = data;
  const daysRemaining = activeMembership?.end_date
    ? Math.max(0, Math.ceil((new Date(activeMembership.end_date) - new Date()) / (1000 * 60 * 60 * 24)))
    : null;

  return (
    <div className="mp-shell">
      <header className="mp-topbar">
        <div className="mp-brand">
          <img
            src={profile.gym_logo_url || "/flexaura-mark.svg?v=3"}
            alt={profile.gym_name || "FlexAura"}
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "/flexaura-mark.svg?v=3";
            }}
          />
          <div>
            <div className="mp-brand-name">{profile.gym_name || "FlexAura Gym"}</div>
            <div className="mp-brand-sub">
              {profile.branch_name || "Main Branch"} · Welcome, {profile.full_name}
            </div>
          </div>
        </div>
        <button type="button" className="mp-logout-btn" onClick={handleLogout}>
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </header>

      <main className="mp-container">
        <section className="mp-status-banner">
          <div>
            <div className="mp-status-badge">
              {activeMembership ? activeMembership.status : "No Active Plan"}
            </div>
            <h2 style={{ margin: "0 0 6px", fontSize: "20px" }}>
              {activeMembership?.plan_name || "Membership Overview"}
            </h2>
            <div style={{ fontSize: "13.5px", opacity: 0.9 }}>
              {activeMembership
                ? `Valid: ${formatDate(activeMembership.start_date)} – ${formatDate(activeMembership.end_date)}`
                : "Contact your gym front desk to activate a membership plan."}
            </div>
          </div>
          {daysRemaining !== null && (
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "28px", fontWeight: 800 }}>{daysRemaining}</div>
              <div style={{ fontSize: "12px", opacity: 0.85 }}>Days Remaining</div>
            </div>
          )}
        </section>

        <div className="mp-tabs">
          <button
            type="button"
            className={`mp-tab-btn ${tab === "subscriptions" ? "active" : ""}`}
            onClick={() => setTab("subscriptions")}
          >
            Subscriptions &amp; Payments
          </button>
          <button
            type="button"
            className={`mp-tab-btn ${tab === "attendance" ? "active" : ""}`}
            onClick={() => setTab("attendance")}
          >
            Attendance History
          </button>
          <button
            type="button"
            className={`mp-tab-btn ${tab === "profile" ? "active" : ""}`}
            onClick={() => setTab("profile")}
          >
            Profile &amp; Documents
          </button>
        </div>

        {tab === "subscriptions" && (
          <>
            <div className="mp-card">
              <h3>Subscription History</h3>
              <div className="table-wrapper">
                <table className="mp-table">
                  <thead>
                    <tr>
                      <th>Plan</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Price</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {memberships.length === 0 ? (
                      <tr><td colSpan={5}>No subscription records found.</td></tr>
                    ) : (
                      memberships.map((m) => (
                        <tr key={m.id}>
                          <td>{m.plan_name || "Plan"}</td>
                          <td>{formatDate(m.start_date)}</td>
                          <td>{formatDate(m.end_date)}</td>
                          <td>{formatINR(m.plan_price)}</td>
                          <td>{m.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mp-card">
              <h3>Payment &amp; Invoice History</h3>
              <div className="table-wrapper">
                <table className="mp-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Invoice #</th>
                      <th>Plan / Notes</th>
                      <th>Mode</th>
                      <th>Tax</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.length === 0 ? (
                      <tr><td colSpan={7}>No payment records found.</td></tr>
                    ) : (
                      payments.map((p) => (
                        <tr key={p.id}>
                          <td>{formatDate(p.payment_date)}</td>
                          <td>{p.invoice_number || "—"}</td>
                          <td>{p.invoice_plan_name || p.notes || "Payment"}</td>
                          <td>{p.payment_mode}</td>
                          <td>{Number(p.total_tax) > 0 ? `${formatINR(p.total_tax)} (${p.gst_rate}%)` : "—"}</td>
                          <td><strong>{formatINR(p.amount)}</strong></td>
                          <td>{p.status}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab === "attendance" && (
          <div className="mp-card">
            <h3>Attendance History</h3>
            <div className="table-wrapper">
              <table className="mp-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Branch</th>
                    <th>Check-In</th>
                    <th>Check-Out</th>
                    <th>Method</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.length === 0 ? (
                    <tr><td colSpan={6}>No attendance records found.</td></tr>
                  ) : (
                    attendance.map((a) => (
                      <tr key={a.id}>
                        <td>{formatDate(a.attendance_date)}</td>
                        <td>{a.branch_name || "—"}</td>
                        <td>{a.check_in_time ? new Date(a.check_in_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                        <td>{a.check_out_time ? new Date(a.check_out_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                        <td>{a.method || "—"}</td>
                        <td>
                          {a.status === 1 || String(a.status).toLowerCase() === "present"
                            ? "Present"
                            : a.status === 0 || String(a.status).toLowerCase() === "absent"
                            ? "Absent"
                            : a.status ?? "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "profile" && (
          <>
            <div className="mp-card">
              <h3>My Profile</h3>
              <form onSubmit={handleSaveProfile}>
                <div className="mp-profile-grid">
                  <div className="mp-field">
                    <label>Full Name</label>
                    <input type="text" value={profile.full_name || ""} disabled />
                  </div>
                  <div className="mp-field">
                    <label>Email</label>
                    <input type="text" value={profile.email || ""} disabled />
                  </div>
                  <div className="mp-field">
                    <label>Mobile Phone</label>
                    <input type="text" value={profile.phone || ""} disabled />
                  </div>
                  <div className="mp-field">
                    <label>Address</label>
                    <input
                      type="text"
                      value={profileForm.address}
                      onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
                    />
                  </div>
                  <div className="mp-field">
                    <label>Emergency Contact Name</label>
                    <input
                      type="text"
                      value={profileForm.emergency_contact_name}
                      onChange={(e) => setProfileForm((p) => ({ ...p, emergency_contact_name: e.target.value }))}
                    />
                  </div>
                  <div className="mp-field">
                    <label>Emergency Contact Phone</label>
                    <input
                      type="tel"
                      value={profileForm.emergency_contact_phone}
                      onChange={(e) =>
                        setProfileForm((p) => ({
                          ...p,
                          emergency_contact_phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                        }))
                      }
                    />
                  </div>
                </div>
                <div className="mp-field">
                  <label>Health / Medical Notes</label>
                  <textarea
                    rows={3}
                    value={profileForm.health_notes}
                    onChange={(e) => setProfileForm((p) => ({ ...p, health_notes: e.target.value }))}
                  />
                </div>
                <button type="submit" className="mp-btn-primary" style={{ maxWidth: "220px" }} disabled={savingProfile}>
                  {savingProfile ? "Saving..." : "Save Profile"}
                </button>
              </form>
            </div>

            <div className="mp-card">
              <h3>Membership Documents</h3>
              {documents.length === 0 ? (
                <p style={{ color: "#64748b", fontSize: "13.5px" }}>No membership documents uploaded yet.</p>
              ) : (
                documents.map((doc) => (
                  <div key={doc.id} className="mp-doc-item">
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <FileText size={18} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{doc.doc_type || "Document"}</div>
                        <div style={{ fontSize: "12px", color: "#64748b" }}>
                          Uploaded {formatDate(doc.uploaded_at)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="mp-tab-btn"
                      onClick={() => handleOpenDocument(doc.id)}
                      style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                    >
                      <span>View</span>
                      <ExternalLink size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default MemberPortal;
