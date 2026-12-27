import { useEffect, useState, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import EmptyState from "../../components/EmptyState";
import {
  Button,
  Badge,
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
import { RotateCw, Check, X } from "lucide-react";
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

  const fetchNotifications = async (
    page = currentPage,
    pageLimit = limit,
    dateVal = dateFilter
  ) => {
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

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-sub">
            View and manage your alerts &nbsp;·&nbsp; {totalItems} total alerts
          </p>
        </div>
        <Button
          variant="secondary"
          icon={<RotateCw size={15} className={isRefreshing ? "spin" : ""} />}
          onClick={handleRefresh}
          disabled={loading || isRefreshing}
        >
          {isRefreshing ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      <div className="table-card">
        <div className="toolbar" style={{ gap: 10, flexWrap: "wrap" }}>
          <Calendar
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
            <Button
              variant="ghost"
              size="sm"
              icon={<X size={14} />}
              onClick={() => {
                setDateFilter(null);
                setCurrentPage(1);
              }}
            >
              Clear Date
            </Button>
          )}
        </div>

        {error && (
          <div className="error-message" style={{ padding: "16px", color: "var(--accent-red)" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading-state gyms-message">Loading...</div>
        ) : notifications.length === 0 ? (
          <EmptyState icon="fa-bell-slash" />
        ) : (
          <>
            <Table className="table-notifications" cardClassName="ui-table-embedded">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>S.No</TableHeaderCell>
                  <TableHeaderCell>Title</TableHeaderCell>
                  <TableHeaderCell>Message</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="col-actions">Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {notifications.map((notif, index) => (
                  <TableRow
                    key={notif.id}
                    className={notif.status === "unread" ? "unread-row" : ""}
                  >
                    <TableCell>{(currentPage - 1) * limit + index + 1}</TableCell>
                    <TableCell>
                      <div
                        className="m-name"
                        style={{ fontWeight: notif.status === "unread" ? 600 : 400 }}
                      >
                        {notif.title}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div
                        className="c-default"
                        style={{ maxWidth: "400px", whiteSpace: "normal" }}
                      >
                        {notif.body}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="c-default">
                        {new Date(notif.created_at).toLocaleDateString()}{" "}
                        {new Date(notif.created_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={notif.status === "unread" ? "info" : "neutral"}>
                        {notif.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {notif.status === "unread" && (
                        <Button
                          variant="outline"
                          size="sm"
                          icon={<Check size={13} />}
                          loading={markingId === notif.id}
                          onClick={() => markAsRead(notif.id)}
                        >
                          {markingId === notif.id ? "Marking..." : "Mark as read"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <TablePagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              limit={limit}
              onPageChange={handlePageChange}
              onLimitChange={(n) => {
                setLimit(n);
                setCurrentPage(1);
              }}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default Notifications;
