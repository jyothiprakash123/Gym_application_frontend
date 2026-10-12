import { useEffect, useState, useContext } from "react";
import { getAttendance, deleteBulkAttendance } from "../../api/attendance";
import { AuthContext } from "../../context/AuthContext";
import { Pencil, Trash2, CheckCircle, ArrowUp, ArrowDown } from "lucide-react";
import CheckInModal from "./CheckInModal";
import EditAttendanceModal from "./EditAttendanceModal";
import EmptyState from "../../components/EmptyState";
import "../Members/Members.css";

import { AppContext } from "../../context/AppContext";

const Attendance = () => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";
  const { selectedGym, selectedBranch } = useContext(AppContext);

  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [selectedBulkRecord, setSelectedBulkRecord] = useState(null);
  const [editRecord, setEditRecord] = useState(null);

  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchAttendance(currentPage, limit, debouncedSearch, sortConfig);
  }, [currentPage, limit, debouncedSearch, sortConfig, selectedGym, selectedBranch]);

  const fetchAttendance = async (page = 1, pageLimit = 10, searchQuery = "", sort = sortConfig) => {
    try {
      setLoading(true);
      setError("");
      
      const params = {
        page,
        limit: pageLimit,
        search: searchQuery,
        view: "bulk"
      };

      if (selectedGym) params.gymId = selectedGym;
      if (selectedBranch) params.branchId = selectedBranch;
      
      if (sort.key) {
        params.sort_by = sort.key;
        params.sort_dir = sort.direction;
      }

      const response = await getAttendance(params);
      setAttendance(response.data.data.attendance || []);
      setTotalPages(response.data.data.pagination?.totalPages || 1);
      setTotalItems(response.data.data.pagination?.totalItems || 0);
    } catch (err) {
      console.error("Failed to fetch attendance:", err);
      setError(err.response?.data?.message || "Failed to load attendance");
    } finally {
      setLoading(false);
    }
  };

  const handleViewBulk = (record) => {
    setSelectedBulkRecord({
      branchId: record.branch_id,
      date: record.attendance_date,
    });
    setIsCheckInOpen(true);
  };

  const handleDeleteBulk = async (record) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete attendance records for ${record.branch_name || "this branch"} on ${record.attendance_date}?`
    );

    if (!confirmed) return;

    try {
      await deleteBulkAttendance({
        branchId: record.branch_id,
        date: record.attendance_date,
      });
      fetchAttendance(currentPage, limit, debouncedSearch);
    } catch (error) {
      console.error("Failed to delete bulk record:", error);
      alert(
        error.response?.data?.message || "Failed to delete record"
      );
    }
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endEntry = Math.min(currentPage * limit, totalItems);

  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const SortableHeader = ({ label, sortKey }) => (
    <th className="sortable" onClick={() => handleSort(sortKey)}>
      {label}
      <i className={`fa-solid ${sortConfig.key === sortKey ? (sortConfig.direction === "asc" ? "fa-sort-up" : "fa-sort-down") : "fa-sort"} sort-icon`}></i>
    </th>
  );

  // Generate page numbers
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance</h1>
          <div className="page-sub">
            Manage member check-ins and check-outs &nbsp;·&nbsp; {totalItems} total entries
          </div>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setSelectedBulkRecord(null);
            setIsCheckInOpen(true);
          }}
        >
          <i className="fa-solid fa-clipboard-user"></i> Mark Attendance
        </button>
      </div>

      <div className="table-card">
        <div className="toolbar">
          <div className="search-bar">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input
              type="text"
              placeholder="Search attendance…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button className="tool-btn"><i className="fa-solid fa-filter"></i> Filter</button>
          <button className="tool-btn"><i className="fa-solid fa-sort"></i> Sort</button>
          <button className="tool-btn"><i className="fa-solid fa-download"></i> Export</button>
        </div>
        {loading && attendance.length === 0 ? (
          <div className="gyms-message">Loading attendance...</div>
        ) : error ? (
          <div className="gyms-message error">{error}</div>
        ) : attendance.length === 0 && !loading ? (
          <EmptyState 
            icon="fa-folder-open" 
            searchQuery={search} 
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Gym / Branch</th>
                    <SortableHeader label="Date" sortKey="attendance_date" />
                    <th>Total</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {attendance.map((record, index) => (
                    <tr key={`${record.branch_id}-${record.attendance_date}`}>
                      <td>{(currentPage - 1) * limit + index + 1}</td>
                      <td>
                        <span className="gym-cell">
                          {record.gym_name || "-"} {record.branch_name ? `· ${record.branch_name}` : ""}
                        </span>
                      </td>
                      <td>
                        <div className="c-email" style={{ fontWeight: 500 }}>
                          {record.attendance_date 
                            ? new Date(record.attendance_date + "T00:00:00").toLocaleDateString()
                            : "—"}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <span className="badge b-plan" style={{ fontWeight: 600 }}>
                            {record.total_count} Total
                          </span>
                          <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                            ({record.present_count} Present · {record.absent_count} Absent)
                          </span>
                        </div>
                      </td>
                      <td>
                        <div className="row-actions action-menu-container">
                          <button
                            className="ra-btn"
                            title="View Bulk Attendance"
                            onClick={() => handleViewBulk(record)}
                          >
                            <i className="fa-solid fa-eye"></i>
                          </button>
                          <button
                            className="ra-btn"
                            title="Delete Bulk Attendance"
                            style={{ color: '#ef4444' }}
                            onClick={() => handleDeleteBulk(record)}
                          >
                            <i className="fa-solid fa-trash"></i>
                          </button>
                        </div>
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
                    <i className="fa-solid fa-chevron-left" style={{fontSize: "10px"}}></i>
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
                    <i className="fa-solid fa-chevron-right" style={{fontSize: "10px"}}></i>
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {isCheckInOpen && (
        <CheckInModal 
          isOpen={isCheckInOpen}
          initialBranch={selectedBulkRecord?.branchId || ""}
          initialDate={selectedBulkRecord?.date || ""}
          onClose={() => {
            setIsCheckInOpen(false);
            setSelectedBulkRecord(null);
          }}
          onSuccess={() => fetchAttendance(currentPage, limit, debouncedSearch)}
        />
      )}

      {editRecord && (
        <EditAttendanceModal 
          isOpen={!!editRecord}
          record={editRecord}
          onClose={() => setEditRecord(null)}
          onSuccess={() => fetchAttendance(currentPage, limit, debouncedSearch)}
        />
      )}
    </div>
  );
};

export default Attendance;
