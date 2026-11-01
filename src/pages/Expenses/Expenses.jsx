import { useState, useEffect, useContext } from "react";
import { AppContext } from "../../context/AppContext";
import { AuthContext } from "../../context/AuthContext";
import api from "../../api/axios";
import { Pencil, Trash2, Lock } from "lucide-react";
import CreateExpense from "./CreateExpense";
import EditExpense from "./EditExpense";
import EmptyState from "../../components/EmptyState";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import "../Members/Members.css"; // Reuse existing UI styles

const Expenses = () => {
  const { selectedGym, selectedBranch } = useContext(AppContext);
  const { user } = useContext(AuthContext);

  const [expenses, setExpenses] = useState([]);
  const [metrics, setMetrics] = useState({ totalAmount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination & Filtering
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [sortConfig, setSortConfig] = useState({ key: "created_at", direction: "desc" });

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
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

  // Handle Search Debounce
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(debouncedSearch);
      setCurrentPage(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [debouncedSearch]);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        page: currentPage,
        limit,
        search,
        sortKey: sortConfig.key,
        sortDirection: sortConfig.direction,
      };

      if (selectedGym && selectedGym !== "All Gyms") {
        params.gymId = selectedGym;
      }
      if (selectedBranch && selectedBranch !== "All Branches") {
        params.branchId = selectedBranch;
      }

      const response = await api.get("/expenses", { params });
      
      setExpenses(response.data.data.expenses);
      setMetrics(response.data.data.metrics);
      setTotalItems(response.data.data.pagination.totalItems);
      setTotalPages(response.data.data.pagination.totalPages);
    } catch (err) {
      console.error("Error fetching expenses:", err);
      setError("Failed to fetch expenses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role?.name !== "front-desk") {
      fetchExpenses();
    } else {
      setLoading(false);
    }
  }, [currentPage, limit, search, sortConfig, selectedGym, selectedBranch, user]);

  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const handleSearch = (value) => {
    setDebouncedSearch(value);
  };

  const toggleDropdown = (id) => {
    if (activeDropdownId === id) {
      setActiveDropdownId(null);
    } else {
      setActiveDropdownId(id);
    }
  };

  const handleDeleteClick = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Expense",
      message: "Are you sure you want to delete this expense? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/expenses/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          fetchExpenses();
        } catch (err) {
          console.error("Delete error:", err);
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          alert("Failed to delete expense");
        }
      },
    });
  };

  // Avatar colors
  const getAvatarColorClass = (index) => {
    const classes = ['av-blue', 'av-green', 'av-purple', 'av-orange'];
    return classes[index % classes.length];
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
  };

  const userRole = user?.role?.name || user?.role_name || user?.role || "";
  if (userRole === "front-desk") {
    return (
      <div className="members-page" style={{ padding: "40px 20px", textAlign: "center" }}>
        <div style={{ maxWidth: "480px", margin: "60px auto", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "12px", padding: "32px" }}>
          <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <Lock size={28} style={{ color: "var(--danger, #ef4444)" }} />
          </div>
          <h2 style={{ fontSize: "20px", fontWeight: "600", marginBottom: "8px", color: "var(--text-primary)" }}>Access Restricted</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "14px", lineHeight: "1.5" }}>
            Your role ({userRole}) does not have permission to view or manage expenses.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Expenses</h1>
          <p className="page-sub">{totalItems} total expenses</p>
        </div>
        <button className="btn-primary" onClick={() => setIsCreateModalOpen(true)}>
          <i className="fa-solid fa-plus"></i> Add Expense
        </button>
      </div>

      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total Amount Spent</div>
          <div className="stat-val c-default">{formatCurrency(metrics.totalAmount)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Entries</div>
          <div className="stat-val c-default">{totalItems}</div>
        </div>
      </div>

      <div className="table-card">
        <div className="toolbar" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: "10px", flex: 1, alignItems: "center" }}>
            <div className="search-bar">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input
                type="text"
                placeholder="Search expenses..."
                value={debouncedSearch}
                onChange={(e) => handleSearch(e.target.value)}
              />
            </div>
          </div>
          <button className="tool-btn">
            <i className="fa-solid fa-download"></i> Export
          </button>
        </div>

        {error && <div className="error-message" style={{padding: '16px', color: 'red'}}>{error}</div>}

        {loading ? (
          <div className="loading-state gyms-message">Loading...</div>
        ) : expenses.length === 0 ? (
          <EmptyState 
            icon="fa-folder-open" 
            searchQuery={debouncedSearch} 
          />
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input type="checkbox" className="cb" />
                  </th>
                  <th onClick={() => handleSort("description")} className="sortable">
                    Description <span className="sort-icon">{sortConfig.key === "description" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("amount")} className="sortable">
                    Amount <span className="sort-icon">{sortConfig.key === "amount" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("expense_date")} className="sortable">
                    Date <span className="sort-icon">{sortConfig.key === "expense_date" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("gym_name")} className="sortable">
                    Gym / Branch <span className="sort-icon">{sortConfig.key === "gym_name" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th>Added By</th>
                  <th style={{ width: 60 }}></th>
                </tr>
              </thead>
              <tbody>
                  {expenses.map((expense, i) => (
                      <tr key={expense.id}>
                        <td>
                          <input type="checkbox" className="cb" />
                        </td>
                        <td>
                          <div className="member-cell">
                            <div className={`av ${getAvatarColorClass(i)}`}>{expense.category ? expense.category.charAt(0).toUpperCase() : "E"}</div>
                            <div>
                              <button className="m-name">{expense.description || expense.category}</button>
                              <div className="m-sub">{expense.category}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="c-default" style={{fontWeight: '600'}}>{formatCurrency(expense.amount)}</div>
                        </td>
                        <td>
                          <div className="c-default">
                            {new Date(expense.expense_date).toLocaleDateString('en-GB')}
                          </div>
                        </td>
                        <td>
                          <span className="gym-cell">
                            {expense.gym_name || "-"} {expense.branch_name ? `· ${expense.branch_name}` : ""}
                          </span>
                        </td>
                        <td>
                           <div className="c-email muted">{expense.added_by_name || "—"}</div>
                        </td>
                        <td>
                          <ActionMenu
                            isOpen={activeDropdownId === expense.id}
                            onToggle={() => toggleDropdown(expense.id)}
                            onClose={() => setActiveDropdownId(null)}
                            rowIndex={i}
                            rowCount={expenses.length}
                          >
                            <ActionMenuItem
                              icon={Pencil}
                              onClick={() => {
                                setSelectedExpense(expense);
                                setIsEditModalOpen(true);
                                setActiveDropdownId(null);
                              }}
                            >
                              Edit
                            </ActionMenuItem>
                            <ActionMenuDivider />
                            <ActionMenuItem
                              icon={Trash2}
                              danger
                              onClick={() => {
                                handleDeleteClick(expense.id);
                                setActiveDropdownId(null);
                              }}
                            >
                              Delete
                            </ActionMenuItem>
                          </ActionMenu>
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="table-footer">
          <div className="footer-info">
            Showing {totalItems === 0 ? 0 : (currentPage - 1) * limit + 1}–{Math.min(currentPage * limit, totalItems)} of {totalItems} expenses
            <select className="limit-select" disabled>
              <option>10</option>
            </select>
          </div>
          <div className="pagination">
            <button
              className="pg-btn"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Prev
            </button>
            <button
              className="pg-btn"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <CreateExpense
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          fetchExpenses();
        }}
      />

      {selectedExpense && (
        <EditExpense
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedExpense(null);
          }}
          expense={selectedExpense}
          onSuccess={() => {
            fetchExpenses();
            setSelectedExpense(null);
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

export default Expenses;
