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
        {renderKPI("Total Members", data?.kpis?.totalMembers, <Users size={20} />, "blue", data?.kpis?.memberGrowthText, data?.kpis?.memberGrowthType)}
        {renderKPI("Active Members", data?.kpis?.activeMembers, <Activity size={20} />, "green", data?.kpis?.expiringText, "neutral")}
        {renderKPI("Monthly Revenue", `₹${data?.kpis?.monthlyRevenue?.toLocaleString()}`, <CreditCard size={20} />, "purple", data?.kpis?.revenueText, "neutral")}
        {renderKPI("Today's Check-ins", data?.kpis?.todayCheckins, <Calendar size={20} />, "orange")}
      </div>

      {/* CHARTS GRID */}
      <div className="dashboard-charts-grid">
        <Card className="chart-card">
          <CardHeader title="Member Growth (Last 6 Months)" />
          <CardContent>
            {loading ? (
              <Skeleton style={{width: '100%', height: 300}} />
            ) : (
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <AreaChart data={data?.memberGrowth}>
                    <defs>
                      <linearGradient id="colorMembers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0052CC" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#0052CC" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DFE1E6" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#5E6C84', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#5E6C84', fontSize: 12}} dx={-10} />
                    <RechartsTooltip />
                    <Area type="monotone" dataKey="members" stroke="#0052CC" strokeWidth={3} fillOpacity={1} fill="url(#colorMembers)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="chart-card">
          <CardHeader title="Revenue Trend" />
          <CardContent>
            {loading ? (
              <Skeleton style={{width: '100%', height: 300}} />
            ) : (
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={data?.revenueTrend} barSize={32}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#DFE1E6" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#5E6C84', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#5E6C84', fontSize: 12}} dx={-10} />
                    <RechartsTooltip cursor={{fill: '#F4F5F7'}} />
                    <Bar dataKey="revenue" fill="#36B37E" radius={[4, 4, 0, 0]} />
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
          <CardHeader title="Quick Actions" />
          <CardContent>
            <div className="quick-actions-grid">
              <button className="action-btn" onClick={() => navigate("/members")}>
                <UserPlus size={24} className="action-icon text-blue" />
                <span>Add Member</span>
              </button>
              <button className="action-btn" onClick={() => navigate("/attendance")}>
                <Activity size={24} className="action-icon text-green" />
                <span>Record Check-in</span>
              </button>
              <button className="action-btn" onClick={() => navigate("/payments")}>
                <CreditCard size={24} className="action-icon text-purple" />
                <span>Add Payment</span>
              </button>
              <button className="action-btn" onClick={() => navigate("/membership-plans")}>
                <ClipboardList size={24} className="action-icon text-orange" />
                <span>New Plan</span>
              </button>
              <button className="action-btn" onClick={() => navigate("/achievements")}>
                <Trophy size={24} className="action-icon text-yellow" />
                <span>Achievements</span>
              </button>
              <button className="action-btn" onClick={() => navigate("/settings")}>
                <Settings size={24} className="action-icon text-gray" />
                <span>Settings</span>
              </button>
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