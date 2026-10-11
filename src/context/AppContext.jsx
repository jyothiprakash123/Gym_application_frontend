import React, { createContext, useState, useEffect } from "react";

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

  useEffect(() => {
    localStorage.setItem("fitzone_theme", theme);

    const applyTheme = (isDark) => {
      if (isDark) {
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
    };

    if (theme === "dark") {
      applyTheme(true);
    } else if (theme === "light") {
      applyTheme(false);
    } else if (theme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      applyTheme(mediaQuery.matches);

      const handleChange = (e) => applyTheme(e.matches);
      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
  }, [theme]);

  return (
    <AppContext.Provider value={{ 
      selectedGym, 
      setSelectedGym, 
      selectedBranch, 
      setSelectedBranch,
      theme,
      setTheme 
    }}>
      {children}
    </AppContext.Provider>
  );
};
