import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import DatePicker from '../../components/ui/DatePicker';
import ReceiptModal from '../../components/ReceiptModal';
import useEscapeKey from '../../hooks/useEscapeKey';
import {
  toLocalDateStr,
  getNextDayStr,
  formatDisplayDate,
  getExpiryDiffDays,
  calculatePlanEndDate
} from '../../utils/dateUtils';
import { validateMoneyAmount } from '../../utils/validation';
import '../Gyms/CreateGym.css';
import './SelectPaymentModal.css';

const SelectPaymentModal = ({ isOpen, memberId, branchId, gymId, activePlanId, activeExpiryDate, activeMembershipStatus, onClose, onSuccess }) => {
  useEscapeKey(onClose, isOpen);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [receiptData, setReceiptData] = useState(null);
  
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
      setReceiptData(null);
      fetchPlans();
      setPaymentMode('cash');
      setPaymentRef('');
      
      if (activeExpiryDate) {
        // If expired, default to today
        if (diffDays > 0) {
          setStartDate(todayStr);
          setStartDatePreset('today');
        } else {
          // If not yet expired, continuous renewal from next day
          const nextDay = getNextDayStr(activeExpiryDate);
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
    // oxlint-disable-next-line react-hooks/exhaustive-deps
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
    } catch {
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

    const calculatedEndStr = calculatePlanEndDate(startDate, plan.duration_days, plan.name);
    if (!calculatedEndStr) return null;

    return {
      displayDate: formatDisplayDate(calculatedEndStr),
      endDateStr: calculatedEndStr,
      days: plan.duration_days,
    };
  };

  const projectedExpiry = getProjectedExpiry();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!selectedPlanId || !amount) {
      setError('Please select a plan and specify an amount.');
      return;
    }

    const moneyCheck = validateMoneyAmount(amount, { fieldName: 'Payment amount', allowZero: false });
    if (!moneyCheck.isValid) {
      setError(moneyCheck.error);
      return;
    }

    // Check if trying to start renewal on or before active unexpired plan ends
    if (activeExpiryDate && !isExpired) {
      const cleanStartDate = toLocalDateStr(startDate);
      const cleanActiveExpiry = toLocalDateStr(activeExpiryDate);
      if (cleanStartDate <= cleanActiveExpiry) {
        setError(
          `Renewal start date must be after current active membership expiry (${formatDisplayDate(activeExpiryDate)}). Next valid start date is ${formatDisplayDate(continuousStartStr)}.`
        );
        return;
      }
    }

    const isRenewal = Boolean(activePlanId || (activeExpiryDate && diffDays <= 0));

    try {
      setLoading(true);
      const response = await api.post('/payments', {
        memberId,
        planId: selectedPlanId,
        branchId,
        gymId,
        amount,
        paymentMode,
        paymentRef,
        startDate,
        notes,
        isRenewal
      });

      const createdPayment = response.data?.data?.payment;
      const createdInvoice = response.data?.data?.invoice;

      if (createdInvoice || createdPayment) {
        setReceiptData({
          invoice: createdInvoice,
          paymentId: createdPayment?.id,
        });
      } else {
        onSuccess();
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to process payment');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen && !receiptData) return null;

  return (
    <>
      {isOpen && (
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
                <label>Amount (₹) <span>*</span></label>
                <input 
                  type="number" 
                  step="0.01"
                  min="0.01"
                  max="10000000"
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                  required 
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

                      {isExpired && (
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
                      )}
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
    )}

    <ReceiptModal
      isOpen={Boolean(receiptData)}
      invoice={receiptData?.invoice}
      paymentId={receiptData?.paymentId}
      onClose={() => {
        setReceiptData(null);
        onSuccess();
        onClose();
      }}
    />
  </>
  );
};

export default SelectPaymentModal;
