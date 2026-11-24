import { useEffect, useState, useContext } from "react";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import EmptyState from "../../components/EmptyState";
import { RotateCw } from "lucide-react";
import "../Members/Members.css";

const Notifications = () => {
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get(`/notifications${selectedGym ? `?gymId=${selectedGym}` : ''}`);
      setNotifications(response.data.data.notifications || []);
    } catch (err) {
      console.error("Failed to fetch notifications", err);
      setError("Failed to fetch notifications");
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true);
      setError("");
      const response = await api.post("/notifications/refresh", { gymId: selectedGym || null });
      setNotifications(response.data.data.notifications || []);
    } catch (err) {
      console.error("Failed to refresh notifications", err);
      // Fallback
      fetchNotifications();
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [selectedGym, selectedBranch]);

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, status: "read" } : n))
      );
    } catch (err) {
      console.error("Failed to mark as read", err);
    }
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-sub">View and manage your alerts</p>
        </div>
        <button
          className="btn-secondary"
          onClick={handleRefresh}
          disabled={loading || isRefreshing}
          style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
        >
          <RotateCw size={15} className={isRefreshing ? "spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="table-card">
        {error && (
          <div className="error-message" style={{ padding: "16px", color: "red" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading-state gyms-message">Loading...</div>
        ) : notifications.length === 0 ? (
          <EmptyState icon="fa-bell-slash" />
        ) : (
          <div className="table-wrapper">
            <table className="table-notifications">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Message</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((notif) => (
                  <tr key={notif.id} className={notif.status === "unread" ? "unread-row" : ""}>
                    <td>
                      <div className="m-name" style={{ fontWeight: notif.status === "unread" ? "600" : "400" }}>
                        {notif.title}
                      </div>
                    </td>
                    <td>
                      <div className="c-default" style={{ maxWidth: "400px", whiteSpace: "normal" }}>
                        {notif.body}
                      </div>
                    </td>
                    <td>
                      <div className="c-default">
                        {new Date(notif.created_at).toLocaleDateString()} {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${notif.status === 'unread' ? 'b-active' : 'b-inactive'}`}>
                        {notif.status}
                      </span>
                    </td>
                    <td>
                      {notif.status === "unread" && (
                        <button
                          className="btn-secondary"
                          style={{ padding: "4px 12px", fontSize: "12px", borderRadius: "100px" }}
                          onClick={() => markAsRead(notif.id)}
                        >
                          Mark as read
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
