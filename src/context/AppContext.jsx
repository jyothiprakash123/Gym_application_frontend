import React, { createContext, useState, useEffect } from "react";

export const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [selectedGym, setSelectedGym] = useState(() => {
    return localStorage.getItem("selectedGym") || "";
  });
  
  const [selectedBranch, setSelectedBranch] = useState(() => {
    return localStorage.getItem("selectedBranch") || "";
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

  return (
    <AppContext.Provider value={{ selectedGym, setSelectedGym, selectedBranch, setSelectedBranch }}>
      {children}
    </AppContext.Provider>
  );
};
