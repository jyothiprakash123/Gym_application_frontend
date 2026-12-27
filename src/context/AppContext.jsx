/* oxlint-disable react/only-export-components */
import React, { createContext, useState, useEffect, useCallback, useContext, useRef } from "react";
import api from "../api/axios";
import { AuthContext } from "./AuthContext";

export const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const { user, isLoading: authLoading } = useContext(AuthContext) || {};
  const prevUserIdRef = useRef(undefined);

  const userRole =
    user?.role?.name ||
    user?.role_name ||
    (typeof user?.role === "string" ? user.role : "") ||
    "";

  const isSystemAdmin = userRole === "system-admin";
  const isSuperAdmin = userRole === "super-admin";
  const isGymFixed = Boolean(user) && !isSystemAdmin;
  const isBranchFixed =
    Boolean(user) && !isSystemAdmin && !isSuperAdmin && Boolean(user?.branch_id);

  const [selectedGymState, setSelectedGymState] = useState(() => {
    return localStorage.getItem("selectedGym") || "";
  });

  const [selectedBranchState, setSelectedBranchState] = useState(() => {
    return localStorage.getItem("selectedBranch") || "";
  });

  const [gyms, setGyms] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loadingGyms, setLoadingGyms] = useState(false);
  const [loadingBranches, setLoadingBranches] = useState(false);

  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("fitzone_theme") || "light";
  });

  // Masters System Configurations (Controlled strictly by System Admin)
  const [masterConfigs, setMasterConfigs] = useState(() => {
    try {
      const saved = localStorage.getItem("fitzone_master_configs");
      return saved ? JSON.parse(saved) : {
        plan_sidebar_visibility: true,
        quick_navigation: true,
        dark_theme: true
      };
    } catch {
      return {
        plan_sidebar_visibility: true,
        quick_navigation: true,
        dark_theme: true
      };
    }
  });

  // Fetch Master Settings from backend on mount and when user authenticates
  const refreshMasterConfigs = useCallback(async () => {
    try {
      const res = await api.get("/settings/masters");
      if (res.data?.data?.configs) {
        setMasterConfigs(res.data.data.configs);
        localStorage.setItem("fitzone_master_configs", JSON.stringify(res.data.data.configs));
      }
    } catch {
      // If offline or unauthenticated yet, fallback to cached
    }
  }, []);

  useEffect(() => {
    if (authLoading || !user?.id) return;
    refreshMasterConfigs();
  }, [refreshMasterConfigs, authLoading, user?.id]);

  // Enforce role-based gym/branch locks immediately when authenticated user changes
  useEffect(() => {
    if (authLoading) return;

    const currentUserId = user?.id || null;
    const userChanged =
      prevUserIdRef.current !== undefined && prevUserIdRef.current !== currentUserId;
    prevUserIdRef.current = currentUserId;

    if (!user) {
      setGyms([]);
      setBranches([]);
      setSelectedGymState("");
      setSelectedBranchState("");
      return;
    }

    if (isGymFixed) {
      const fixedGym = user.gym_id || "";
      setSelectedGymState(fixedGym);
      if (isBranchFixed) {
        setSelectedBranchState(user.branch_id || "");
      } else if (userChanged) {
        // Reset branch when switching accounts so stale branch from another user isn't kept
        setSelectedBranchState("");
      }
    } else if (userChanged) {
      setSelectedGymState("");
      setSelectedBranchState("");
    }
  }, [authLoading, user, isGymFixed, isBranchFixed]);

  // Effective values guarantee child components never read stale localStorage IDs for locked roles
  const selectedGym = !user
    ? ""
    : isGymFixed
      ? user.gym_id || ""
      : selectedGymState;

  const selectedBranch = !user
    ? ""
    : isBranchFixed
      ? user.branch_id || ""
      : selectedBranchState;

  useEffect(() => {
    if (!user) return;
    if (selectedGym) {
      localStorage.setItem("selectedGym", selectedGym);
    } else {
      localStorage.removeItem("selectedGym");
    }
  }, [user, selectedGym]);

  useEffect(() => {
    if (!user) return;
    if (selectedBranch) {
      localStorage.setItem("selectedBranch", selectedBranch);
    } else {
      localStorage.removeItem("selectedBranch");
    }
  }, [user, selectedBranch]);

  // Fetch gyms according to user role
  useEffect(() => {
    if (authLoading || !user) return;

    let cancelled = false;
    const canFetchGyms = ["system-admin", "super-admin", "admin"].includes(userRole);

    if (!canFetchGyms) {
      setGyms(
        user.gym_id
          ? [{ id: user.gym_id, name: user.gym_name || "Assigned Gym", is_active: true }]
          : []
      );
      setLoadingGyms(false);
      return;
    }

    const fetchGyms = async () => {
      try {
        setLoadingGyms(true);
        const res = await api.get("/gyms?limit=100");
        if (cancelled) return;
        const activeGyms = (res.data?.data?.gyms || []).filter((g) => g.is_active);
        setGyms(activeGyms);

        if (isSystemAdmin) {
          setSelectedGymState((prev) => {
            if (prev && !activeGyms.some((g) => g.id === prev)) {
              setSelectedBranchState("");
              return "";
            }
            return prev;
          });
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to fetch gyms", err);
          if (user.gym_id) {
            setGyms([{ id: user.gym_id, name: user.gym_name || "Assigned Gym", is_active: true }]);
          }
        }
      } finally {
        if (!cancelled) setLoadingGyms(false);
      }
    };

    fetchGyms();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, userRole, isSystemAdmin]);

  // Fetch branches scoped by selectedGym and user role
  useEffect(() => {
    if (authLoading || !user) return;

    let cancelled = false;

    if (!isSystemAdmin && !selectedGym) {
      setBranches([]);
      setLoadingBranches(false);
      return;
    }

    const fetchBranches = async () => {
      try {
        setLoadingBranches(true);
        const url = selectedGym
          ? `/branches?gymId=${selectedGym}&limit=100`
          : "/branches?limit=100";
        const res = await api.get(url);
        if (cancelled) return;

        const activeBranches = (res.data?.data?.branches || []).filter((b) => b.is_active);

        if (isBranchFixed) {
          const ownBranch = activeBranches.find((b) => b.id === user.branch_id);
          setBranches(
            ownBranch
              ? [ownBranch]
              : [
                  {
                    id: user.branch_id,
                    gym_id: user.gym_id,
                    name: user.branch_name || "Assigned Branch",
                    is_active: true,
                  },
                ]
          );
          setSelectedBranchState(user.branch_id);
        } else {
          setBranches(activeBranches);
          setSelectedBranchState((prev) =>
            prev && !activeBranches.some((b) => b.id === prev) ? "" : prev
          );
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to fetch branches", err);
          if (isBranchFixed && user.branch_id) {
            setBranches([
              {
                id: user.branch_id,
                gym_id: user.gym_id,
                name: user.branch_name || "Assigned Branch",
                is_active: true,
              },
            ]);
          } else {
            setBranches([]);
          }
        }
      } finally {
        if (!cancelled) setLoadingBranches(false);
      }
    };

    fetchBranches();
    return () => {
      cancelled = true;
    };
  }, [authLoading, user, isSystemAdmin, isBranchFixed, selectedGym]);

  const setSelectedGym = useCallback(
    (gymId) => {
      if (!isSystemAdmin) return;
      setSelectedGymState(gymId || "");
    },
    [isSystemAdmin]
  );

  const setSelectedBranch = useCallback(
    (branchId) => {
      if (isBranchFixed) return;
      setSelectedBranchState(branchId || "");
    },
    [isBranchFixed]
  );

  // Theme effect handling - Respects masterConfigs.dark_theme
  useEffect(() => {
    const isDarkAllowed = masterConfigs?.dark_theme !== false;
    const effectiveTheme = (!isDarkAllowed && (theme === "dark" || theme === "system")) ? "light" : theme;

    localStorage.setItem("fitzone_theme", effectiveTheme);

    const applyTheme = (mode) => {
      if (mode === "dark" && isDarkAllowed) {
        document.documentElement.setAttribute("data-theme", "dark");
      } else if (mode === "brown") {
        document.documentElement.setAttribute("data-theme", "brown");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
    };

    if (effectiveTheme === "dark") {
      applyTheme("dark");
    } else if (effectiveTheme === "brown") {
      applyTheme("brown");
    } else if (effectiveTheme === "light") {
      applyTheme("light");
    } else if (effectiveTheme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      applyTheme(mediaQuery.matches ? "dark" : "light");

      const handleChange = (e) => applyTheme(e.matches ? "dark" : "light");
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
  }, [theme, masterConfigs?.dark_theme]);

  // Update Master Configs (System Admin)
  const updateMasterConfigs = async (newConfigs) => {
    const res = await api.put("/settings/masters", newConfigs);
    if (res.data?.data?.configs) {
      setMasterConfigs(res.data.data.configs);
      localStorage.setItem("fitzone_master_configs", JSON.stringify(res.data.data.configs));
    }
    return res.data;
  };

  return (
    <AppContext.Provider value={{
      selectedGym,
      setSelectedGym,
      selectedBranch,
      setSelectedBranch,
      gyms,
      branches,
      loadingFilters: loadingGyms || loadingBranches,
      isGymFixed,
      isBranchFixed,
      theme,
      setTheme,
      masterConfigs,
      setMasterConfigs,
      refreshMasterConfigs,
      updateMasterConfigs
    }}>
      {children}
    </AppContext.Provider>
  );
};
