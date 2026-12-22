import React, { useState, useEffect, useMemo, useContext, useCallback } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import { Search, X, Check, Layers, Shield } from "lucide-react";
import { MASTER_ITEMS } from "../../config/modulesConfig";
import "./ModuleManagement.css";

const ModuleManagement = () => {
  const { masterConfigs, updateMasterConfigs, refreshMasterConfigs } = useContext(AppContext) || {};
  const { refreshPermissions } = usePermissions();

  const [activeTab, setActiveTab] = useState("modules"); // "modules" | "masters"
  const [modules, setModules] = useState([]);
  const [initialModuleMap, setInitialModuleMap] = useState({});
  const [mastersForm, setMastersForm] = useState({
    plan_sidebar_visibility: true,
    quick_navigation: true,
    dark_theme: true,
  });
  const [initialMasters, setInitialMasters] = useState({
    plan_sidebar_visibility: true,
    quick_navigation: true,
    dark_theme: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const loadGlobalConfig = useCallback(async () => {
    try {
      setLoading(true);
      const [modRes, mastRes] = await Promise.all([
        api.get("/settings/modules"),
        api.get("/settings/masters"),
      ]);

      const fetchedMods = modRes.data?.data?.modules || [];
      setModules(fetchedMods);
      const map = {};
      fetchedMods.forEach((m) => {
        map[m.id] = m.global_enabled !== undefined ? Boolean(m.global_enabled) : m.is_enabled !== false;
      });
      setInitialModuleMap(map);

      const cfg = mastRes.data?.data?.configs || masterConfigs || {
        plan_sidebar_visibility: true,
        quick_navigation: true,
        dark_theme: true,
      };
      const normalized = {
        plan_sidebar_visibility: cfg.plan_sidebar_visibility !== false,
        quick_navigation: cfg.quick_navigation !== false,
        dark_theme: cfg.dark_theme !== false,
      };
      setMastersForm(normalized);
      setInitialMasters(normalized);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load module management configuration.");
    } finally {
      setLoading(false);
    }
  }, [masterConfigs]);

  useEffect(() => {
    loadGlobalConfig();
  }, [loadGlobalConfig]);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(modules.map((m) => m.category).filter(Boolean)));
    return ["All", ...cats];
  }, [modules]);

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modules.filter((m) => {
      const matchesCat = categoryFilter === "All" || m.category === categoryFilter;
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        (m.category || "").toLowerCase().includes(q) ||
        (m.path || "").toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [modules, search, categoryFilter]);

  const activeModulesCount = useMemo(
    () => modules.filter((m) => m.is_enabled !== false).length,
    [modules]
  );

  const hasChanges = useMemo(() => {
    const modChanged = modules.some(
      (m) => (m.is_enabled !== false) !== Boolean(initialModuleMap[m.id])
    );
    const mastChanged = MASTER_ITEMS.some(
      (item) => Boolean(mastersForm[item.key]) !== Boolean(initialMasters[item.key])
    );
    return modChanged || mastChanged;
  }, [modules, initialModuleMap, mastersForm, initialMasters]);

  const handleToggleModule = (moduleId, nextVal) => {
    setModules((prev) =>
      prev.map((m) => (m.id === moduleId ? { ...m, is_enabled: nextVal, global_enabled: nextVal } : m))
    );
  };

  const handleSaveChanges = async () => {
    try {
      setSaving(true);
      await api.put("/settings/modules", {
        gymId: null,
        modules: modules.map((m) => ({
          id: m.id,
          name: m.name,
          category: m.category,
          path: m.path,
          is_enabled: m.is_enabled !== false,
          plan_tier: m.plan_tier || m.plan || "Starter",
        })),
      });

      if (updateMasterConfigs) {
        await updateMasterConfigs(mastersForm);
      } else {
        await api.put("/settings/masters", mastersForm);
        if (refreshMasterConfigs) await refreshMasterConfigs();
      }

      if (refreshPermissions) {
        await refreshPermissions();
      }

      const nextMap = {};
      modules.forEach((m) => {
        nextMap[m.id] = m.is_enabled !== false;
      });
      setInitialModuleMap(nextMap);
      setInitialMasters({ ...mastersForm });
      toast.success("Module & Master availability updated globally.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save module management changes.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flexaura-modmgmt-page">
      {/* Sticky Top Header */}
      <div className="flexaura-modmgmt-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 className="flexaura-modmgmt-title">Module Management</h1>
            <span className="flexaura-modmgmt-badge">
              {activeModulesCount} / {modules.length || 28} Active
            </span>
          </div>
          <p className="flexaura-modmgmt-sub">
            Globally activate or deactivate modules and masters. Deactivated items are hidden from all subscription plans.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {hasChanges && (
            <span className="flexaura-unsaved-badge">
              <span className="flexaura-unsaved-dot" />
              Unsaved changes
            </span>
          )}
          <button
            type="button"
            className="flexaura-save-perms-btn"
            onClick={handleSaveChanges}
            disabled={saving || !hasChanges}
          >
            <Check size={14} />
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {/* Tabs: Modules vs Masters */}
      <div className="flexaura-modmgmt-toolbar">
        <div className="flexaura-modmgmt-tabs">
          <button
            type="button"
            className={`flexaura-modmgmt-tab ${activeTab === "modules" ? "active" : ""}`}
            onClick={() => setActiveTab("modules")}
          >
            <Layers size={14} />
            <span>Modules ({modules.length})</span>
          </button>
          <button
            type="button"
            className={`flexaura-modmgmt-tab ${activeTab === "masters" ? "active" : ""}`}
            onClick={() => setActiveTab("masters")}
          >
            <Shield size={14} />
            <span>Masters ({MASTER_ITEMS.length})</span>
          </button>
        </div>

        {activeTab === "modules" && (
          <div className="flexaura-modmgmt-filters">
            <div className="flexaura-modmgmt-search">
              <Search size={14} className="flexaura-modmgmt-search-icon" />
              <input
                type="text"
                placeholder="Search modules..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="flexaura-modmgmt-clear"
                  onClick={() => setSearch("")}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <select
              className="flexaura-modmgmt-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === "All" ? "All Categories" : c}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Modules Table */}
      {activeTab === "modules" && (
        <div className="flexaura-modmgmt-card">
          <table className="flexaura-modmgmt-table">
            <thead>
              <tr>
                <th style={{ width: 64 }}>S.No</th>
                <th>Module Name</th>
                <th>Category</th>
                <th>Route</th>
                <th style={{ width: 120 }}>Status</th>
                <th style={{ textAlign: "right", width: 100 }}>Active</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="flexaura-modmgmt-empty">
                    Loading modules...
                  </td>
                </tr>
              ) : filteredModules.length === 0 ? (
                <tr>
                  <td colSpan={6} className="flexaura-modmgmt-empty">
                    No modules matched your search.
                  </td>
                </tr>
              ) : (
                filteredModules.map((mod, idx) => {
                  const isActive = mod.is_enabled !== false;
                  return (
                    <tr key={mod.id} className="flexaura-modmgmt-row">
                      <td className="flexaura-modmgmt-sno">{idx + 1}</td>
                      <td>
                        <div className="flexaura-modmgmt-name">{mod.name}</div>
                        <div className="flexaura-modmgmt-desc">{mod.description}</div>
                      </td>
                      <td>
                        <span className="flexaura-modmgmt-cat">{mod.category}</span>
                      </td>
                      <td className="flexaura-modmgmt-route">{mod.path}</td>
                      <td>
                        <span className={`flexaura-modmgmt-status ${isActive ? "active" : "inactive"}`}>
                          <span className="flexaura-modmgmt-dot" />
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <label className="flexaura-modmgmt-switch">
                          <input
                            type="checkbox"
                            checked={isActive}
                            onChange={(e) => handleToggleModule(mod.id, e.target.checked)}
                          />
                          <span className="flexaura-modmgmt-slider" />
                        </label>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Masters Table */}
      {activeTab === "masters" && (
        <div className="flexaura-modmgmt-card">
          <table className="flexaura-modmgmt-table">
            <thead>
              <tr>
                <th style={{ width: 64 }}>S.No</th>
                <th>Master Setting</th>
                <th>Description</th>
                <th style={{ width: 120 }}>Status</th>
                <th style={{ textAlign: "right", width: 100 }}>Active</th>
              </tr>
            </thead>
            <tbody>
              {MASTER_ITEMS.map((item, idx) => {
                const isActive = Boolean(mastersForm[item.key]);
                return (
                  <tr key={item.key} className="flexaura-modmgmt-row">
                    <td className="flexaura-modmgmt-sno">{idx + 1}</td>
                    <td className="flexaura-modmgmt-name">{item.name}</td>
                    <td className="flexaura-modmgmt-desc">{item.description}</td>
                    <td>
                      <span className={`flexaura-modmgmt-status ${isActive ? "active" : "inactive"}`}>
                        <span className="flexaura-modmgmt-dot" />
                        {isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <label className="flexaura-modmgmt-switch">
                        <input
                          type="checkbox"
                          checked={isActive}
                          onChange={(e) =>
                            setMastersForm((prev) => ({
                              ...prev,
                              [item.key]: e.target.checked,
                            }))
                          }
                        />
                        <span className="flexaura-modmgmt-slider" />
                      </label>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ModuleManagement;
