import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { Pencil, Trash2, Ban } from "lucide-react";
import "../Members/Members.css";
import EmptyState from "../../components/EmptyState";
import CreateBillingPlan from "./CreateBillingPlan";
import EditBillingPlan from "./EditBillingPlan";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import DatePicker from "../../components/ui/DatePicker";
import CreatedAtCell from "../../components/CreatedAtCell";
import { buildDateFilterParams } from "../../utils/dateUtils";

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
  const [createdDateFilter, setCreatedDateFilter] = useState(null);
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editPlanId, setEditPlanId] = useState(null);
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
    const handler = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(handler);
  }, [search]);

  useEffect(() => {
    fetchPlans(currentPage, limit, debouncedSearch, createdDateFilter);
  }, [currentPage, limit, debouncedSearch, createdDateFilter]);

  const fetchPlans = async (page = 1, pageLimit = 10, searchQuery = "", dateFilter = createdDateFilter) => {
    try {
      setLoading(true);
      setError("");
      const params = {
        page,
        limit: pageLimit,
        search: searchQuery,
        ...buildDateFilterParams(dateFilter),
      };
      const response = await api.get("/billing-plans", { params });
      setPlans(response.data.data.billingPlans || []);
      const pagination = response.data.data.pagination;
      if (pagination) {
        setTotalPages(pagination.totalPages || 1);
        setTotalItems(pagination.totalItems ?? pagination.total ?? 0);
        const resolvedPage = pagination.currentPage ?? pagination.page ?? page;
        setCurrentPage(resolvedPage);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load plans");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Deactivate Plan",
      message: "Are you sure you want to deactivate this plan?",
      confirmText: "Deactivate",
      variant: "warning",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/billing-plans/${id}`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Billing plan deactivated");
          fetchPlans(currentPage, limit, debouncedSearch);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to deactivate plan");
        }
      },
    });
  };

  const handleHardDelete = (id) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Plan",
      message: "Are you sure you want to PERMANENTLY delete this plan? This action cannot be undone.",
      confirmText: "Delete",
      variant: "danger",
      isLoading: false,
      onConfirm: async () => {
        try {
          setConfirmModal((prev) => ({ ...prev, isLoading: true }));
          await api.delete(`/billing-plans/${id}/hard`);
          setConfirmModal((prev) => ({ ...prev, isOpen: false, isLoading: false }));
          toast.success("Billing plan permanently deleted");
          fetchPlans(currentPage, limit, debouncedSearch);
        } catch (err) {
          setConfirmModal((prev) => ({ ...prev, isLoading: false }));
          toast.error(err.response?.data?.message || "Failed to delete plan");
        }
      },
    });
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
        <div className="toolbar" style={{ justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flex: 1 }}>
            <div className="search-bar">
              <i className="fa-solid fa-magnifying-glass"></i>
              <input type="text" placeholder="Search plans..." value={search} onChange={(e) => setSearch(e.target.value)} />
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

        {loading ? <div className="gyms-message">Loading...</div> : error ? <div className="gyms-message error">{error}</div> : plans.length === 0 ? <EmptyState icon="fa-folder-open" searchQuery={search} /> : (
          <div className="table-wrapper">
            <table className="table-billing-plans">
              <thead>
                <tr>
                  <th style={{width: "60px"}}>S.No</th>
                  <th>Name</th>
                  <th>Monthly Price</th>
                  <th>Max Gyms</th>
                  <th>Max Branches</th>
                  <th>Max Members</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th className="col-actions" style={{ width: "80px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((plan, index) => (
                  <tr key={plan.id}>
                    <td>{(currentPage - 1) * limit + index + 1}</td>
                    <td><div className="m-name">{plan.name}</div></td>
                    <td>₹{plan.price_monthly}</td>
                    <td>{plan.max_gyms === -1 ? 'Unlimited' : (plan.max_gyms ?? 1)}</td>
                    <td>{plan.max_branches === -1 ? 'Unlimited' : plan.max_branches}</td>
                    <td>{plan.max_members === -1 ? 'Unlimited' : plan.max_members}</td>
                    <td>
                      {plan.is_active ? <span className="badge b-active">Active</span> : <span className="badge b-inactive">Inactive</span>}
                    </td>
                    <CreatedAtCell value={plan.created_at} />
                    <td>
                      <ActionMenu
                        isOpen={activeDropdownId === plan.id}
                        onToggle={() =>
                          setActiveDropdownId(
                            activeDropdownId === plan.id ? null : plan.id
                          )
                        }
                        onClose={() => setActiveDropdownId(null)}
                        rowIndex={index}
                        rowCount={plans.length}
                        onEdit={() => setEditPlanId(plan.id)}
                      >
                        {plan.is_active && (
                          <ActionMenuItem
                            icon={Ban}
                            onClick={() => {
                              handleDelete(plan.id);
                              setActiveDropdownId(null);
                            }}
                          >
                            Deactivate
                          </ActionMenuItem>
                        )}
                        <ActionMenuDivider />
                        <ActionMenuItem
                          icon={Trash2}
                          danger
                          onClick={() => {
                            handleHardDelete(plan.id);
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
      </div>

      <CreateBillingPlan isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} onSuccess={() => fetchPlans(currentPage, limit, debouncedSearch)} />
      <EditBillingPlan isOpen={!!editPlanId} planId={editPlanId} onClose={() => setEditPlanId(null)} onSuccess={() => fetchPlans(currentPage, limit, debouncedSearch)} />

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

export default BillingPlans;
