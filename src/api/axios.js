import axios from "axios";
import NProgress from "nprogress";
import "nprogress/nprogress.css";

// Optional: Configure NProgress
NProgress.configure({ showSpinner: false, speed: 400 });

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Requests automatically include cookies due to withCredentials: true

// Add a request interceptor to start NProgress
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

// Handle 401 responses to refresh token and stop NProgress
api.interceptors.response.use(
  (response) => {
    NProgress.done();
    return response;
  },
  async (error) => {
    NProgress.done();
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        NProgress.start();
        const response = await axios.post(
          `${import.meta.env.VITE_API_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        );

        if (response.data.success) {
          // Token is refreshed in cookies, simply retry
          return api(originalRequest);
        }
      } catch (refreshError) {
        // If refresh fails, only redirect to /login if user is attempting to access a protected route
        const currentPath = window.location.pathname;
        const isPublicPath =
          currentPath === "/login" ||
          currentPath === "/index" ||
          currentPath === "/" ||
          currentPath.startsWith("/index");

        if (!isPublicPath) {
          window.location.href = "/login";
        }
      } finally {
        NProgress.done();
      }
    }

    // Attach normalized user-friendly error message so components never show undefined
    error.userMessage =
      error.response?.data?.message ||
      (error.code === "ERR_NETWORK"
        ? "Unable to connect to the server. Please check your internet connection."
        : error.message || "An unexpected error occurred. Please try again.");

    return Promise.reject(error);
  }
);

export default api;