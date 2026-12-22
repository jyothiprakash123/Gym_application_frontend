import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { validateMoneyAmount } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const EditPlan = ({ isOpen, onClose, onSuccess, planId }) => {
  useEscapeKey(onClose, isOpen);
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const [formData, setFormData] = useState({
    gymId: "",
    branchId: "",
    name: "",
    description: "",
    durationDays: "",
    price: "",
    maxFreezeDays: "0",
    isActive: true,
  });

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [_filteredBranches, setFilteredBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState("");

  // Fetch plan details, gyms, and branches when panel opens
  useEffect(() => {
    if (isOpen && planId) {
      const fetchData = async () => {
        try {
          setFetching(true);
          setError("");

          const [planRes, gymsRes, branchesRes] = await Promise.all([
            api.get(`/plans/${planId}`),
            userRole === "system-admin" ? api.get("/gyms", { params: { limit: 1000 } }) : Promise.resolve({ data: { data: { gyms: [] } } }),
            (userRole === "system-admin" || userRole === "super-admin") ? api.get("/branches", { params: { limit: 1000 } }) : Promise.resolve({ data: { data: { branches: [] } } })
          ]);

          const plan = planRes.data.data.plan;
          const loadedGyms = gymsRes.data.data.gyms || [];
          const loadedBranches = branchesRes.data.data.branches || [];

          setGyms(loadedGyms);
          setBranches(loadedBranches);

          // Find the gym ID for the plan's branch
          const planBranch = loadedBranches.find(b => b.id === plan.branch_id);
          const planGymId = planBranch ? planBranch.gym_id : "";

          setFormData({
            gymId: planGymId,
            branchId: plan.branch_id || "",
            name: plan.name || "",
            description: plan.description || "",
            durationDays: plan.duration_days || "",
            price: plan.price || "",
            maxFreezeDays: plan.max_freeze_days || "0",
            isActive: plan.is_active,
          });
        } catch (err) {
          console.error("Failed to fetch plan details", err);
          setError("Failed to load plan details");
        } finally {
          setFetching(false);
        }
      };
      
      fetchData();
    }
  }, [isOpen, planId, userRole]);

  // Filter branches when gymId changes
  useEffect(() => {
    if (formData.gymId && branches.length > 0) {
      const filtered = branches.filter(b => b.gym_id === formData.gymId);
      setFilteredBranches(filtered);
      
      // If the current branch doesn't belong to the new gym, reset it
      setFormData(prev => {
        if (prev.branchId && !filtered.find(b => b.id === prev.branchId)) {
          return { ...prev, branchId: filtered.length > 0 ? filtered[0].id : "" };
        }
        return prev;
      });
    } else {
      setFilteredBranches([]);
    }
  }, [formData.gymId, branches]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => {
      const newData = {
        ...prev,
        [name]: type === "checkbox" ? checked : value,
      };
      if (name === "gymId") {
        newData.branchId = "";
      }
      return newData;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (userRole === "system-admin" && !formData.gymId) {
      setError("Please select a gym");
      return;
    }

    if ((userRole === "system-admin" || userRole === "super-admin") && !formData.branchId) {
      setError("Please select a branch");
      return;
    }

    if (!formData.name.trim() || !formData.durationDays || !formData.price) {
      setError("Name, Duration, and Price are required");
      return;
    }

    const numDuration = parseInt(formData.durationDays, 10);
    if (isNaN(numDuration) || numDuration <= 0) {
      setError("Duration must be at least 1 day");
      return;
    }

    const priceCheck = validateMoneyAmount(formData.price, { fieldName: "Plan price", allowZero: true });
    if (!priceCheck.isValid) {
      setError(priceCheck.error);
      return;
    }

    try {
      setLoading(true);

      await api.put(`/plans/${planId}`, {
        gymId: userRole === "system-admin" ? formData.gymId : undefined,
        branchId: (userRole === "system-admin" || userRole === "super-admin") ? formData.branchId : undefined,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        durationDays: parseInt(formData.durationDays, 10),
        price: parseFloat(formData.price),
        maxFreezeDays: parseInt(formData.maxFreezeDays, 10) || 0,
        isActive: formData.isActive,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to update plan:", error);
      setError(
        error.response?.data?.message || "Failed to update membership plan"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="side-panel-overlay" onClick={onClose}>
      <div 
        className={`side-panel-container ${isOpen ? 'open' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="side-panel-header">
          <div>
            <h2>Edit Plan</h2>
            <p>Update membership plan details</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {fetching ? (
            <div style={{ padding: '20px' }}>Loading plan details...</div>
          ) : (
            <form id="edit-plan-form" onSubmit={handleSubmit}>
              {error && <div className="form-error">{error}</div>}

              <div className="form-grid">
                {userRole === "system-admin" && (
                  <div className="form-group full-width">
                    <label>Gym <span>*</span></label>
                    <select 
                      name="gymId" 
                      value={formData.gymId} 
                      onChange={handleChange}
                      className="form-select"
                    >
                      <option value="">Select a Gym</option>
                      {gyms.map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {(userRole === "system-admin" || userRole === "super-admin") && (() => {
                  const availableBranches = branches.filter((b) =>
                    userRole === "system-admin" ? b.gym_id === formData.gymId : true
                  );
                  if (availableBranches.length <= 1) {
                    return null;
                  }
                  return (
                    <div className="form-group full-width">
                      <label>Branch <span>*</span></label>
                      <select 
                        name="branchId" 
                        value={formData.branchId} 
                        onChange={handleChange}
                        className="form-select"
                        disabled={userRole === "system-admin" && !formData.gymId}
                      >
                        <option value="">Select a Branch</option>
                        {availableBranches.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                  );
                })()}

                <div className="form-group full-width">
                  <label>Plan Name <span>*</span></label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Monthly Basic"
                  />
                </div>

                <div className="form-group full-width">
                  <label>Description</label>
                  <input
                    type="text"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Plan details..."
                  />
                </div>
                
                <div style={{ display: 'flex', gap: '15px' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Duration (Days) <span>*</span></label>
                    <input
                      type="number"
                      name="durationDays"
                      min="1"
                      value={formData.durationDays}
                      onChange={handleChange}
                      placeholder="30"
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1 }}>
                    <label>Price (₹) <span>*</span></label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10000000"
                      name="price"
                      value={formData.price}
                      onChange={handleChange}
                      placeholder="999.00"
                    />
                  </div>
                </div>

                <div className="form-group full-width">
                  <label>Max Freeze Days</label>
                  <input
                    type="number"
                    name="maxFreezeDays"
                    value={formData.maxFreezeDays}
                    onChange={handleChange}
                    placeholder="0"
                  />
                </div>

                <div className="form-group full-width" style={{ marginTop: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      name="isActive"
                      checked={formData.isActive}
                      onChange={handleChange}
                      style={{ width: '16px', height: '16px' }}
                    />
                    Is Active
                  </label>
                </div>
              </div>
            </form>
          )}
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading || fetching}>
            Close
          </button>
          <button type="submit" form="edit-plan-form" className="submit-button" disabled={loading || fetching}>
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditPlan;
