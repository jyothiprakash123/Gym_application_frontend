import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { Suspense, lazy, useContext } from "react";
import { AuthProvider, AuthContext } from "../context/AuthContext";
import { AppProvider, AppContext } from "../context/AppContext";
import { PermissionProvider, usePermissions } from "../context/PermissionContext";
import { PATH_TO_PLAN_MODULE, DEFAULT_PLAN_META } from "../config/modulesConfig";
import Layout from "../components/Layout";

const Login = lazy(() => import("../pages/Login/Login"));
const LandingPage = lazy(() => import("../pages/Landing/LandingPage"));
const Dashboard = lazy(() => import("../pages/Dashboard/Dashboard"));
const Gyms = lazy(() => import("../pages/Gyms/Gyms"));
const Branches = lazy(() => import("../pages/Branches/Branches"));
const Members = lazy(() => import("../pages/Members/Members"));
const MemberDetails = lazy(() => import("../pages/MemberDetails/MemberDetails"));
const Staff = lazy(() => import("../pages/Staff/Staff"));
const Attendance = lazy(() => import("../pages/Attendance/Attendance"));
const Plans = lazy(() => import("../pages/Plans/Plans"));
const Payments = lazy(() => import("../pages/Payments/Payments"));
const Notifications = lazy(() => import("../pages/Notifications/Notifications"));
const Settings = lazy(() => import("../pages/Settings/Settings"));
const Users = lazy(() => import("../pages/Users/Users"));
const Achievements = lazy(() => import("../pages/Achievements/Achievements"));
const Leads = lazy(() => import("../pages/Leads/Leads"));
const DummyPage = lazy(() => import("../pages/DummyPage/DummyPage"));
const Expenses = lazy(() => import("../pages/Expenses/Expenses"));
const BillingPlans = lazy(() => import("../pages/BillingPlans/BillingPlans"));
const Messages = lazy(() => import("../pages/Messages/Messages"));
const AccessRequests = lazy(() => import("../pages/AccessRequests/AccessRequests"));
const ModuleManagement = lazy(() => import("../pages/ModuleManagement/ModuleManagement"));
const Workflow = lazy(() => import("../pages/Workflow/Workflow"));
const NoPermission = lazy(() => import("../pages/NoPermission/NoPermission"));
const MemberPortalLogin = lazy(() => import("../pages/MemberPortal/MemberPortalLogin"));
const MemberPortal = lazy(() => import("../pages/MemberPortal/MemberPortal"));

