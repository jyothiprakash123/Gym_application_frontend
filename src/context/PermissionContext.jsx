import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../api/axios";
import { AuthContext } from "./AuthContext";
import { AppContext } from "./AppContext";

export const PermissionContext = createContext(null);

export const normalizeRoleName = (r) => {
  if (!r) return "";
  if (typeof r === "object" && r.name) r = r.name;
  return String(r).toLowerCase().trim().replace(/[\s_]+/g, "-");
};

const DEFAULT_GRANULAR_PERMISSIONS = {
  "admin": {
    "members:view": true,
    "members:add": true,
    "members:edit": true,
    "members:delete": true,
    "members:duplicate": true,
    "members:import": true,
    "members:export": true,
    "members:hold_fees": true,
    "staff:view": true,
    "staff:add": true,
    "staff:edit": true,
    "staff:delete": true,
    "staff:assign": true,
    "attendance:view": true,
    "attendance:checkin": true,
    "attendance:bulk": true,
    "attendance:biometric": true,
    "payments:view": true,
    "payments:collect": true,
    "payments:discount": true,
    "payments:refund": true,
    "payments:delete": true,
    "plans:view": true,
    "plans:create": true,
    "plans:edit": true,
    "plans:delete": true,
    "leads:view": true,
    "leads:add": true,
    "leads:edit": true,
    "leads:convert": true,
    "leads:delete": true,
    "expenses:view": true,
    "expenses:create": true,
    "expenses:edit": true,
    "expenses:delete": true,
    "ai:view": true,
    "ai:generate_workout": true,
    "ai:generate_diet": true,
    "ai:edit": true,
    "settings:general": true,
    "settings:modules": true,
    "settings:permissions": true,
    "messages:view": true,
    "messages:add": true,
    "messages:edit": true,
    "messages:delete": true,
  },
  "front-desk": {
    "members:view": true,
    "members:add": true,
    "members:edit": true,
    "members:delete": false, // Configurable in Settings: can be toggled ON for staff
    "members:duplicate": true,
    "members:import": false,
    "members:export": true,
    "members:hold_fees": true,
    "messages:view": true,
    "messages:add": true,
    "messages:edit": true,
    "messages:delete": false,
    "staff:view": true,
    "staff:add": false,
    "staff:edit": false,
    "staff:delete": false,
    "staff:assign": false,
    "attendance:view": true,
    "attendance:checkin": true,
    "attendance:bulk": true,
    "attendance:biometric": false,
    "payments:view": true,
    "payments:collect": true,
    "payments:discount": false,
    "payments:refund": false,
    "payments:delete": false,
    "plans:view": true,
    "plans:create": false,
    "plans:edit": false,
    "plans:delete": false,
    "leads:view": true,
    "leads:add": true,
    "leads:edit": true,
    "leads:convert": true,
    "leads:delete": false,
    "expenses:view": false,
    "expenses:create": false,
    "expenses:edit": false,
    "expenses:delete": false,
    "ai:view": false,
    "ai:generate_workout": false,
    "ai:generate_diet": false,
    "ai:edit": false,
    "settings:general": false,
    "settings:modules": false,
    "settings:permissions": false,
  },
  "trainer": {
    "messages:view": true,
    "members:view": true,
    "members:add": false,
    "members:edit": false,
    "members:delete": false,
    "members:duplicate": false,
    "members:import": false,
    "members:export": false,
    "members:hold_fees": false,
    "staff:view": true,
    "staff:add": false,
    "staff:edit": false,
    "staff:delete": false,
    "staff:assign": false,
    "attendance:view": true,
    "attendance:checkin": true,
    "attendance:bulk": false,
    "attendance:biometric": false,
    "payments:view": false,
    "payments:collect": false,
    "payments:discount": false,
    "payments:refund": false,
    "payments:delete": false,
    "plans:view": true,
    "plans:create": false,
    "plans:edit": false,
    "plans:delete": false,
    "leads:view": false,
    "leads:add": false,
    "leads:edit": false,
    "leads:convert": false,
    "leads:delete": false,
    "expenses:view": false,
    "expenses:create": false,
    "expenses:edit": false,
    "expenses:delete": false,
    "ai:view": true,
    "ai:generate_workout": true,
    "ai:generate_diet": true,
    "ai:edit": true,
    "settings:general": false,
    "settings:modules": false,
    "settings:permissions": false,
  },
  "accountant": {
    "members:view": true,
    "members:add": false,
    "members:edit": false,
    "members:delete": false,
    "members:duplicate": false,
    "members:import": false,
    "members:export": true,
    "members:hold_fees": true,
    "staff:view": true,
    "staff:add": false,
    "staff:edit": false,
    "staff:delete": false,
    "staff:assign": false,
    "attendance:view": false,
    "attendance:checkin": false,
    "attendance:bulk": false,
    "attendance:biometric": false,
    "payments:view": true,
    "payments:collect": true,
    "payments:discount": true,
    "payments:refund": true,
    "payments:delete": true,
    "plans:view": true,
    "plans:create": false,
    "plans:edit": false,
    "plans:delete": false,
    "leads:view": false,
    "leads:add": false,
    "leads:edit": false,
    "leads:convert": false,
    "leads:delete": false,
    "expenses:view": true,
    "expenses:create": true,
    "expenses:edit": true,
    "expenses:delete": false,
    "ai:view": false,
    "ai:generate_workout": false,
    "ai:generate_diet": false,
    "ai:edit": false,
    "settings:general": false,
    "settings:modules": false,
    "settings:permissions": false,
  }
};

