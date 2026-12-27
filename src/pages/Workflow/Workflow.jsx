import React, { useCallback, useContext, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowDown,
  Building2,
  GitBranch,
  UserCog,
  Target,
  Users,
  Tags,
  CreditCard,
  CalendarCheck,
  Bell,
  Wallet,
  LayoutDashboard,
  Settings as SettingsIcon,
  Lock,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import { AppContext } from "../../context/AppContext";
import { PLAN_ORDER } from "../../config/modulesConfig";
import sidebarItems from "../../config/sidebar.json";
import { MODULE_WORKFLOWS } from "../../config/moduleWorkflows";
import { ModuleWorkflowFlow } from "../../components/ModuleWorkflowGuide";
import "../Members/Members.css";
import "./Workflow.css";

const FLOW_TRACKS = [
  {
    id: "setup",
    title: "1. Setup",
    nodes: [
      { label: "Gym", path: "/gyms", icon: Building2 },
      { label: "Branches", path: "/branches", icon: GitBranch },
      { label: "Staff", path: "/staff", icon: UserCog },
    ],
  },
  {
    id: "operations",
    title: "2. Member Lifecycle",
    nodes: [
      { label: "Leads CRM", path: "/leads-crm", icon: Target },
      { label: "Members", path: "/members", icon: Users },
      { label: "Plans", path: "/membership-plans", icon: Tags },
      { label: "Payments", path: "/payments", icon: CreditCard },
      { label: "Attendance", path: "/attendance", icon: CalendarCheck },
    ],
  },
  {
    id: "insights",
    title: "3. Finance & Control",
    nodes: [
      { label: "Expenses", path: "/expenses", icon: Wallet },
      { label: "Notifications", path: "/notifications", icon: Bell },
      { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
      { label: "Settings", path: "/settings", icon: SettingsIcon },
    ],
  },
];

const WORKFLOW_MODULE_CARDS = [
  { key: "branches", path: "/branches", requiredPlan: "Starter" },
  { key: "staff", path: "/staff", requiredPlan: "Starter" },
  { key: "leads", path: "/leads-crm", requiredPlan: "Growth" },
  { key: "members", path: "/members", requiredPlan: "Starter" },
  { key: "plans", path: "/membership-plans", requiredPlan: "Starter" },
  { key: "payments", path: "/payments", requiredPlan: "Starter" },
  { key: "attendance", path: "/attendance", requiredPlan: "Starter" },
  { key: "expenses", path: "/expenses", requiredPlan: "Starter" },
];

const Workflow = () => {
  const { user } = useContext(AuthContext);
  const { gyms = [], selectedGym } = useContext(AppContext) || {};

  const rawRole = user?.role?.name || user?.role_name || user?.roleName || user?.role || "";
  const userRole = String(rawRole).toLowerCase().replace(/[\s_]+/g, "-");
  const isSystemAdmin = userRole === "system-admin";

  const currentGym = gyms.find((g) => g.id === selectedGym) || gyms[0];
  const rawPlan = currentGym?.billing_plan_name || user?.billing_plan_name || "Starter";
  const resolvedUserPlan = PLAN_ORDER.includes(rawPlan) ? rawPlan : "Starter";

  const [selectedPlan, setSelectedPlan] = useState("Starter");
  const effectivePlan = isSystemAdmin ? selectedPlan : resolvedUserPlan;
  const effectivePlanIndex = PLAN_ORDER.indexOf(effectivePlan);

  const pathPlanMap = useMemo(() => {
    const map = {};
    sidebarItems.forEach((item) => {
      if (item.type === "link" && item.path) {
        map[item.path] = item.plan || "Starter";
      }
    });
    return map;
  }, []);

  const isPathIncluded = useCallback(
    (path, fallbackPlan = "Starter") => {
      const requiredPlan = pathPlanMap[path] || fallbackPlan;
      const reqIndex = PLAN_ORDER.indexOf(requiredPlan);
      if (reqIndex === -1) return true;
      return reqIndex <= effectivePlanIndex;
    },
    [pathPlanMap, effectivePlanIndex]
  );

  const sidebarModuleStats = useMemo(() => {
    const links = sidebarItems.filter(
      (i) =>
        i.type === "link" &&
        !(i.required_roles?.length === 1 && i.required_roles[0] === "system-admin")
    );
    const included = links.filter((i) => isPathIncluded(i.path, i.plan)).length;
    return { total: links.length, included, locked: links.length - included };
  }, [isPathIncluded]);

  const visibleTracks = useMemo(() => {
    return FLOW_TRACKS.map((track) => ({
      ...track,
      nodes: isSystemAdmin
        ? track.nodes
        : track.nodes.filter((node) => isPathIncluded(node.path)),
    })).filter((track) => track.nodes.length > 0);
  }, [isSystemAdmin, isPathIncluded]);

  const visibleModuleCards = useMemo(() => {
    return isSystemAdmin
      ? WORKFLOW_MODULE_CARDS
      : WORKFLOW_MODULE_CARDS.filter(({ path, requiredPlan }) =>
          isPathIncluded(path, pathPlanMap[path] || requiredPlan)
        );
  }, [isSystemAdmin, isPathIncluded, pathPlanMap]);

  return (
    <div className="members-page workflow-page">
      <div className="page-header">
        <div>
          <div className="workflow-title-row">
            <h1 className="page-title">Overall Application Flow</h1>
            {isSystemAdmin && (
              <span className="workflow-admin-badge">
                <ShieldCheck size={13} /> System Admin
              </span>
            )}
          </div>
        </div>

        {isSystemAdmin ? (
          <div className="workflow-plan-selector">
            <label htmlFor="workflow-plan-select" className="workflow-plan-label">
              Plan Tier
            </label>
            <select
              id="workflow-plan-select"
              className="workflow-plan-select"
              value={selectedPlan}
              onChange={(e) => setSelectedPlan(e.target.value)}
            >
              {PLAN_ORDER.map((plan) => (
                <option key={plan} value={plan}>
                  {plan}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="workflow-plan-selector">
            <span className="workflow-plan-label">Current Plan</span>
            <span className="workflow-tier-badge included">{effectivePlan}</span>
          </div>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="stats">
        <div className="stat-card">
          <div className="stat-label">{isSystemAdmin ? "Selected Plan" : "Active Plan"}</div>
          <div className="stat-val c-blue">{effectivePlan}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Included</div>
          <div className="stat-val c-green">{sidebarModuleStats.included}</div>
        </div>
        {isSystemAdmin && (
          <div className="stat-card">
            <div className="stat-label">Locked</div>
            <div className="stat-val c-amber">{sidebarModuleStats.locked}</div>
          </div>
        )}
        <div className="stat-card">
          <div className="stat-label">Module Flows</div>
          <div className="stat-val c-default">{visibleModuleCards.length}</div>
        </div>
      </div>

      {/* Visual Overall Flowchart Diagram */}
      <div className="workflow-section-card">
        <div className="workflow-section-header">
          <h2 className="workflow-section-title">Application Flow Diagram ({effectivePlan})</h2>
          <div className="workflow-legend">
            <span className="legend-item included">
              <CheckCircle2 size={13} /> Included
            </span>
            {isSystemAdmin && (
              <span className="legend-item locked">
                <Lock size={13} /> Upgrade Required
              </span>
            )}
          </div>
        </div>

        <div className="flow-diagram-canvas">
          {visibleTracks.map((track, trackIdx) => (
            <React.Fragment key={track.id}>
              <div className="flow-track">
                <div className="flow-track-label">{track.title}</div>
                <div className="flow-track-nodes">
                  {track.nodes.map((node, nodeIdx) => {
                    const Icon = node.icon;
                    const reqPlan = pathPlanMap[node.path] || "Starter";
                    const included = isPathIncluded(node.path, reqPlan);
                    return (
                      <React.Fragment key={node.path}>
                        <div className={`flow-node-box ${included ? "included" : "locked"}`}>
                          <div className="flow-node-icon">
                            <Icon size={16} />
                          </div>
                          <div className="flow-node-meta">
                            <span className="flow-node-name">{node.label}</span>
                            <span className="flow-node-plan">
                              {included ? <CheckCircle2 size={11} /> : <Lock size={11} />}
                              {included ? "Active" : `${reqPlan}+`}
                            </span>
                          </div>
                        </div>
                        {nodeIdx < track.nodes.length - 1 && (
                          <ArrowRight size={16} className="flow-connector-h" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
              {trackIdx < visibleTracks.length - 1 && (
                <div className="flow-connector-v">
                  <ArrowDown size={18} />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Module Lifecycle Diagrams */}
      <div className="workflow-section-card">
        <div className="workflow-section-header">
          <h2 className="workflow-section-title">Module Diagrams</h2>
        </div>

        <div className="workflow-modules-grid">
          {visibleModuleCards.map(({ key, path, requiredPlan }) => {
            const wf = MODULE_WORKFLOWS[key];
            if (!wf) return null;
            const reqPlan = pathPlanMap[path] || requiredPlan;
            const included = isPathIncluded(path, reqPlan);
            return (
              <div
                key={key}
                className={`workflow-module-panel ${included ? "" : "is-locked"}`}
              >
                <div className="workflow-module-panel-head">
                  <h3 className="workflow-module-panel-title">{wf.moduleName}</h3>
                  <span className={`workflow-tier-badge ${included ? "included" : "locked"}`}>
                    {included ? "Included" : `${reqPlan}+`}
                  </span>
                </div>
                <ModuleWorkflowFlow moduleKey={key} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Workflow;
