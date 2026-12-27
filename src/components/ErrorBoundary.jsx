import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("[ErrorBoundary] Uncaught UI error:", error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = "/dashboard";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            background: "var(--bg-page, #f8fafc)",
            color: "var(--text-primary, #0f172a)",
          }}
        >
          <div
            style={{
              maxWidth: "460px",
              width: "100%",
              padding: "28px",
              borderRadius: "12px",
              background: "var(--bg-surface, #ffffff)",
              border: "1px solid var(--border-subtle, #e2e8f0)",
              boxShadow: "0 10px 25px rgba(15, 23, 42, 0.08)",
              textAlign: "center",
            }}
          >
            <h2 style={{ margin: "0 0 8px", fontSize: "20px", fontWeight: 700 }}>
              Something went wrong
            </h2>
            <p
              style={{
                margin: "0 0 20px",
                fontSize: "14px",
                color: "var(--text-secondary, #64748b)",
                lineHeight: 1.5,
              }}
            >
              An unexpected error occurred while rendering this page. You can reload or return to the dashboard.
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
              <button
                type="button"
                onClick={this.handleGoHome}
                style={{
                  padding: "9px 16px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-subtle, #cbd5e1)",
                  background: "transparent",
                  color: "var(--text-primary, #0f172a)",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Go to Dashboard
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                style={{
                  padding: "9px 16px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#16a34a",
                  color: "#ffffff",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
