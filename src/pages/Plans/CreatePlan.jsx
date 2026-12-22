import { useState, useEffect, useContext } from "react";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { validateMoneyAmount } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const CreatePlan = ({ isOpen, onClose, onSuccess, initialData = null }) => {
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
  });

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [_filteredBranches, setFilteredBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch gyms and branches
  useEffect(() => {
    if (isOpen) {
      const fetchData = async () => {
        try {
          if (userRole === "system-admin" || userRole === "super-admin") {
            const branchesRes = await api.get("/branches", { params: { limit: 1000 } });
            setBranches(branchesRes.data.data.branches || []);
          }
          if (userRole === "system-admin") {
            const gymsRes = await api.get("/gyms", { params: { limit: 1000 } });
            setGyms(gymsRes.data.data.gyms || []);
          }
        } catch (err) {
          console.error("Failed to fetch data", err);
        }
      };
      fetchData();
    }
  }, [isOpen, userRole]);

  // Update filtered branches when gymId changes
  useEffect(() => {
    if (formData.gymId && branches.length > 0) {
      const filtered = branches.filter(b => b.gym_id === formData.gymId);
      setFilteredBranches(filtered);
      // Reset branchId if the currently selected branch is not in the filtered list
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

  // Reset or prefill form when panel opens
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        let gymId = initialData.gym_id || initialData.gymId || "";
        const branchId = initialData.branch_id || initialData.branchId || "";
        if (!gymId && branchId && branches.length > 0) {
          const b = branches.find(item => item.id === branchId);
          if (b) gymId = b.gym_id;
        }

        setFormData({
          gymId: gymId,
          branchId: branchId,
          name: initialData.name || "",
          description: initialData.description || "",
          durationDays: initialData.duration_days !== undefined && initialData.duration_days !== null ? String(initialData.duration_days) : (initialData.durationDays !== undefined && initialData.durationDays !== null ? String(initialData.durationDays) : ""),
          price: initialData.price !== undefined && initialData.price !== null ? String(initialData.price) : "",
          maxFreezeDays: initialData.max_freeze_days !== undefined && initialData.max_freeze_days !== null ? String(initialData.max_freeze_days) : (initialData.maxFreezeDays !== undefined && initialData.maxFreezeDays !== null ? String(initialData.maxFreezeDays) : "0"),
        });
      } else {
        setFormData({
          gymId: "",
          branchId: "",
          name: "",
          description: "",
          durationDays: "",
          price: "",
          maxFreezeDays: "0",
        });
      }
      setError("");
    }
  }, [isOpen, initialData, branches]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const newData = { ...prev, [name]: value };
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

    const availableBranches = branches.filter((b) =>
      userRole === "system-admin" ? b.gym_id === formData.gymId : true
    );

    if ((userRole === "system-admin" || userRole === "super-admin") && availableBranches.length > 1 && !formData.branchId) {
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

      await api.post("/plans", {
        gymId: userRole === "system-admin" ? formData.gymId : undefined,
        branchId: formData.branchId || undefined,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        durationDays: parseInt(formData.durationDays, 10),
        price: parseFloat(formData.price),
        maxFreezeDays: parseInt(formData.maxFreezeDays, 10) || 0,
      });

      onSuccess();
      onClose();
    } catch (error) {
      console.error("Failed to create plan:", error);
      setError(
        error.response?.data?.message || "Failed to create membership plan"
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
            <h2>{initialData ? "Duplicate Plan" : "Add Plan"}</h2>
            <p>{initialData ? "Duplicate an existing membership plan" : "Create a new membership plan"}</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          <form id="create-plan-form" onSubmit={handleSubmit}>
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
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="create-plan-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : (initialData ? "Duplicate Plan" : "Save")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreatePlan;
