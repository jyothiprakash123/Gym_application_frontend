import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { ArrowLeft, User, Phone, Mail, Calendar, MapPin, Activity, Star, CreditCard } from "lucide-react";
import "./MemberDetails.css";

const MemberDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMemberDetails = async () => {
      try {
        setLoading(true);
        const response = await api.get(`/members/${id}`);
        setMember(response.data.data.member);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load member details.");
      } finally {
        setLoading(false);
      }
    };
    fetchMemberDetails();
  }, [id]);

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
      <div className="md-header">
        <button className="md-back-btn" onClick={() => navigate("/members")}>
          <ArrowLeft size={16} /> Back
        </button>
      </div>

      <div className="md-profile-card">
        <div className="md-profile-header">
          <div className="md-avatar">
            {member.profile_photo_url ? (
              <img src={member.profile_photo_url} alt={member.full_name} />
            ) : (
              <span>{getAvatarLetter(member.full_name)}</span>
            )}
          </div>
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
                  <div className="md-value">{member.address || "—"}</div>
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
                  <div className="md-value">
                    {member.expiry_date ? (
                      <span className="md-badge md-badge-expiry">{formatDate(member.expiry_date)}</span>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default MemberDetails;
