import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import EmptyState from "../../components/EmptyState";
import DatePicker from "../../components/ui/DatePicker";
import { buildDateFilterParams } from "../../utils/dateUtils";
import { RotateCw, Check } from "lucide-react";
import "../Members/Members.css";
import "./Notifications.css";

const Notifications = () => {
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [markingId, setMarkingId] = useState(null);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);
  const [dateFilter, setDateFilter] = useState(null);

  const fetchNotifications = async (page = currentPage, pageLimit = limit, dateVal = dateFilter) => {
    try {
      setLoading(true);
      setError("");
      const params = {
        page,
        limit: pageLimit,
        ...buildDateFilterParams(dateVal),
      };
      if (selectedGym) params.gymId = selectedGym;

      const response = await api.get("/notifications", { params });
      const data = response.data?.data || {};
      setNotifications(data.notifications || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalItems(data.pagination?.totalItems || 0);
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
      const response = await api.post("/notifications/refresh", {
        gymId: selectedGym || null,
        page: currentPage,
        limit,
        ...buildDateFilterParams(dateFilter),
      });
      const data = response.data?.data || {};
      setNotifications(data.notifications || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalItems(data.pagination?.totalItems || 0);
    } catch (err) {
      console.error("Failed to refresh notifications", err);
      fetchNotifications(currentPage, limit, dateFilter);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedGym, selectedBranch, limit, dateFilter]);

  useEffect(() => {
    fetchNotifications(currentPage, limit, dateFilter);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, selectedGym, selectedBranch, dateFilter]);

  const markAsRead = async (id) => {
    if (markingId === id) return;
    try {
      setMarkingId(id);
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, status: "read", is_read: 1 } : n))
      );
    } catch (err) {
      console.error("Failed to mark as read", err);
      toast.error(err.response?.data?.message || "Failed to mark notification as read");
    } finally {
      setMarkingId(null);
    }
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (currentPage <= 3) {
      pages.push(1, 2, 3, "...", totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(1, "...", totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
    }
    return pages;
  };

  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endEntry = Math.min(currentPage * limit, totalItems);

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-sub">
            View and manage your alerts &nbsp;·&nbsp; {totalItems} total alerts
          </p>
        </div>
        <button
          type="button"
          className="notifications-refresh-btn"
          onClick={handleRefresh}
          disabled={loading || isRefreshing}
        >
          <RotateCw size={15} className={isRefreshing ? "spin" : ""} />
          <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
        </button>
      </div>

      <div className="table-card">
        <div className="toolbar">
          <DatePicker
            value={dateFilter}
            onChange={(val) => {
              setDateFilter(val);
              setCurrentPage(1);
            }}
            placeholder="Filter by date"
            allowRange={true}
            allowClear={true}
            maxDate={new Date()}
          />
          {dateFilter && (
            <button
              type="button"
              className="tool-btn"
              onClick={() => {
                setDateFilter(null);
                setCurrentPage(1);
              }}
            >
              <i className="fa-solid fa-xmark"></i> Clear Date
            </button>
          )}
        </div>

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
          <>
            <div className="table-wrapper">
              <table className="table-notifications">
                <thead>
                  <tr>
                    <th style={{ width: "60px" }}>S.No</th>
                    <th>Title</th>
                    <th>Message</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {notifications.map((notif, index) => (
                    <tr key={notif.id} className={notif.status === "unread" ? "unread-row" : ""}>
                      <td>{(currentPage - 1) * limit + index + 1}</td>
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
                            type="button"
                            className="notif-mark-read-btn"
                            disabled={markingId === notif.id}
                            onClick={() => markAsRead(notif.id)}
                          >
                            <Check size={13} />
                            <span>{markingId === notif.id ? "Marking..." : "Mark as read"}</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <div className="footer-info">
                Showing {startEntry}–{endEntry} of {totalItems} entries
                <select
                  className="limit-select"
                  value={limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              {totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="pg-btn"
                    disabled={currentPage === 1}
                    onClick={() => handlePageChange(currentPage - 1)}
                  >
                    <i className="fa-solid fa-chevron-left" style={{ fontSize: "10px" }}></i>
                  </button>
                  {getPageNumbers().map((page, index) => (
                    <button
                      key={index}
                      className={`pg-btn ${page === currentPage ? "active" : ""}`}
                      onClick={() => page !== "..." && handlePageChange(page)}
                      disabled={page === "..."}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    className="pg-btn"
                    disabled={currentPage === totalPages}
                    onClick={() => handlePageChange(currentPage + 1)}
                  >
                    <i className="fa-solid fa-chevron-right" style={{ fontSize: "10px" }}></i>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Notifications;
