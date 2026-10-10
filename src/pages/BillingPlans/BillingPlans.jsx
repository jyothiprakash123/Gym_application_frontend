import { useEffect, useState } from "react";
import api from "../../api/axios";
import { Pencil, Trash2, Ban } from "lucide-react";
import "../Members/Members.css";
import EmptyState from "../../components/EmptyState";
import CreateBillingPlan from "./CreateBillingPlan";
import EditBillingPlan from "./EditBillingPlan";

const BillingPlans = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editPlanId, setEditPlanId] = useState(null);

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchPlans(currentPage, limit, debouncedSearch);
  }, [currentPage, limit, debouncedSearch]);

  const fetchPlans = async (page = 1, pageLimit = 10, searchQuery = "") => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get(`/billing-plans?page=${page}&limit=${pageLimit}&search=${encodeURIComponent(searchQuery)}`);
      setPlans(response.data.data.billingPlans || []);
      const pagination = response.data.data.pagination;
      if (pagination) {
        setTotalPages(pagination.totalPages || 1);
        setTotalItems(pagination.totalItems || 0);
        setCurrentPage(pagination.currentPage || 1);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load plans");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to deactivate this plan?")) {
      try {
        await api.delete(`/billing-plans/${id}`);
        fetchPlans(currentPage, limit, debouncedSearch);
      } catch (err) {
        alert("Failed to deactivate");
      }
    }
  };

  const handleHardDelete = async (id) => {
    if (window.confirm("Are you sure you want to PERMANENTLY delete this plan?")) {
      try {
        await api.delete(`/billing-plans/${id}/hard`);
        fetchPlans(currentPage, limit, debouncedSearch);
      } catch (err) {
        alert("Failed to delete");
      }
    }
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div><h1 className="page-title">Billing Plans</h1><div className="page-sub">{totalItems} total plans</div></div>
        <button className="btn-primary" onClick={() => setIsCreateOpen(true)}>
          <i className="fa-solid fa-plus"></i> Add Plan
        </button>
      </div>

      <div className="table-card">
        <div className="toolbar" style={{ justifyContent: "space-between" }}>
          <div className="search-bar">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input type="text" placeholder="Search plans..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? <div className="gyms-message">Loading...</div> : error ? <div className="gyms-message error">{error}</div> : plans.length === 0 ? <EmptyState icon="fa-folder-open" searchQuery={search} /> : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th style={{width: "60px"}}>S.No</th>
                  <th>Name</th>
                  <th>Monthly Price</th>
                  <th>Max Branches</th>
                  <th>Max Members</th>
                  <th>Status</th>
                  <th style={{width: "80px"}}></th>
                </tr>
              </thead>
              <tbody>
                {plans.map((plan, index) => (
                  <tr key={plan.id}>
                    <td>{(currentPage - 1) * limit + index + 1}</td>
                    <td><div className="m-name">{plan.name}</div></td>
                    <td>₹{plan.price_monthly}</td>
                    <td>{plan.max_branches === -1 ? 'Unlimited' : plan.max_branches}</td>
                    <td>{plan.max_members === -1 ? 'Unlimited' : plan.max_members}</td>
                    <td>
                      {plan.is_active ? <span className="badge b-active">Active</span> : <span className="badge b-inactive">Inactive</span>}
                    </td>
                    <td>
                      <div className="row-actions action-menu-container">
                        <button className="ra-btn" onClick={() => setEditPlanId(plan.id)}><i className="fa-solid fa-pen"></i></button>
                        <button className="ra-btn" onClick={() => setActiveDropdownId(activeDropdownId === plan.id ? null : plan.id)}><i className="fa-solid fa-ellipsis-vertical"></i></button>
                        {activeDropdownId === plan.id && (
                          <div className="action-dropdown-menu">
                            {plan.is_active && <button className="dropdown-item" onClick={() => { handleDelete(plan.id); setActiveDropdownId(null); }}><Ban size={16} /><span>Deactivate</span></button>}
                            <button className="dropdown-item delete" onClick={() => { handleHardDelete(plan.id); setActiveDropdownId(null); }}><Trash2 size={16} /><span>Delete</span></button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CreateBillingPlan isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onSuccess={() => fetchPlans(currentPage, limit, debouncedSearch)} />
      <EditBillingPlan isOpen={!!editPlanId} planId={editPlanId} onClose={() => setEditPlanId(null)} onSuccess={() => fetchPlans(currentPage, limit, debouncedSearch)} />
    </div>
  );
};

export default BillingPlans;
