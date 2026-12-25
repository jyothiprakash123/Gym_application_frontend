import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import Select from "react-select";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { Card, CardHeader, CardContent } from "../../components/ui/Card";
import { Skeleton } from "../../components/ui/Skeleton";
import DatePicker from "../../components/ui/DatePicker";
import { buildDateFilterParams } from "../../utils/dateUtils";
import { 
  Users, Calendar, CreditCard, TrendingUp, Activity,
  UserPlus, Clock, AlertCircle, TrendingDown, Building2, MapPin, Lock, RefreshCw
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';
import "./Dashboard.css";

const formatAxisRs = (val) => {
  const num = Number(val) || 0;
  if (num === 0) return "Rs. 0";
  if (num >= 10000000) return `Rs. ${(num / 10000000).toFixed(1).replace(/\.0$/, "")}Cr`;
  if (num >= 100000) return `Rs. ${(num / 100000).toFixed(1).replace(/\.0$/, "")}L`;
  if (num >= 1000) return `Rs. ${(num / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return `Rs. ${Math.round(num).toLocaleString("en-IN")}`;
};

const formatFullRs = (val) => {
  const num = Number(val) || 0;
  return `Rs. ${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
};

const ChartTooltip = ({ active, payload, label, type }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0];
  const header = point?.payload?.fullLabel || label;
  const rawValue = point?.value ?? 0;

  return (
    <div className="dashboard-chart-tooltip">
      <div className="dashboard-chart-tooltip-label">{header}</div>
      <div className="dashboard-chart-tooltip-value">
        <span
          className="dashboard-chart-tooltip-dot"
          style={{
            backgroundColor:
              type === "revenue" ? "var(--accent-blue)" : "var(--accent-green)",
          }}
        />
        {type === "revenue" ? (
          <span>Revenue: <strong>{formatFullRs(rawValue)}</strong></span>
        ) : (
          <span>
            New members: <strong>{Number(rawValue).toLocaleString("en-IN")}</strong>
          </span>
        )}
      </div>
    </div>
  );
};

const SKELETON_BAR_HEIGHTS = ["42%", "68%", "54%", "84%", "60%", "90%"];

const Dashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [chartMonths, setChartMonths] = useState(6);
  const [retryCount, setRetryCount] = useState(0);

  const { user, isLoading: authLoading } = useContext(AuthContext);
  const {
    selectedGym,
    setSelectedGym,
    selectedBranch,
    setSelectedBranch,
    gyms,
    branches,
    loadingFilters,
    isGymFixed,
    isBranchFixed,
  } = useContext(AppContext);

  const isPageLoading = authLoading || loadingFilters || loading;

  const userRole =
    user?.role?.name ||
    user?.role_name ||
    (typeof user?.role === "string" ? user.role : "") ||
    "";
  const isSystemAdmin = userRole === "system-admin";
  const canViewFinance = ["system-admin", "super-admin", "admin", "accountant"].includes(userRole);
  const canPickAllBranches = isSystemAdmin || (!isBranchFixed && branches.length > 1);

  const [financeSummary, setFinanceSummary] = useState(null);
  const [financeLoading, setFinanceLoading] = useState(false);
  const [dateFilter, setDateFilter] = useState(null);

  const effectiveGymId = isSystemAdmin
    ? selectedGym
    : user?.gym_id || selectedGym || "";
  const effectiveBranchId = isBranchFixed
    ? user?.branch_id || ""
    : canPickAllBranches
      ? selectedBranch
      : branches[0]?.id || selectedBranch || "";

  useEffect(() => {
    if (authLoading || !user || loadingFilters) return;

    let isCancelled = false;

    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");
        const params = {
          months: chartMonths,
          ...buildDateFilterParams(dateFilter),
        };
        if (effectiveGymId) params.gymId = effectiveGymId;
        if (effectiveBranchId) params.branchId = effectiveBranchId;

        const res = await api.get("/dashboard/overview", { params });
        if (!isCancelled) {
          setData(res.data.data);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error("Failed to load dashboard stats", err);
          setError(
            err.response?.data?.message ||
              "Failed to load dashboard metrics. Please try again."
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchDashboardData();
    return () => {
      isCancelled = true;
    };
  }, [authLoading, user, loadingFilters, effectiveGymId, effectiveBranchId, chartMonths, dateFilter, retryCount]);

  useEffect(() => {
    if (!canViewFinance || authLoading || !user || loadingFilters) return;
    let isCancelled = false;

    const fetchFinance = async () => {
      try {
        setFinanceLoading(true);
        const params = {
          ...buildDateFilterParams(dateFilter),
        };
        if (effectiveGymId) params.gymId = effectiveGymId;
        if (effectiveBranchId) params.branchId = effectiveBranchId;
        const res = await api.get("/expenses/net-summary", { params });
        if (!isCancelled && res.data?.success) {
          setFinanceSummary(res.data.data);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error("Failed to load net financial summary for dashboard", err);
        }
      } finally {
        if (!isCancelled) {
          setFinanceLoading(false);
        }
      }
    };

    fetchFinance();
    return () => {
      isCancelled = true;
    };
  }, [canViewFinance, authLoading, user, loadingFilters, effectiveGymId, effectiveBranchId, dateFilter, retryCount]);

  const handleRetry = () => {
    if (isPageLoading) return;
    setError("");
    setLoading(true);
    setRetryCount((prev) => prev + 1);
  };

  const renderPeriodToggle = () => (
    <div className="chart-period-toggle" role="group" aria-label="Chart period">
      <button
        type="button"
        className={`chart-period-btn ${chartMonths === 6 ? "active" : ""}`}
        onClick={() => setChartMonths(6)}
        aria-pressed={chartMonths === 6}
      >
        6M
      </button>
      <button
        type="button"
        className={`chart-period-btn ${chartMonths === 12 ? "active" : ""}`}
        onClick={() => setChartMonths(12)}
        aria-pressed={chartMonths === 12}
      >
        12M
      </button>
    </div>
  );

  const handleGymFilterChange = (selectedOption) => {
    if (!isSystemAdmin) return;
    setSelectedGym(selectedOption?.value || "");
    setSelectedBranch("");
  };

  const handleBranchFilterChange = (selectedOption) => {
    if (isBranchFixed) return;
    setSelectedBranch(selectedOption?.value || "");
  };

  const renderKPI = (title, value, icon, color, supportText, trendType) => (
    <div className="stat-card">
      <div className="stat-card-header">
        <div className={`stat-icon-wrapper ${color}`}>
          {icon}
        </div>
        {isPageLoading ? (
          <Skeleton className="kpi-trend-skeleton" />
        ) : (
          supportText && (
            <div className={`stat-trend ${trendType || 'neutral'}`}>
              {trendType === 'positive' && <TrendingUp size={13} />}
              {trendType === 'negative' && <TrendingDown size={13} />}
              <span>{supportText}</span>
            </div>
          )
        )}
      </div>
      <div className="stat-content">
        <span className="stat-label">{title}</span>
        <strong className="stat-value">
          {isPageLoading ? <Skeleton className="kpi-value-skeleton" /> : value}
        </strong>
      </div>
    </div>
  );

  const renderEmptyState = (icon, description, tone = "blue") => (
    <div className="dashboard-empty-state">
      <div className={`dashboard-empty-icon ${tone}`}>
        {icon}
      </div>
      <h4 className="dashboard-empty-title">No data yet</h4>
      <p className="dashboard-empty-desc">{description}</p>
    </div>
  );

  const renderChartSkeleton = (variant = "bar") => (
    <div className="chart-skeleton-wrap" aria-hidden="true">
      <div className="chart-skeleton-y-axis">
        <Skeleton className="chart-skeleton-tick" />
        <Skeleton className="chart-skeleton-tick" />
        <Skeleton className="chart-skeleton-tick" />
        <Skeleton className="chart-skeleton-tick" />
      </div>
      <div className="chart-skeleton-plot">
        {variant === "bar" ? (
          <div className="chart-skeleton-bars">
            {SKELETON_BAR_HEIGHTS.map((height, idx) => (
              <div key={idx} className="chart-skeleton-bar-col">
                <Skeleton className="chart-skeleton-bar" style={{ height }} />
                <Skeleton className="chart-skeleton-x-tick" />
              </div>
            ))}
          </div>
        ) : (
          <div className="chart-skeleton-area">
            <Skeleton className="chart-skeleton-area-shape" />
            <div className="chart-skeleton-x-row">
              {SKELETON_BAR_HEIGHTS.map((_, idx) => (
                <Skeleton key={idx} className="chart-skeleton-x-tick" />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const getActivityIcon = (type) => {
    switch(type) {
      case 'registration': return <UserPlus size={16} className="text-blue" />;
      case 'payment': return <CreditCard size={16} className="text-green" />;
      case 'checkin': return <Activity size={16} className="text-purple" />;
      case 'expiration': return <AlertCircle size={16} className="text-red" />;
      default: return <Clock size={16} className="text-gray" />;
    }
  };

  const gymOptions = isSystemAdmin
    ? [{ value: "", label: "All Gyms" }, ...gyms.map((g) => ({ value: g.id, label: g.name }))]
    : [{ value: effectiveGymId, label: gyms.find((g) => g.id === effectiveGymId)?.name || user?.gym_name || "Assigned Gym" }];

  const selectedGymOption =
    gymOptions.find((opt) => opt.value === effectiveGymId) || {
      value: effectiveGymId,
      label:
        gyms.find((g) => g.id === effectiveGymId)?.name ||
        user?.gym_name ||
        (isSystemAdmin ? "All Gyms" : "Select Gym"),
    };

  const branchOptions = isBranchFixed
    ? [{ value: effectiveBranchId, label: branches.find((b) => b.id === effectiveBranchId)?.name || user?.branch_name || "Assigned Branch" }]
    : canPickAllBranches
      ? [
          { value: "", label: "All Branches" },
          ...branches.map((b) => ({
            value: b.id,
            label: isSystemAdmin && !effectiveGymId && b.gym_name ? `${b.name} (${b.gym_name})` : b.name,
          })),
        ]
      : branches.length > 0
        ? branches.map((b) => ({ value: b.id, label: b.name }))
        : [{ value: effectiveBranchId, label: user?.branch_name || "No Active Branches" }];

  const currentBranchVal = isBranchFixed ? effectiveBranchId : canPickAllBranches ? selectedBranch : effectiveBranchId;
  const selectedBranchOption =
    branchOptions.find((opt) => opt.value === currentBranchVal) || {
      value: currentBranchVal,
      label:
        branches.find((b) => b.id === currentBranchVal)?.name ||
        user?.branch_name ||
        (canPickAllBranches ? "All Branches" : "Select Branch"),
    };

  const dashboardSelectStyles = {
    control: (base, state) => ({
      ...base,
      minHeight: '34px',
      height: '34px',
      borderRadius: '6px',
      borderColor: state.isFocused ? 'var(--accent-blue, #2563eb)' : 'var(--border-subtle, #e2e8f0)',
      boxShadow: state.isFocused ? '0 0 0 1px var(--accent-blue, #2563eb)' : 'none',
      backgroundColor: 'var(--bg-surface, #ffffff)',
      fontSize: '13px',
      fontWeight: 500,
      width: '100%',
      cursor: state.isDisabled ? 'not-allowed' : 'pointer',
      opacity: state.isDisabled ? 0.75 : 1,
      transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
      '&:hover': {
        borderColor: state.isDisabled
          ? 'var(--border-subtle, #e2e8f0)'
          : state.isFocused
            ? 'var(--accent-blue, #2563eb)'
            : 'var(--border-subtle, #e2e8f0)',
      },
    }),
    valueContainer: (base) => ({
      ...base,
      padding: '0 8px',
      height: '32px',
    }),
    input: (base) => ({
      ...base,
      margin: '0px',
      padding: '0px',
      color: 'var(--text-primary)',
    }),
    indicatorSeparator: () => ({
      display: 'none',
    }),
    indicatorsContainer: (base) => ({
      ...base,
      height: '32px',
    }),
    dropdownIndicator: (base) => ({
      ...base,
      padding: '2px 6px',
      color: 'var(--text-muted, #94a3b8)',
      '&:hover': {
        color: 'var(--text-primary)',
      },
    }),
    menu: (base) => ({
      ...base,
      fontSize: '12.5px',
      borderRadius: '6px',
      boxShadow: 'var(--shadow-lg, 0 10px 15px -3px rgba(0, 0, 0, 0.1))',
      zIndex: 100,
      marginTop: '4px',
      border: '1px solid var(--border-subtle, #e2e8f0)',
      backgroundColor: 'var(--bg-surface, #ffffff)',
    }),
    option: (base, state) => ({
      ...base,
      backgroundColor: state.isSelected
        ? 'var(--accent-blue, #9a6f0a)'
        : state.isFocused
          ? 'var(--bg-subtle, #f1f5f9)'
          : 'transparent',
      color: state.isSelected ? '#ffffff' : 'var(--text-primary)',
      cursor: 'pointer',
      padding: '6px 12px',
      '&:active': {
        backgroundColor: 'var(--accent-blue, #2563eb)',
        color: '#ffffff',
      },
    }),
    singleValue: (base) => ({
      ...base,
      color: 'var(--text-primary)',
      fontWeight: 500,
    }),
  };

  return (
    <div className="page-container">
      <div className="page-header-container dashboard-header-row">
        <div className="page-title-area">
          <h1>Dashboard Overview</h1>
          <div className="subtitle-wrapper">
            <p>
              Welcome back guys, <strong>{user?.fullName || user?.full_name || "User"}</strong>. Here is what is happening at your gym today.
            </p>
          </div>
        </div>

        {/* Role-based Gym & Branch Filters */}
        <div className="dashboard-filter-bar" aria-label="Dashboard scope filters">
          <div className="dashboard-filter-group">
            <label htmlFor="dashboard-gym-filter" className="dashboard-filter-label">
              <Building2 size={14} />
              <span>Gym</span>
              {isGymFixed && <Lock size={11} className="filter-lock-icon" title="Fixed to your gym" />}
            </label>
            <Select
              id="dashboard-gym-filter"
              className="dashboard-select-item"
              classNamePrefix="react-select"
              options={gymOptions}
              value={selectedGymOption}
              onChange={handleGymFilterChange}
              isDisabled={!isSystemAdmin || loadingFilters}
              styles={dashboardSelectStyles}
              isSearchable={true}
              placeholder="All Gyms"
            />
          </div>

          <div className="dashboard-filter-group">
            <label htmlFor="dashboard-branch-filter" className="dashboard-filter-label">
              <MapPin size={14} />
              <span>Branch</span>
              {isBranchFixed && <Lock size={11} className="filter-lock-icon" title="Fixed to your branch" />}
            </label>
            <Select
              id="dashboard-branch-filter"
              className="dashboard-select-item"
              classNamePrefix="react-select"
              options={branchOptions}
              value={selectedBranchOption}
              onChange={handleBranchFilterChange}
              isDisabled={isBranchFixed || loadingFilters || (!isSystemAdmin && branches.length <= 1)}
              styles={dashboardSelectStyles}
              isSearchable={true}
              placeholder="All Branches"
            />
          </div>

          <div className="dashboard-filter-group">
            <label className="dashboard-filter-label">
              <Calendar size={14} />
              <span>Date</span>
            </label>
            <DatePicker
              value={dateFilter}
              onChange={(val) => setDateFilter(val)}
              placeholder="Select date"
              allowRange={true}
              allowClear={true}
              showQuickRanges={true}
              align="right"
              maxDate={new Date()}
            />
          </div>
        </div>
      </div>

      {error && data && (
        <div className="dashboard-error-banner" role="alert">
          <div className="dashboard-error-banner-text">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className="dashboard-banner-retry-btn"
            onClick={handleRetry}
            disabled={isPageLoading}
          >
            <RefreshCw size={14} className={isPageLoading ? "spin" : ""} />
            <span>Retry</span>
          </button>
        </div>
      )}

      {!isPageLoading && error && !data ? (
        <Card className="dashboard-error-card" role="alert">
          <CardContent>
            <div className="dashboard-error-state">
              <div className="dashboard-error-state-icon">
                <AlertCircle size={28} />
              </div>
              <h3>Unable to load dashboard</h3>
              <p>{error}</p>
              <button
                type="button"
                className="dashboard-retry-btn"
                onClick={handleRetry}
                disabled={isPageLoading}
              >
                <RefreshCw size={15} className={isPageLoading ? "spin" : ""} />
                <span>Retry</span>
              </button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* KPI GRID */}
          <div className="kpi-grid">
            {renderKPI("Active Members", data?.kpis?.activeMembers ?? 0, <Users size={20} />, "blue", data?.kpis?.memberGrowthText, data?.kpis?.memberGrowthType)}
            {renderKPI("Revenue", data?.kpis?.monthlyRevenue >= 100000 ? `₹${(data?.kpis?.monthlyRevenue / 100000).toFixed(2)}L` : `₹${(data?.kpis?.monthlyRevenue ?? 0).toLocaleString("en-IN")}`, <CreditCard size={20} />, "purple", dateFilter ? (dateFilter.formatted || "Selected period") : "This month", "neutral")}
            {renderKPI("Expiring Soon", data?.kpis?.expiringMemberships ?? 0, <AlertCircle size={20} />, "orange", data?.kpis?.expiringText || "0 expiring this month", "neutral")}
            {renderKPI(dateFilter ? "Attendance" : "Today's Attendance", data?.kpis?.todayCheckins ?? 0, <Calendar size={20} />, "blue", dateFilter ? (dateFilter.formatted || "In selected period") : "Check-ins today", "neutral")}
          </div>

          {/* NET FINANCIAL SUMMARY (Revenue vs Expenses & Net Profit/Loss) */}
          {canViewFinance && (
            <Card style={{ marginBottom: "24px", overflow: "hidden" }}>
              <div style={{
                padding: "16px 20px",
                borderBottom: "1px solid var(--border-subtle)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px"
              }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "600", color: "var(--text-primary)" }}>
                    {dateFilter ? "Financial Summary" : "Monthly Financial Summary"}
                  </h3>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                    {financeSummary?.period?.monthLabel || (dateFilter?.formatted || "Current Month")} · {financeSummary?.branchName || "Selected Scope"}
                  </div>
                </div>
              </div>

              <CardContent style={{ padding: "18px 20px" }}>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "16px",
                  marginBottom: "14px"
                }}>
                  {/* Revenue Card */}
                  <div style={{
                    background: "var(--bg-subtle)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "8px",
                    padding: "14px 16px",
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{ fontSize: "12.5px", fontWeight: "500", color: "var(--text-secondary)" }}>
                        {dateFilter ? "Period Revenue" : "Monthly Revenue"}
                      </span>
                      <TrendingUp size={16} color="var(--accent-blue, #2563eb)" />
                    </div>
                    <div style={{ fontSize: "20px", fontWeight: "700", color: "var(--accent-blue, #2563eb)" }}>
                      {financeLoading ? <Skeleton style={{ height: "24px", width: "120px" }} /> : formatFullRs(financeSummary?.revenue || 0)}
                    </div>
                    <div style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginTop: "4px" }}>
                      {financeSummary?.paymentCount || 0} completed payments
                    </div>
                  </div>

                  {/* Expenses Card */}
                  <div style={{
                    background: "var(--bg-subtle)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "8px",
                    padding: "14px 16px",
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{ fontSize: "12.5px", fontWeight: "500", color: "var(--text-secondary)" }}>
                        {dateFilter ? "Period Expenses" : "Monthly Expenses"}
                      </span>
                      <TrendingDown size={16} color="var(--accent-orange, #d97706)" />
                    </div>
                    <div style={{ fontSize: "20px", fontWeight: "700", color: "var(--accent-orange, #d97706)" }}>
                      {financeLoading ? <Skeleton style={{ height: "24px", width: "120px" }} /> : formatFullRs(financeSummary?.expenses || 0)}
                    </div>
                    <div style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginTop: "4px" }}>
                      {financeSummary?.expenseCount || 0} expense records
                    </div>
                  </div>

                  {/* Net Profit / Loss Card */}
                  <div style={{
                    background: financeLoading
                      ? "var(--bg-subtle)"
                      : financeSummary?.isProfit
                      ? "rgba(22, 163, 74, 0.08)"
                      : "rgba(220, 38, 38, 0.08)",
                    border: financeLoading
                      ? "1px solid var(--border-subtle)"
                      : financeSummary?.isProfit
                      ? "1px solid rgba(22, 163, 74, 0.35)"
                      : "1px solid rgba(220, 38, 38, 0.35)",
                    borderRadius: "8px",
                    padding: "14px 16px",
                  }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{
                        fontSize: "12.5px",
                        fontWeight: financeLoading ? "500" : "600",
                        color: financeLoading
                          ? "var(--text-secondary)"
                          : financeSummary?.isProfit
                          ? "#16a34a"
                          : "#dc2626"
                      }}>
                        {financeLoading ? "Net Profit / Loss" : financeSummary?.isProfit ? "Net Profit" : "Net Loss"}
                      </span>
                      {financeLoading ? (
                        <Skeleton style={{ height: "18px", width: "54px", borderRadius: "10px" }} />
                      ) : (
                        <span style={{
                          fontSize: "11px",
                          fontWeight: "700",
                          letterSpacing: "0.5px",
                          padding: "2px 7px",
                          borderRadius: "10px",
                          textTransform: "uppercase",
                          background: financeSummary?.isProfit ? "rgba(22, 163, 74, 0.18)" : "rgba(220, 38, 38, 0.18)",
                          color: financeSummary?.isProfit ? "#16a34a" : "#dc2626",
                        }}>
                          {financeSummary?.status === "break-even" ? "Break-Even" : financeSummary?.isProfit ? "Profit" : "Loss"}
                        </span>
                      )}
                    </div>
                    <div style={{
                      fontSize: "20px",
                      fontWeight: "700",
                      color: financeLoading
                        ? "var(--text-secondary)"
                        : financeSummary?.isProfit
                        ? "#16a34a"
                        : "#dc2626"
                    }}>
                      {financeLoading ? (
                        <Skeleton style={{ height: "24px", width: "120px" }} />
                      ) : (
                        financeSummary?.netProfitLoss >= 0 ? `+${formatFullRs(financeSummary?.netProfitLoss || 0)}` : formatFullRs(financeSummary?.netProfitLoss || 0)
                      )}
                    </div>
                    <div style={{
                      fontSize: "11.5px",
                      fontWeight: "500",
                      color: financeLoading
                        ? "var(--text-secondary)"
                        : financeSummary?.isProfit
                        ? "#15803d"
                        : "#b91c1c",
                      marginTop: "4px"
                    }}>
                      {financeLoading ? (
                        <Skeleton style={{ height: "14px", width: "130px" }} />
                      ) : financeSummary?.revenue > 0 ? (
                        `${financeSummary?.profitMargin}% profit margin`
                      ) : financeSummary?.expenses > 0 ? (
                        "100% loss margin (no revenue)"
                      ) : (
                        "No activity recorded"
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                {financeSummary && (financeSummary.revenue > 0 || financeSummary.expenses > 0) && (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-secondary)", marginBottom: "4px" }}>
                      <span>Revenue: {formatFullRs(financeSummary.revenue)}</span>
                      <span>Expenses: {formatFullRs(financeSummary.expenses)}</span>
                    </div>
                    <div style={{
                      height: "7px",
                      borderRadius: "4px",
                      background: "var(--border-subtle)",
                      overflow: "hidden",
                      display: "flex",
                      width: "100%",
                    }}>
                      <div style={{
                        width: `${Math.min(100, (financeSummary.revenue / Math.max(financeSummary.revenue + financeSummary.expenses, 1)) * 100)}%`,
                        background: "var(--accent-blue, #2563eb)",
                        transition: "width 0.3s ease",
                      }} />
                      <div style={{
                        width: `${Math.min(100, (financeSummary.expenses / Math.max(financeSummary.revenue + financeSummary.expenses, 1)) * 100)}%`,
                        background: "var(--accent-orange, #f59e0b)",
                        transition: "width 0.3s ease",
                      }} />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* CHARTS GRID */}
          <div className="dashboard-charts-grid">
            <Card className="chart-card">
              <CardHeader
                title={dateFilter ? "Revenue Trend" : "Monthly Revenue"}
                subtitle={
                  dateFilter
                    ? `Completed payments — ${dateFilter.formatted || "Selected range"}`
                    : `Completed payments — last ${chartMonths} months`
                }
                action={!dateFilter ? renderPeriodToggle() : null}
              />
              <CardContent>
                <div className="chart-panel-body">
                  {isPageLoading ? (
                    renderChartSkeleton("bar")
                  ) : (!data?.revenueTrend || data.revenueTrend.length === 0 || data.revenueTrend.every(d => d.revenue === 0)) ? (
                    renderEmptyState(
                      <TrendingUp size={24} />,
                      "Once you start processing memberships and payments, your revenue insights will appear here.",
                      "blue"
                    )
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.revenueTrend}
                        barSize={
                          dateFilter
                            ? (data.revenueTrend.length > 15 ? 14 : 36)
                            : (chartMonths === 12 ? 22 : 42)
                        }
                        margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
                      >
                        <defs>
                          <linearGradient id="royalGoldBarFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--brand-gold-bright, #60a5fa)" stopOpacity={1} />
                            <stop offset="52%" stopColor="var(--accent-blue, #2563eb)" stopOpacity={0.98} />
                            <stop offset="100%" stopColor="var(--accent-blue-hover, #1d4ed8)" stopOpacity={0.88} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="var(--border-subtle)" strokeOpacity={0.75} />
                        <XAxis
                          dataKey={dateFilter || chartMonths === 12 ? "axisLabel" : "name"}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={8}
                          tick={{ fill: 'var(--text-secondary)', fontSize: dateFilter || chartMonths === 12 ? 11 : 12, fontWeight: 500 }}
                          dy={8}
                        />
                        <YAxis
                          width={72}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                          tickFormatter={formatAxisRs}
                        />
                        <RechartsTooltip
                          content={<ChartTooltip type="revenue" />}
                          cursor={{ fill: 'rgba(212, 175, 55, 0.08)', radius: 6 }}
                        />
                        <Bar
                          dataKey="revenue"
                          fill="url(#royalGoldBarFill)"
                          radius={[8, 8, 2, 2]}
                          activeBar={{
                            fill: 'var(--brand-gold-bright, #3b82f6)',
                            stroke: '#f5e6a3',
                            strokeWidth: 1,
                          }}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="chart-card">
              <CardHeader
                title="Member Growth"
                subtitle={
                  dateFilter
                    ? `New registrations — ${dateFilter.formatted || "Selected range"}`
                    : `New registrations — last ${chartMonths} months`
                }
                action={!dateFilter ? renderPeriodToggle() : null}
              />
              <CardContent>
                <div className="chart-panel-body">
                  {isPageLoading ? (
                    renderChartSkeleton("area")
                  ) : (!data?.memberGrowth || data.memberGrowth.length === 0 || data.memberGrowth.every(d => d.members === 0)) ? (
                    renderEmptyState(
                      <Users size={24} />,
                      "New member signups across the selected period will appear here.",
                      "green"
                    )
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={data.memberGrowth}
                        margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
                      >
                        <defs>
                          <linearGradient id="memberGrowthFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#4bce97" stopOpacity={0.38} />
                            <stop offset="55%" stopColor="#22a06b" stopOpacity={0.14} />
                            <stop offset="100%" stopColor="var(--accent-blue, #2563eb)" stopOpacity={0.01} />
                          </linearGradient>
                          <linearGradient id="memberGrowthStroke" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#22a06b" />
                            <stop offset="60%" stopColor="#4bce97" />
                            <stop offset="100%" stopColor="var(--accent-blue, #2563eb)" />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="var(--border-subtle)" strokeOpacity={0.75} />
                        <XAxis
                          dataKey={dateFilter || chartMonths === 12 ? "axisLabel" : "name"}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={8}
                          tick={{ fill: 'var(--text-secondary)', fontSize: dateFilter || chartMonths === 12 ? 11 : 12, fontWeight: 500 }}
                          dy={8}
                        />
                        <YAxis
                          width={40}
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                        />
                        <RechartsTooltip
                          content={<ChartTooltip type="members" />}
                          cursor={{ stroke: 'var(--accent-ring, rgba(37, 99, 235, 0.35))', strokeWidth: 1, strokeDasharray: '4 4' }}
                        />
                        <Area
                          type="monotone"
                          dataKey="members"
                          stroke="url(#memberGrowthStroke)"
                          strokeWidth={2.75}
                          fill="url(#memberGrowthFill)"
                          dot={{ r: 3.5, fill: '#4bce97', stroke: 'var(--bg-surface)', strokeWidth: 1.5 }}
                          activeDot={{ r: 6.5, fill: 'var(--brand-gold-bright, #3b82f6)', stroke: 'var(--bg-surface, #ffffff)', strokeWidth: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* BOTTOM GRID */}
          <div className="dashboard-grid">
            <Card className="dashboard-card">
              <CardHeader title="Needs Attention" />
              <CardContent>
                <div className="dashboard-card-body">
                  {isPageLoading ? (
                    <div className="attention-skeleton-list" aria-hidden="true">
                      {[1, 2, 3].map((row) => (
                        <div key={row} className="attention-skeleton-row">
                          <div className="attention-skeleton-left">
                            <Skeleton className="attention-skeleton-icon" />
                            <div className="attention-skeleton-copy">
                              <Skeleton className="skeleton-line-md" />
                              <Skeleton className="skeleton-line-sm" />
                            </div>
                          </div>
                          <Skeleton className="attention-skeleton-count" />
                        </div>
                      ))}
                    </div>
                  ) : (data?.kpis?.expiringMemberships || 0) === 0 &&
                    (data?.kpis?.pendingPayments || 0) === 0 &&
                    (data?.kpis?.newMembers || 0) === 0 ? (
                    renderEmptyState(
                      <AlertCircle size={22} />,
                      "No expiring memberships, pending payments, or leads need attention right now.",
                      "blue"
                    )
                  ) : (
                    <div className="needs-attention-list">
                      <button type="button" className="attention-item" onClick={() => navigate("/members")}>
                        <div className="attention-item-left">
                          <div className="attention-icon-wrap"><Clock size={16} /></div>
                          <div className="attention-item-copy">
                            <h4>Memberships expiring</h4>
                            <p>Members who may need renewal</p>
                          </div>
                        </div>
                        <strong className="attention-item-count">{data?.kpis?.expiringMemberships || 0}</strong>
                      </button>
                      <button type="button" className="attention-item" onClick={() => navigate("/payments")}>
                        <div className="attention-item-left">
                          <div className="attention-icon-wrap"><CreditCard size={16} /></div>
                          <div className="attention-item-copy">
                            <h4>Pending payments</h4>
                            <p>Outstanding member dues</p>
                          </div>
                        </div>
                        <strong className="attention-item-count">{data?.kpis?.pendingPayments || 0}</strong>
                      </button>
                      <button type="button" className="attention-item" onClick={() => navigate("/members")}>
                        <div className="attention-item-left">
                          <div className="attention-icon-wrap"><UserPlus size={16} /></div>
                          <div className="attention-item-copy">
                            <h4>New leads</h4>
                            <p>Prospective members to follow up</p>
                          </div>
                        </div>
                        <strong className="attention-item-count">{data?.kpis?.newMembers || 0}</strong>
                      </button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="dashboard-card">
              <CardHeader title="Recent Activity" />
              <CardContent>
                <div className="dashboard-card-body">
                  {isPageLoading ? (
                    <div className="activity-loading" aria-hidden="true">
                      {[1, 2, 3, 4].map((row) => (
                        <div key={row} className="activity-skeleton-row">
                          <Skeleton variant="circular" className="activity-skeleton-icon" />
                          <div className="activity-skeleton-copy">
                            <Skeleton className="skeleton-line-lg" />
                            <Skeleton className="skeleton-line-xs" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : data?.recentActivity?.length > 0 ? (
                    <div className="activity-list">
                      {data.recentActivity.map(item => (
                        <div key={item.id} className="activity-item">
                          <div className="activity-icon">
                            {getActivityIcon(item.type)}
                          </div>
                          <div className="activity-details">
                            <p>{item.text}</p>
                            <span>{item.time}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    renderEmptyState(
                      <Activity size={22} />,
                      "Recent registrations, payments, and check-ins will appear here.",
                      "blue"
                    )
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;