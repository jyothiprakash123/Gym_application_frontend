import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { ArrowLeft, User, Phone, Mail, Calendar, MapPin, Activity, Star, CreditCard, RotateCw, Printer, Eye } from "lucide-react";
import SelectPaymentModal from "../Members/SelectPaymentModal";
import ReceiptModal from "../../components/ReceiptModal";
import { getDaysRemaining } from "../../utils/dateUtils";
import "./MemberDetails.css";

const MemberDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isRenewalOpen, setIsRenewalOpen] = useState(false);
  const [selectedReceiptPaymentId, setSelectedReceiptPaymentId] = useState(null);
  const [photoPreviewOpen, setPhotoPreviewOpen] = useState(false);

  useEffect(() => {
    if (!photoPreviewOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setPhotoPreviewOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [photoPreviewOpen]);

  const fetchMemberDetails = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get(`/members/${id}`);
      setMember(response.data.data.member);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load member details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchMemberDetails();
  }, [fetchMemberDetails]);

  if (loading) {
    return (
      <div className="md-container">
        <div className="md-loading">Loading member details...</div>
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="md-container">
        <button className="md-back-btn" onClick={() => navigate("/members")}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="md-error">{error || "Member not found."}</div>
      </div>
    );
  }

  const getAvatarLetter = (name) => {
    return name ? name.charAt(0).toUpperCase() : "M";
  };

  const formatDate = (dateString) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  };

  const payments = member.payments || [];
  const totalPaid = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

  return (
    <div className="md-container">
      {/* Header Area */}
      <div className="md-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button className="md-back-btn" onClick={() => navigate("/members")}>
          <ArrowLeft size={16} /> Back
        </button>
        <button
          className="btn-primary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}
          onClick={() => setIsRenewalOpen(true)}
        >
          <RotateCw size={14} /> {member.plan_name || member.expiry_date ? "Renew Membership" : "Assign Plan"}
        </button>
      </div>

      <div className="md-profile-card">
        <div className="md-profile-header">
          {member.profile_photo_url ? (
            <button
              type="button"
              className="md-avatar md-avatar-clickable"
              onClick={() => setPhotoPreviewOpen(true)}
              title="Preview photo"
              aria-label="Preview member photo"
            >
              <img src={member.profile_photo_url} alt={member.full_name} />
              <span className="md-avatar-eye-badge" aria-hidden="true">
                <Eye size={18} />
              </span>
            </button>
          ) : (
            <div className="md-avatar">
              <span>{getAvatarLetter(member.full_name)}</span>
            </div>
          )}
          <div className="md-profile-title">
            <h1>{member.full_name}</h1>
            <div className="md-badges">
              {member.is_active ? (
                <span className="badge b-active">Active</span>
              ) : (
                <span className="badge b-inactive">Inactive</span>
              )}
              {member.plan_name ? (
                <span className="badge b-plan">{member.plan_name}</span>
              ) : (
                <span className="badge b-noplan">No Active Plan</span>
              )}
            </div>
            <p className="md-sub-text">
              {member.gym_name} {member.branch_name ? `• ${member.branch_name}` : ""}
            </p>
          </div>
        </div>

        {/* Detailed Sections */}
        <div className="md-details-grid">
          {/* Contact Info */}
          <div className="md-section">
            <h2 className="md-section-title">Contact Information</h2>
            <div className="md-info-list">
              <div className="md-info-item">
                <Mail size={18} className="md-icon" />
                <div>
                  <div className="md-label">Email Address</div>
                  <div className="md-value">{member.email || "—"}</div>
                </div>
              </div>
              <div className="md-info-item">
                <Phone size={18} className="md-icon" />
                <div>
                  <div className="md-label">Phone Number</div>
                  <div className="md-value">{member.phone || "—"}</div>
                </div>
              </div>
              <div className="md-info-item">
                <MapPin size={18} className="md-icon" />
                <div>
                  <div className="md-label">Address</div>
                  <div className="md-value">
                    {[
                      member.address,
                      member.city,
                      member.state,
                      member.country,
                      member.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Personal Info */}
          <div className="md-section">
            <h2 className="md-section-title">Personal Details</h2>
            <div className="md-info-list">
              <div className="md-info-item">
                <User size={18} className="md-icon" />
                <div>
                  <div className="md-label">Gender</div>
                  <div className="md-value" style={{textTransform: 'capitalize'}}>{member.gender || "—"}</div>
                </div>
              </div>
              <div className="md-info-item">
                <Calendar size={18} className="md-icon" />
                <div>
                  <div className="md-label">Date of Birth</div>
                  <div className="md-value">{formatDate(member.date_of_birth)}</div>
                </div>
              </div>
              <div className="md-info-item">
                <Calendar size={18} className="md-icon" />
                <div>
                  <div className="md-label">Joining Date</div>
                  <div className="md-value">{formatDate(member.join_date)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Plan & Membership */}
          <div className="md-section">
            <h2 className="md-section-title">Membership Status</h2>
            <div className="md-info-list">
              <div className="md-info-item">
                <Star size={18} className="md-icon" />
                <div>
                  <div className="md-label">Current Plan</div>
                  <div className="md-value">
                    {member.plan_name ? (
                      <span className="md-badge md-badge-plan">{member.plan_name}</span>
                    ) : "—"}
                  </div>
                </div>
              </div>
              <div className="md-info-item">
                <Calendar size={18} className="md-icon" />
                <div>
                  <div className="md-label">Plan Expiry</div>
                  <div className="md-value" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {member.expiry_date ? (
                      <>
                        <span className="md-badge md-badge-expiry">{formatDate(member.expiry_date)}</span>
                        {(() => {
                          if (member.membership_status === 'on_hold') {
                            return (
                              <span className="badge" style={{ fontSize: '11px', padding: '2px 8px', background: 'rgba(245, 158, 11, 0.15)', color: '#d97706', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                                On Hold
                              </span>
                            );
                          }
                          const remaining = getDaysRemaining(member.expiry_date);
                          if (remaining !== null && remaining < 0) {
                            return (
                              <span className="badge b-inactive" style={{ fontSize: '11px', padding: '2px 8px' }}>
                                Expired ({Math.abs(remaining)}d ago)
                              </span>
                            );
                          }
                          if (remaining !== null && remaining <= 7 && remaining >= 0) {
                            return (
                              <span
                                className="badge"
                                style={{
                                  fontSize: '11px',
                                  padding: '2px 8px',
                                  backgroundColor: remaining <= 2 ? 'rgba(239, 68, 68, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                                  color: remaining <= 2 ? '#dc2626' : '#b45309',
                                  border: `1px solid ${remaining <= 2 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
                                  fontWeight: 600
                                }}
                              >
                                {remaining === 0 ? "Expires Today" : remaining === 1 ? "Expires Tomorrow" : `Expiring in ${remaining} days`}
                              </span>
                            );
                          }
                          return null;
                        })()}
                      </>
                    ) : "—"}
                  </div>
                </div>
              </div>
              <div className="md-info-item">
                <Activity size={18} className="md-icon" />
                <div>
                  <div className="md-label">Account Created</div>
                  <div className="md-value">{formatDate(member.created_at)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Health & Emergency */}
          <div className="md-section">
            <h2 className="md-section-title">Emergency & Health</h2>
            <div className="md-info-list">
              <div className="md-info-item">
                <User size={18} className="md-icon" />
                <div>
                  <div className="md-label">Emergency Contact</div>
                  <div className="md-value">{member.emergency_contact_name || "—"}</div>
                </div>
              </div>
              <div className="md-info-item">
                <Phone size={18} className="md-icon" />
                <div>
                  <div className="md-label">Emergency Phone</div>
                  <div className="md-value">{member.emergency_contact_phone || "—"}</div>
                </div>
              </div>
              <div className="md-info-item md-full-width">
                <Activity size={18} className="md-icon" />
                <div>
                  <div className="md-label">Health Notes & Weight info</div>
                  <div className="md-value">{member.health_notes || "No specific health notes provided."}</div>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Payment History Section */}
        <div className="md-payments-section">
          <div className="md-payments-header">
            <div>
              <h2 className="md-section-title" style={{ borderBottom: 'none', marginBottom: '4px', paddingBottom: 0 }}>
                Payment History
              </h2>
              <p className="md-payments-subtitle">
                All membership fees and payment transactions recorded for this member ({payments.length} {payments.length === 1 ? 'record' : 'records'})
              </p>
            </div>
            {payments.length > 0 && (
              <div className="md-total-paid-card">
                <span className="md-total-label">Total Paid:</span>
                <span className="md-total-val">₹{totalPaid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            )}
          </div>

          {payments.length === 0 ? (
            <div className="md-no-payments">
              <CreditCard size={32} className="md-empty-icon" />
              <p>No payments recorded yet for this member.</p>
            </div>
          ) : (
            <div className="md-payments-table-wrap">
              <table className="md-payments-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Plan</th>
                    <th>Validity Period</th>
                    <th>Amount</th>
                    <th>Payment Mode</th>
                    <th>Reference</th>
                    <th>Status</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((pmt) => (
                    <tr key={pmt.id}>
                      <td>
                        <div className="md-pmt-date">{formatDate(pmt.payment_date || pmt.created_at)}</div>
                      </td>
                      <td>
                        {pmt.plan_name ? (
                          <span className="badge b-plan" style={{ fontSize: '11px' }}>
                            <i className="fa-regular fa-calendar" style={{ fontSize: '10px', marginRight: '4px' }}></i>
                            {pmt.plan_name}
                          </span>
                        ) : (
                          <span className="md-text-muted">—</span>
                        )}
                      </td>
                      <td>
                        {pmt.start_date && pmt.end_date ? (
                          <span className="md-pmt-validity">
                            {formatDate(pmt.start_date)} – {formatDate(pmt.end_date)}
                          </span>
                        ) : (
                          <span className="md-text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <strong className="md-pmt-amount">
                          ₹{parseFloat(pmt.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </strong>
                      </td>
                      <td>
                        <span className="md-pmt-mode">
                          {pmt.payment_mode ? pmt.payment_mode.toUpperCase() : 'CASH'}
                        </span>
                      </td>
                      <td>
                        <span className="md-pmt-ref">
                          {pmt.payment_ref || '—'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${pmt.status === 'completed' || !pmt.status ? 'b-active' : 'b-inactive'}`} style={{ fontSize: '11px' }}>
                          <i className="fa-solid fa-circle-check" style={{ fontSize: '9px', marginRight: '4px' }}></i>
                          {pmt.status ? (pmt.status.charAt(0).toUpperCase() + pmt.status.slice(1)) : 'Completed'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="md-receipt-btn"
                          onClick={() => setSelectedReceiptPaymentId(pmt.id)}
                          title="Print Receipt / View Invoice"
                        >
                          <Printer size={13} />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Membership History Section */}
        {member.memberships && member.memberships.length > 0 && (
          <div className="md-payments-section" style={{ marginTop: '24px' }}>
            <div className="md-payments-header">
              <div>
                <h2 className="md-section-title" style={{ borderBottom: 'none', marginBottom: '4px', paddingBottom: 0 }}>
                  Membership History
                </h2>
                <p className="md-payments-subtitle">
                  Historical log of all plans, renewals, and holds ({member.memberships.length} {member.memberships.length === 1 ? 'record' : 'records'})
                </p>
              </div>
            </div>

            <div className="md-payments-table-wrap">
              <table className="md-payments-table">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Start Date</th>
                    <th>End Date</th>
                    <th>Status</th>
                    <th>Freeze Info</th>
                  </tr>
                </thead>
                <tbody>
                  {member.memberships.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <span className="badge b-plan" style={{ fontSize: '11px' }}>
                          <Star size={10} style={{ marginRight: '4px' }} />
                          {m.plan_name || 'Standard'}
                        </span>
                      </td>
                      <td>{formatDate(m.start_date)}</td>
                      <td>{formatDate(m.end_date)}</td>
                      <td>
                        <span className={`badge ${m.status === 'active' ? 'b-active' : m.status === 'on_hold' ? 'badge-warning' : 'b-inactive'}`} style={{ fontSize: '11px' }}>
                          {m.status ? m.status.replace('_', ' ').toUpperCase() : 'EXPIRED'}
                        </span>
                      </td>
                      <td>
                        {m.freeze_start && m.freeze_end ? (
                          <span style={{ fontSize: '11px', color: '#d97706' }}>
                            Frozen: {formatDate(m.freeze_start)} – {formatDate(m.freeze_end)}
                          </span>
                        ) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>

      <SelectPaymentModal
        isOpen={isRenewalOpen}
        memberId={member.id}
        branchId={member.branch_id}
        gymId={member.gym_id}
        activePlanId={member.plan_id}
        activeExpiryDate={member.expiry_date}
        activeMembershipStatus={member.membership_status}
        onClose={() => setIsRenewalOpen(false)}
        onSuccess={() => {
          fetchMemberDetails();
        }}
      />

      <ReceiptModal
        isOpen={Boolean(selectedReceiptPaymentId)}
        paymentId={selectedReceiptPaymentId}
        onClose={() => setSelectedReceiptPaymentId(null)}
      />

      {photoPreviewOpen && member.profile_photo_url && (
        <div
          className="md-photo-lightbox-overlay"
          onClick={() => setPhotoPreviewOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Member photo preview"
        >
          <div
            className="md-photo-lightbox-card"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="md-photo-lightbox-close"
              onClick={() => setPhotoPreviewOpen(false)}
              aria-label="Close preview"
            >
              ✕
            </button>
            <img src={member.profile_photo_url} alt={member.full_name} />
          </div>
        </div>
      )}
    </div>
  );
};

export default MemberDetails;
