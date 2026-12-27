import { useState, useEffect, useContext, useCallback } from "react";
import toast from "react-hot-toast";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import { usePermissions } from "../../context/PermissionContext";
import {
  Pencil,
  Trash2,
  Lock,
  PieChart,
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  TrendingDown,
  Copy,
  Plus,
  Search,
  Download,
} from "lucide-react";
import api from "../../api/axios";
import CreateExpense from "./CreateExpense";
import EditExpense from "./EditExpense";
import EmptyState from "../../components/EmptyState";
import { WorkflowHelpButton } from "../../components/ModuleWorkflowGuide";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import CreatedAtCell from "../../components/CreatedAtCell";
import {
  Button,
  Badge,
  Card,
  Input,
  Select,
  Calendar,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  TablePagination,
} from "../../components/ui";
import { buildDateFilterParams } from "../../utils/dateUtils";
import { exportToExcel } from "../../utils/excelExport";
import useRowSelection from "../../hooks/useRowSelection";
import "../Members/Members.css";

const getCurrentYearMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const Expenses = () => {
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const { user } = useContext(AuthContext);
  const { hasPermission } = usePermissions();

  const canAddExpense = hasPermission("expenses:create");
  const canEditExpense = hasPermission("expenses:edit");
  const canDeleteExpense = hasPermission("expenses:delete");
  const canViewExpenses = hasPermission("expenses:view");

  const [expenses, setExpenses] = useState([]);
  const { selectedIds, isSelected, isAllSelected, toggleRow, toggleAll } =
    useRowSelection(expenses);
  const [metrics, setMetrics] = useState({ totalAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);

  const [sortConfig, setSortConfig] = useState({ key: "created_at", direction: "desc" });

  const [selectedMonth, setSelectedMonth] = useState(getCurrentYearMonth);
  const [selectedBreakdownBranch, setSelectedBreakdownBranch] = useState("all");
  const [breakdownData, setBreakdownData] = useState(null);
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [branchesList, setBranchesList] = useState([]);
  const [netSummary, setNetSummary] = useState(null);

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

      if (selectedGym && selectedGym !== "All Gyms") params.gymId = selectedGym;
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
    const direction =
      sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
    setSortConfig({ key, direction });
  };

  const getSortDir = (key) => (sortConfig.key === key ? sortConfig.direction : null);

  const handleExport = async () => {
    try {
      const params = {
        page: 1,
        limit: 1000,
        search,
        sortKey: sortConfig.key,
        sortDirection: sortConfig.direction,
      };
      if (selectedGym && selectedGym !== "All Gyms") params.gymId = selectedGym;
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

  const fetchCategoryBreakdown = useCallback(async () => {
    try {
      const params = { month: selectedMonth };
      const effectiveBranch =
        selectedBreakdownBranch !== "all"
          ? selectedBreakdownBranch
          : selectedBranch && selectedBranch !== "All Branches"
            ? selectedBranch
            : undefined;
      if (effectiveBranch) params.branchId = effectiveBranch;
      if (selectedGym && selectedGym !== "All Gyms") params.gymId = selectedGym;

      const res = await api.get("/expenses/category-breakdown", { params });
      if (res.data?.success) setBreakdownData(res.data.data);
    } catch (err) {
      console.error("Failed to fetch expense breakdown", err);
    }
  }, [selectedMonth, selectedBreakdownBranch, selectedGym, selectedBranch]);

  const fetchNetSummary = useCallback(async () => {
    try {
      const params = { month: selectedMonth };
      const effectiveBranch =
        selectedBreakdownBranch !== "all"
          ? selectedBreakdownBranch
          : selectedBranch && selectedBranch !== "All Branches"
            ? selectedBranch
            : undefined;
      if (effectiveBranch) params.branchId = effectiveBranch;
      if (selectedGym && selectedGym !== "All Gyms") params.gymId = selectedGym;

      const res = await api.get("/expenses/net-summary", { params });
      if (res.data?.success) setNetSummary(res.data.data);
    } catch (err) {
      console.error("Failed to fetch net summary", err);
    }
  }, [selectedMonth, selectedBreakdownBranch, selectedGym, selectedBranch]);

  useEffect(() => {
    const fetchBranches = async () => {
      try {
        const params = { limit: 100 };
        if (selectedGym && selectedGym !== "All Gyms") params.gymId = selectedGym;
        const res = await api.get("/branches", { params });
        setBranchesList(res.data?.data?.branches || []);
      } catch (err) {
        console.error("Failed to load branches for breakdown", err);
      }
    };
    if (canViewExpenses) fetchBranches();
  }, [selectedGym, canViewExpenses]);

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
      message:
        "Are you sure you want to delete this expense? This action cannot be undone.",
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
        return "var(--accent-blue, #2563eb)";
      case "electricity":
      case "utilities":
        return "#f59e0b";
      case "maintenance":
        return "#8b5cf6";
      case "salaries":
      case "salary":
        return "#10b981";
      default:
        return "#64748b";
    }
  };

  const getAvatarColorClass = (index) => {
    const classes = ["av-blue", "av-green", "av-purple", "av-orange"];
    return classes[index % classes.length];
  };

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
      amount
    );

  const userRole = user?.role?.name || user?.role_name || user?.role || "";
  if (!canViewExpenses) {
    return (
      <div className="members-page" style={{ padding: "40px 20px", textAlign: "center" }}>
        <Card style={{ maxWidth: 480, margin: "60px auto", padding: 32 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "rgba(239, 68, 68, 0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
            }}
          >
            <Lock size={28} style={{ color: "var(--accent-red)" }} />
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>
            Access Restricted
          </h2>
          <p style={{ color: "var(--text-secondary)", fontSize: 14, lineHeight: 1.5 }}>
            Your role ({userRole}) does not have permission to view or manage expenses.
          </p>
        </Card>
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
            <Button
              icon={<Plus size={15} />}
              onClick={() => setIsCreateModalOpen(true)}
            >
              Add Expense
            </Button>
          )}
        </div>
      </div>

      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total Amount Spent</div>
          <div className="stat-val c-default">
            {formatCurrency(metrics.totalAmount)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Entries</div>
          <div className="stat-val c-default">{totalItems}</div>
        </div>
      </div>

      <Card style={{ marginBottom: 20 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: netSummary?.isProfit
                  ? "rgba(22, 163, 74, 0.12)"
                  : "rgba(220, 38, 38, 0.12)",
                color: netSummary?.isProfit ? "#16a34a" : "#dc2626",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {netSummary?.isProfit ? (
                <TrendingUp size={20} />
              ) : (
                <TrendingDown size={20} />
              )}
            </div>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 600, margin: 0 }}>
                Monthly Financial Summary
              </h2>
              <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                {netSummary?.period?.monthLabel || "Current Month"} ·{" "}
                {netSummary?.branchName || "All Branches"}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ width: 165 }}>
              <Input
                type="month"
                size="sm"
                leftIcon={<CalendarIcon size={14} />}
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-label="Select financial summary month"
              />
            </div>

            <div style={{ minWidth: 155 }}>
              <Select
                size="sm"
                value={selectedBreakdownBranch}
                onChange={(e) => setSelectedBreakdownBranch(e.target.value)}
                aria-label="Select financial summary branch"
                options={[
                  { value: "all", label: "All Branches" },
                  ...branchesList.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <div
            style={{
              background: "var(--bg-subtle)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              padding: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-secondary)" }}>
                Monthly Revenue
              </span>
              <TrendingUp size={16} color="var(--accent-blue, #2563eb)" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "var(--accent-blue, #2563eb)" }}>
              {formatCurrency(netSummary?.revenue || 0)}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
              {netSummary?.paymentCount || 0} completed payments
            </div>
          </div>

          <div
            style={{
              background: "var(--bg-subtle)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              padding: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-secondary)" }}>
                Monthly Expenses
              </span>
              <TrendingDown size={16} color="#f59e0b" />
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#d97706" }}>
              {formatCurrency(netSummary?.expenses || 0)}
            </div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
              {netSummary?.expenseCount || 0} expense records
            </div>
          </div>

          <div
            style={{
              background: netSummary?.isProfit
                ? "rgba(22, 163, 74, 0.08)"
                : "rgba(220, 38, 38, 0.08)",
              border: netSummary?.isProfit
                ? "1px solid rgba(22, 163, 74, 0.35)"
                : "1px solid rgba(220, 38, 38, 0.35)",
              borderRadius: 10,
              padding: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: netSummary?.isProfit ? "#16a34a" : "#dc2626",
                }}
              >
                {netSummary?.isProfit ? "Net Profit" : "Net Loss"}
              </span>
              <Badge variant={netSummary?.isProfit ? "success" : "danger"}>
                {netSummary?.status === "break-even"
                  ? "Break-Even"
                  : netSummary?.isProfit
                    ? "Profit"
                    : "Loss"}
              </Badge>
            </div>
            <div
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: netSummary?.isProfit ? "#16a34a" : "#dc2626",
              }}
            >
              {netSummary?.netProfitLoss >= 0
                ? `+${formatCurrency(netSummary?.netProfitLoss || 0)}`
                : formatCurrency(netSummary?.netProfitLoss || 0)}
            </div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 500,
                color: netSummary?.isProfit ? "#16a34a" : "#dc2626",
                marginTop: 4,
              }}
            >
              {netSummary?.revenue > 0
                ? `${netSummary?.profitMargin}% profit margin`
                : netSummary?.expenses > 0
                  ? "100% loss margin (no revenue)"
                  : "No activity recorded"}
            </div>
          </div>
        </div>

        {netSummary && (netSummary.revenue > 0 || netSummary.expenses > 0) && (
          <div style={{ marginTop: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-secondary)", marginBottom: 5 }}>
              <span>Revenue: {formatCurrency(netSummary.revenue)}</span>
              <span>Expenses: {formatCurrency(netSummary.expenses)}</span>
            </div>
            <div
              style={{
                height: 8,
                borderRadius: 4,
                background: "var(--border-subtle)",
                overflow: "hidden",
                display: "flex",
                width: "100%",
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, (netSummary.revenue / Math.max(netSummary.revenue + netSummary.expenses, 1)) * 100)}%`,
                  background: "var(--accent-blue, #2563eb)",
                  transition: "width 0.3s ease",
                }}
                title={`Revenue: ${formatCurrency(netSummary.revenue)}`}
              />
              <div
                style={{
                  width: `${Math.min(100, (netSummary.expenses / Math.max(netSummary.revenue + netSummary.expenses, 1)) * 100)}%`,
                  background: "#f59e0b",
                  transition: "width 0.3s ease",
                }}
                title={`Expenses: ${formatCurrency(netSummary.expenses)}`}
              />
            </div>
          </div>
        )}
      </Card>

      <Card style={{ marginBottom: 20 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: "rgba(184, 134, 11, 0.1)",
                color: "var(--accent-blue, #2563eb)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <PieChart size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>
                Expense Category Breakdown
              </h2>
              <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 2 }}>
                {breakdownData?.period?.monthLabel || "Current Month"} ·{" "}
                {formatCurrency(breakdownData?.totalAmount || 0)} Total
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ width: 165 }}>
              <Input
                type="month"
                size="sm"
                leftIcon={<CalendarIcon size={14} />}
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                aria-label="Select breakdown month"
              />
            </div>

            <div style={{ minWidth: 155 }}>
              <Select
                size="sm"
                value={selectedBreakdownBranch}
                onChange={(e) => setSelectedBreakdownBranch(e.target.value)}
                aria-label="Select breakdown branch"
                options={[
                  { value: "all", label: "All Branches" },
                  ...branchesList.map((b) => ({ value: b.id, label: b.name })),
                ]}
              />
            </div>

            <Button
              variant="secondary"
              size="sm"
              icon={showBreakdown ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              onClick={() => setShowBreakdown(!showBreakdown)}
              title={showBreakdown ? "Collapse Breakdown" : "Expand Breakdown"}
            >
              {showBreakdown ? "Hide" : "Show"}
            </Button>
          </div>
        </div>

        {showBreakdown && (
          <>
            {breakdownData?.totalAmount > 0 ? (
              <div
                style={{
                  height: 10,
                  borderRadius: 6,
                  display: "flex",
                  overflow: "hidden",
                  backgroundColor: "var(--border-subtle)",
                  marginBottom: 20,
                }}
              >
                {breakdownData.breakdown
                  .filter((item) => item.percentage > 0)
                  .map((item) => (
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
              <div
                style={{
                  height: 6,
                  borderRadius: 4,
                  backgroundColor: "var(--border-subtle)",
                  marginBottom: 20,
                }}
              />
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
              }}
            >
              {breakdownData?.breakdown?.map((item) => {
                const color = getCategoryColor(item.category);
                return (
                  <div
                    key={item.category}
                    style={{
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 8,
                      padding: "12px 14px",
                      backgroundColor: "var(--bg-subtle)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: 8,
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: 4,
                        backgroundColor: color,
                      }}
                    />
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
                        {item.category}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: "2px 6px",
                          borderRadius: 10,
                          backgroundColor: `${color}1A`,
                          color,
                        }}
                      >
                        {item.percentage}%
                      </span>
                    </div>

                    <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary)" }}>
                      {formatCurrency(item.totalAmount)}
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: "var(--text-secondary)" }}>
                      <span>
                        {item.count} {item.count === 1 ? "entry" : "entries"}
                      </span>
                      {breakdownData?.totalAmount > 0 && (
                        <div style={{ width: 50, height: 4, backgroundColor: "var(--border-subtle)", borderRadius: 2, overflow: "hidden" }}>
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
      </Card>

      <div className="table-card">
        <div className="toolbar" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ minWidth: 220, flex: "0 1 280px" }}>
              <Input
                type="text"
                size="sm"
                leftIcon={<Search size={14} />}
                placeholder="Search expenses..."
                value={debouncedSearch}
                onChange={(e) => setDebouncedSearch(e.target.value)}
              />
            </div>
            <Calendar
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
          <Button
            size="sm"
            variant="secondary"
            icon={<Download size={14} />}
            onClick={handleExport}
            title="Download as Excel"
          >
            Export
          </Button>
        </div>

        {error && (
          <div className="error-message" style={{ padding: "16px", color: "var(--accent-red)" }}>
            {error}
          </div>
        )}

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
          <Table className="table-expenses" cardClassName="ui-table-embedded">
            <TableHead>
              <TableRow>
                <TableHeaderCell>
                  <input
                    type="checkbox"
                    className="cb"
                    aria-label="Select all"
                    checked={isAllSelected}
                    onChange={toggleAll}
                  />
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("description")} onSort={() => handleSort("description")}>
                  Description
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("amount")} onSort={() => handleSort("amount")}>
                  Amount
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("expense_date")} onSort={() => handleSort("expense_date")}>
                  Date
                </TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("gym_name")} onSort={() => handleSort("gym_name")}>
                  Gym / Branch
                </TableHeaderCell>
                <TableHeaderCell>Added By</TableHeaderCell>
                <TableHeaderCell sortable sortDirection={getSortDir("created_at")} onSort={() => handleSort("created_at")}>
                  Created At
                </TableHeaderCell>
                <TableHeaderCell className="col-actions">Actions</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {expenses.map((expense, i) => (
                <TableRow key={expense.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      className="cb"
                      aria-label={`Select ${expense.description || expense.category}`}
                      checked={isSelected(expense.id)}
                      onChange={() => toggleRow(expense.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="member-cell">
                      <div className={`av ${getAvatarColorClass(i)}`}>
                        {expense.category ? expense.category.charAt(0).toUpperCase() : "E"}
                      </div>
                      <div>
                        <button
                          type="button"
                          className="m-name"
                          onClick={() => {
                            if (canEditExpense) {
                              setSelectedExpense(expense);
                              setIsEditModalOpen(true);
                            }
                          }}
                        >
                          {expense.description || expense.category}
                        </button>
                        <div className="m-sub">{expense.category}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="c-default" style={{ fontWeight: 600 }}>
                      {formatCurrency(expense.amount)}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="c-default">
                      {new Date(expense.expense_date).toLocaleDateString("en-GB")}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="gym-cell">
                      {expense.gym_name || "-"}{" "}
                      {expense.branch_name ? `· ${expense.branch_name}` : ""}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="c-email muted">{expense.added_by_name || "—"}</div>
                  </TableCell>
                  <CreatedAtCell value={expense.created_at} />
                  <TableCell className="col-actions">
                    <ActionMenu
                      isOpen={activeDropdownId === expense.id}
                      onToggle={() =>
                        setActiveDropdownId(
                          activeDropdownId === expense.id ? null : expense.id
                        )
                      }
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
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <TablePagination
          page={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          limit={limit}
          onPageChange={(p) => setCurrentPage(p)}
          onLimitChange={(n) => {
            setLimit(n);
            setCurrentPage(1);
          }}
        />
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
