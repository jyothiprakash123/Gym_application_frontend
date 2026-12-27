import React, { useState, useEffect, useMemo, useContext, useCallback } from "react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { AppContext } from "../../context/AppContext";
import { usePermissions } from "../../context/PermissionContext";
import { Search, X, Check, Layers, Shield } from "lucide-react";
import { MASTER_ITEMS } from "../../config/modulesConfig";
import {
  Button,
  Badge,
  Input,
  Select,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
} from "../../components/ui";
import "./ModuleManagement.css";

const ModuleManagement = () => {
  const { masterConfigs, updateMasterConfigs, refreshMasterConfigs } =
    useContext(AppContext) || {};
  const { refreshPermissions } = usePermissions();

  const [activeTab, setActiveTab] = useState("modules");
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
        map[m.id] =
          m.global_enabled !== undefined
            ? Boolean(m.global_enabled)
            : m.is_enabled !== false;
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
      toast.error(
        err.response?.data?.message || "Failed to load module management configuration."
      );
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
      prev.map((m) =>
        m.id === moduleId
          ? { ...m, is_enabled: nextVal, global_enabled: nextVal }
          : m
      )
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
      toast.error(
        err.response?.data?.message || "Failed to save module management changes."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flexaura-modmgmt-page">
      <div className="flexaura-modmgmt-header">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 className="flexaura-modmgmt-title">Module Management</h1>
            <Badge variant="info">
              {activeModulesCount} / {modules.length || 28} Active
            </Badge>
          </div>
          <p className="flexaura-modmgmt-sub">
            Globally activate or deactivate modules and masters. Deactivated items
            are hidden from all subscription plans.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {hasChanges && <Badge variant="warning">Unsaved changes</Badge>}
          <Button
            variant="primary"
            icon={<Check size={14} />}
            loading={saving}
            disabled={!hasChanges}
            onClick={handleSaveChanges}
          >
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      <div className="flexaura-modmgmt-toolbar">
        <div className="flexaura-modmgmt-tabs" style={{ display: "flex", gap: 6 }}>
          <Button
            size="sm"
            variant={activeTab === "modules" ? "primary" : "ghost"}
            icon={<Layers size={14} />}
            onClick={() => setActiveTab("modules")}
          >
            Modules ({modules.length})
          </Button>
          <Button
            size="sm"
            variant={activeTab === "masters" ? "primary" : "ghost"}
            icon={<Shield size={14} />}
            onClick={() => setActiveTab("masters")}
          >
            Masters ({MASTER_ITEMS.length})
          </Button>
        </div>

        {activeTab === "modules" && (
          <div className="flexaura-modmgmt-filters">
            <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 220 }}>
              <Input
                type="text"
                size="sm"
                leftIcon={<Search size={14} />}
                placeholder="Search modules..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Clear search"
                  icon={<X size={13} />}
                  onClick={() => setSearch("")}
                />
              )}
            </div>

            <div style={{ minWidth: 180 }}>
              <Select
                size="sm"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                options={categories.map((c) => ({
                  value: c,
                  label: c === "All" ? "All Categories" : c,
                }))}
              />
            </div>
          </div>
        )}
      </div>

      {activeTab === "modules" && (
        <Table className="flexaura-modmgmt-table">
          <TableHead>
            <TableRow>
              <TableHeaderCell>S.No</TableHeaderCell>
              <TableHeaderCell>Module Name</TableHeaderCell>
              <TableHeaderCell>Category</TableHeaderCell>
              <TableHeaderCell>Route</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell align="right">Active</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="ui-table-state-cell">
                  Loading modules...
                </TableCell>
              </TableRow>
            ) : filteredModules.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="ui-table-state-cell">
                  No modules matched your search.
                </TableCell>
              </TableRow>
            ) : (
              filteredModules.map((mod, idx) => {
                const isActive = mod.is_enabled !== false;
                return (
                  <TableRow key={mod.id} className="flexaura-modmgmt-row">
                    <TableCell className="flexaura-modmgmt-sno">{idx + 1}</TableCell>
                    <TableCell>
                      <div className="flexaura-modmgmt-name">{mod.name}</div>
                      <div className="flexaura-modmgmt-desc">{mod.description}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="neutral">{mod.category}</Badge>
                    </TableCell>
                    <TableCell className="flexaura-modmgmt-route">{mod.path}</TableCell>
                    <TableCell>
                      <Badge variant={isActive ? "success" : "danger"}>
                        {isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell align="right">
                      <label className="flexaura-modmgmt-switch">
                        <input
                          type="checkbox"
                          checked={isActive}
                          onChange={(e) => handleToggleModule(mod.id, e.target.checked)}
                        />
                        <span className="flexaura-modmgmt-slider" />
                      </label>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      )}

      {activeTab === "masters" && (
        <Table className="flexaura-modmgmt-table">
          <TableHead>
            <TableRow>
              <TableHeaderCell>S.No</TableHeaderCell>
              <TableHeaderCell>Master Setting</TableHeaderCell>
              <TableHeaderCell>Description</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell align="right">Active</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {MASTER_ITEMS.map((item, idx) => {
              const isActive = Boolean(mastersForm[item.key]);
              return (
                <TableRow key={item.key} className="flexaura-modmgmt-row">
                  <TableCell className="flexaura-modmgmt-sno">{idx + 1}</TableCell>
                  <TableCell className="flexaura-modmgmt-name">{item.name}</TableCell>
                  <TableCell className="flexaura-modmgmt-desc">
                    {item.description}
                  </TableCell>
                  <TableCell>
                    <Badge variant={isActive ? "success" : "danger"}>
                      {isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell align="right">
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
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export default ModuleManagement;
