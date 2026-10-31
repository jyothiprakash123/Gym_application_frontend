import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useContext } from "react";
import { AuthProvider, AuthContext } from "../context/AuthContext";
import { AppProvider } from "../context/AppContext";
import { PermissionProvider } from "../context/PermissionContext";

import Login from "../pages/Login/Login";
import Dashboard from "../pages/Dashboard/Dashboard";
import Gyms from "../pages/Gyms/Gyms";
import Branches from "../pages/Branches/Branches";
import Members from "../pages/Members/Members";
import MemberDetails from "../pages/MemberDetails/MemberDetails";
import Staff from "../pages/Staff/Staff";
import Attendance from "../pages/Attendance/Attendance";
import Plans from "../pages/Plans/Plans";
import Payments from "../pages/Payments/Payments";
import Layout from "../components/Layout";
import Notifications from "../pages/Notifications/Notifications";
import Settings from "../pages/Settings/Settings";
import Users from "../pages/Users/Users";
import Achievements from "../pages/Achievements/Achievements";
import Leads from "../pages/Leads/Leads";
import DummyPage from "../pages/DummyPage/DummyPage";
import Expenses from "../pages/Expenses/Expenses";
import BillingPlans from "../pages/BillingPlans/BillingPlans";
import Messages from "../pages/Messages/Messages";

const ProtectedRoute = ({ children }) => {
  const { user, isLoading } = useContext(AuthContext);

  if (isLoading) {
    return null; // NProgress will show a top loading bar instead
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const AppRoutes = () => {
  return (
    <AuthProvider>
      <AppProvider>
        <PermissionProvider>
          <BrowserRouter>
            <Routes>
            {/* Public */}
            <Route path="/login" element={<Login />} />

            {/* Protected Routes Wrapped in Layout */}
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/gyms" element={<Gyms />} />
              <Route path="/branches" element={<Branches />} />
              <Route path="/members" element={<Members />} />
              <Route path="/members-details/:id" element={<MemberDetails />} />
              <Route path="/staff" element={<Staff />} />
              <Route path="/attendance" element={<Attendance />} />
              <Route path="/membership-plans" element={<Plans />} />
              <Route path="/payments" element={<Payments />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/users" element={<Users />} />
              <Route path="/billing-plans" element={<BillingPlans />} />
              
              {/* Real Routes */}
              <Route path="/leads-crm" element={<Leads />} />
              <Route path="/expenses" element={<Expenses />} />

              {/* Dummy Routes */}
              <Route path="/face-fingerprint" element={<DummyPage title="Face & Fingerprint" />} />
              <Route path="/equipment" element={<DummyPage title="Equipment" />} />
              <Route path="/achievements" element={<Achievements />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/reviews" element={<DummyPage title="Reviews" />} />
              <Route path="/billing-invoices" element={<DummyPage title="Billing & invoices" />} />
              <Route path="/coupons-referrals" element={<DummyPage title="Coupons & referrals" />} />
              <Route path="/roles-permissions" element={<DummyPage title="Roles & permissions" />} />
              <Route path="/reports" element={<DummyPage title="Reports" />} />
              <Route path="/ai-support-chatbot" element={<DummyPage title="AI support chatbot" />} />
              <Route path="/attendance-insights" element={<DummyPage title="Attendance insights" />} />
              <Route path="/churn-prediction" element={<DummyPage title="Churn prediction" />} />
              <Route path="/revenue-forecast" element={<DummyPage title="Revenue forecast" />} />
              <Route path="/workout-diet-ai" element={<DummyPage title="Workout / diet AI" />} />
              <Route path="/trainer-portal" element={<DummyPage title="Trainer portal" />} />
              <Route path="/member-portal" element={<DummyPage title="Member portal" />} />

              {/* Default */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Routes>
          </BrowserRouter>
        </PermissionProvider>
      </AppProvider>
    </AuthProvider>
  );
};

export default AppRoutes;