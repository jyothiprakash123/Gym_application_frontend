import { useState, useContext, useEffect } from "react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import { getTodayDateStr, toLocalDateStr } from "../../utils/dateUtils";
import { validateMoneyAmount } from "../../utils/validation";
import {
  FormPage,
  FormSection,
  Field,
  FieldRow,
  Input,
  Select,
  Calendar,
} from "../../components/ui";

const EXPENSE_CATEGORIES = [
  { value: "Rent", label: "Rent" },
  { value: "Electricity", label: "Electricity" },
  { value: "Maintenance", label: "Maintenance" },
  { value: "Salaries", label: "Salaries" },
  { value: "Other", label: "Other" },
];

const CreateExpense = ({ isOpen, onClose, onSuccess, initialData = null }) => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || user?.role_name || "";
  const { selectedGym, selectedBranch } = useContext(AppContext);

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [selectedGymForBranch, setSelectedGymForBranch] = useState("");

  const [formData, setFormData] = useState({
    branch_id: "",
    expense_date: getTodayDateStr(),
    amount: "",
    category: "Rent",
    description: "",
    receipt_url: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, userRole]);

  useEffect(() => {
    if (!isOpen) return;
    const initialGym =
      userRole === "system-admin"
        ? selectedGym && selectedGym !== "All Gyms"
          ? selectedGym
          : ""
        : "";
    setSelectedGymForBranch(initialGym);

    let initialBranch = "";
    if (userRole !== "system-admin" && userRole !== "super-admin") {
      initialBranch = user?.branch_id || "";
    } else if (selectedBranch && selectedBranch !== "All Branches") {
      if (userRole !== "system-admin" || initialGym) {
        initialBranch = selectedBranch;
      }
    }

    if (initialData) {
      setFormData({
        branch_id: initialData.branch_id || initialBranch,
        expense_date: initialData.expense_date
          ? toLocalDateStr(initialData.expense_date)
          : getTodayDateStr(),
        amount: initialData.amount ? String(initialData.amount) : "",
        category: initialData.category || "Rent",
        description: initialData.description || "",
        receipt_url: initialData.receipt_url || "",
      });
    } else {
      setFormData({
        branch_id: initialBranch,
        expense_date: getTodayDateStr(),
        amount: "",
        category: "Rent",
        description: "",
        receipt_url: "",
      });
    }
    setError("");
  }, [isOpen, userRole, selectedGym, selectedBranch, user, initialData]);

  const filteredBranches = branches.filter((b) =>
    userRole === "system-admin" ? b.gym_id === selectedGymForBranch : true
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleGymChange = (e) => {
    const newGym = e.target.value;
    setSelectedGymForBranch(newGym);
    setFormData((prev) => ({ ...prev, branch_id: "" }));
  };

  const handleSubmit = async () => {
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
      await api.post("/expenses", formData);
      onSuccess();
      onClose();
      setFormData({
        branch_id: selectedBranch && selectedBranch !== "All Branches" ? selectedBranch : "",
        expense_date: getTodayDateStr(),
        amount: "",
        category: "Rent",
        description: "",
        receipt_url: "",
      });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to add expense");
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormPage
      mode="drawer"
      isOpen={isOpen}
      title="Add Expense"
      subtitle="Log a new financial expense"
      onSubmit={handleSubmit}
      onCancel={onClose}
      cancelLabel="Close"
      submitLabel="Save"
      loading={loading}
      error={error}
    >
      <FormSection title="Expense Details">
        {userRole === "system-admin" && (
          <Select
            label="Gym"
            required
            placeholder="Select a Gym"
            value={selectedGymForBranch}
            options={gyms.map((g) => ({ value: g.id, label: g.name }))}
            onChange={handleGymChange}
          />
        )}

        {(userRole === "system-admin" || userRole === "super-admin") && (
          <Select
            label="Branch"
            name="branch_id"
            required
            placeholder="Select a Branch"
            disabled={userRole === "system-admin" && !selectedGymForBranch}
            value={formData.branch_id}
            options={filteredBranches.map((b) => ({ value: b.id, label: b.name }))}
            onChange={handleChange}
          />
        )}

        <FieldRow>
          <Input
            label="Amount (₹)"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            max="10000000"
            required
            placeholder="e.g. 1500"
            value={formData.amount}
            onChange={handleChange}
          />
          <Field label="Date" required>
            <Calendar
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
          </Field>
        </FieldRow>

        <Select
          label="Category"
          name="category"
          required
          value={formData.category}
          options={EXPENSE_CATEGORIES}
          onChange={handleChange}
        />

        <Input
          label="Notes / Description"
          name="description"
          required
          placeholder="Enter expense notes or details"
          value={formData.description}
          onChange={handleChange}
        />

        <Input
          label="Receipt URL"
          name="receipt_url"
          type="url"
          placeholder="https://link-to-receipt..."
          value={formData.receipt_url}
          onChange={handleChange}
        />
      </FormSection>
    </FormPage>
  );
};

export default CreateExpense;
