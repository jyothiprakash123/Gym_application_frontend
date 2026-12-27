import { useEffect, useState, useContext, useCallback, Fragment } from "react";
import toast from "react-hot-toast";
import XLSX from "xlsx-js-style";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Plus,
  Download,
  Pencil,
  Trash2,
  TrendingUp,
  IndianRupee,
  Users,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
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
  const [detailTab, setDetailTab] = useState("monthly"); // 'monthly' | 'campaigns'
  const [expandedCat, setExpandedCat] = useState(null);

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
        "Total Leads": m.total,
        Joined: m.converted,
        Pending: m.pending,
        Lost: m.lost,
        "Conversion Rate (%)": m.conversionRate,
        "Internal & Direct": m.internalLeads,
        "Paid Marketing": m.paidLeads,
        "Organic & External": m.organicLeads,
        "Ad Spend (INR)": m.expenditure,
        "Revenue (INR)": m.revenue,
        "Paid ROI (%)": m.roi !== null ? m.roi : "N/A",
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(monthRows), "Monthly Summary");

      const sourceRows = (analytics.sourceCategoryBreakdown || []).map((s) => ({
        "Source Group": s.label,
        Leads: s.total,
        Joined: s.converted,
        Pending: s.pending,
        Lost: s.lost,
        "Conversion Rate (%)": s.conversionRate,
        "Share (%)": s.sharePercent,
        "Revenue (INR)": s.revenue,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sourceRows), "Source Breakdown");

      const campRows = (analytics.campaignPerformance || []).map((c) => ({
        Campaign: c.name,
        Channel: c.channel,
        Month: c.campaign_month,
        Branch: c.branch_name,
        "Spend (INR)": c.expenditure,
        Leads: c.total,
        Joined: c.converted,
        Pending: c.pending,
        Lost: c.lost,
        "Conversion Rate (%)": c.conversionRate,
        "Cost Per Lead (INR)": c.costPerLead ?? "N/A",
        "Revenue (INR)": c.revenue,
        "ROI (%)": c.roi !== null ? c.roi : "N/A",
      }));
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.json_to_sheet(campRows.length ? campRows : [{ Info: "No campaigns recorded" }]),
        "Campaign ROI"
      );

      XLSX.writeFile(wb, `FlexAura_Lead_Report_${selectedMonth}.xlsx`);
      toast.success("Report exported to Excel");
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
      {/* Compact Filter & Action Bar */}
      <div className="table-card analytics-bar-card">
        <div className="analytics-toolbar">
          <div className="analytics-filters">
            <div className="analytics-filter-inline">
              <input
                id="analytics-month"
                type="month"
                className="lead-month-input"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value || currMonthKey)}
                aria-label="Report month"
              />
              <button
                type="button"
                className={`tool-btn ${selectedMonth === prevMonthKey ? "active-month-btn" : ""}`}
                onClick={() => setSelectedMonth(prevMonthKey)}
              >
                Last Month
              </button>
              <button
                type="button"
                className={`tool-btn ${selectedMonth === currMonthKey ? "active-month-btn" : ""}`}
                onClick={() => setSelectedMonth(currMonthKey)}
              >
                This Month
              </button>
            </div>

            <select
              id="analytics-source-cat"
              className="lead-status-select"
              value={sourceCategory}
              onChange={(e) => setSourceCategory(e.target.value)}
              aria-label="Filter by source"
            >
              <option value="">All Lead Sources</option>
              {SOURCE_CATEGORY_OPTIONS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            {canCreate && (
              <button type="button" className="btn-primary" onClick={openCreateCampaign}>
                <Plus size={15} /> Add Ad Spend
              </button>
            )}
            <button type="button" className="tool-btn" onClick={handleExportReport} disabled={!analytics}>
              <Download size={15} /> Export Excel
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
          Loading lead report...
        </div>
      ) : (
        <>
          {/* 4 Simple KPI Cards */}
          <div className="analytics-kpi-grid">
            <div className="stat-card analytics-kpi-card">
              <div className="stat-label">
                <Users size={14} /> Leads ({focus?.label})
              </div>
              <div className="stat-val c-default">{focus?.total ?? 0}</div>
              <div className="kpi-sub">
                {focus?.internalLeads ?? 0} Direct · {focus?.paidLeads ?? 0} Paid · {focus?.organicLeads ?? 0} Organic
              </div>
            </div>

            <div className="stat-card analytics-kpi-card">
              <div className="stat-label">
                <CheckCircle2 size={14} /> Joined Members
              </div>
              <div className="stat-val" style={{ color: "#15803d" }}>{focus?.converted ?? 0}</div>
              <div className="kpi-sub">
                <strong>{focus?.conversionRate ?? 0}%</strong> of leads joined
              </div>
            </div>

            <div className="stat-card analytics-kpi-card">
              <div className="stat-label">
                <Clock size={14} /> Pending &amp; Lost
              </div>
              <div className="stat-val" style={{ color: "#b45309" }}>{focus?.pending ?? 0}</div>
              <div className="kpi-sub">
                In follow-up · <strong>{focus?.lost ?? 0}</strong> lost
              </div>
            </div>

            <div className="stat-card analytics-kpi-card">
              <div className="stat-label">
                <IndianRupee size={14} /> Ad Spend &amp; Return
              </div>
              <div className="stat-val c-default">{formatCurrencyINR(focus?.expenditure ?? 0)}</div>
              <div className="kpi-sub">
                Earned {formatCurrencyINR(focus?.revenue ?? 0)} ·{" "}
                <TrendingUp size={12} style={{ verticalAlign: "middle" }} />{" "}
                ROI: <strong>{focus?.roi !== null && focus?.roi !== undefined ? `${focus.roi}%` : "—"}</strong>
              </div>
            </div>
          </div>

          {/* 2-Column Core View: Monthly Trend Chart + Unified Source Breakdown */}
          <div className="analytics-charts-grid">
            <div className="table-card analytics-chart-card">
              <div className="analytics-card-header">
                <div>
                  <h3>Monthly Trend</h3>
                  <span>Leads vs members joined</span>
                </div>
                <div className="analytics-window-pills">
                  <button
                    type="button"
                    className={`tool-btn ${monthsWindow === 6 ? "active-month-btn" : ""}`}
                    onClick={() => setMonthsWindow(6)}
                  >
                    6M
                  </button>
                  <button
                    type="button"
                    className={`tool-btn ${monthsWindow === 12 ? "active-month-btn" : ""}`}
                    onClick={() => setMonthsWindow(12)}
                  >
                    12M
                  </button>
                </div>
              </div>
              <div style={{ width: "100%", height: 270 }}>
                <ResponsiveContainer>
                  <ComposedChart data={monthWise} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="right" orientation="right" unit="%" tick={{ fontSize: 12 }} domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar yAxisId="left" dataKey="converted" name="Joined" stackId="a" fill="#16a34a" />
                    <Bar yAxisId="left" dataKey="pending" name="Pending" stackId="a" fill="#f59e0b" />
                    <Bar yAxisId="left" dataKey="lost" name="Lost" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="conversionRate" name="Join Rate (%)" stroke="var(--accent-blue, #2563eb)" strokeWidth={2.5} dot={{ r: 3 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Unified Source Breakdown (merges Source Category + Channel Breakdown) */}
            <div className="table-card analytics-chart-card">
              <div className="analytics-card-header">
                <div>
                  <h3>Where Leads Came From ({focus?.label})</h3>
                  <span>Click a group to see individual channels</span>
                </div>
              </div>
              <div className="table-wrapper">
                <table className="table-leads">
                  <thead>
                    <tr>
                      <th>Source</th>
                      <th>Leads</th>
                      <th>Joined</th>
                      <th>Pending</th>
                      <th>Lost</th>
                      <th>Join %</th>
                      <th>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryBreakdown.map((cat) => {
                      const channels = sourceBreakdown.filter((s) => s.category === cat.category);
                      const isExpanded = expandedCat === cat.category;
                      return (
                        <Fragment key={cat.category}>
                          <tr
                            onClick={() => channels.length > 0 && setExpandedCat(isExpanded ? null : cat.category)}
                            style={{ cursor: channels.length > 0 ? "pointer" : "default" }}
                          >
                            <td>
                              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                {channels.length > 0 ? (
                                  isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
                                ) : (
                                  <span style={{ width: 14, display: "inline-block" }} />
                                )}
                                <div>
                                  <strong>{cat.shortLabel}</strong>
                                  <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                                    {cat.sharePercent}% of leads
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td><strong>{cat.total}</strong></td>
                            <td style={{ color: "#15803d", fontWeight: 600 }}>{cat.converted}</td>
                            <td>{cat.pending}</td>
                            <td>{cat.lost}</td>
                            <td><strong>{cat.conversionRate}%</strong></td>
                            <td>{formatCurrencyINR(cat.revenue)}</td>
                          </tr>
                          {isExpanded &&
                            channels.map((ch) => (
                              <tr key={`${cat.category}-${ch.source}`} className="source-sub-row">
                                <td style={{ paddingLeft: "30px", color: "var(--text-secondary)" }}>
                                  ↳ {ch.source}
                                </td>
                                <td>{ch.total}</td>
                                <td style={{ color: "#15803d" }}>{ch.converted}</td>
                                <td>{ch.pending}</td>
                                <td>{ch.lost}</td>
                                <td>{ch.conversionRate}%</td>
                                <td>{formatCurrencyINR(ch.revenue)}</td>
                              </tr>
                            ))}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Bottom Unified Detail Card: Switch between Monthly History & Paid Campaigns */}
          <div className="table-card">
            <div className="analytics-card-header" style={{ padding: "16px 20px 10px", flexWrap: "wrap" }}>
              <div className="lead-tabs-bar" style={{ marginBottom: 0 }}>
                <button
                  type="button"
                  className={`lead-tab-btn ${detailTab === "monthly" ? "active" : ""}`}
                  onClick={() => setDetailTab("monthly")}
                >
                  Month-by-Month Records
                </button>
                <button
                  type="button"
                  className={`lead-tab-btn ${detailTab === "campaigns" ? "active" : ""}`}
                  onClick={() => setDetailTab("campaigns")}
                >
                  Paid Campaigns &amp; ROI ({campaigns.length})
                </button>
              </div>
              {detailTab === "campaigns" && canCreate && (
                <button type="button" className="tool-btn" onClick={openCreateCampaign}>
                  <Plus size={14} /> Add Campaign
                </button>
              )}
              {detailTab === "monthly" && (
                <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                  Click any row to inspect that month above
                </span>
              )}
            </div>

            {detailTab === "monthly" ? (
              <div className="table-wrapper">
                <table className="table-leads">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Total Leads</th>
                      <th>Joined</th>
                      <th>Pending</th>
                      <th>Lost</th>
                      <th>Join Rate</th>
                      <th>Direct / Paid / Organic</th>
                      <th>Ad Spend</th>
                      <th>Revenue</th>
                      <th>ROI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...monthWise].reverse().map((m) => (
                      <tr
                        key={m.month}
                        onClick={() => setSelectedMonth(m.month)}
                        style={{
                          cursor: "pointer",
                          background: m.month === selectedMonth ? "rgba(154, 111, 10, 0.07)" : undefined,
                        }}
                      >
                        <td><strong>{m.label}</strong></td>
                        <td>{m.total}</td>
                        <td style={{ color: "#15803d", fontWeight: 600 }}>{m.converted}</td>
                        <td style={{ color: "#b45309" }}>{m.pending}</td>
                        <td style={{ color: "#b91c1c" }}>{m.lost}</td>
                        <td><strong>{m.conversionRate}%</strong></td>
                        <td style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                          {m.internalLeads} / {m.paidLeads} / {m.organicLeads}
                        </td>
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
            ) : (
              <div className="table-wrapper">
                <table className="table-leads">
                  <thead>
                    <tr>
                      <th>Campaign</th>
                      <th>Month</th>
                      <th>Ad Spend</th>
                      <th>Leads</th>
                      <th>Joined</th>
                      <th>Join Rate</th>
                      <th>Cost / Lead</th>
                      <th>Revenue</th>
                      <th>ROI</th>
                      {(canEdit || canDelete) && <th style={{ width: 90 }}>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.length === 0 ? (
                      <tr>
                        <td colSpan={10} style={{ textAlign: "center", padding: "28px", color: "var(--text-secondary)" }}>
                          No paid campaigns recorded yet. Click &quot;Add Ad Spend&quot; to track your marketing ROI.
                        </td>
                      </tr>
                    ) : (
                      campaigns.map((c) => (
                        <tr key={c.id}>
                          <td>
                            <strong>{c.name}</strong>
                            <div style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>{c.channel}</div>
                          </td>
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
            )}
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
                <p>Record ad spend to calculate cost per lead &amp; ROI</p>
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
                      placeholder="e.g. Dec Instagram Reels Promo"
                      required
                    />
                  </div>
                  <div className="form-group full-width">
                    <label>Ad Channel</label>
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
                    <label>Month <span>*</span></label>
                    <input
                      type="month"
                      value={campaignForm.campaign_month}
                      onChange={(e) => setCampaignForm((p) => ({ ...p, campaign_month: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group full-width">
                    <label>Ad Spend (INR) <span>*</span></label>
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
                      placeholder="Target audience, offer details..."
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
                {savingCampaign ? "Saving..." : editingCampaign ? "Save Changes" : "Save Campaign"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmationPopup
        isOpen={deleteModal.isOpen}
        title="Delete Paid Campaign"
        message="Are you sure you want to delete this campaign? Linked leads will remain in your CRM."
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
