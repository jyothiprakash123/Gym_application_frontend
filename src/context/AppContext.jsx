import React, { createContext, useState, useEffect, useCallback } from "react";
import api from "../api/axios";

export const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [selectedGym, setSelectedGym] = useState(() => {
    return localStorage.getItem("selectedGym") || "";
  });
  
  const [selectedBranch, setSelectedBranch] = useState(() => {
    return localStorage.getItem("selectedBranch") || "";
  });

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

  // Fetch Master Settings from backend on mount
  const refreshMasterConfigs = useCallback(async () => {
    try {
      const res = await api.get("/settings/masters");
      if (res.data?.data?.configs) {
        setMasterConfigs(res.data.data.configs);
        localStorage.setItem("fitzone_master_configs", JSON.stringify(res.data.data.configs));
      }
    } catch (err) {
      // If offline or unauthenticated yet, fallback to cached
    }
  }, []);

  useEffect(() => {
    refreshMasterConfigs();
  }, [refreshMasterConfigs]);

  useEffect(() => {
    if (selectedGym) {
      localStorage.setItem("selectedGym", selectedGym);
    } else {
      localStorage.removeItem("selectedGym");
    }
  }, [selectedGym]);

  useEffect(() => {
    if (selectedBranch) {
      localStorage.setItem("selectedBranch", selectedBranch);
    } else {
      localStorage.removeItem("selectedBranch");
    }
  }, [selectedBranch]);

  // Theme effect handling - Respects masterConfigs.dark_theme
  useEffect(() => {
    const isDarkAllowed = masterConfigs?.dark_theme !== false;
    const effectiveTheme = (!isDarkAllowed && (theme === "dark" || theme === "system")) ? "light" : theme;

    localStorage.setItem("fitzone_theme", effectiveTheme);

    const applyTheme = (isDark) => {
      if (isDark && isDarkAllowed) {
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
    };

    if (effectiveTheme === "dark") {
      applyTheme(true);
    } else if (effectiveTheme === "light") {
      applyTheme(false);
    } else if (effectiveTheme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      applyTheme(mediaQuery.matches);

      const handleChange = (e) => applyTheme(e.matches);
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
