import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { Trash2, Ban, Plus, Search, GripVertical } from "lucide-react";
import "../Members/Members.css";
import EmptyState from "../../components/EmptyState";
import CreateBillingPlan from "./CreateBillingPlan";
import EditBillingPlan from "./EditBillingPlan";
import ConfirmationPopup from "../../components/ConfirmationPopup";
import ActionMenu, { ActionMenuItem, ActionMenuDivider } from "../../components/ActionMenu";
import CreatedAtCell from "../../components/CreatedAtCell";
import {
  Button,
  Badge,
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
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [isReordering, setIsReordering] = useState(false);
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
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, limit, debouncedSearch, createdDateFilter]);

  const fetchPlans = async (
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
      message:
        "Are you sure you want to PERMANENTLY delete this plan? This action cannot be undone.",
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

  const canReorder =
    plans.length > 1 && !debouncedSearch && !createdDateFilter && !isReordering;

  const handleDropRow = async (targetIndex) => {
    if (
      !canReorder ||
      draggedIndex === null ||
      draggedIndex === targetIndex
    ) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const previousPlans = plans;
    const reordered = [...plans];
    const [moved] = reordered.splice(draggedIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    setPlans(reordered);
    setDraggedIndex(null);
    setDragOverIndex(null);

    try {
      setIsReordering(true);
      await api.put("/billing-plans/reorder", {
        orderedIds: reordered.map((p) => p.id),
      });
      toast.success("Billing plan order updated");
    } catch (err) {
      setPlans(previousPlans);
      toast.error(err.response?.data?.message || "Failed to update plan order");
    } finally {
      setIsReordering(false);
    }
  };

  return (
    <div className="members-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Billing Plans</h1>
          <div className="page-sub">{totalItems} total plans</div>
        </div>
        <Button icon={<Plus size={15} />} onClick={() => setIsCreateOpen(true)}>
          Add Plan
        </Button>
      </div>

      <div className="table-card">
        <div
          className="toolbar"
          style={{ justifyContent: "space-between", gap: "10px", flexWrap: "wrap" }}
        >
          <div
            style={{
              display: "flex",
              gap: "10px",
              alignItems: "center",
              flexWrap: "wrap",
              flex: 1,
            }}
          >
            <div style={{ minWidth: 220, flex: "0 1 280px" }}>
              <Input
                type="text"
                size="sm"
                leftIcon={<Search size={14} />}
                placeholder="Search plans..."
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

        {loading ? (
          <div className="gyms-message">Loading...</div>
        ) : error ? (
          <div className="gyms-message error">{error}</div>
        ) : plans.length === 0 ? (
          <EmptyState icon="fa-folder-open" searchQuery={search} />
        ) : (
          <>
            <Table className="table-billing-plans" cardClassName="ui-table-embedded">
              <TableHead>
                <TableRow>
                  <TableHeaderCell>S.No</TableHeaderCell>
                  <TableHeaderCell>Name</TableHeaderCell>
                  <TableHeaderCell>Monthly Price</TableHeaderCell>
                  <TableHeaderCell>Max Gyms</TableHeaderCell>
                  <TableHeaderCell>Max Branches</TableHeaderCell>
                  <TableHeaderCell>Max Members</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Created At</TableHeaderCell>
                  <TableHeaderCell className="col-actions">Actions</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {plans.map((plan, index) => (
                  <TableRow
                    key={plan.id}
                    draggable={canReorder}
                    onDragStart={() => setDraggedIndex(index)}
                    onDragOver={(e) => {
                      if (!canReorder) return;
                      e.preventDefault();
                      if (dragOverIndex !== index) setDragOverIndex(index);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleDropRow(index);
                    }}
                    onDragEnd={() => {
                      setDraggedIndex(null);
                      setDragOverIndex(null);
                    }}
                    style={{
                      opacity: draggedIndex === index ? 0.5 : 1,
                      backgroundColor:
                        dragOverIndex === index && draggedIndex !== index
                          ? "rgba(37, 99, 235, 0.06)"
                          : undefined,
                      cursor: canReorder ? "grab" : undefined,
                    }}
                  >
                    <TableCell>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        {canReorder && (
                          <GripVertical
                            size={14}
                            style={{ color: "var(--text-muted, #94a3b8)" }}
                            aria-hidden="true"
                          />
                        )}
                        {(currentPage - 1) * limit + index + 1}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="m-name">{plan.name}</div>
                    </TableCell>
                    <TableCell>₹{plan.price_monthly}</TableCell>
                    <TableCell>
                      {plan.max_gyms === -1 ? "Unlimited" : (plan.max_gyms ?? 1)}
                    </TableCell>
                    <TableCell>
                      {plan.max_branches === -1 ? "Unlimited" : plan.max_branches}
                    </TableCell>
                    <TableCell>
                      {plan.max_members === -1 ? "Unlimited" : plan.max_members}
                    </TableCell>
                    <TableCell>
                      <Badge variant={plan.is_active ? "success" : "danger"}>
                        {plan.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <CreatedAtCell value={plan.created_at} />
                    <TableCell>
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
              onPageChange={(p) => setCurrentPage(p)}
              onLimitChange={(n) => {
                setLimit(n);
                setCurrentPage(1);
              }}
            />
          </>
        )}
      </div>

      <CreateBillingPlan
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={() => fetchPlans(currentPage, limit, debouncedSearch)}
      />
      <EditBillingPlan
        isOpen={Boolean(editPlanId)}
        planId={editPlanId}
        onClose={() => setEditPlanId(null)}
        onSuccess={() => fetchPlans(currentPage, limit, debouncedSearch)}
      />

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
