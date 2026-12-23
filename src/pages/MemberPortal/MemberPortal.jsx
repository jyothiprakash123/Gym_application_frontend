import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { LogOut, FileText, ExternalLink } from "lucide-react";
import api from "../../api/axios";
import {
  Button,
  Badge,
  Card,
  FieldRow,
  Input,
  TextArea,
  Skeleton,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "../../components/ui";
import "./MemberPortal.css";

const formatDate = (val) => {
  if (!val) return "—";
  const d = new Date(val);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN");
};

const formatINR = (val) =>
  `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getStatusVariant = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "active" || s === "completed" || s === "present") return "success";
  if (s === "on_hold" || s === "pending") return "warning";
  if (s === "expired" || s === "inactive" || s === "absent" || s === "cancelled") {
    return "danger";
  }
  return "neutral";
};

const MemberPortal = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("subscriptions");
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
    return (
      <div className="mp-container" style={{ paddingTop: 40, display: "flex", flexDirection: "column", gap: 16 }}>
        <Skeleton style={{ height: 110, width: "100%" }} />
        <Skeleton style={{ height: 220, width: "100%" }} />
      </div>
    );
  }

  if (!data) return null;

  const {
    profile,
    activeMembership,
    memberships = [],
    payments = [],
    attendance = [],
    documents = [],
  } = data;

  const daysRemaining = activeMembership?.end_date
    ? Math.max(
        0,
        Math.ceil(
          (new Date(activeMembership.end_date) - new Date()) / (1000 * 60 * 60 * 24)
        )
      )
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
        <Button variant="secondary" size="sm" icon={<LogOut size={15} />} onClick={handleLogout}>
          Sign Out
        </Button>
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

        <div className="mp-tabs" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button
            size="sm"
            variant={tab === "subscriptions" ? "primary" : "secondary"}
            onClick={() => setTab("subscriptions")}
          >
            Subscriptions &amp; Payments
          </Button>
          <Button
            size="sm"
            variant={tab === "attendance" ? "primary" : "secondary"}
            onClick={() => setTab("attendance")}
          >
            Attendance History
          </Button>
          <Button
            size="sm"
            variant={tab === "profile" ? "primary" : "secondary"}
            onClick={() => setTab("profile")}
          >
            Profile &amp; Documents
          </Button>
        </div>

        {tab === "subscriptions" && (
          <>
            <Card className="mp-card">
              <h3>Subscription History</h3>
              <Table className="mp-table" cardClassName="ui-table-embedded">
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Plan</TableHeaderCell>
                    <TableHeaderCell>Start Date</TableHeaderCell>
                    <TableHeaderCell>End Date</TableHeaderCell>
                    <TableHeaderCell>Price</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {memberships.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="ui-table-state-cell">
                        No subscription records found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    memberships.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>{m.plan_name || "Plan"}</TableCell>
                        <TableCell>{formatDate(m.start_date)}</TableCell>
                        <TableCell>{formatDate(m.end_date)}</TableCell>
                        <TableCell>{formatINR(m.plan_price)}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(m.status)}>{m.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>

            <Card className="mp-card">
              <h3>Payment &amp; Invoice History</h3>
              <Table className="mp-table" cardClassName="ui-table-embedded">
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Date</TableHeaderCell>
                    <TableHeaderCell>Invoice #</TableHeaderCell>
                    <TableHeaderCell>Plan / Notes</TableHeaderCell>
                    <TableHeaderCell>Mode</TableHeaderCell>
                    <TableHeaderCell>Tax</TableHeaderCell>
                    <TableHeaderCell>Amount</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="ui-table-state-cell">
                        No payment records found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    payments.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>{formatDate(p.payment_date)}</TableCell>
                        <TableCell>{p.invoice_number || "—"}</TableCell>
                        <TableCell>
                          {p.invoice_plan_name || p.notes || "Payment"}
                        </TableCell>
                        <TableCell>
                          <Badge variant="info">{p.payment_mode}</Badge>
                        </TableCell>
                        <TableCell>
                          {Number(p.total_tax) > 0
                            ? `${formatINR(p.total_tax)} (${p.gst_rate}%)`
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <strong>{formatINR(p.amount)}</strong>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(p.status)}>{p.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>
          </>
        )}

        {tab === "attendance" && (
          <Card className="mp-card">
            <h3>Attendance History</h3>
            <Table className="mp-table" cardClassName="ui-table-embedded">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>Branch</TableHeaderCell>
                  <TableHeaderCell>Check-In</TableHeaderCell>
                  <TableHeaderCell>Check-Out</TableHeaderCell>
                  <TableHeaderCell>Method</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {attendance.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="ui-table-state-cell">
                      No attendance records found.
                    </TableCell>
                  </TableRow>
                ) : (
                  attendance.map((a) => {
                    const statusText =
                      a.status === 1 || String(a.status).toLowerCase() === "present"
                        ? "Present"
                        : a.status === 0 || String(a.status).toLowerCase() === "absent"
                          ? "Absent"
                          : a.status ?? "—";
                    return (
                      <TableRow key={a.id}>
                        <TableCell>{formatDate(a.attendance_date)}</TableCell>
                        <TableCell>{a.branch_name || "—"}</TableCell>
                        <TableCell>
                          {a.check_in_time
                            ? new Date(a.check_in_time).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "—"}
                        </TableCell>
                        <TableCell>
                          {a.check_out_time
                            ? new Date(a.check_out_time).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "—"}
                        </TableCell>
                        <TableCell>{a.method || "—"}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusVariant(statusText)}>
                            {statusText}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        )}

        {tab === "profile" && (
          <>
            <Card className="mp-card">
              <h3>My Profile</h3>
              <form
                onSubmit={handleSaveProfile}
                style={{ display: "flex", flexDirection: "column", gap: 14 }}
              >
                <FieldRow cols={2}>
                  <Input label="Full Name" value={profile.full_name || ""} disabled />
                  <Input label="Email" value={profile.email || ""} disabled />
                </FieldRow>
                <FieldRow cols={2}>
                  <Input label="Mobile Phone" value={profile.phone || ""} disabled />
                  <Input
                    label="Address"
                    value={profileForm.address}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, address: e.target.value }))
                    }
                  />
                </FieldRow>
                <FieldRow cols={2}>
                  <Input
                    label="Emergency Contact Name"
                    value={profileForm.emergency_contact_name}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        emergency_contact_name: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Emergency Contact Phone"
                    type="tel"
                    value={profileForm.emergency_contact_phone}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        emergency_contact_phone: e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10),
                      }))
                    }
                  />
                </FieldRow>
                <TextArea
                  label="Health / Medical Notes"
                  rows={3}
                  value={profileForm.health_notes}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, health_notes: e.target.value }))
                  }
                />
                <div>
                  <Button type="submit" variant="primary" loading={savingProfile}>
                    {savingProfile ? "Saving..." : "Save Profile"}
                  </Button>
                </div>
              </form>
            </Card>

            <Card className="mp-card">
              <h3>Membership Documents</h3>
              {documents.length === 0 ? (
                <p style={{ color: "var(--text-secondary)", fontSize: "13.5px", margin: 0 }}>
                  No membership documents uploaded yet.
                </p>
              ) : (
                documents.map((doc) => (
                  <div key={doc.id} className="mp-doc-item">
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <FileText size={18} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{doc.doc_type || "Document"}</div>
                        <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                          Uploaded {formatDate(doc.uploaded_at)}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<ExternalLink size={14} />}
                      onClick={() => handleOpenDocument(doc.id)}
                    >
                      View
                    </Button>
                  </div>
                ))
              )}
            </Card>
          </>
        )}
      </main>
    </div>
  );
};

export default MemberPortal;
