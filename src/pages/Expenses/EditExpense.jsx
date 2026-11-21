import { useState, useContext, useEffect } from "react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import DatePicker from "../../components/ui/DatePicker";
import { validateMoneyAmount } from "../../utils/validation";
import useEscapeKey from "../../hooks/useEscapeKey";
import "../Gyms/CreateGym.css";

const EditExpense = ({ isOpen, onClose, expense, onSuccess }) => {
  useEscapeKey(onClose, isOpen);
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedGymForBranch, setSelectedGymForBranch] = useState("");

  const [formData, setFormData] = useState({
    branch_id: "",
    expense_date: "",
    amount: "",
    category: "",
    description: "",
    receipt_url: ""
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Fetch gyms and branches for dropdowns (like Members)
  useEffect(() => {
    if (isOpen) {
      const fetchOptions = async () => {
        try {
          if (userRole === "system-admin" || userRole === "super-admin") {
            const resBranches = await api.get("/branches", { params: { limit: 1000 } });
            setBranches(resBranches.data.data.branches || []);
          }
          if (userRole === "system-admin") {
            const resGyms = await api.get("/gyms", { params: { limit: 1000 } });
            setGyms(resGyms.data.data.gyms || []);
          }
        } catch (err) {
          console.error("Failed to fetch options", err);
        }
      };
      fetchOptions();
    }
  }, [isOpen, userRole]);

  useEffect(() => {
    if (isOpen && expense) {
      let gymId = expense.gym_id || "";
      if (!gymId && expense.branch_id && branches.length > 0) {
        const foundBranch = branches.find(b => b.id === expense.branch_id);
        if (foundBranch) gymId = foundBranch.gym_id;
      }

      setFormData({
        branch_id: expense.branch_id || "",
        expense_date: expense.expense_date ? new Date(expense.expense_date).toISOString().split('T')[0] : "",
        amount: expense.amount || "",
        category: expense.category || "Utilities",
        description: expense.description || "",
        receipt_url: expense.receipt_url || ""
      });
      setSelectedGymForBranch(gymId);
      setError("");
    }
  }, [isOpen, expense, branches]);

  // Filter branches by selected gym for system-admin (like Members)
  const filteredBranches = branches.filter((b) =>
    userRole === "system-admin" ? b.gym_id === selectedGymForBranch : true
  );

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleGymChange = (e) => {
    const newGym = e.target.value;
    setSelectedGymForBranch(newGym);
    setFormData(prev => ({ ...prev, branch_id: "" })); // Reset branch when gym changes
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (userRole === "system-admin" && !selectedGymForBranch) {
      setError("Please select a gym");
      return;
    }

    if (
      (userRole === "system-admin" || userRole === "super-admin") &&
      !formData.branch_id
    ) {
      setError("Please select a branch");
      return;
    }

    const moneyCheck = validateMoneyAmount(formData.amount, { fieldName: "Expense amount" });
    if (!moneyCheck.isValid) {
      setError(moneyCheck.error);
      return;
    }

    if (!formData.category) {
      setError("Please select a category");
      return;
    }

    try {
      setLoading(true);
      await api.put(`/expenses/${expense.id}`, formData);
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to update expense");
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
            <h2>Edit Expense</h2>
            <p>Update financial expense details</p>
          </div>
          <button className="close-panel-btn" onClick={onClose}>✕</button>
        </div>

        <div className="side-panel-content">
          {error && <div className="form-error">{error}</div>}
          <form id="edit-expense-form" onSubmit={handleSubmit}>
            <div className="form-grid">
            {userRole === "system-admin" && (
              <div className="form-group full-width">
                <label>Gym <span>*</span></label>
                <select 
                  className="form-select" 
                  value={selectedGymForBranch} 
                  onChange={handleGymChange} 
                  required
                >
                  <option value="">Select a Gym</option>
                  {gyms.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>
            )}

            {(userRole === "system-admin" || userRole === "super-admin") && (
              <div className="form-group full-width">
                <label>Branch <span>*</span></label>
                <select 
                  className="form-select" 
                  name="branch_id" 
                  value={formData.branch_id} 
                  onChange={handleChange} 
                  disabled={userRole === "system-admin" && !selectedGymForBranch}
                  required
                >
                  <option value="">Select a Branch</option>
                  {filteredBranches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'flex', gap: '15px' }}>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Amount (₹) <span>*</span></label>
                <input type="number" step="0.01" min="0.01" max="10000000" name="amount" value={formData.amount} onChange={handleChange} required />
              </div>
              <div className="form-group" style={{ flex: 1 }}>
                <label>Date <span>*</span></label>
                <DatePicker
                  value={formData.expense_date}
                  onChange={(val) => setFormData((prev) => ({ ...prev, expense_date: val }))}
                  allowRange={false}
                  allowClear={false}
                  asString={true}
                  fullWidth={true}
                  align="right"
                  displayFormat="DD-MM-YYYY"
                  placeholder="dd-mm-yyyy"
                />
              </div>
            </div>

            <div className="form-group full-width">
              <label>Category <span>*</span></label>
              <select className="form-select" name="category" value={formData.category} onChange={handleChange} required>
                <option value="Rent">Rent</option>
                <option value="Electricity">Electricity</option>
                <option value="Maintenance">Maintenance</option>
                <option value="Salaries">Salaries</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-group full-width">
              <label>Notes / Description <span>*</span></label>
              <input type="text" name="description" value={formData.description} onChange={handleChange} placeholder="Enter expense notes or details" required />
            </div>

            <div className="form-group full-width">
              <label>Receipt URL</label>
              <input type="text" name="receipt_url" value={formData.receipt_url} onChange={handleChange} />
            </div>
            </div>
          </form>
        </div>

        <div className="side-panel-footer">
          <button type="button" className="cancel-button" onClick={onClose} disabled={loading}>
            Close
          </button>
          <button type="submit" form="edit-expense-form" className="submit-button" disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditExpense;
