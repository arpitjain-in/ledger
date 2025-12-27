import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import EmailOtpLogin from "@/features/auth/components/EmailOtpLogin";
import Dashboard from "@/core/Dashboard";
import Contributor from "@/features/contributors/components/Contributor";
import Expense from "@/features/expenses/components/Expense";
import PendingExpenses from "@/features/expenses/components/PendingExpenses";
import Land from "@/features/land/components/Land";
import Inventory from "@/features/inventory/components/Inventory";
import Settings from "@/features/settings/components/Settings";
import Vendor from "@/features/vendors/components/Vendor";
import Charts from "@/pages/Charts";
import ProtectedRoute from "@/features/auth/components/ProtectedRoute";
import InactivityHandler from "@/shared/components/InactivityHandler";
import Report from "@/features/report/Report";
import Backup from "@/features/backup/components/Backup";

const App: React.FC = () => {
  return (
    <Router>
      <InactivityHandler />
      <Routes>
        <Route path="/login" element={<EmailOtpLogin />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/contributor"
          element={
            <ProtectedRoute>
              <Contributor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/expense"
          element={
            <ProtectedRoute>
              <Expense />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pending-expenses"
          element={
            <ProtectedRoute>
              <PendingExpenses />
            </ProtectedRoute>
          }
        />
        <Route
          path="/charts"
          element={
            <ProtectedRoute>
              <Charts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/land"
          element={
            <ProtectedRoute>
              <Land />
            </ProtectedRoute>
          }
        />
        <Route
          path="/inventory"
          element={
            <ProtectedRoute>
              <Inventory />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/Vendor"
          element={
            <ProtectedRoute>
              <Vendor />
            </ProtectedRoute>
          }
        />
        <Route
          path="/report"
          element={
            <ProtectedRoute>
              <Report />
            </ProtectedRoute>
          }
        />
        <Route
          path="/backup"
          element={
            <ProtectedRoute>
              <Backup />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<EmailOtpLogin />} />
      </Routes>
    </Router>
  );
};

export default App;
