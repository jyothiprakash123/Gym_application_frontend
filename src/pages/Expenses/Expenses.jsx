import { useState, useEffect, useContext, useCallback } from "react";
import toast from "react-hot-toast";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import { usePermissions } from "../../context/PermissionContext";
import api from "../../api/axios";
import { Pencil, Trash2, Lock, PieChart, Calendar, ChevronDown, ChevronUp, TrendingUp, TrendingDown, Copy } from "lucide-react";
import CreateExpense from "./CreateExpense";
import EditExpense from "./EditExpense";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
import { buildDateFilterParams } from "../../utils/dateUtils";
import { exportToExcel } from "../../utils/excelExport";
import useRowSelection from "../../hooks/useRowSelection";
import "../Members/Members.css"; // Reuse existing UI styles

const Expenses = () => {
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const { user } = useContext(AuthContext);
  const { hasPermission } = usePermissions();

  const canAddExpense = hasPermission("expenses:create");
  const canEditExpense = hasPermission("expenses:edit");
  const canDeleteExpense = hasPermission("expenses:delete");
  const canViewExpenses = hasPermission("expenses:view");

  const [expenses, setExpenses] = useState([]);
  const {
    selectedIds,
    isSelected,
    isAllSelected,
    toggleRow,
    toggleAll,
  } = useRowSelection(expenses);
  const [metrics, setMetrics] = useState({ totalAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination & Filtering
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, _setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);

  const [sortConfig, setSortConfig] = useState({ key: "created_at", direction: "desc" });

  // Category Breakdown & Net Summary State
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [selectedBreakdownBranch, setSelectedBreakdownBranch] = useState("all");
  const [breakdownData, setBreakdownData] = useState(null);
  const [_breakdownLoading, setBreakdownLoading] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [branchesList, setBranchesList] = useState([]);
  const [netSummary, setNetSummary] = useState(null);
  const [_netSummaryLoading, setNetSummaryLoading] = useState(false);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [duplicateData, setDuplicateData] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Delete",
    variant: "danger",
    isLoading: false,
    onConfirm: null,
  });

  // Handle Search Debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(debouncedSearch);
      setCurrentPage(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [debouncedSearch]);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        page: currentPage,
        limit,
        search,
        sortKey: sortConfig.key,
        sortDirection: sortConfig.direction,
        ...buildDateFilterParams(createdDateFilter),
      };

      if (selectedGym && selectedGym !== "All Gyms") {
        params.gymId = selectedGym;
      }
      if (selectedBranch && selectedBranch !== "All Branches") {
        params.branchId = selectedBranch;
      }

      const response = await api.get("/expenses", { params });
      
      setExpenses(response.data.data.expenses);
      setMetrics(response.data.data.metrics);
      setTotalItems(response.data.data.pagination.totalItems);
      setTotalPages(response.data.data.pagination.totalPages);
    } catch (err) {
      console.error("Error fetching expenses:", err);
      setError("Failed to fetch expenses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role?.name !== "front-desk") {
      fetchExpenses();
    } else {
      setLoading(false);
    }
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, search, sortConfig, createdDateFilter, selectedGym, selectedBranch, user]);

  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const handleSearch = (value) => {
    setDebouncedSearch(value);
  };

  const handleExport = async () => {
    try {
      const params = {
        page: 1,
        limit: 1000,
        search,
        sortKey: sortConfig.key,
        sortDirection: sortConfig.direction,
      };
      if (selectedGym && selectedGym !== "All Gyms") {
        params.gymId = selectedGym;
      }
      if (selectedBranch && selectedBranch !== "All Branches") {
        params.branchId = selectedBranch;
      }
      const response = await api.get("/expenses", { params });
      let exportExpenses = response.data.data?.expenses || expenses;

      if (selectedIds.length > 0) {
        exportExpenses = exportExpenses.filter((e) => selectedIds.includes(e.id));
      }

      if (!exportExpenses || exportExpenses.length === 0) {
        toast.error("No expenses found to export");
        return;
      }

      exportToExcel({
        data: exportExpenses,
        fileName: "FlexAura_Expenses_Export",
        sheetName: "Expenses",
        columns: [
          { header: "Title", key: "title" },
          { header: "Category", key: "category" },
          {
            header: "Amount (₹)",
            key: "amount",
            formatter: (val) => Number(val || 0).toFixed(2),
          },
          {
            header: "Expense Date",
            key: "expense_date",
            formatter: (val) => (val ? new Date(val).toLocaleDateString() : ""),
          },
          { header: "Payment Method", key: "payment_method" },
          { header: "Vendor", key: "vendor" },
          { header: "Gym", key: "gym_name" },
          { header: "Branch", key: "branch_name" },
          { header: "Notes", key: "notes" },
        ],
      });

      toast.success("Expenses exported to Excel successfully");
    } catch (err) {
      console.error("Export failed:", err);
      toast.error("Failed to export expenses to Excel");
    }
  };

  const toggleDropdown = (id) => {
    if (activeDropdownId === id) {
      setActiveDropdownId(null);
    } else {
      setActiveDropdownId(id);
    }
  };

  const fetchCategoryBreakdown = useCallback(async () => {
    try {
      setBreakdownLoading(true);
      const params = {
        month: selectedMonth,
      };

      const effectiveBranch = selectedBreakdownBranch !== "all" 
        ? selectedBreakdownBranch 
        : (selectedBranch && selectedBranch !== "All Branches" ? selectedBranch : undefined);

      if (effectiveBranch) {
        params.branchId = effectiveBranch;
      }
      if (selectedGym && selectedGym !== "All Gyms") {
        params.gymId = selectedGym;
      }

      const res = await api.get("/expenses/category-breakdown", { params });
      if (res.data?.success) {
        setBreakdownData(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch expense breakdown", err);
    } finally {
      setBreakdownLoading(false);
    }
  }, [selectedMonth, selectedBreakdownBranch, selectedGym, selectedBranch]);

  const fetchNetSummary = useCallback(async () => {
    try {
      setNetSummaryLoading(true);
      const params = {
        month: selectedMonth,
      };

      const effectiveBranch = selectedBreakdownBranch !== "all" 
        ? selectedBreakdownBranch 
        : (selectedBranch && selectedBranch !== "All Branches" ? selectedBranch : undefined);

      if (effectiveBranch) {
        params.branchId = effectiveBranch;
      }
      if (selectedGym && selectedGym !== "All Gyms") {
        params.gymId = selectedGym;
      }

      const res = await api.get("/expenses/net-summary", { params });
      if (res.data?.success) {
        setNetSummary(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch net summary", err);
    } finally {
      setNetSummaryLoading(false);
    }
  }, [selectedMonth, selectedBreakdownBranch, selectedGym, selectedBranch]);

  // Fetch branches list for breakdown filter
  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const params = { limit: 100 };
        if (selectedGym && selectedGym !== "All Gyms") {
          params.gymId = selectedGym;
        }
        const res = await api.get("/branches", { params });
        setBranchesList(res.data?.data?.branches || []);
      } catch (err) {
        console.error("Failed to load branches for breakdown", err);
      }
    };
    if (canViewExpenses) {
      fetchBranches();
    }
  }, [selectedGym, canViewExpenses]);

  // Fetch breakdown and net summary when filters change
  useEffect(() => {
    if (canViewExpenses) {
      fetchCategoryBreakdown();
      fetchNetSummary();
    }
  }, [fetchCategoryBreakdown, fetchNetSummary, canViewExpenses]);

  const handleDeleteClick = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Expense",
      message: "Are you sure you want to delete this expense? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/expenses/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Expense deleted successfully");
          fetchExpenses();
          fetchCategoryBreakdown();
        } catch (err) {
          console.error("Delete error:", err);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete expense");
        }
      },
    });
  };

  const getCategoryColor = (category) => {
    switch (category?.toLowerCase()) {
      case "rent":
        return "#2563eb"; // Blue
      case "electricity":
      case "utilities":
        return "#f59e0b"; // Amber
      case "maintenance":
        return "#8b5cf6"; // Purple
      case "salaries":
      case "salary":
        return "#10b981"; // Emerald
      case "other":
      default:
        return "#64748b"; // Slate
    }
  };

  // Avatar colors
  const getAvatarColorClass = (index) => {
    const classes = ['av-blue', 'av-green', 'av-purple', 'av-orange'];
    return classes[index % classes.length];
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
  };

  const userRole = user?.role?.name || user?.role_name || user?.role || "";
  if (!canViewExpenses) {
    return (
      <div className="members-page" style={{ padding: "40px 20px", textAlign: "center" }}>
        <div style={{ maxWidth: "480px", margin: "60px auto", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "12px", padding: "32px" }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <Lock size={28} style={{ color: "var(--danger, #ef4444)" }} />
          </div>
          <h2 style={{ fontSize: "20px", fontWeight: "600", marginBottom: "8px", color: "var(--text-primary)" }}>Access Restricted</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: "1.5" }}>
            Your role ({userRole}) does not have permission to view or manage expenses.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-sub">{totalItems} total expenses</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <WorkflowHelpButton
            moduleKey="expenses"
            ctaText={canAddExpense ? "Add Expense" : undefined}
            onCtaClick={canAddExpense ? () => setIsCreateModalOpen(true) : undefined}
          />
          {canAddExpense && (
            <button className="btn-primary" onClick={() => setIsCreateModalOpen(true)}>
              <i className="fa-solid fa-plus"></i> Add Expense
            </button>
          )}
        </div>
      </div>

      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total Amount Spent</div>
          <div className="stat-val c-default">{formatCurrency(metrics.totalAmount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Entries</div>
          <div className="stat-val c-default">{totalItems}</div>
        </div>
      </div>

      {/* Monthly Financial Net Summary Card */}
      <div className="table-card" style={{ marginBottom: "20px", padding: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: netSummary?.isProfit ? "rgba(22, 163, 74, 0.12)" : "rgba(220, 38, 38, 0.12)",
              color: netSummary?.isProfit ? "#16a34a" : "#dc2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}>
              {netSummary?.isProfit ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
            </div>
            <div>
              <h2 style={{ fontSize: "17px", fontWeight: "600", margin: 0, color: "var(--text-primary)" }}>
                Monthly Financial Summary
              </h2>
              <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                {netSummary?.period?.monthLabel || "Current Month"} · {netSummary?.branchName || "All Branches"}
              </div>
            </div>
          </div>

          {/* Month & Branch Filters */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Calendar size={14} style={{ color: "var(--text-secondary)" }} />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-label="Select financial summary month"
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  color: "var(--text-primary)",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
            </div>

            <select
              value={selectedBreakdownBranch}
              onChange={(e) => setSelectedBreakdownBranch(e.target.value)}
              aria-label="Select financial summary branch"
              style={{
                padding: "6px 10px",
                borderRadius: "6px",
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text-primary)",
                fontSize: "13px",
                outline: "none",
                minWidth: "140px",
              }}
            >
              <option value="all">All Branches</option>
              {branchesList.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* 3 Metric Cards: Revenue, Expenses, Net Profit/Loss */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "16px",
          marginBottom: "16px"
        }}>
          {/* Monthly Revenue Card */}
          <div style={{
            background: "var(--surface-hover, rgba(37, 99, 235, 0.04))",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ fontSize: "13px", fontWeight: "500", color: "var(--text-secondary)" }}>
                Monthly Revenue
              </span>
              <div style={{
                width: "28px",
                height: "28px",
                borderRadius: "6px",
                background: "rgba(37, 99, 235, 0.12)",
                color: "#2563eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}>
                <TrendingUp size={16} />
              </div>
            </div>
            <div style={{ fontSize: "22px", fontWeight: "700", color: "#2563eb" }}>
              {formatCurrency(netSummary?.revenue || 0)}
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
              {netSummary?.paymentCount || 0} completed payments
            </div>
          </div>

          {/* Monthly Expenses Card */}
          <div style={{
            background: "var(--surface-hover, rgba(245, 158, 11, 0.04))",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ fontSize: "13px", fontWeight: "500", color: "var(--text-secondary)" }}>
                Monthly Expenses
              </span>
              <div style={{
                width: "28px",
                height: "28px",
                borderRadius: "6px",
                background: "rgba(245, 158, 11, 0.12)",
                color: "#f59e0b",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}>
                <TrendingDown size={16} />
              </div>
            </div>
            <div style={{ fontSize: "22px", fontWeight: "700", color: "#d97706" }}>
              {formatCurrency(netSummary?.expenses || 0)}
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
              {netSummary?.expenseCount || 0} expense records
            </div>
          </div>

          {/* Net Profit / Loss Card (Green for Profit, Red for Loss) */}
          <div style={{
            background: netSummary?.isProfit ? "rgba(22, 163, 74, 0.08)" : "rgba(220, 38, 38, 0.08)",
            border: netSummary?.isProfit ? "1px solid rgba(22, 163, 74, 0.35)" : "1px solid rgba(220, 38, 38, 0.35)",
            borderRadius: "10px",
            padding: "16px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{
                fontSize: "13px",
                fontWeight: "600",
                color: netSummary?.isProfit ? "#16a34a" : "#dc2626"
              }}>
                {netSummary?.isProfit ? "Net Profit" : "Net Loss"}
              </span>
              <span style={{
                fontSize: "11px",
                fontWeight: "700",
                letterSpacing: "0.5px",
                padding: "3px 8px",
                borderRadius: "12px",
                textTransform: "uppercase",
                background: netSummary?.isProfit ? "rgba(22, 163, 74, 0.18)" : "rgba(220, 38, 38, 0.18)",
                color: netSummary?.isProfit ? "#16a34a" : "#dc2626",
              }}>
                {netSummary?.status === "break-even" ? "Break-Even" : netSummary?.isProfit ? "Profit" : "Loss"}
              </span>
            </div>
            <div style={{
              fontSize: "22px",
              fontWeight: "700",
              color: netSummary?.isProfit ? "#16a34a" : "#dc2626"
            }}>
              {netSummary?.netProfitLoss >= 0 ? `+${formatCurrency(netSummary?.netProfitLoss || 0)}` : formatCurrency(netSummary?.netProfitLoss || 0)}
            </div>
            <div style={{
              fontSize: "12px",
              fontWeight: "500",
              color: netSummary?.isProfit ? "#15803d" : "#b91c1c",
              marginTop: "4px"
            }}>
              {netSummary?.revenue > 0 
                ? `${netSummary?.profitMargin}% profit margin`
                : (netSummary?.expenses > 0 ? "100% loss margin (no revenue)" : "No activity recorded")}
            </div>
          </div>
        </div>

        {/* Comparison Balance Bar */}
        {netSummary && (netSummary.revenue > 0 || netSummary.expenses > 0) && (
          <div style={{ marginTop: "8px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-secondary)", marginBottom: "5px" }}>
              <span>Revenue: {formatCurrency(netSummary.revenue)}</span>
              <span>Expenses: {formatCurrency(netSummary.expenses)}</span>
            </div>
            <div style={{
              height: "8px",
              borderRadius: "4px",
              background: "var(--border)",
              overflow: "hidden",
              display: "flex",
              width: "100%",
            }}>
              <div style={{
                width: `${Math.min(100, (netSummary.revenue / Math.max(netSummary.revenue + netSummary.expenses, 1)) * 100)}%`,
                background: "#2563eb",
                transition: "width 0.3s ease",
              }} title={`Revenue: ${formatCurrency(netSummary.revenue)}`} />
              <div style={{
                width: `${Math.min(100, (netSummary.expenses / Math.max(netSummary.revenue + netSummary.expenses, 1)) * 100)}%`,
                background: "#f59e0b",
                transition: "width 0.3s ease",
              }} title={`Expenses: ${formatCurrency(netSummary.expenses)}`} />
            </div>
          </div>
        )}
      </div>

      {/* Category Breakdown Card */}
      <div className="table-card" style={{ marginBottom: "20px", padding: "18px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              background: "rgba(37, 99, 235, 0.1)",
              color: "#2563eb",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}>
              <PieChart size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: "600", margin: 0, color: "var(--text-primary)" }}>
                Expense Category Breakdown
              </h2>
              <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                {breakdownData?.period?.monthLabel || "Current Month"} · {formatCurrency(breakdownData?.totalAmount || 0)} Total
              </div>
            </div>
          </div>

          {/* Month & Branch Filters */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            {/* Month selector */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Calendar size={14} style={{ color: "var(--text-secondary)" }} />
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid var(--border)",
                  background: "var(--surface)",
                  color: "var(--text-primary)",
                  fontSize: "13px",
                  outline: "none",
                }}
              />
            </div>

            {/* Branch selector */}
            <select
              value={selectedBreakdownBranch}
              onChange={(e) => setSelectedBreakdownBranch(e.target.value)}
              style={{
                padding: "6px 10px",
                borderRadius: "6px",
                border: "1px solid var(--border)",
                background: "var(--surface)",
                color: "var(--text-primary)",
                fontSize: "13px",
                outline: "none",
                minWidth: "140px",
              }}
            >
              <option value="all">All Branches</option>
              {branchesList.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>

            {/* Toggle view button */}
            <button
              onClick={() => setShowBreakdown(!showBreakdown)}
              className="tool-btn"
              style={{ padding: "6px 10px", height: "auto", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "4px" }}
              title={showBreakdown ? "Collapse Breakdown" : "Expand Breakdown"}
            >
              {showBreakdown ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {showBreakdown ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        {showBreakdown && (
          <>
            {/* Stacked Progress Bar */}
            {breakdownData?.totalAmount > 0 ? (
              <div style={{
                height: "10px",
                borderRadius: "6px",
                display: "flex",
                overflow: "hidden",
                backgroundColor: "var(--border)",
                marginBottom: "20px"
              }}>
                {breakdownData?.breakdown.filter((item) => item.percentage > 0).map((item) => (
                  <div
                    key={item.category}
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: getCategoryColor(item.category),
                      transition: "width 0.3s ease",
                    }}
                    title={`${item.category}: ${formatCurrency(item.totalAmount)} (${item.percentage}%)`}
                  />
                ))}
              </div>
            ) : (
              <div style={{
                height: "6px",
                borderRadius: "4px",
                backgroundColor: "var(--border)",
                marginBottom: "20px"
              }} />
            )}

            {/* Category Cards Grid */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px",
            }}>
              {breakdownData?.breakdown?.map((item) => {
                const color = getCategoryColor(item.category);
                return (
                  <div
                    key={item.category}
                    style={{
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      padding: "12px 14px",
                      backgroundColor: "var(--surface-alt, var(--surface))",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "8px",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: "4px",
                      backgroundColor: color,
                    }} />
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-primary)" }}>
                        {item.category}
                      </span>
                      <span style={{
                        fontSize: "11px",
                        fontWeight: "600",
                        padding: "2px 6px",
                        borderRadius: "10px",
                        backgroundColor: `${color}1A`,
                        color: color,
                      }}>
                        {item.percentage}%
                      </span>
                    </div>

                    <div style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-primary)" }}>
                      {formatCurrency(item.totalAmount)}
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11px", color: "var(--text-secondary)" }}>
                      <span>{item.count} {item.count === 1 ? "entry" : "entries"}</span>
                      {breakdownData?.totalAmount > 0 && (
                        <div style={{ width: "50px", height: "4px", backgroundColor: "var(--border)", borderRadius: "2px", overflow: "hidden" }}>
                          <div style={{ width: `${item.percentage}%`, height: "100%", backgroundColor: color }} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="table-card">
        <div className="toolbar" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center" }}>
            <div className="search-bar">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                placeholder="Search expenses..."
                value={debouncedSearch}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
            <DatePicker
              value={createdDateFilter}
              onChange={(val) => {
                setCreatedDateFilter(val);
                setCurrentPage(1);
              }}
              placeholder="Created date"
              allowRange={true}
              allowClear={true}
              maxDate={new Date()}
            />
          </div>
          <button className="tool-btn" onClick={handleExport} title="Download as Excel">
            <i className="fa-solid fa-download"></i> Export
          </button>
        </div>

        {error && <div className="error-message" style={{padding: '16px', color: 'red'}}>{error}</div>}

        {loading ? (
          <div className="loading-state gyms-message">Loading...</div>
        ) : expenses.length === 0 ? (
          <EmptyState 
            icon="fa-folder-open" 
            searchQuery={debouncedSearch}
            moduleKey="expenses"
            hasActiveFilters={Boolean(createdDateFilter)}
            buttonText={canAddExpense ? "Add Expense" : undefined}
            onButtonClick={canAddExpense ? () => setIsCreateModalOpen(true) : undefined}
          />
        ) : (
          <div className="table-wrapper">
            <table className="table-expenses">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input type="checkbox" className="cb" aria-label="Select all" checked={isAllSelected} onChange={toggleAll} />
                  </th>
                  <th onClick={() => handleSort("description")} className="sortable">
                    Description <span className="sort-icon">{sortConfig.key === "description" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("amount")} className="sortable">
                    Amount <span className="sort-icon">{sortConfig.key === "amount" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("expense_date")} className="sortable">
                    Date <span className="sort-icon">{sortConfig.key === "expense_date" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("gym_name")} className="sortable">
                    Gym / Branch <span className="sort-icon">{sortConfig.key === "gym_name" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th>Added By</th>
                  <th onClick={() => handleSort("created_at")} className="sortable">
                    Created At <span className="sort-icon">{sortConfig.key === "created_at" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th className="col-actions" style={{ width: "80px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                  {expenses.map((expense, i) => (
                      <tr key={expense.id}>
                        <td>
                          <input type="checkbox" className="cb" aria-label={`Select ${expense.description || expense.category}`} checked={isSelected(expense.id)} onChange={() => toggleRow(expense.id)} />
                        </td>
                        <td>
                          <div className="member-cell">
                            <div className={`av ${getAvatarColorClass(i)}`}>{expense.category ? expense.category.charAt(0).toUpperCase() : "E"}</div>
                            <div>
                              <button className="m-name">{expense.description || expense.category}</button>
                              <div className="m-sub">{expense.category}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="c-default" style={{fontWeight: '600'}}>{formatCurrency(expense.amount)}</div>
                        </td>
                        <td>
                          <div className="c-default">
                            {new Date(expense.expense_date).toLocaleDateString('en-GB')}
                          </div>
                        </td>
                        <td>
                          <span className="gym-cell">
                            {expense.gym_name || "-"} {expense.branch_name ? `· ${expense.branch_name}` : ""}
                          </span>
                        </td>
                        <td>
                           <div className="c-email muted">{expense.added_by_name || "—"}</div>
                        </td>
                        <CreatedAtCell value={expense.created_at} />
                        <td className="col-actions">
                          <ActionMenu
                            isOpen={activeDropdownId === expense.id}
                            onToggle={() => toggleDropdown(expense.id)}
                            onClose={() => setActiveDropdownId(null)}
                            rowIndex={i}
                            rowCount={expenses.length}
                          >
                            {canAddExpense && (
                              <ActionMenuItem
                                icon={Copy}
                                onClick={() => {
                                  setDuplicateData(expense);
                                  setIsCreateModalOpen(true);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Duplicate
                              </ActionMenuItem>
                            )}
                            {canEditExpense && (
                              <ActionMenuItem
                                icon={Pencil}
                                onClick={() => {
                                  setSelectedExpense(expense);
                                  setIsEditModalOpen(true);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Edit
                              </ActionMenuItem>
                            )}
                            {canEditExpense && canDeleteExpense && <ActionMenuDivider />}
                            {canDeleteExpense && (
                              <ActionMenuItem
                                icon={Trash2}
                                danger
                                onClick={() => {
                                  handleDeleteClick(expense.id);
                                  setActiveDropdownId(null);
                                }}
                              >
                                Delete
                              </ActionMenuItem>
                            )}
                          </ActionMenu>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="table-footer">
          <div className="footer-info">
            Showing {totalItems === 0 ? 0 : (currentPage - 1) * limit + 1}–{Math.min(currentPage * limit, totalItems)} of {totalItems} expenses
            <select className="limit-select" disabled>
              <option>10</option>
            </select>
          </div>
          <div className="pagination">
            <button
              className="pg-btn"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Prev
            </button>
            <button
              className="pg-btn"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <CreateExpense
        isOpen={isCreateModalOpen}
        initialData={duplicateData}
        onClose={() => {
          setIsCreateModalOpen(false);
          setDuplicateData(null);
        }}
        onSuccess={() => {
          fetchExpenses();
          fetchCategoryBreakdown();
        }}
      />

      {selectedExpense && (
        <EditExpense
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedExpense(null);
          }}
          expense={selectedExpense}
          onSuccess={() => {
            fetchExpenses();
            fetchCategoryBreakdown();
            setSelectedExpense(null);
          }}
        />
      )}

      <ConfirmationPopup
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        variant={confirmModal.variant}
        isLoading={confirmModal.isLoading}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

export default Expenses;
