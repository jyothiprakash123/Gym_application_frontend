import AppRoutes from "./routes/AppRoutes";
import ErrorBoundary from "./components/ErrorBoundary";
import { Toaster } from "react-hot-toast";

function App() {
  return (
    <>
      <Toaster
        position="top-right"
        containerStyle={{ zIndex: 100000 }}
        toastOptions={{
          className: "fitzone-toast",
          style: {
            background: "var(--bg-surface, #ffffff)",
            color: "var(--text-primary, #1c1c1a)",
            border: "1px solid var(--border-subtle, #e5e5e4)",
            borderRadius: "8px",
            boxShadow: "var(--shadow-lg, 0 10px 15px -3px rgba(0, 0, 0, 0.1))",
            fontSize: "13.5px",
            fontWeight: "500",
          },
          success: {
            iconTheme: {
              primary: "var(--accent-green, #36B37E)",
              secondary: "var(--bg-surface, #ffffff)",
            },
          },
          error: {
            iconTheme: {
              primary: "var(--accent-red, #DE350B)",
              secondary: "var(--bg-surface, #ffffff)",
            },
          },
        }}
      />
      <ErrorBoundary>
        <AppRoutes />
      </ErrorBoundary>
    </>
  );
}

export default App;