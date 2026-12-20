import axios from "axios";
import NProgress from "nprogress";
import "nprogress/nprogress.css";

NProgress.configure({ showSpinner: false, speed: 400 });

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Single-flight refresh lock to prevent concurrent 401s from racing on refresh token rotation
let refreshPromise = null;

const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(
        `${import.meta.env.VITE_API_URL}/auth/refresh`,
        {},
        { withCredentials: true }
      )
      .then((res) => {
        if (!res.data?.success) {
          throw new Error("Refresh failed");
        }
        return res;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

api.interceptors.request.use(
  (config) => {
    NProgress.start();
    return config;
  },
  (error) => {
    NProgress.done();
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    NProgress.done();
    return response;
  },
  async (error) => {
    NProgress.done();
    const originalRequest = error.config;
    const requestUrl = originalRequest?.url || "";

    const isAuthEndpoint =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/refresh") ||
      requestUrl.includes("/auth/logout");

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint
    ) {
      originalRequest._retry = true;

      try {
        NProgress.start();
        await refreshSession();
        return api(originalRequest);
      } catch (refreshError) {
        // Never force a hard redirect during initial /auth/me session probe;
        // AuthContext & ProtectedRoute handle unauthenticated state cleanly.
        if (!requestUrl.includes("/auth/me")) {
          window.dispatchEvent(new CustomEvent("flexaura:auth-expired"));

          const currentPath = window.location.pathname;
          const isPublicPath =
            currentPath === "/login" ||
            currentPath === "/index" ||
            currentPath === "/" ||
            currentPath.startsWith("/index");

          if (!isPublicPath) {
            window.location.href = "/login";
          }
        }
      } finally {
        NProgress.done();
      }
    }

    if (
      error.response?.status === 403 &&
      (error.response?.data?.code === "GYM_SUSPENDED" ||
        error.response?.data?.code === "GYM_INACTIVE") &&
      !isAuthEndpoint &&
      !requestUrl.includes("/member-portal/auth/login") &&
      !requestUrl.includes("/member-portal/auth/activate")
    ) {
      const msg =
        error.response?.data?.message ||
        "Your gym account access has been suspended.";
      try {
        sessionStorage.setItem("flexaura_auth_error", msg);
      } catch {}

      const currentPath = window.location.pathname;
      if (requestUrl.includes("/member-portal") || currentPath.startsWith("/member")) {
        if (currentPath !== "/member/login") {
          window.location.href = "/member/login";
        }
      } else {
        window.dispatchEvent(new CustomEvent("flexaura:auth-expired"));
        const isPublicPath =
          currentPath === "/login" ||
          currentPath === "/index" ||
          currentPath === "/" ||
          currentPath.startsWith("/index");
        if (!isPublicPath) {
          window.location.href = "/login";
        }
      }
    }

    error.userMessage =
      error.response?.data?.message ||
      (error.code === "ERR_NETWORK"
        ? "Unable to connect to the server. Please check your internet connection."
        : error.message || "An unexpected error occurred. Please try again.");

    return Promise.reject(error);
  }
);

export default api;
