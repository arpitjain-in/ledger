import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import EmailOtpLogin from "./components/EmailOtpLogin";
import Dashboard from "./pages/Dashboard";
import Contributor from "./pages/Contributor";
import Expense from "./pages/Expense";
import Land from "./pages/Land";
import Inventory from "./pages/Inventory";
import Settings from "./pages/Settings";
import Vendor from "./pages/Vendor";
import ProtectedRoute from "./ProtectedRoute";

const App: React.FC = () => {
  return (
    <Router>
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
        <Route path="*" element={<EmailOtpLogin />} />
      </Routes>
    </Router>
  );
};

export default App;
