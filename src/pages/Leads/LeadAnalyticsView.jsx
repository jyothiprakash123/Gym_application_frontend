import { useEffect, useState, useContext, useCallback } from "react";
import toast from "react-hot-toast";
import XLSX from "xlsx-js-style";
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Plus, Download, Pencil, Trash2, TrendingUp, IndianRupee, Users, Target } from "lucide-react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import {
  SOURCE_CATEGORY_OPTIONS,
  CAMPAIGN_CHANNELS,
  getPreviousMonthKey,
  getCurrentMonthKey,
  formatCurrencyINR,
} from "../../utils/leadSources";

const LeadAnalyticsView = ({ canCreate, canEdit, canDelete }) => {
  const { selectedGym, selectedBranch } = useContext(AppContext);

  const [selectedMonth, setSelectedMonth] = useState(() => getCurrentMonthKey());
  const [monthsWindow, setMonthsWindow] = useState(6);
  const [sourceCategory, setSourceCategory] = useState("");

  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Campaign Modal state
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [branches, setBranches] = useState([]);
  const [campaignForm, setCampaignForm] = useState({
    name: "",
    channel: "Instagram Ads",
    campaign_month: getPreviousMonthKey(),
    expenditure: "",
    branch_id: selectedBranch || "",
    notes: "",
  });

  const [deleteModal, setDeleteModal] = useState({ isOpen: false, campaignId: null });
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = {
        month: selectedMonth,
        months: monthsWindow,
      };
      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch) params.branchId = selectedBranch;
      if (sourceCategory) params.sourceCategory = sourceCategory;

      const res = await api.get("/leads/analytics", { params });
      setAnalytics(res.data.data);
    } catch (err) {
      console.error("Failed to fetch lead analytics:", err);
      setError(err.response?.data?.message || "Failed to load lead analytics");
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, monthsWindow, selectedGym, selectedBranch, sourceCategory]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  useEffect(() => {
    const loadBranches = async () => {
      try {
        const params = { limit: 100 };
        if (selectedGym) params.gymId = selectedGym;
        const res = await api.get("/branches", { params });
        setBranches(res.data.data?.branches || []);
      } catch {
        setBranches([]);
      }
    };
    loadBranches();
  }, [selectedGym]);

  const openCreateCampaign = () => {
    setEditingCampaign(null);
    setCampaignForm({
      name: "",
      channel: "Instagram Ads",
      campaign_month: selectedMonth || getPreviousMonthKey(),
      expenditure: "",
      branch_id: selectedBranch || "",
      notes: "",
    });
    setCampaignModalOpen(true);
  };

  const openEditCampaign = (camp) => {
    setEditingCampaign(camp);
    setCampaignForm({
      name: camp.name || "",
      channel: camp.channel || "Instagram Ads",
      campaign_month: camp.campaign_month || selectedMonth,
      expenditure: camp.expenditure ?? "",
      branch_id: camp.branch_id || "",
      notes: camp.notes || "",
    });
    setCampaignModalOpen(true);
  };

  const handleSaveCampaign = async (e) => {
    e.preventDefault();
    if (!campaignForm.name.trim()) {
      toast.error("Campaign name is required");
      return;
    }
    try {
      setSavingCampaign(true);
      const payload = {
        ...campaignForm,
        expenditure: Number(campaignForm.expenditure || 0),
        branch_id: campaignForm.branch_id || null,
      };
      if (editingCampaign) {
        await api.put(`/leads/campaigns/${editingCampaign.id}`, payload);
        toast.success("Campaign updated");
      } else {
        await api.post("/leads/campaigns", payload);
        toast.success("Paid campaign added");
      }
      setCampaignModalOpen(false);
      fetchAnalytics();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save campaign");
    } finally {
      setSavingCampaign(false);
    }
  };

  const confirmDeleteCampaign = async () => {
    try {
      setIsDeleting(true);
      await api.delete(`/leads/campaigns/${deleteModal.campaignId}`);
      toast.success("Campaign deleted");
      setDeleteModal({ isOpen: false, campaignId: null });
      fetchAnalytics();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete campaign");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportReport = () => {
    if (!analytics) return;
    try {
      const wb = XLSX.utils.book_new();

      const monthRows = (analytics.monthWise || []).map((m) => ({
        Month: m.label,
        "Month Key": m.month,
        "Total Leads": m.total,
        Converted: m.converted,
        Pending: m.pending,
        Lost: m.lost,
        "Conversion Rate (%)": m.conversionRate,
        "Internal & Direct": m.internalLeads,
        "Paid Marketing": m.paidLeads,
        "Organic & External": m.organicLeads,
        "Marketing Spend (INR)": m.expenditure,
        "Attributed Revenue (INR)": m.revenue,
        "Paid ROI (%)": m.roi !== null ? m.roi : "N/A",
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(monthRows), "Month-Wise Records");

      const sourceRows = (analytics.sourceCategoryBreakdown || []).map((s) => ({
        "Source Category": s.label,
        "Total Leads": s.total,
        Converted: s.converted,
        Pending: s.pending,
        Lost: s.lost,
        "Conversion Rate (%)": s.conversionRate,
        "Share (%)": s.sharePercent,
        "Attributed Revenue (INR)": s.revenue,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sourceRows), "Source Categories");

      const campRows = (analytics.campaignPerformance || []).map((c) => ({
        Campaign: c.name,
        Channel: c.channel,
        Month: c.campaign_month,
        Branch: c.branch_name,
        "Expenditure (INR)": c.expenditure,
        Leads: c.total,
        Converted: c.converted,
        Pending: c.pending,
        Lost: c.lost,
        "Conversion Rate (%)": c.conversionRate,
        "Cost Per Lead (INR)": c.costPerLead ?? "N/A",
        "Cost Per Conversion (INR)": c.costPerConversion ?? "N/A",
        "Attributed Revenue (INR)": c.revenue,
        "ROI (%)": c.roi !== null ? c.roi : "N/A",
      }));
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(campRows.length ? campRows : [{ Info: "No campaigns recorded" }]),
        "Campaign ROI"
      );

      XLSX.writeFile(wb, `FlexAura_Lead_Analytics_${selectedMonth}.xlsx`);
      toast.success("Analytics report exported");
    } catch (err) {
      console.error(err);
      toast.error("Failed to export report");
    }
  };

  const prevMonthKey = getPreviousMonthKey();
  const currMonthKey = getCurrentMonthKey();
  const focus = analytics?.selectedMonth;
  const monthWise = analytics?.monthWise || [];
  const categoryBreakdown = analytics?.sourceCategoryBreakdown || [];
  const sourceBreakdown = analytics?.sourceBreakdown || [];
  const campaigns = analytics?.campaignPerformance || [];

  return (
    <div className="lead-analytics-wrap">
      {/* Analytics Filter Toolbar */}
      <div className="table-card" style={{ padding: "16px 20px", marginBottom: "18px" }}>
        <div className="analytics-toolbar">
          <div className="analytics-filters">
            <div className="analytics-filter-item">
              <label htmlFor="analytics-month">Report Month</label>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                <input
                  id="analytics-month"
                  type="month"
                  className="lead-status-select"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value || currMonthKey)}
                />
                <button
                  type="button"
                  className={`tool-btn ${selectedMonth === prevMonthKey ? "active-month-btn" : ""}`}
                  onClick={() => setSelectedMonth(prevMonthKey)}
                >
                  Previous Month
                </button>
                <button
                  type="button"
                  className={`tool-btn ${selectedMonth === currMonthKey ? "active-month-btn" : ""}`}
                  onClick={() => setSelectedMonth(currMonthKey)}
                >
                  Current Month
                </button>
              </div>
            </div>

            <div className="analytics-filter-item">
              <label htmlFor="analytics-window">Trend Window</label>
              <select
                id="analytics-window"
                className="lead-status-select"
                value={monthsWindow}
                onChange={(e) => setMonthsWindow(Number(e.target.value))}
              >
                <option value={6}>Last 6 Months</option>
                <option value={12}>Last 12 Months</option>
              </select>
            </div>

            <div className="analytics-filter-item">
              <label htmlFor="analytics-source-cat">Source Category</label>
              <select
                id="analytics-source-cat"
                className="lead-status-select"
                value={sourceCategory}
                onChange={(e) => setSourceCategory(e.target.value)}
              >
                <option value="">All Source Categories</option>
                {SOURCE_CATEGORY_OPTIONS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            {canCreate && (
              <button type="button" className="btn-primary" onClick={openCreateCampaign}>
                <Plus size={15} /> Add Paid Campaign
              </button>
            )}
            <button type="button" className="tool-btn" onClick={handleExportReport} disabled={!analytics}>
              <Download size={15} /> Export Report
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="table-card" style={{ padding: "16px", color: "var(--accent-red, #dc2626)", marginBottom: "18px" }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="table-card" style={{ padding: "40px", textAlign: "center" }}>
          Loading lead analytics & ROI reports...
        </div>
      ) : (
        <>
          {/* KPI Summary for Focus Month */}
          <div className="analytics-kpi-grid">
            <div className="stat-card analytics-kpi-card">
              <div className="stat-label">
                <Users size={14} /> Total Leads ({focus?.label})
              </div>
              <div className="stat-val c-default">{focus?.total ?? 0}</div>
              <div className="kpi-sub">
                Internal: {focus?.internalLeads ?? 0} · Paid: {focus?.paidLeads ?? 0} · Organic: {focus?.organicLeads ?? 0}
              </div>
            </div>

            <div className="stat-card analytics-kpi-card">
              <div className="stat-label">
                <Target size={14} /> Converted Leads
              </div>
              <div className="stat-val" style={{ color: "#15803d" }}>{focus?.converted ?? 0}</div>
              <div className="kpi-sub">
                Conversion Rate: <strong>{focus?.conversionRate ?? 0}%</strong>
              </div>
            </div>

            <div className="stat-card analytics-kpi-card">
              <div className="stat-label">Pending / Active Leads</div>
              <div className="stat-val" style={{ color: "#b45309" }}>{focus?.pending ?? 0}</div>
              <div className="kpi-sub">Lost Leads: <strong>{focus?.lost ?? 0}</strong></div>
            </div>

            <div className="stat-card analytics-kpi-card">
              <div className="stat-label">
                <IndianRupee size={14} /> Paid Spend & ROI
              </div>
              <div className="stat-val c-default">{formatCurrencyINR(focus?.expenditure ?? 0)}</div>
              <div className="kpi-sub">
                Revenue: {formatCurrencyINR(focus?.revenue ?? 0)} ·{" "}
                <TrendingUp size={12} style={{ verticalAlign: "middle" }} />{" "}
                ROI: <strong>{focus?.roi !== null && focus?.roi !== undefined ? `${focus.roi}%` : "N/A"}</strong>
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="analytics-charts-grid">
            <div className="table-card analytics-chart-card">
              <div className="analytics-card-header">
                <h3>Month-wise Lead Generation & Conversion</h3>
                <span>{monthsWindow}-month comparison</span>
              </div>
              <div style={{ width: "100%", height: 290 }}>
                <ResponsiveContainer>
                  <ComposedChart data={monthWise} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="right" orientation="right" unit="%" tick={{ fontSize: 12 }} domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="left" dataKey="converted" name="Converted" stackId="a" fill="#16a34a" radius={[0, 0, 0, 0]} />
                    <Bar yAxisId="left" dataKey="pending" name="Pending" stackId="a" fill="#f59e0b" />
                    <Bar yAxisId="left" dataKey="lost" name="Lost" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="conversionRate" name="Conversion Rate (%)" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="table-card analytics-chart-card">
              <div className="analytics-card-header">
                <h3>Source Category Performance ({focus?.label})</h3>
                <span>Internal vs Paid vs Organic</span>
              </div>
              <div style={{ width: "100%", height: 290 }}>
                <ResponsiveContainer>
                  <BarChart data={categoryBreakdown} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                    <XAxis dataKey="shortLabel" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" name="Total Leads" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="converted" name="Converted" fill="#16a34a" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="lost" name="Lost" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Month-wise Lead Records Table */}
          <div className="table-card" style={{ marginBottom: "18px" }}>
            <div className="analytics-card-header" style={{ padding: "16px 20px 8px" }}>
              <h3>Month-wise Lead Records & Conversion Summary</h3>
              <span>Click any month to inspect</span>
            </div>
            <div className="table-wrapper">
              <table className="table-leads">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Total Leads</th>
                    <th>Converted</th>
                    <th>Pending</th>
                    <th>Lost</th>
                    <th>Conv. Rate</th>
                    <th>Internal & Direct</th>
                    <th>Paid Marketing</th>
                    <th>Organic & External</th>
                    <th>Paid Spend</th>
                    <th>Revenue</th>
                    <th>Paid ROI</th>
                  </tr>
                </thead>
                <tbody>
                  {[...monthWise].reverse().map((m) => (
                    <tr
                      key={m.month}
                      onClick={() => setSelectedMonth(m.month)}
                      style={{
                        cursor: "pointer",
                        background: m.month === selectedMonth ? "rgba(37, 99, 235, 0.06)" : undefined,
                      }}
                    >
                      <td><strong>{m.label}</strong></td>
                      <td>{m.total}</td>
                      <td style={{ color: "#15803d", fontWeight: 600 }}>{m.converted}</td>
                      <td style={{ color: "#b45309" }}>{m.pending}</td>
                      <td style={{ color: "#b91c1c" }}>{m.lost}</td>
                      <td><strong>{m.conversionRate}%</strong></td>
                      <td>{m.internalLeads}</td>
                      <td>{m.paidLeads}</td>
                      <td>{m.organicLeads}</td>
                      <td>{formatCurrencyINR(m.expenditure)}</td>
                      <td>{formatCurrencyINR(m.revenue)}</td>
                      <td>
                        {m.roi !== null ? (
                          <span className={`badge ${m.roi >= 0 ? "badge-lead-converted" : "badge-lead-lost"}`}>
                            {m.roi}%
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Source-wise Conversion Breakdown */}
          <div className="analytics-charts-grid" style={{ marginBottom: "18px" }}>
            <div className="table-card">
              <div className="analytics-card-header" style={{ padding: "16px 20px 8px" }}>
                <h3>Source Category Breakdown ({focus?.label})</h3>
              </div>
              <div className="table-wrapper">
                <table className="table-leads">
                  <thead>
                    <tr>
                      <th>Source Category</th>
                      <th>Total</th>
                      <th>Converted</th>
                      <th>Pending</th>
                      <th>Lost</th>
                      <th>Conv. Rate</th>
                      <th>Share</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryBreakdown.map((cat) => (
                      <tr key={cat.category}>
                        <td><strong>{cat.label}</strong></td>
                        <td>{cat.total}</td>
                        <td style={{ color: "#15803d", fontWeight: 600 }}>{cat.converted}</td>
                        <td>{cat.pending}</td>
                        <td>{cat.lost}</td>
                        <td><strong>{cat.conversionRate}%</strong></td>
                        <td>{cat.sharePercent}%</td>
                        <td>{formatCurrencyINR(cat.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="table-card">
              <div className="analytics-card-header" style={{ padding: "16px 20px 8px" }}>
                <h3>Channel / Source Breakdown ({focus?.label})</h3>
              </div>
              <div className="table-wrapper">
                <table className="table-leads">
                  <thead>
                    <tr>
                      <th>Source</th>
                      <th>Category</th>
                      <th>Total</th>
                      <th>Converted</th>
                      <th>Pending</th>
                      <th>Lost</th>
                      <th>Conv. Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sourceBreakdown.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: "center", padding: "24px", color: "var(--text-secondary)" }}>
                          No leads recorded for {focus?.label}.
                        </td>
                      </tr>
                    ) : (
                      sourceBreakdown.map((src) => (
                        <tr key={`${src.category}-${src.source}`}>
                          <td><strong>{src.source}</strong></td>
                          <td>{src.categoryLabel}</td>
                          <td>{src.total}</td>
                          <td style={{ color: "#15803d", fontWeight: 600 }}>{src.converted}</td>
                          <td>{src.pending}</td>
                          <td>{src.lost}</td>
                          <td><strong>{src.conversionRate}%</strong></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Paid Marketing Campaigns & ROI */}
          <div className="table-card">
            <div className="analytics-card-header" style={{ padding: "16px 20px 8px" }}>
              <div>
                <h3>Paid Marketing Campaigns & ROI</h3>
                <span>Track expenditure, leads, conversions, CPL, and return on ad spend</span>
              </div>
              {canCreate && (
                <button type="button" className="tool-btn" onClick={openCreateCampaign}>
                  <Plus size={14} /> New Campaign
                </button>
              )}
            </div>
            <div className="table-wrapper">
              <table className="table-leads">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th>Channel</th>
                    <th>Month</th>
                    <th>Expenditure</th>
                    <th>Leads</th>
                    <th>Converted</th>
                    <th>Conv. Rate</th>
                    <th>Cost / Lead</th>
                    <th>Revenue</th>
                    <th>ROI</th>
                    {(canEdit || canDelete) && <th style={{ width: 90 }}>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {campaigns.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ textAlign: "center", padding: "24px", color: "var(--text-secondary)" }}>
                        No paid marketing campaigns added yet. Click "Add Paid Campaign" to track ad spend and ROI.
                      </td>
                    </tr>
                  ) : (
                    campaigns.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.name}</strong></td>
                        <td>{c.channel}</td>
                        <td>{c.month_label || c.campaign_month}</td>
                        <td>{formatCurrencyINR(c.expenditure)}</td>
                        <td>{c.total}</td>
                        <td style={{ color: "#15803d", fontWeight: 600 }}>{c.converted}</td>
                        <td>{c.conversionRate}%</td>
                        <td>{c.costPerLead !== null ? formatCurrencyINR(c.costPerLead) : "—"}</td>
                        <td>{formatCurrencyINR(c.revenue)}</td>
                        <td>
                          {c.roi !== null ? (
                            <span className={`badge ${c.roi >= 0 ? "badge-lead-converted" : "badge-lead-lost"}`}>
                              {c.roi}%
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        {(canEdit || canDelete) && (
                          <td>
                            <div style={{ display: "flex", gap: "6px" }}>
                              {canEdit && (
                                <button
                                  type="button"
                                  className="tool-btn"
                                  style={{ padding: "4px 8px" }}
                                  onClick={() => openEditCampaign(c)}
                                  title="Edit campaign"
                                >
                                  <Pencil size={13} />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  className="tool-btn"
                                  style={{ padding: "4px 8px", color: "#dc2626" }}
                                  onClick={() => setDeleteModal({ isOpen: true, campaignId: c.id })}
                                  title="Delete campaign"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Campaign Add/Edit Side Panel */}
      {campaignModalOpen && (
        <div className="side-panel-overlay" onClick={() => setCampaignModalOpen(false)}>
          <div className="side-panel-container open" onClick={(e) => e.stopPropagation()}>
            <div className="side-panel-header">
              <div>
                <h2>{editingCampaign ? "Edit Paid Campaign" : "Add Paid Campaign"}</h2>
                <p>Track marketing expenditure and attribute paid leads</p>
              </div>
              <button type="button" className="close-panel-btn" onClick={() => setCampaignModalOpen(false)}>✕</button>
            </div>
            <div className="side-panel-content">
              <form id="campaign-form" onSubmit={handleSaveCampaign}>
                <div className="form-grid">
                  <div className="form-group full-width">
                    <label>Campaign Name <span>*</span></label>
                    <input
                      type="text"
                      value={campaignForm.name}
                      onChange={(e) => setCampaignForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. Nov Instagram Reels Promo"
                      required
                    />
                  </div>
                  <div className="form-group full-width">
                    <label>Channel</label>
                    <select
                      className="form-select"
                      value={campaignForm.channel}
                      onChange={(e) => setCampaignForm((p) => ({ ...p, channel: e.target.value }))}
                    >
                      {CAMPAIGN_CHANNELS.map((ch) => (
                        <option key={ch} value={ch}>{ch}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group full-width">
                    <label>Campaign Month <span>*</span></label>
                    <input
                      type="month"
                      value={campaignForm.campaign_month}
                      onChange={(e) => setCampaignForm((p) => ({ ...p, campaign_month: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group full-width">
                    <label>Marketing Expenditure (INR) <span>*</span></label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={campaignForm.expenditure}
                      onChange={(e) => setCampaignForm((p) => ({ ...p, expenditure: e.target.value }))}
                      placeholder="e.g. 15000"
                      required
                    />
                  </div>
                  {branches.length > 0 && (
                    <div className="form-group full-width">
                      <label>Branch (Optional)</label>
                      <select
                        className="form-select"
                        value={campaignForm.branch_id}
                        onChange={(e) => setCampaignForm((p) => ({ ...p, branch_id: e.target.value }))}
                      >
                        <option value="">All Branches</option>
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="form-group full-width">
                    <label>Notes</label>
                    <textarea
                      rows="3"
                      value={campaignForm.notes}
                      onChange={(e) => setCampaignForm((p) => ({ ...p, notes: e.target.value }))}
                      placeholder="Target audience, ad creative notes..."
                    />
                  </div>
                </div>
              </form>
            </div>
            <div className="side-panel-footer">
              <button type="button" className="cancel-button" onClick={() => setCampaignModalOpen(false)} disabled={savingCampaign}>
                Cancel
              </button>
              <button type="submit" form="campaign-form" className="submit-button" disabled={savingCampaign}>
                {savingCampaign ? "Saving..." : editingCampaign ? "Save Changes" : "Create Campaign"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationPopup
        isOpen={deleteModal.isOpen}
        title="Delete Paid Campaign"
        message="Are you sure you want to delete this campaign? Linked leads will remain in your CRM as Paid Marketing leads."
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={confirmDeleteCampaign}
        onClose={() => setDeleteModal({ isOpen: false, campaignId: null })}
      />
    </div>
  );
};

export default LeadAnalyticsView;
