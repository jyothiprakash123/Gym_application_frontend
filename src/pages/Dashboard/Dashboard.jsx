import { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { Card, CardHeader, CardContent } from "../../components/ui/Card";
import { Skeleton } from "../../components/ui/Skeleton";
import { 
  Users, Calendar, ClipboardList, CreditCard, Trophy, Settings, 
  TrendingUp, Activity, UserPlus, Clock, AlertCircle, TrendingDown 
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  BarChart, Bar
} from 'recharts';
import "./Dashboard.css";

const Dashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const { selectedGym, selectedBranch } = useContext(AppContext);

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const params = {};
        if (selectedGym) params.gymId = selectedGym;
        if (selectedBranch) params.branchId = selectedBranch;
        
        const res = await api.get("/dashboard/overview", { params });
        setData(res.data.data);
      } catch (err) {
        console.error("Failed to load dashboard stats", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [selectedGym, selectedBranch]);

  const renderKPI = (title, value, icon, color, supportText, trendType) => (
    <div className="stat-card">
      <div className={`stat-icon-wrapper ${color}`}>
        {icon}
      </div>
      <div className="stat-content">
        <span className="stat-label">{title}</span>
        <strong className="stat-value">
          {loading ? <Skeleton style={{width: 60, height: 28, marginTop: 4}} /> : value}
        </strong>
      </div>
      {supportText && (
        <div className={`stat-trend ${trendType || 'neutral'}`}>
          {trendType === 'positive' && <TrendingUp size={14} />}
          {trendType === 'negative' && <TrendingDown size={14} />}
          <span>{supportText}</span>
        </div>
      )}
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

  return (
    <div className="page-container">
      <div className="page-header-container">
        <div className="page-title-area">
          <h1>Dashboard Overview</h1>
          <div className="subtitle-wrapper">
            <p>Welcome back, <strong>{user.fullName || "User"}</strong>. Here is what is happening at your gym today.</p>
          </div>
        </div>
      </div>

      {/* KPI GRID */}
      <div className="kpi-grid">
        {renderKPI("Active Members", data?.kpis?.activeMembers, <Users size={20} />, "blue", data?.kpis?.memberGrowthText, data?.kpis?.memberGrowthType)}
        {renderKPI("Revenue", data?.kpis?.monthlyRevenue >= 100000 ? `₹${(data?.kpis?.monthlyRevenue / 100000).toFixed(2)}L` : `₹${data?.kpis?.monthlyRevenue?.toLocaleString()}`, <CreditCard size={20} />, "purple", "This month", "neutral")}
        {renderKPI("Expiring Soon", data?.kpis?.expiringMemberships, <AlertCircle size={20} />, "orange", "Next 7 days", "neutral")}
        {renderKPI("Today's Attendance", data?.kpis?.todayCheckins, <Calendar size={20} />, "blue", "Check-ins today", "neutral")}
      </div>

      {/* CHARTS GRID */}
      <div className="dashboard-charts-grid" style={{ gridTemplateColumns: '1fr' }}>
        <Card className="chart-card">
          <CardHeader title="Revenue Overview" />
          <CardContent>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '16px', fontSize: '14px' }}>A simple monthly revenue chart with a period filter: This month, 3 months, 6 months.</p>
            <h3 style={{ marginBottom: '4px', fontSize: '16px', fontWeight: '500', color: 'var(--text-primary)' }}>Monthly revenue</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '13px' }}>Illustrative revenue trend</p>
            {loading ? (
              <Skeleton style={{width: '100%', height: 300}} />
            ) : (!data?.revenueTrend || data.revenueTrend.length === 0 || data.revenueTrend.every(d => d.revenue === 0)) ? (
              <div className="chart-empty-state" style={{ width: '100%', height: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-subtle)', borderRadius: '8px', border: '1px dashed var(--border-subtle)', marginTop: '10px' }}>
                <div style={{ backgroundColor: 'var(--accent-blue-light)', padding: '12px', borderRadius: '50%', marginBottom: '12px' }}>
                  <TrendingUp size={24} color="var(--accent-blue)" />
                </div>
                <h4 style={{ color: 'var(--text-primary)', margin: '0 0 8px 0', fontSize: '16px', fontWeight: '600' }}>No revenue data yet</h4>
                <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '14px', maxWidth: '300px', textAlign: 'center' }}>Once you start processing memberships and payments, your revenue insights will appear here.</p>
              </div>
            ) : (
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={data?.revenueTrend} barSize={64} margin={{top: 0, right: 0, left: -20, bottom: 0}}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'var(--text-muted)', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: 'var(--text-muted)', fontSize: 12}} dx={-10} tickFormatter={(val) => `₹${val/1000}K`} />
                    <RechartsTooltip contentStyle={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }} cursor={{fill: 'var(--bg-subtle)'}} />
                    <Bar dataKey="revenue" fill="var(--accent-blue)" radius={[6, 6, 6, 6]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* BOTTOM GRID */}
      <div className="dashboard-grid">
        <Card className="dashboard-card">
          <CardHeader title="Needs Attention" icon={<AlertCircle size={18} />} />
          <CardContent>
            <div className="needs-attention-list">
              <div className="attention-item" onClick={() => navigate("/members")} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="attention-icon-wrap" style={{ background: 'var(--bg-subtle)', padding: '8px', borderRadius: '8px', color: 'var(--text-primary)' }}><Clock size={16} /></div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>Memberships expiring</h4>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>Members who may need renewal</p>
                  </div>
                </div>
                <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{data?.kpis?.expiringMemberships || 0}</strong>
              </div>
              <div className="attention-item" onClick={() => navigate("/payments")} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="attention-icon-wrap" style={{ background: 'var(--bg-subtle)', padding: '8px', borderRadius: '8px', color: 'var(--text-primary)' }}><CreditCard size={16} /></div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>Pending payments</h4>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>Outstanding member dues</p>
                  </div>
                </div>
                <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{data?.kpis?.pendingPayments || 0}</strong>
              </div>
              <div className="attention-item" onClick={() => navigate("/members")} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="attention-icon-wrap" style={{ background: 'var(--bg-subtle)', padding: '8px', borderRadius: '8px', color: 'var(--text-primary)' }}><UserPlus size={16} /></div>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '500', color: 'var(--text-primary)' }}>New leads</h4>
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>Prospective members to follow up</p>
                  </div>
                </div>
                <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{data?.kpis?.newMembers || 0}</strong>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="dashboard-card">
          <CardHeader title="Recent Activity" />
          <CardContent>
            {loading ? (
              <div className="activity-loading">
                <Skeleton style={{width: '100%', height: 40, marginBottom: 12}} />
                <Skeleton style={{width: '100%', height: 40, marginBottom: 12}} />
                <Skeleton style={{width: '100%', height: 40}} />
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
              <div className="activity-empty">
                <p>No recent activity to display.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;