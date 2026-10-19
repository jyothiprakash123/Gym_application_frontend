import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import DatePicker from '../../components/ui/DatePicker';
import '../Gyms/CreateGym.css';

const SelectPaymentModal = ({ isOpen, memberId, branchId, gymId, activePlanId, activeExpiryDate, onClose, onSuccess }) => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [paymentMode, setPaymentMode] = useState('cash');
  const [paymentRef, setPaymentRef] = useState('');
  const [amount, setAmount] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      fetchPlans();
      // Reset form or pre-fill with activePlanId
      setPaymentMode('cash');
      setPaymentRef('');
      
      if (activeExpiryDate) {
        // If renewing, start date should default to current expiry date
        setStartDate(new Date(activeExpiryDate).toISOString().split('T')[0]);
      } else {
        setStartDate(new Date().toISOString().split('T')[0]);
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
    
    // Auto-fill amount based on selected plan
    const selectedPlan = plans.find((p) => p.id === planId);
    if (selectedPlan) {
      setAmount(selectedPlan.price);
    } else {
      setAmount('');
    }
  };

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
                <DatePicker
                  value={startDate}
                  onChange={(val) => setStartDate(val)}
                  allowRange={false}
                  allowClear={false}
                  asString={true}
                  fullWidth={true}
                  displayFormat="DD-MM-YYYY"
                  placeholder="dd-mm-yyyy"
                />
              </div>

              <div className="form-group full-width">
                <label>Payment Mode <span>*</span></label>
                <select value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)} className="form-select" required>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank Transfer</option>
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
