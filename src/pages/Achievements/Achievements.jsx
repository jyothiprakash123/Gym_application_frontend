import { useState, useEffect, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { Search, Trophy } from "lucide-react";
import CreateAchievement from "./CreateAchievement";
import EditAchievement from "./EditAchievement";
import EmptyState from "../../components/EmptyState";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
import { buildDateFilterParams } from "../../utils/dateUtils";
import "../Members/Members.css";

const Achievements = () => {
  const { user } = useContext(AuthContext);
  const userRole = user?.role?.name || "";

  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [createdDateFilter, setCreatedDateFilter] = useState(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editAchievementId, setEditAchievementId] = useState(null);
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
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchAchievements(currentPage, limit, debouncedSearch, createdDateFilter);
  }, [currentPage, limit, debouncedSearch, createdDateFilter]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".action-menu-container")) {
        setActiveDropdownId(null);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const fetchAchievements = async (page = 1, pageLimit = 10, searchQuery = "", dateFilter = createdDateFilter) => {
    try {
      setLoading(true);
      setError("");
      const params = {
        page,
        limit: pageLimit,
        search: searchQuery,
        ...buildDateFilterParams(dateFilter),
      };
      const response = await api.get("/achievements", { params });
      setAchievements(response.data.data.achievements || []);
      setTotalPages(response.data.data.pagination?.totalPages || 1);
      setTotalItems(response.data.data.pagination?.totalItems || 0);
    } catch (err) {
      console.error("Failed to fetch achievements:", err);
      setError("Failed to load achievements");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Achievement",
      message: "Are you sure you want to delete this achievement? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/achievements/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Achievement deleted successfully");
          fetchAchievements(currentPage, limit, debouncedSearch);
        } catch (error) {
          console.error("Failed to delete achievement:", error);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(error.response?.data?.message || "Failed to delete achievement");
        }
      },
    });
  };

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * limit + 1;
  const endEntry = Math.min(currentPage * limit, totalItems);

  // Generate page numbers
  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages.push(1, 2, 3, 4, '...', totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Achievements</h1>
          <div className="page-sub">
            {totalItems} total achievements
          </div>
        </div>
        <button className="btn-primary" onClick={() => setIsCreateOpen(true)}>
          <i className="fa-solid fa-plus" style={{ fontSize: "11px", fontWeight: "bold" }}></i> New Achievement
        </button>
      </div>

      <div className="table-card" style={{ flex: 1, minWidth: 0 }}>
        {/* Toolbar */}
        <div className="toolbar" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center" }}>
            <div className="search-bar">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                placeholder="Search achievements..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <DatePicker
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
        </div>

        {loading && achievements.length === 0 ? (
          <div className="gyms-message">Loading achievements...</div>
        ) : error ? (
          <div className="gyms-message error">{error}</div>
        ) : achievements.length === 0 && !loading ? (
          <EmptyState 
            icon="fa-folder-open" 
            message="Assign an achievement to a member to get started." 
            buttonText="Add Achievement" 
            onButtonClick={() => setIsCreateOpen(true)} 
            searchQuery={search} 
          />
        ) : (
          <>
            <div className="table-wrapper">
              <table className="table-achievements">
                <thead>
                  <tr>
                    <th style={{width: "40px", paddingLeft: "16px"}}>S.No</th>
                    <th>Member</th>
                    {userRole === "system-admin" && <th>Gym</th>}
                    {(userRole === "system-admin" || userRole === "super-admin") && (
                      <th>Branch</th>
                    )}
                    <th>Title</th>
                    <th>Date Earned</th>
                    <th>Created At</th>
                    <th className="col-actions" style={{ width: "80px" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {achievements.map((achievement, index) => (
                    <tr key={achievement.id}>
                      <td style={{paddingLeft: "16px"}}>
                        <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>{(currentPage - 1) * limit + index + 1}</span>
                      </td>
                      <td>
                        <div className="member-cell">
                          <div className="av av-amber">
                            {achievement.member_name ? achievement.member_name.charAt(0).toUpperCase() : 'M'}
                          </div>
                          <div>
                            <span className="m-name">{achievement.member_name}</span>
                          </div>
                        </div>
                      </td>
                      {userRole === "system-admin" && <td><span className="gym-cell">{achievement.gym_name || "-"}</span></td>}
                      {(userRole === "system-admin" || userRole === "super-admin") && (
                        <td><span className="gym-cell">{achievement.branch_name || "-"}</span></td>
                      )}
                      <td>
                        <button className="m-name" onClick={() => setEditAchievementId(achievement.id)} style={{ border: "none", background: "none", cursor: "pointer", padding: 0, color: "var(--text-primary)", display: "flex", alignItems: "center" }}>
                          <Trophy size={14} style={{ marginRight: 6, color: '#FFC400' }}/>
                          {achievement.title}
                        </button>
                      </td>
                      <td>
                        <span className="expiry-text">{new Date(achievement.date_earned).toLocaleDateString()}</span>
                      </td>
                      <CreatedAtCell value={achievement.created_at} />
                      <td>
                        <div className="row-actions">
                          <button className="ra-btn" title="Edit" onClick={() => setEditAchievementId(achievement.id)}>
                            <i className="fa-solid fa-pen"></i>
                          </button>
                          <button 
                            className="ra-btn" 
                            title="Delete"
                            onClick={() => handleDelete(achievement.id)}
                            style={{ color: "var(--accent-red)" }}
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

            <div className="toolbar" style={{ borderTop: "1px solid var(--border-subtle)", borderBottom: "none", marginTop: "auto", padding: "10px 16px" }}>
              <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
                Showing {startEntry}-{endEntry} of {totalItems} entries
                <select 
                  className="cb" 
                  style={{ marginLeft: "10px", padding: "2px 6px", borderRadius: "4px", border: "1px solid var(--border-subtle)", fontSize: "12px", outline: "none" }}
                  value={limit} 
                  onChange={(e) => { setLimit(Number(e.target.value)); setCurrentPage(1); }}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
              
              <div style={{ display: "flex", gap: "4px" }}>
                <button 
                  className="tool-btn" 
                  style={{ padding: "4px 8px", fontSize: "12px", opacity: currentPage === 1 ? 0.5 : 1, cursor: currentPage === 1 ? "not-allowed" : "pointer" }} 
                  disabled={currentPage === 1} 
                  onClick={() => handlePageChange(currentPage - 1)}
                >
                  Prev
                </button>
                <button 
                  className="tool-btn" 
                  style={{ padding: "4px 8px", fontSize: "12px", opacity: currentPage === totalPages ? 0.5 : 1, cursor: currentPage === totalPages ? "not-allowed" : "pointer" }} 
                  disabled={currentPage === totalPages} 
                  onClick={() => handlePageChange(currentPage + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {isCreateOpen && (
        <CreateAchievement
          onClose={() => setIsCreateOpen(false)}
          onSuccess={() => {
            setIsCreateOpen(false);
            fetchAchievements(currentPage, limit, debouncedSearch);
          }}
        />
      )}

      {editAchievementId && (
        <EditAchievement
          achievementId={editAchievementId}
          onClose={() => setEditAchievementId(null)}
          onSuccess={() => {
            setEditAchievementId(null);
            fetchAchievements(currentPage, limit, debouncedSearch);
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

export default Achievements;
