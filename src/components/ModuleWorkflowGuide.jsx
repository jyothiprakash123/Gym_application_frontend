import React, { useState } from "react";
import {
  HelpCircle,
  X,
  ArrowRight,
  CheckCircle2,
  UserPlus,
  CreditCard,
  PauseCircle,
  RefreshCw,
  ShieldCheck,
  CalendarCheck,
  Ban,
  BarChart3,
  Users,
  Wallet,
  Receipt,
  ClipboardList,
  UserCheck,
  TrendingUp,
  Target,
  PhoneCall,
  XCircle,
  Building2,
  Briefcase,
  LayoutDashboard,
  Shield,
  KeyRound,
  UserCog,
  ReceiptText,
  Tags,
  PieChart,
  Sparkles,
} from "lucide-react";
import { MODULE_WORKFLOWS } from "../config/moduleWorkflows";
import useEscapeKey from "../hooks/useEscapeKey";
import "./ModuleWorkflowGuide.css";

const ICON_MAP = {
  UserPlus,
  CreditCard,
  CheckCircle2,
  PauseCircle,
  RefreshCw,
  ShieldCheck,
  CalendarCheck,
  Ban,
  BarChart3,
  Users,
  Wallet,
  Receipt,
  ClipboardList,
  UserCheck,
  TrendingUp,
  Target,
  PhoneCall,
  XCircle,
  Building2,
  Briefcase,
  LayoutDashboard,
  Shield,
  KeyRound,
  UserCog,
  ReceiptText,
  Tags,
  PieChart,
};

const WorkflowNode = ({ item }) => {
  const Icon = ICON_MAP[item.icon] || CheckCircle2;
  return (
    <div className="workflow-node">
      <span className={`workflow-node-icon tone-${item.tone || "blue"}`}>
        <Icon size={14} />
      </span>
      <span>{item.label}</span>
    </div>
  );
};

export const ModuleWorkflowFlow = ({ moduleKey, inDrawer = false }) => {
  const workflow = MODULE_WORKFLOWS[moduleKey];
  if (!workflow) return null;

  return (
    <div className={`workflow-card ${inDrawer ? "in-drawer" : ""}`}>
      <h4 className="workflow-lifecycle-title">{workflow.lifecycleTitle}</h4>

      <div className="workflow-diagram">
        {workflow.steps.map((step, idx) => (
          <React.Fragment key={step.id}>
            {idx > 0 && (
              <span className="workflow-arrow" aria-hidden="true">
                <ArrowRight size={15} />
              </span>
            )}
            {step.type === "branch" ? (
              <div className="workflow-branch-group">
                {step.items.map((branchItem) => (
                  <WorkflowNode key={branchItem.id} item={branchItem} />
                ))}
              </div>
            ) : (
              <WorkflowNode item={step} />
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="workflow-divider" />

      <div className="workflow-capabilities">
        <h5 className="workflow-capabilities-title">
          In the {workflow.moduleName} module, you can:
        </h5>
        <ul className="workflow-capabilities-list">
          {workflow.capabilities.map((cap, idx) => (
            <li key={idx}>
              <CheckCircle2 size={15} className="workflow-cap-check" />
              <span>{cap}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export const WorkflowHelpButton = ({
  moduleKey,
  ctaText,
  onCtaClick,
  label = "How it works",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  useEscapeKey(() => setIsOpen(false), isOpen);

  const workflow = MODULE_WORKFLOWS[moduleKey];
  if (!workflow) return null;

  return (
    <>
      <button
        type="button"
        className="workflow-help-btn"
        onClick={() => setIsOpen(true)}
        title={`View ${workflow.moduleName} workflow`}
      >
        <HelpCircle size={14} />
        <span>{label}</span>
      </button>

      {isOpen && (
        <div
          className="workflow-drawer-backdrop"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="workflow-drawer"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${workflow.moduleName} workflow guide`}
          >
            <div className="workflow-drawer-header">
              <div>
                <div className="workflow-drawer-badge">
                  <Sparkles size={12} />
                  <span>Module Workflow</span>
                </div>
                <h3 className="workflow-drawer-title">{workflow.moduleName}</h3>
                <p className="workflow-drawer-sub">{workflow.subtitle}</p>
              </div>
              <button
                type="button"
                className="workflow-drawer-close"
                onClick={() => setIsOpen(false)}
                aria-label="Close workflow guide"
              >
                <X size={18} />
              </button>
            </div>

            <div className="workflow-drawer-body">
              <ModuleWorkflowFlow moduleKey={moduleKey} inDrawer={true} />
            </div>

            <div className="workflow-drawer-footer">
              <button
                type="button"
                className="tool-btn"
                onClick={() => setIsOpen(false)}
              >
                Close
              </button>
              {ctaText && onCtaClick && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    setIsOpen(false);
                    onCtaClick();
                  }}
                >
                  <i className="fa-solid fa-plus"></i> {ctaText}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
