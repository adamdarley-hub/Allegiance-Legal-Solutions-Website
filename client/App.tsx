import "./global.css";

import { Toaster } from "@/components/ui/toaster";
import { createRoot } from "react-dom/client";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ApiProvider } from "./contexts/ApiContext";
import { useNavigationAudit } from "./hooks/useNavigationAudit";
import { autoCleanupDemoData } from "./utils/clearDemoData";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Jobs from "./pages/Jobs";
import JobDetails from "./pages/JobDetails";
import JobCreate from "./pages/JobCreate";
import OrderCreate from "./pages/OrderCreate";
import Invoices from "./pages/Invoices";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/AdminRoute";
import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminJobs from "./pages/admin/AdminJobs";
import AdminJobCreate from "./pages/admin/AdminJobCreate";
import AdminClients from "./pages/admin/AdminClients";
import AdminServers from "./pages/admin/AdminServers";
import AdminWorkspaces from "./pages/admin/AdminWorkspaces";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminSubscriptionPlans from "./pages/admin/AdminSubscriptionPlans";
import AdminHive from "./pages/admin/AdminHive";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminBilling from "./pages/admin/AdminBilling";
import AdminPricing from "./pages/admin/AdminPricing";
import AdminAuditLogs from "./pages/admin/AdminAuditLogs";
import WorkspaceLayout from "./components/WorkspaceLayout";
import WorkspaceRedirect from "./components/WorkspaceRedirect";
import WorkspaceDashboard from "./pages/workspace/WorkspaceDashboard";
import WorkspaceSettings from "./pages/workspace/WorkspaceSettings";
import WorkspaceClients from "./pages/workspace/WorkspaceClients";
import WorkspaceEmployees from "./pages/workspace/WorkspaceEmployees";
import WorkspaceEmployeeForm from "./pages/workspace/WorkspaceEmployeeForm";
import WorkspaceServers from "./pages/workspace/WorkspaceServers";
import WorkspaceCourtsContainer from "./pages/workspace/WorkspaceCourtsContainer";
import WorkspaceProducts from "./pages/workspace/WorkspaceProducts";
import WorkspaceApiKeys from "./pages/workspace/WorkspaceApiKeys";
import WorkspaceWebhooks from "./pages/workspace/WorkspaceWebhooks";
import WorkspaceTemplates from "./pages/workspace/WorkspaceTemplates";
import WorkspacePayables from "./pages/workspace/WorkspacePayables";
import ClientPortal from "./pages/ClientPortal";

const queryClient = new QueryClient();

// Component to handle navigation audit logging
const AppRoutes = () => {
  useNavigationAudit();

  // Auto-cleanup demo data on app initialization
  React.useEffect(() => {
    autoCleanupDemoData();
  }, []);

  return (
    <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/client-portal" element={<ClientPortal />} />

              {/* Client Routes */}
              <Route path="/" element={<ProtectedRoute><WorkspaceRedirect><Layout /></WorkspaceRedirect></ProtectedRoute>}>
                <Route index element={<Navigate to="/dashboard" replace />} />
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="jobs" element={<Jobs />} />
                <Route path="jobs/new" element={<JobCreate />} />
                <Route path="job-create" element={<Navigate to="/jobs/new" replace />} />
                <Route path="jobs/:jobId" element={<JobDetails />} />
                <Route path="invoices" element={<Invoices />} />
                <Route path="profile" element={<Profile />} />
              </Route>

              {/* Admin Routes */}
              <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="workspaces" element={<AdminWorkspaces />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="subscription-plans" element={<AdminSubscriptionPlans />} />
                <Route path="hive" element={<AdminHive />} />
                <Route path="jobs" element={<AdminJobs />} />
                <Route path="jobs/new" element={<AdminJobCreate />} />
                <Route path="jobs/:jobId" element={<JobDetails />} />
                <Route path="clients" element={<AdminClients />} />
                <Route path="servers" element={<AdminServers />} />
                <Route path="analytics" element={<AdminAnalytics />} />
                <Route path="billing" element={<AdminBilling />} />
                <Route path="pricing" element={<AdminPricing />} />
                <Route path="audit-logs" element={<AdminAuditLogs />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>

              {/* Workspace Routes (for workspace owners) */}
              <Route path="/workspace" element={<ProtectedRoute><WorkspaceLayout /></ProtectedRoute>}>
                <Route index element={<Navigate to="/workspace/dashboard" replace />} />
                <Route path="dashboard" element={<WorkspaceDashboard />} />
                <Route path="jobs" element={<Jobs />} />
                <Route path="jobs/new" element={<JobCreate />} />
                <Route path="jobs/:jobId" element={<JobDetails />} />
                <Route path="clients" element={<WorkspaceClients />} />
                <Route path="employees" element={<WorkspaceEmployees />} />
                <Route path="employees/new" element={<WorkspaceEmployeeForm />} />
                <Route path="employees/:employeeId" element={<WorkspaceEmployeeForm />} />
                <Route path="servers" element={<WorkspaceServers />} />
                <Route path="courts" element={<WorkspaceCourtsContainer />} />
                <Route path="cases" element={<WorkspaceCourtsContainer />} />
                <Route path="products" element={<WorkspaceProducts />} />
                <Route path="api-keys" element={<WorkspaceApiKeys />} />
                <Route path="webhooks" element={<WorkspaceWebhooks />} />
                <Route path="templates" element={<WorkspaceTemplates />} />
                <Route path="payables" element={<WorkspacePayables />} />
                <Route path="analytics" element={<AdminAnalytics />} />
                <Route path="invoices" element={<Invoices />} />
                <Route path="settings" element={<WorkspaceSettings />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <ApiProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ApiProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

createRoot(document.getElementById("root")!).render(<App />);
