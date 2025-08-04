import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/core/supabaseClient";
import AddLandDetailsForm from "./AddLandDetailsForm";
import dayjs from "dayjs";
import "@/shared/styles/PageStyles.css";
import "./Land.css";
import ConfirmDialog from "@/shared/components/ConfirmDialog";

interface Vendor {
  id: number;
  name: string;
}

interface LandDetails {
  id: number;
  area_in_beega: number;
  area_in_sqft: number;
  price: number;
  address: string;
  remark: string;
  seller_id: number;
  purchased_dt: string;
}

interface Expense {
  id: number;
  purpose: string;
  amount: number;
  date: string;
  paid_to: number;
  payment_mode: "Cash" | "Bank";
}

const Land: React.FC = () => {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [vendorExpenses, setVendorExpenses] = useState<Expense[]>([]);
  const [landDetails, setLandDetails] = useState<LandDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingLand, setEditingLand] = useState<LandDetails | null>(null);
  const [activeTab, setActiveTab] = useState<'land' | 'expenses'>('land');
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    landId: number | null;
  }>({
    isOpen: false,
    landId: null,
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("VendorListTable")
        .select("*")
        .eq("type", "Land Seller")
        .order("name");

      if (error) throw error;
      setVendors(data || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while fetching vendors"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchLandDetail = async (vendor: Vendor) => {
    try {
      setExpensesLoading(true);
      const { data, error } = await supabase
        .from("LandDetailTable")
        .select("*")
        .eq("seller_id", vendor.id)
        .order("purchased_dt", { ascending: false });

      if (error) throw error;
      setLandDetails(data || []);
      setSelectedVendor(vendor);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while fetching land details"
      );
    } finally {
      setExpensesLoading(false);
    }
  };

  const fetchVendorExpenses = async (vendor: Vendor) => {
    try {
      setExpensesLoading(true);
      const { data, error } = await supabase
        .from("ExpenseTable")
        .select("*")
        .eq("paid_to", vendor.name)
        .order("date", { ascending: false });

      if (error) throw error;
      setVendorExpenses(data || []);
      setSelectedVendor(vendor);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An error occurred while fetching expenses"
      );
    } finally {
      setExpensesLoading(false);
    }
  };

  const closeExpensesPanel = () => {
    setSelectedVendor(null);
    setLandDetails([]);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(amount);
  };

  const formatNumber = (value: number | null | undefined): string => {
    return value?.toLocaleString() ?? "0";
  };

  const formatDate = (dateString: string) => {
    return dayjs(dateString).format("DD MMM YYYY");
  };

  const handleEdit = (land: LandDetails) => {
    setEditingLand(land);
    setShowAddForm(true);
  };

  const handleDeleteClick = (landId: number) => {
    setDeleteConfirm({ isOpen: true, landId });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm.landId) return;

    setLoading(true);
    setError(null);

    const { error: deleteError } = await supabase
      .from("LandDetailTable")
      .delete()
      .eq("id", deleteConfirm.landId);

    if (deleteError) {
      setError("Failed to delete land detail: " + deleteError.message);
    } else {
      setSuccessMessage("Land detail deleted successfully");
      setTimeout(() => setSuccessMessage(null), 3000);
      if (selectedVendor) {
        fetchLandDetail(selectedVendor);
      }
    }

    setDeleteConfirm({ isOpen: false, landId: null });
    setLoading(false);
  };

  const handleDeleteCancel = () => {
    setDeleteConfirm({ isOpen: false, landId: null });
  };

  const handleFormSuccess = () => {
    setShowAddForm(false);
    setEditingLand(null);
    if (selectedVendor) {
      fetchLandDetail(selectedVendor);
    }
  };

  const renderLandDetail = () => {
    if (expensesLoading) {
      return <div className="status-message">Loading land details...</div>;
    }

    if (landDetails.length === 0) {
      return (
        <div className="status-message">
          No land details found for this seller
        </div>
      );
    }

    return (
      <div className="expenses-list">
        {landDetails.map((land) => (
          <div key={land.id} className="expense-item">
            <div className="expense-info">
              <div className="land-details">
                <span>
                  <strong>Area In Bheega:</strong> {formatNumber(land.area_in_beega)} Bheega
                </span>
                <span>
                  <strong>Area In Sqft:</strong> {formatNumber(land.area_in_sqft)} sq.ft
                </span>
                <span>
                  <strong>Price:</strong> {formatCurrency(land.price)}
                </span>
                <span>
                  <strong>Purchase Date:</strong>{" "}
                  {formatDate(land.purchased_dt)}
                </span>
                <span>
                  <strong>Address:</strong> {land.address || "N/A"}
                </span>
                <span>
                  <strong>Remark:</strong> {land.remark || "N/A"}
                </span>
              </div>
            </div>
            <div className="action-buttons">
              <button
                onClick={() => handleEdit(land)}
                className="edit-btn"
                title="Edit land details"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>
              <button
                onClick={() => handleDeleteClick(land.id)}
                className="delete-btn"
                title="Delete land details"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 6h18"></path>
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderExpensesList = () => {
    if (expensesLoading) {
      return <div className="status-message">Loading expenses...</div>;
    }

    if (vendorExpenses.length === 0) {
      return (
        <div className="status-message">No expenses found for this vendor</div>
      );
    }

    const totalExpenses = vendorExpenses.reduce(
      (sum, expense) => sum + expense.amount,
      0
    );
    const cashExpenses = vendorExpenses
      .filter((expense) => expense.payment_mode === "Cash")
      .reduce((sum, expense) => sum + expense.amount, 0);
    const bankExpenses = vendorExpenses
      .filter((expense) => expense.payment_mode === "Bank")
      .reduce((sum, expense) => sum + expense.amount, 0);

    return (
      <div className="expenses-list">
        <div className="expenses-total">
          <div className="total-amount">
            <span className="total-label">Total Expenses</span>
            <span className="total-value">
              ₹{totalExpenses.toLocaleString()}
            </span>
          </div>
          <div className="payment-mode-breakdown">
            <div className="payment-mode-item cash">
              <div className="mode-icon">💵</div>
              <div className="mode-details">
                <span className="mode-label">Cash</span>
                <span className="mode-amount">
                  ₹{cashExpenses.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="payment-mode-item bank">
              <div className="mode-icon">🏦</div>
              <div className="mode-details">
                <span className="mode-label">Bank</span>
                <span className="mode-amount">
                  ₹{bankExpenses.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </div>
        {vendorExpenses.map((expense) => (
          <div key={expense.id} className="expense-item">
            <div className="expense-info">
              <div className="expense-purpose">{expense.purpose}</div>
              <div className="expense-date">
                {new Date(expense.date).toLocaleDateString()}
              </div>
            </div>
            <div className="expense-amount">₹{expense.amount}</div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="header-left">
          <h1>Land Management</h1>
          <div className="header-actions">
            <button
              className="add-button"
              onClick={() => {
                setEditingLand(null);
                setShowAddForm(true);
              }}
            >
              + Add Land Details
            </button>
            <button
              onClick={() => navigate("/dashboard")}
              className="back-button"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>

      {successMessage && (
        <div className="success-message">{successMessage}</div>
      )}

      <div className="page-content">
        {loading ? (
          <div className="status-message">Loading land sellers...</div>
        ) : error ? (
          <div className="status-message error">{error}</div>
        ) : (
          <div className="data-container">
            <div className="vendor-list">
              {vendors.length === 0 ? (
                <div className="status-message">No land sellers found</div>
              ) : (
                vendors.map((vendor) => (
                  <div
                    key={vendor.id}
                    className={`vendor-card ${
                      selectedVendor?.id === vendor.id ? "selected" : ""
                    }`}
                    onClick={() => {
                      fetchLandDetail(vendor);
                      fetchVendorExpenses(vendor);
                    }}
                  >
                    <div className="data-item">
                      <div className="data-main">
                        <h3>{vendor.name}</h3>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className={`expenses-section ${selectedVendor ? "open" : ""}`}>
              {selectedVendor && (
                <>
                  <div className="expenses-header">
                    <h2>
                      <span className="vendor-name">{selectedVendor.name}</span>
                      <span className="section-label">Details</span>
                    </h2>
                    <button
                      onClick={closeExpensesPanel}
                      className="close-panel"
                      aria-label="Close panel"
                    >
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M18 6L6 18"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <path
                          d="M6 6L18 18"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                  <div className="expenses-content">
                    <div className="tab-container">
                      <div className="tab-buttons">
                        <button 
                          className={`tab-button ${activeTab === 'land' ? 'active' : ''}`}
                          onClick={() => setActiveTab('land')}
                        >
                          Land Details
                        </button>
                        <button 
                          className={`tab-button ${activeTab === 'expenses' ? 'active' : ''}`}
                          onClick={() => setActiveTab('expenses')}
                        >
                          Expenses
                        </button>
                      </div>
                      <div className="tab-content">
                        <div className={`${activeTab === 'land' ? 'active' : ''}`}>
                          {renderLandDetail()}
                        </div>
                        <div className={`${activeTab === 'expenses' ? 'active' : ''}`}>
                          {renderExpensesList()}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
        {showAddForm && (
          <AddLandDetailsForm
            onClose={() => setShowAddForm(false)}
            onSuccess={handleFormSuccess}
            initialData={editingLand}
          />
        )}
      </div>
      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        title="Delete Expense"
        message="Are you sure you want to delete this land detail? This action cannot be undone."
        onConfirm={handleDeleteConfirm}
        onCancel={handleDeleteCancel}
      />
    </div>
  );
};

export default Land;