export const PermissionProvider = ({ children }) => {
  const { user } = useContext(AuthContext);
  const { selectedGym } = useContext(AppContext);

  const [permissions, setPermissions] = useState(DEFAULT_GRANULAR_PERMISSIONS);
  const [modules, setModules] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchPermissionsAndModules = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = selectedGym ? { gymId: selectedGym } : {};
      
      const [permRes, modRes] = await Promise.allSettled([
        api.get("/settings/granular-permissions", { params }),
        api.get("/settings/modules", { params })
      ]);

      if (permRes.status === "fulfilled" && permRes.value.data?.data?.permissions) {
        setPermissions(permRes.value.data.data.permissions);
      }
      if (modRes.status === "fulfilled" && modRes.value.data?.data?.modules) {
        setModules(modRes.value.data.data.modules);
      }
    } catch (err) {
      console.error("Failed to load permissions/modules config", err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedGym]);

  useEffect(() => {
    fetchPermissionsAndModules();
  }, [fetchPermissionsAndModules]);

  /**
   * Check if the current user has permission for a specific action
   * e.g. hasPermission('members:delete')
   */
  const hasPermission = useCallback((permissionKey, roleOverride = null) => {
    const rawRole = roleOverride || user?.role?.name || user?.role_name || user?.roleName || user?.role || "front-desk";
    const roleName = normalizeRoleName(rawRole) || "front-desk";
    
    // System-admin and super-admin have unrestricted access
    if (roleName === "system-admin" || roleName === "super-admin") {
      return true;
    }

    const rolePerms = permissions[roleName] || DEFAULT_GRANULAR_PERMISSIONS[roleName] || {};
    
    if (rolePerms[permissionKey] !== undefined) {
      return Boolean(rolePerms[permissionKey]);
    }

    // Default to true for admin, false for others if undefined
    return roleName === "admin";
  }, [user, permissions]);

  /**
   * Check if a module is enabled for the gym
   * e.g. isModuleEnabled('workout_diet_ai') or isModuleEnabled('/workout-diet-ai')
   */
  const isModuleEnabled = useCallback((moduleIdOrPath) => {
    if (!modules || modules.length === 0) return true;
    const found = modules.find(
      m => m.id === moduleIdOrPath || m.path === moduleIdOrPath
    );
    return found ? found.is_enabled !== false : true;
  }, [modules]);

  return (
    <PermissionContext.Provider
      value={{
        permissions,
        setPermissions,
        modules,
        setModules,
        hasPermission,
        isModuleEnabled,
        refreshPermissions: fetchPermissionsAndModules,
        isLoading
      }}
    >
      {children}
    </PermissionContext.Provider>
  );
};

export const usePermissions = () => {
  const context = useContext(PermissionContext);
  if (!context) {
    return {
      hasPermission: () => true,
      isModuleEnabled: () => true,
      permissions: DEFAULT_GRANULAR_PERMISSIONS,
      modules: []
    };
  }
  return context;
};
