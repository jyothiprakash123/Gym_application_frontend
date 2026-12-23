import { useState, useEffect, useContext } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AuthContext } from "../../context/AuthContext";
import { Trophy, Plus, Search, Pencil, Trash2 } from "lucide-react";
import CreateAchievement from "./CreateAchievement";
import EditAchievement from "./EditAchievement";
import EmptyState from "../../components/EmptyState";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import CreatedAtCell from "../../components/CreatedAtCell";
import {
  Button,
  Input,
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
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, debouncedSearch, createdDateFilter]);

  const fetchAchievements = async (
    page = 1,
    pageLimit = 10,
    searchQuery = "",
    dateFilter = createdDateFilter
  ) => {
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
      message:
        "Are you sure you want to delete this achievement? This action cannot be undone.",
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
        } catch (err) {
          console.error("Failed to delete achievement:", err);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete achievement");
        }
      },
    });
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
          <h1 className="page-title">Achievements</h1>
          <div className="page-sub">{totalItems} total achievements</div>
        </div>
        <Button icon={<Plus size={15} />} onClick={() => setIsCreateOpen(true)}>
          New Achievement
        </Button>
      </div>

      <div className="table-card" style={{ flex: 1, minWidth: 0 }}>
        <div className="toolbar" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ minWidth: 220, flex: "0 1 280px" }}>
              <Input
                type="text"
                size="sm"
                leftIcon={<Search size={14} />}
                placeholder="Search achievements..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <Calendar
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
            <Table className="table-achievements" cardClassName="ui-table-embedded">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>S.No</TableHeaderCell>
                  <TableHeaderCell>Member</TableHeaderCell>
                  {userRole === "system-admin" && <TableHeaderCell>Gym</TableHeaderCell>}
                  {(userRole === "system-admin" || userRole === "super-admin") && (
                    <TableHeaderCell>Branch</TableHeaderCell>
                  )}
                  <TableHeaderCell>Title</TableHeaderCell>
                  <TableHeaderCell>Date Earned</TableHeaderCell>
                  <TableHeaderCell>Created At</TableHeaderCell>
                  <TableHeaderCell className="col-actions">Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {achievements.map((achievement, index) => (
                  <TableRow key={achievement.id}>
                    <TableCell>
                      <span style={{ color: "var(--text-muted)", fontSize: "12px" }}>
                        {(currentPage - 1) * limit + index + 1}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="member-cell">
                        <div className="av av-amber">
                          {achievement.member_name
                            ? achievement.member_name.charAt(0).toUpperCase()
                            : "M"}
                        </div>
                        <div>
                          <span className="m-name">{achievement.member_name}</span>
                        </div>
                      </div>
                    </TableCell>
                    {userRole === "system-admin" && (
                      <TableCell>
                        <span className="gym-cell">{achievement.gym_name || "-"}</span>
                      </TableCell>
                    )}
                    {(userRole === "system-admin" || userRole === "super-admin") && (
                      <TableCell>
                        <span className="gym-cell">{achievement.branch_name || "-"}</span>
                      </TableCell>
                    )}
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Trophy size={14} style={{ color: "#FFC400" }} />}
                        onClick={() => setEditAchievementId(achievement.id)}
                      >
                        {achievement.title}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <span className="expiry-text">
                        {new Date(achievement.date_earned).toLocaleDateString()}
                      </span>
                    </TableCell>
                    <CreatedAtCell value={achievement.created_at} />
                    <TableCell>
                      <div className="row-actions">
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Edit"
                          aria-label="Edit achievement"
                          icon={<Pencil size={14} />}
                          onClick={() => setEditAchievementId(achievement.id)}
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Delete"
                          aria-label="Delete achievement"
                          icon={<Trash2 size={14} style={{ color: "var(--accent-red)" }} />}
                          onClick={() => handleDelete(achievement.id)}
                        />
                      </div>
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
              limitOptions={[10, 25, 50]}
              onPageChange={handlePageChange}
              onLimitChange={(n) => {
                setLimit(n);
                setCurrentPage(1);
              }}
            />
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
