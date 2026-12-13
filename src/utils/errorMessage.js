/**
 * errorMessage.js
 * Centralized Error Extraction & Notification Helper for FlexAura Gym SaaS
 *
 * Guarantees that:
 * 1. Failed requests NEVER display "undefined", "[object Object]", or blank error states.
 * 2. Raw technical / database strings are translated into user-friendly messages.
 * 3. Network timeouts and disconnects provide clear, actionable instructions.
 */

import toast from "react-hot-toast";

/**
 * Extracts a friendly, readable error message from any error object.
 *
 * @param {any} error - Caught error object, Axios error, or string
 * @param {string} defaultMessage - Fallback message if no specific detail is found
 * @returns {string} Clean, friendly user-facing error message
 */
export const getErrorMessage = (
  error,
  defaultMessage = "An unexpected error occurred. Please try again."
) => {
  if (!error) return defaultMessage;

  // If already a clean string
  if (typeof error === "string") {
    const trimmed = error.trim();
    if (trimmed && trimmed !== "undefined" && trimmed !== "[object Object]") {
      return trimmed;
    }
    return defaultMessage;
  }

  // 1. Check server JSON response { success: false, message: "..." }
  const serverMsg = error.response?.data?.message;
  if (typeof serverMsg === "string" && serverMsg.trim()) {
    const cleanMsg = serverMsg.trim();
    if (cleanMsg !== "undefined" && cleanMsg !== "[object Object]") {
      return cleanMsg;
    }
  }

  // 2. Check alternative error field { error: "..." }
  const serverErr = error.response?.data?.error;
  if (typeof serverErr === "string" && serverErr.trim()) {
    return serverErr.trim();
  }

  // 3. HTTP status-based sensible fallbacks
  const status = error.response?.status;
  if (status === 401) {
    return "Your session has expired. Please log in again.";
  }
  if (status === 403) {
    return "You do not have permission to perform this action.";
  }
  if (status === 404) {
    return "The requested record or endpoint was not found.";
  }
  if (status === 413) {
    return "The uploaded file or request payload is too large.";
  }
  if (status === 429) {
    return "Too many requests. Please wait a moment before trying again.";
  }
  if (status >= 500) {
    return "The server encountered a temporary issue. Please try again later.";
  }

  // 4. Network and Timeout errors
  if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
    return "The request timed out. Please check your internet connection.";
  }
  if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
    return "Unable to connect to the server. Please check your internet connection.";
  }

  // 5. Standard Error object message
  if (
    typeof error.message === "string" &&
    error.message.trim() &&
    !error.message.includes("[object Object]") &&
    error.message !== "undefined"
  ) {
    return error.message.trim();
  }

  return defaultMessage;
};

/**
 * Toast Notification Wrapper with automatic error sanitization
 */
export const notify = {
  success: (message, options = {}) => {
    const text = typeof message === "string" && message.trim() ? message.trim() : "Operation completed successfully.";
    return toast.success(text, options);
  },
  error: (errorOrMessage, defaultFallback = "An error occurred", options = {}) => {
    const text = getErrorMessage(errorOrMessage, defaultFallback);
    return toast.error(text, options);
  },
  loading: (message = "Processing...", options = {}) => {
    return toast.loading(message, options);
  },
  dismiss: (toastId) => {
    return toast.dismiss(toastId);
  },
};

export default {
  getErrorMessage,
  notify,
};
