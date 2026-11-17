import { useEffect } from "react";

/**
 * Custom hook to execute a callback when the Escape key is pressed.
 * Only triggers if isActive is truthy.
 *
 * @param {Function} onEscape - Callback function to invoke on Escape
 * @param {boolean} isActive - Whether the listener is active (defaults to true)
 */
export const useEscapeKey = (onEscape, isActive = true) => {
  useEffect(() => {
    if (!isActive || typeof onEscape !== "function") return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onEscape(e);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onEscape, isActive]);
};

export default useEscapeKey;