const ProtectedRoute = ({ children }) => {
  const { user, isLoading } = useContext(AuthContext);

  if (isLoading) {
    return null; // NProgress shows top loading bar
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

/**
 * PublicRoute
 * Ensures routes meant for guests only (such as /login) cannot be accessed by authenticated users.
 * If user is already logged in, redirects immediately to /dashboard.
 */
const PublicRoute = ({ children }) => {
  const { user, isLoading } = useContext(AuthContext);

  if (isLoading) {
    return null;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

/**
 * RouteGuard
 * Enforces role-based access, permission-matrix checks, and placeholder/beta hiding.
 * - If route is a placeholder and beta is not enabled by system-admin: redirects to /dashboard.
 * - If user's role is not authorized: displays styled <NoPermission /> page.
 */
const RouteGuard = ({ children, requiredRoles = [], permissionKey = null, isPlaceholder = false }) => {
  const location = useLocation();
  const { user, isLoading } = useContext(AuthContext);
  const { masterConfigs } = useContext(AppContext) || {};
  const { hasPermission, planPermissions, planSidebarVisibility } = usePermissions();

  if (isLoading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // 1. Placeholder Guard: redirect placeholder URLs to /dashboard unless beta is enabled by system-admin
  if (isPlaceholder) {
    const isBetaEnabled = localStorage.getItem("fitzone_show_beta") === "true";
    const userRole = user?.role?.name || user?.role_name || user?.role || "";
    if (!isBetaEnabled || userRole !== "system-admin") {
      return <Navigate to="/dashboard" replace />;
    }
  }

  const rawUserRole = user?.role?.name || user?.role_name || user?.roleName || user?.role || "";
  const userRole = String(rawUserRole).toLowerCase().trim().replace(/[\s_]+/g, "-");

  // System-admin has unrestricted platform bypass
  if (userRole === "system-admin") {
    return children;
  }

  // 2. Plan-Based Module Guard: block direct URL access to modules restricted for the gym's plan
  const isPlanFilterActive = masterConfigs?.plan_sidebar_visibility !== false;
  const matchedPath = Object.keys(PATH_TO_PLAN_MODULE).find(
    (p) => location.pathname === p || location.pathname.startsWith(`${p}/`)
  );
  const planModKey = matchedPath ? PATH_TO_PLAN_MODULE[matchedPath] : null;

  if (isPlanFilterActive && planModKey) {
    const hasExplicitPlanPerm =
      planPermissions && planPermissions[planModKey] !== undefined;

    let allowedByPlan = true;
    if (hasExplicitPlanPerm) {
      allowedByPlan = Boolean(planPermissions[planModKey]);
    } else {
      const planName = String(user?.billing_plan_name || "Starter").toLowerCase();
      const matchedPlanKey = Object.keys(DEFAULT_PLAN_META).find(
        (k) => k.toLowerCase() === planName
      );
      const defaults = DEFAULT_PLAN_META[matchedPlanKey || "Starter"]?.defaultModules;
      if (Array.isArray(defaults)) {
        allowedByPlan = defaults.includes(planModKey);
      }
    }

    const visibleInSidebar =
      !planSidebarVisibility || planSidebarVisibility[planModKey] === undefined
        ? true
        : Boolean(planSidebarVisibility[planModKey]);

    if (!allowedByPlan || !visibleInSidebar) {
      return <NoPermission blockedByPlan />;
    }
  }

  // 3. Role Check: verify if role is allowed
  if (requiredRoles && Array.isArray(requiredRoles) && requiredRoles.length > 0) {
    const normalizedRequired = requiredRoles.map((r) =>
      String(r).toLowerCase().trim().replace(/[\s_]+/g, "-")
    );
    if (!normalizedRequired.includes(userRole)) {
      return <NoPermission requiredRoles={requiredRoles} />;
    }
  }

  // 4. Permission Matrix Check: verify granular permission key
  if (permissionKey && typeof hasPermission === "function" && !hasPermission(permissionKey)) {
    return <NoPermission requiredRoles={requiredRoles} requiredPermission={permissionKey} />;
  }

  return children;
};

const AppRoutes = () => {
  return (
    <AuthProvider>
      <AppProvider>
        <PermissionProvider>
          <BrowserRouter>
            <Suspense
              fallback={
                <div
                  style={{
                    minHeight: "40vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "var(--text-secondary, #6b6b68)",
                    fontSize: "14px",
                  }}
                >
                  Loading...
                </div>
              }
            >
              <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="/index" element={<LandingPage />} />
              <Route path="/member/login" element={<MemberPortalLogin />} />
              <Route path="/member/portal" element={<MemberPortal />} />

              {/* Guest-only Auth Route (Redirects to /dashboard if already logged in) */}
              <Route
                path="/login"
                element={
                  <PublicRoute>
                    <Login />
                  </PublicRoute>
                }
              />

              {/* Protected Routes Wrapped in Layout */}
              <Route
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                {/* Core Navigation */}
                <Route
                  path="/dashboard"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"]}>
                      <Dashboard />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/gyms"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin"]}>
                      <Gyms />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/branches"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin"]}>
                      <Branches />
                    </RouteGuard>
                  }
                />

                {/* People Navigation */}
                <Route
                  path="/members"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"]} permissionKey="members:view">
                      <Members />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/members-details/:id"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"]} permissionKey="members:view">
                      <MemberDetails />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/staff"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "accountant"]} permissionKey="staff:view">
                      <Staff />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/leads-crm"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "front-desk"]} permissionKey="leads:view">
                      <Leads />
                    </RouteGuard>
                  }
                />

                {/* Operations Navigation */}
                <Route
                  path="/attendance"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "front-desk", "trainer"]} permissionKey="attendance:view">
                      <Attendance />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/membership-plans"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"]} permissionKey="plans:view">
                      <Plans />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/payments"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "front-desk", "accountant"]} permissionKey="payments:view">
                      <Payments />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/expenses"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "accountant"]} permissionKey="expenses:view">
                      <Expenses />
                    </RouteGuard>
                  }
                />

                {/* System Navigation */}
                <Route
                  path="/settings"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin"]} permissionKey="settings:general">
                      <Settings />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"]}>
                      <Notifications />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/users"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin"]}>
                      <Users />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/billing-plans"
                  element={
                    <RouteGuard requiredRoles={["system-admin"]}>
                      <BillingPlans />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/access-requests"
                  element={
                    <RouteGuard requiredRoles={["system-admin"]}>
                      <AccessRequests />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/module-management"
                  element={
                    <RouteGuard requiredRoles={["system-admin"]}>
                      <ModuleManagement />
                    </RouteGuard>
                  }
                />
                <Route
                  path="/workflow"
                  element={
                    <RouteGuard requiredRoles={["system-admin", "super-admin", "admin", "front-desk", "trainer", "accountant"]}>
                      <Workflow />
                    </RouteGuard>
                  }
                />

                {/* Placeholder / Beta Routes (Guarded: redirect to /dashboard unless beta is enabled) */}
                <Route path="/face-fingerprint" element={<RouteGuard isPlaceholder={true}><DummyPage title="Face & Fingerprint" /></RouteGuard>} />
                <Route path="/equipment" element={<RouteGuard isPlaceholder={true}><DummyPage title="Equipment" /></RouteGuard>} />
                <Route path="/achievements" element={<RouteGuard isPlaceholder={true}><Achievements /></RouteGuard>} />
                <Route path="/messages" element={<RouteGuard isPlaceholder={true}><Messages /></RouteGuard>} />
                <Route path="/reviews" element={<RouteGuard isPlaceholder={true}><DummyPage title="Reviews" /></RouteGuard>} />
                <Route path="/billing-invoices" element={<RouteGuard isPlaceholder={true}><DummyPage title="Billing & invoices" /></RouteGuard>} />
                <Route path="/coupons-referrals" element={<RouteGuard isPlaceholder={true}><DummyPage title="Coupons & referrals" /></RouteGuard>} />
                <Route path="/roles-permissions" element={<RouteGuard isPlaceholder={true}><DummyPage title="Roles & permissions" /></RouteGuard>} />
                <Route path="/reports" element={<RouteGuard isPlaceholder={true}><DummyPage title="Reports" /></RouteGuard>} />
                <Route path="/ai-support-chatbot" element={<RouteGuard isPlaceholder={true}><DummyPage title="AI support chatbot" /></RouteGuard>} />
                <Route path="/attendance-insights" element={<RouteGuard isPlaceholder={true}><DummyPage title="Attendance insights" /></RouteGuard>} />
                <Route path="/churn-prediction" element={<RouteGuard isPlaceholder={true}><DummyPage title="Churn prediction" /></RouteGuard>} />
                <Route path="/revenue-forecast" element={<RouteGuard isPlaceholder={true}><DummyPage title="Revenue forecast" /></RouteGuard>} />
                <Route path="/workout-diet-ai" element={<RouteGuard isPlaceholder={true}><DummyPage title="Workout / diet AI" /></RouteGuard>} />
                <Route path="/trainer-portal" element={<RouteGuard isPlaceholder={true}><DummyPage title="Trainer portal" /></RouteGuard>} />
                <Route path="/member-portal" element={<RouteGuard isPlaceholder={true}><DummyPage title="Member portal" /></RouteGuard>} />

                {/* Default 404 / Unknown path fallback */}
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Route>
            </Routes>
            </Suspense>
          </BrowserRouter>
        </PermissionProvider>
      </AppProvider>
    </AuthProvider>
  );
};

export default AppRoutes;