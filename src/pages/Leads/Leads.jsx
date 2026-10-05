import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";
import { Pencil, Trash2, Ban } from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import "../Members/Members.css"; // Reuse members design
import CreateLead from "./CreateLead";
import EditLead from "./EditLead";
import EmptyState from "../../components/EmptyState";

const Leads = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { selectedGym, selectedBranch } = useContext(AppContext);

  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 10;

  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortConfig, setSortConfig] = useState({ key: "created_at", direction: "desc" });

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState(null);

  const [deleteModal, setDeleteModal] = useState({ isOpen: false, leadId: null });

  const [activeDropdownId, setActiveDropdownId] = useState(null);

  useEffect(() => {
    fetchLeads(currentPage, limit, debouncedSearch, sortConfig);
  }, [currentPage, limit, debouncedSearch, sortConfig, selectedGym, selectedBranch]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedGym, selectedBranch]);

  const fetchLeads = async (page = 1, pageLimit = 10, searchQuery = "", sort = sortConfig) => {
    try {
      setLoading(true);
      setError("");

      let url = `/leads?page=${page}&limit=${pageLimit}&search=${encodeURIComponent(searchQuery)}`;
      if (selectedGym) url += `&gymId=${selectedGym}`;
      if (selectedBranch) url += `&branchId=${selectedBranch}`;

      if (sort.key) {
        url += `&sort_by=${sort.key}&sort_dir=${sort.direction}`;
      }

      const response = await api.get(url);
      setLeads(response.data.data.leads || []);
      setTotalPages(response.data.data.pagination.totalPages || 1);
      setTotalItems(response.data.data.pagination.totalItems || 0);
    } catch (err) {
      console.error("Failed to fetch leads", err);
      setError("Failed to fetch leads");
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (query) => setDebouncedSearch(query);

  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        return { key, direction: prev.direction === "asc" ? "desc" : "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  const handleDeleteClick = (id) => setDeleteModal({ isOpen: true, leadId: id });

  const confirmDelete = async () => {
    try {
      await api.delete(`/leads/${deleteModal.leadId}`);
      setDeleteModal({ isOpen: false, leadId: null });
      fetchLeads(currentPage, limit, debouncedSearch, sortConfig);
    } catch (error) {
      console.error("Failed to delete lead", error);
      alert("Failed to delete lead");
    }
  };

  const toggleDropdown = (id) => {
    setActiveDropdownId(prev => prev === id ? null : id);
  };

  const userRole = user?.role?.name || "";

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Leads / CRM</h1>
          <p className="page-sub">{totalItems} total leads</p>
        </div>
        <button className="btn-primary" onClick={() => setIsCreateModalOpen(true)}>
          <i className="fa-solid fa-plus"></i> Add lead
        </button>
      </div>

      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">Total leads</div>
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
                placeholder="Search leads..."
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
        ) : leads.length === 0 ? (
          <EmptyState 
            icon="fa-folder-open" 
            message="Add your first lead to get started." 
            buttonText="Add Lead" 
            onButtonClick={() => setIsCreateModalOpen(true)} 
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
                  <th onClick={() => handleSort("full_name")} className="sortable">
                    Name <span className="sort-icon">{sortConfig.key === "full_name" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("email")} className="sortable">
                    Contact <span className="sort-icon">{sortConfig.key === "email" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("gym_name")} className="sortable">
                    Gym / Branch <span className="sort-icon">{sortConfig.key === "gym_name" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("status")} className="sortable">
                    Status <span className="sort-icon">{sortConfig.key === "status" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th onClick={() => handleSort("source")} className="sortable">
                    Source <span className="sort-icon">{sortConfig.key === "source" && (sortConfig.direction === "asc" ? "↑" : "↓")}</span>
                  </th>
                  <th style={{ width: 60 }}></th>
                </tr>
              </thead>
              <tbody>
                  {leads.map((lead) => (
                    <tr key={lead.id}>
                      <td>
                        <input type="checkbox" className="cb" />
                      </td>
                      <td>
                        <div className="member-cell">
                          <div className="av av-blue">{lead.full_name ? lead.full_name.charAt(0).toUpperCase() : "?"}</div>
                          <div>
                            <button className="m-name">{lead.full_name}</button>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>
                          <div className="c-email">{lead.email || "—"}</div>
                          <div className="c-phone">{lead.phone || "—"}</div>
                        </div>
                      </td>
                      <td>
                        <span className="gym-cell">
                          {lead.gym_name || "-"} {lead.branch_name ? `· ${lead.branch_name}` : ""}
                        </span>
                      </td>
                      <td>
                        <span className="badge b-active">{lead.status}</span>
                      </td>
                      <td>
                         <div className="c-email muted">{lead.source || "—"}</div>
                      </td>
                      <td>
                        <div className="row-actions">
                          <div className="action-menu-container">
                            <button 
                              className="ra-btn"
                              onClick={() => toggleDropdown(lead.id)}
                            >
                              ⋮
                            </button>
                            {activeDropdownId === lead.id && (
                              <div className="action-dropdown-menu">
                                <button
                                  className="dropdown-item"
                                  onClick={() => {
                                    setSelectedLead(lead);
                                    setIsEditModalOpen(true);
                                    setActiveDropdownId(null);
                                  }}
                                >
                                  <Pencil size={14} /> Edit
                                </button>
                                <button
                                  className="dropdown-item delete"
                                  onClick={() => {
                                    handleDeleteClick(lead.id);
                                    setActiveDropdownId(null);
                                  }}
                                >
                                  <Trash2 size={14} /> Delete
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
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
            Showing {(currentPage - 1) * limit + 1}–{Math.min(currentPage * limit, totalItems)} of {totalItems} leads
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

      {deleteModal.isOpen && (
        <div className="modal-overlay open">
          <div className="modal-content confirmation-modal">
            <div className="modal-header">
              <h2>Delete Lead</h2>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to delete this lead? This action cannot be undone.</p>
            </div>
            <div className="modal-footer">
              <button className="btn-secondary" onClick={() => setDeleteModal({ isOpen: false, leadId: null })}>Cancel</button>
              <button className="btn-primary delete" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}

      <CreateLead
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => fetchLeads(currentPage, limit, debouncedSearch, sortConfig)}
      />

      {selectedLead && (
        <EditLead
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedLead(null);
          }}
          lead={selectedLead}
          onSuccess={() => fetchLeads(currentPage, limit, debouncedSearch, sortConfig)}
        />
      )}
    </div>
  );
};

export default Leads;
