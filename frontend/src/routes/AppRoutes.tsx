import React from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";

import { AppLayout } from "../components/AppLayout";
import { Landing } from "../components/Landing";
import ProtectedRoute from "../components/ProtectedRoute";

// Core Pages (Default Exports)
import Dashboard from "../pages/Dashboard";
import CashFlowForecast from "../pages/CashFlowForecast";
import CreditScore from "../pages/CreditScore";
import AIAssistant from "../pages/AIAssistant";
import Marketplace from "../pages/Marketplace";
import Login from "../pages/Login";

// Modular Pages (Named Exports matching your codebase)
import { Receivables } from "../pages/Receivables";
import { Payables } from "../pages/Payables";
import { Customers } from "../pages/Customers";
import { Analytics } from "../pages/Analytics";
import { Vendors } from "../pages/Vendors";
import { PurchaseOrders } from "../pages/PurchaseOrders";
import { Tax } from "../pages/Tax";
import { Banking } from "../pages/Banking";
import { Payments } from "../pages/Payments";
import { Inventory } from "../pages/Inventory";
import { Documents } from "../pages/Documents";
import { Notifications } from "../pages/Notifications";
import { Workflows } from "../pages/Workflows";
import { Fraud } from "../pages/Fraud";
import { Reports } from "../pages/Reports";
import { Integrations } from "../pages/Integrations";

import type { NavKey } from "../lib/nav";

/* ----------------------------------------------------
   Landing Page
---------------------------------------------------- */
function LandingPage() {
  const navigate = useNavigate();
  return <Landing onEnter={() => navigate("/login")} />;
}

/* ----------------------------------------------------
   Generic Placeholder Page
---------------------------------------------------- */
function PlaceholderPage({ title }: { title: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-white/10 dark:bg-ink-900">
      <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{title}</h1>
      <p className="mt-3 text-slate-500">This module is under development.</p>
    </div>
  );
}

/* ----------------------------------------------------
   Route Configurations
---------------------------------------------------- */
const routes: {
  key: NavKey;
  path: string;
  title: string;
}[] = [
  { key: "dashboard", path: "/dashboard", title: "Dashboard" },
  { key: "assistant", path: "/assistant", title: "AI Assistant" },
  { key: "forecast", path: "/forecast", title: "Cash Flow Forecast" },
  { key: "receivables", path: "/receivables", title: "Receivables" },
  { key: "payables", path: "/payables", title: "Payables" },
  { key: "invoices", path: "/invoices", title: "Invoice Financing" },
  { key: "purchase_orders", path: "/purchase-orders", title: "Purchase Orders" },
  { key: "vendors", path: "/vendors", title: "Vendors" },
  { key: "customers", path: "/customers", title: "Customers" },
  { key: "credit_score", path: "/credit-score", title: "Credit Score" },
  { key: "funding_marketplace", path: "/funding-marketplace", title: "Funding Marketplace" },
  { key: "analytics", path: "/analytics", title: "Analytics" },
  { key: "expenses", path: "/expenses", title: "Expenses" },
  { key: "inventory", path: "/inventory", title: "Inventory Finance" },
  { key: "tax", path: "/tax", title: "Tax Center" },
  { key: "integrations", path: "/integrations", title: "Integrations" },
  { key: "banking", path: "/banking", title: "Banking" },
  { key: "payments", path: "/payments", title: "Payment Gateway" },
  { key: "documents", path: "/documents", title: "Documents" },
  { key: "notifications", path: "/notifications", title: "Notifications" },
  { key: "workflows", path: "/workflows", title: "Workflow Automation" },
  { key: "fraud", path: "/fraud", title: "Fraud Detection" },
  { key: "reports", path: "/reports", title: "Reports" },
];

/* ----------------------------------------------------
   Dashboard Layout Wrapper
---------------------------------------------------- */
function DashboardLayout({
  active,
  children,
}: {
  active: NavKey;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();

  return (
    <AppLayout
      active={active}
      onNavigate={(key: NavKey) => {
        const targetRoute = routes.find((r) => r.key === key);
        if (targetRoute) {
          navigate(targetRoute.path);
        } else {
          navigate(`/${key.replace(/_/g, "-")}`);
        }
      }}
    >
      {children}
    </AppLayout>
  );
}

/* ----------------------------------------------------
   Logout Component
---------------------------------------------------- */
function Logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  return <Navigate to="/login" replace />;
}

/* ----------------------------------------------------
   Inner Router Content (Inside BrowserRouter)
---------------------------------------------------- */
function MainRouterContent() {
  const navigate = useNavigate();

  const renderPage = (key: string, title: string) => {
    const normalizedKey = key.toLowerCase().replace(/-/g, "_");

    switch (normalizedKey) {
      case "dashboard":
        return <Dashboard onNavigate={(r) => navigate(r)} />;

      case "forecast":
      case "cash_flow_forecast":
        return <CashFlowForecast onNavigate={(r) => navigate(r)} />;

      case "credit_score":
        return <CreditScore onNavigate={(r) => navigate(r)} />;

      case "assistant":
      case "ai_assistant":
        return <AIAssistant />;

      case "receivables":
        return <Receivables />;

      case "payables":
      case "expenses":
        return <Payables />;

      case "customers":
        return <Customers />;

      case "analytics":
        return <Analytics />;

      case "invoices":
      case "funding_marketplace":
      case "marketplace":
      case "invoice_financing":
        return <Marketplace />;

      case "vendors":
        return <Vendors />;

      case "purchase_orders":
        return <PurchaseOrders />;

      case "tax":
      case "tax_center":
        return <Tax />;

      case "banking":
        return <Banking />;

      case "payments":
      case "payment_gateway":
        return <Payments />;

      case "inventory":
      case "inventory_finance":
        return <Inventory />;

      case "documents":
        return <Documents />;

      case "notifications":
        return <Notifications />;

      case "workflows":
      case "workflow_automation":
        return <Workflows />;

      case "fraud":
      case "fraud_detection":
        return <Fraud />;

      case "reports":
        return <Reports />;

      case "integrations":
        return <Integrations />;

      default:
        console.warn("Unhandled route key, falling back to placeholder:", key);
        return <PlaceholderPage title={title} />;
    }
  };

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />

      {/* Main Authenticated Dashboard Pages */}
      {routes.map((route) => (
        <Route
          key={route.path}
          path={route.path}
          element={
            <ProtectedRoute>
              <DashboardLayout active={route.key}>
                {renderPage(route.key, route.title)}
              </DashboardLayout>
            </ProtectedRoute>
          }
        />
      ))}

      {/* Direct Path Aliases */}
      <Route path="/credit_score" element={<Navigate to="/credit-score" replace />} />
      <Route path="/cash-flow-forecast" element={<Navigate to="/forecast" replace />} />
      <Route path="/purchase_orders" element={<Navigate to="/purchase-orders" replace />} />
      <Route path="/funding_marketplace" element={<Navigate to="/funding-marketplace" replace />} />

      {/* Sub-routes */}
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <DashboardLayout active="dashboard">
              <PlaceholderPage title="Settings" />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <DashboardLayout active="dashboard">
              <PlaceholderPage title="Profile" />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/invoices/new"
        element={
          <ProtectedRoute>
            <DashboardLayout active="invoices">
              <PlaceholderPage title="Create Invoice" />
            </DashboardLayout>
          </ProtectedRoute>
        }
      />

      <Route path="/logout" element={<Logout />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

/* ----------------------------------------------------
   Root Application Router
---------------------------------------------------- */
export default function AppRoutes() {
  return (
    <BrowserRouter>
      <MainRouterContent />
    </BrowserRouter>
  );
}