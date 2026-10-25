import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import DatePicker from '../../components/ui/DatePicker';
import '../Gyms/CreateGym.css';
import './SelectPaymentModal.css';

// Helpers for clean local date handling
const toLocalDateStr = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getNextDayStr = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  d.setDate(d.getDate() + 1);
  return toLocalDateStr(d);
};

const formatDisplayDate = (dateInput) => {
  if (!dateInput) return '';
  const d = new Date(dateInput.includes && !dateInput.includes('T') ? dateInput + 'T00:00:00' : dateInput);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-GB'); // DD/MM/YYYY
};

const getExpiryDiffDays = (dateInput) => {
  if (!dateInput) return 0;
  const exp = new Date(dateInput);
  exp.setHours(0, 0, 0, 0);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffTime = now.getTime() - exp.getTime();
  return Math.round(diffTime / (1000 * 60 * 60 * 24));
};

const SelectPaymentModal = ({ isOpen, memberId, branchId, gymId, activePlanId, activeExpiryDate, activeMembershipStatus, onClose, onSuccess }) => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [paymentMode, setPaymentMode] = useState('cash');
  const [paymentRef, setPaymentRef] = useState('');
  const [amount, setAmount] = useState('');
  const [startDate, setStartDate] = useState(toLocalDateStr(new Date()));
  const [startDatePreset, setStartDatePreset] = useState('continuous');
  const [notes, setNotes] = useState('');

  const todayStr = toLocalDateStr(new Date());
  const continuousStartStr = activeExpiryDate ? getNextDayStr(activeExpiryDate) : todayStr;
  const diffDays = activeExpiryDate ? getExpiryDiffDays(activeExpiryDate) : 0;
  const isExpired = diffDays > 0;

  useEffect(() => {
    if (isOpen) {
      fetchPlans();
      setPaymentMode('cash');
      setPaymentRef('');
      
      if (activeExpiryDate) {
        // If expired, default to continuous or today
        const nextDay = getNextDayStr(activeExpiryDate);
        if (diffDays > 0) {
          // If already expired, default to Today (or continuous)
          setStartDate(todayStr);
          setStartDatePreset('today');
        } else {
          // If not yet expired, continuous renewal from next day
          setStartDate(nextDay);
          setStartDatePreset('continuous');
        }
      } else {
        setStartDate(todayStr);
        setStartDatePreset('today');
      }
      
      setNotes('');
      setError('');
    }
  }, [isOpen, activeExpiryDate]);

  const fetchPlans = async () => {
    try {
      setLoading(true);
      const res = await api.get('/plans', { params: { limit: 100 } });
      const plansData = res.data.data.plans || [];
      setPlans(plansData);

      if (activePlanId) {
        setSelectedPlanId(activePlanId);
        const activePlan = plansData.find((p) => p.id === activePlanId);
        if (activePlan) {
          setAmount(activePlan.price);
        }
      } else {
        setSelectedPlanId('');
        setAmount('');
      }
    } catch (err) {
      setError('Failed to fetch membership plans');
    } finally {
      setLoading(false);
    }
  };

  const handlePlanChange = (e) => {
    const planId = e.target.value;
    setSelectedPlanId(planId);
    
    const selectedPlan = plans.find((p) => p.id === planId);
    if (selectedPlan) {
      setAmount(selectedPlan.price);
    } else {
      setAmount('');
    }
  };

  // Calculate projected new expiry date based on selected plan and start date
  const getProjectedExpiry = () => {
    if (!startDate || !selectedPlanId) return null;
    const plan = plans.find((p) => p.id === selectedPlanId);
    if (!plan || !plan.duration_days) return null;

    const d = new Date(startDate.includes('T') ? startDate : startDate + 'T00:00:00');
    if (isNaN(d.getTime())) return null;
    d.setDate(d.getDate() + parseInt(plan.duration_days, 10));
    return {
      displayDate: d.toLocaleDateString('en-GB'),
      days: plan.duration_days,
    };
  };

  const projectedExpiry = getProjectedExpiry();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPlanId || !amount) {
      setError('Please select a plan and specify an amount.');
      return;
    }

    try {
      setLoading(true);
      await api.post('/payments', {
        memberId,
        planId: selectedPlanId,
        branchId,
        gymId,
        amount,
        paymentMode,
        paymentRef,
        startDate,
        notes
      });
      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process payment');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div 
        className={`side-panel-container ${isOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>{activePlanId ? 'Renew Membership' : 'Select Payment'}</h2>
            <p>{activePlanId ? 'Renew existing plan or upgrade' : 'Assign a Membership Plan'}</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>
        
        <div className="side-panel-content">
          <form id="select-payment-form" onSubmit={handleSubmit}>
            {error && <div className="form-error">{error}</div>}

            {activeMembershipStatus === 'on_hold' && (
              <div className="renewal-alert-banner warning">
                <div className="alert-icon">⏸️</div>
                <div className="alert-text">
                  <strong>Membership Currently on Hold</strong>
                  <span>This member's fees are currently paused. Processing a payment or renewal will assign the selected plan and update their membership.</span>
                </div>
              </div>
            )}

            {activeExpiryDate && (
              <div className={`renewal-alert-banner ${isExpired ? 'warning' : 'info'}`}>
                <div className="alert-icon">{isExpired ? '⚠️' : 'ℹ️'}</div>
                <div className="alert-text">
                  <strong>{isExpired ? 'Membership Expired' : 'Active Membership'}</strong>
                  <span>
                    {isExpired
                      ? `Expired on ${formatDisplayDate(activeExpiryDate)} (${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago). Choose whether to continue from the previous expiry or start a fresh term from today.`
                      : `Current plan expires on ${formatDisplayDate(activeExpiryDate)}. Renewal will automatically continue from the next day.`}
                  </span>
                </div>
              </div>
            )}

            <div className="form-grid">
              <div className="form-group full-width">
                <label>Membership Plan <span>*</span></label>
                <select value={selectedPlanId} onChange={handlePlanChange} className="form-select" required>
                  <option value="">-- Select a Plan --</option>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} - ₹{plan.price} ({plan.duration_days} days)
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group full-width">
                <label>Amount <span>*</span></label>
                <input 
                  type="number" 
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                  required 
                  min="0"
                />
              </div>

              <div className="form-group full-width">
                <label>Start Date <span>*</span></label>

                {activeExpiryDate && (
                  <div className="start-date-presets-wrapper">
                    <span className="start-date-presets-label">Choose Renewal Starting Option:</span>
                    <div className="start-date-presets-grid">
                      <button
                        type="button"
                        className={`preset-btn ${startDatePreset === 'continuous' ? 'active' : ''}`}
                        onClick={() => {
                          setStartDate(continuousStartStr);
                          setStartDatePreset('continuous');
                        }}
                      >
                        <div className="preset-btn-title">
                          <i className="fa-solid fa-link" style={{ fontSize: '11px' }}></i>
                          Continue from Expiry
                        </div>
                        <div className="preset-btn-subtitle">
                          {formatDisplayDate(continuousStartStr)} ({isExpired ? 'covers gap days' : 'no gap'})
                        </div>
                      </button>

                      <button
                        type="button"
                        className={`preset-btn ${startDatePreset === 'today' ? 'active' : ''}`}
                        onClick={() => {
                          setStartDate(todayStr);
                          setStartDatePreset('today');
                        }}
                      >
                        <div className="preset-btn-title">
                          <i className="fa-regular fa-calendar-check" style={{ fontSize: '11px' }}></i>
                          Start from Today
                        </div>
                        <div className="preset-btn-subtitle">
                          {formatDisplayDate(todayStr)} (fresh start)
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                <DatePicker
                  value={startDate}
                  onChange={(val) => {
                    setStartDate(val);
                    if (val === continuousStartStr) setStartDatePreset('continuous');
                    else if (val === todayStr) setStartDatePreset('today');
                    else setStartDatePreset('custom');
                  }}
                  allowRange={false}
                  allowClear={false}
                  asString={true}
                  fullWidth={true}
                  displayFormat="DD-MM-YYYY"
                  placeholder="dd-mm-yyyy"
                />

                {projectedExpiry && (
                  <div className="new-expiry-preview">
                    <span className="preview-label">Projected Expiry Date:</span>
                    <span className="preview-val">
                      <strong>{projectedExpiry.displayDate}</strong> ({projectedExpiry.days} days)
                    </span>
                  </div>
                )}
              </div>

              <div className="form-group full-width">
                <label>Payment Mode <span>*</span></label>
                <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="form-select" required>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="on_hold">Hold Fees / Pay Later</option>
                </select>
              </div>

              {(paymentMode === 'card' || paymentMode === 'upi' || paymentMode === 'bank_transfer') && (
                <div className="form-group full-width">
                  <label>Payment Reference / Transaction ID</label>
                  <input 
                    type="text" 
                    value={paymentRef} 
                    onChange={(e) => setPaymentRef(e.target.value)} 
                    placeholder="e.g. UPI Ref / Card Last 4"
                  />
                </div>
              )}

              <div className="form-group full-width">
                <label>Notes (Optional)</label>
                <textarea 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                  rows="3"
                ></textarea>
              </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button type="submit" form="select-payment-form" className="submit-button" disabled={loading}>
            {loading ? 'Processing...' : 'Submit Payment'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SelectPaymentModal;
