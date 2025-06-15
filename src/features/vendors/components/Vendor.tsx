import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/core/supabaseClient';
import '@/shared/styles/PageStyles.css';

interface Vendor {
  id: number;
  name: string;
}

interface Expense {
  id: number;
  purpose: string;
  amount: number;
  date: string;
  paid_to: number;
  paymentMode: 'Cash' | 'Bank';
}

const Vendor: React.FC = () => {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [vendorExpenses, setVendorExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [expensesLoading, setExpensesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('VendorListTable')
        .select('*')
        .neq('type', 'Land Seller')
        .order('name');

      if (error) throw error;
      setVendors(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while fetching vendors');
    } finally {
      setLoading(false);
    }
  };

  const fetchVendorExpenses = async (vendor: Vendor) => {
    try {
      setExpensesLoading(true);
      const { data, error } = await supabase
        .from('ExpenseTable')
        .select('*')
        .eq('paid_to', vendor.name)
        .order('date', { ascending: false });

      if (error) throw error;
      setVendorExpenses(data || []);
      setSelectedVendor(vendor);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred while fetching expenses');
    } finally {
      setExpensesLoading(false);
    }
  };

  const closeExpensesPanel = () => {
    setSelectedVendor(null);
    setVendorExpenses([]);
  };

  const renderExpensesList = () => {
    if (expensesLoading) {
      return <div className="status-message">Loading expenses...</div>;
    }
    
    if (vendorExpenses.length === 0) {
      return <div className="status-message">No expenses found for this vendor</div>;
    }
    
    const totalExpenses = vendorExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    const cashExpenses = vendorExpenses
      .filter(expense => expense.paymentMode === 'Cash')
      .reduce((sum, expense) => sum + expense.amount, 0);
    const bankExpenses = vendorExpenses
      .filter(expense => expense.paymentMode === 'Bank')
      .reduce((sum, expense) => sum + expense.amount, 0);
    
    return (
      <div className="expenses-list">
        <div className="expenses-total">
          <div className="total-amount">
            <span className="total-label">Total Expenses</span>
            <span className="total-value">₹{totalExpenses.toLocaleString()}</span>
          </div>
          <div className="payment-mode-breakdown">
            <div className="payment-mode-item cash">
              <div className="mode-icon">💵</div>
              <div className="mode-details">
                <span className="mode-label">Cash</span>
                <span className="mode-amount">₹{cashExpenses.toLocaleString()}</span>
              </div>
            </div>
            <div className="payment-mode-item bank">
              <div className="mode-icon">🏦</div>
              <div className="mode-details">
                <span className="mode-label">Bank</span>
                <span className="mode-amount">₹{bankExpenses.toLocaleString()}</span>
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
        <h1>Vendor Management</h1>
        <button onClick={() => navigate("/dashboard")} className="back-button">
          Back to Dashboard
        </button>
      </div>
      <div className="page-content">
        {loading ? (
          <div className="status-message">Loading vendors...</div>
        ) : error ? (
          <div className="status-message error">{error}</div>
        ) : (
          <div className="data-container">
            <div className="vendor-list">
              {vendors.length === 0 ? (
                <div className="status-message">No vendors found</div>
              ) : (
                vendors.map((vendor) => (
                  <div 
                    key={vendor.id} 
                    className={`vendor-card ${selectedVendor?.id === vendor.id ? 'selected' : ''}`}
                    onClick={() => fetchVendorExpenses(vendor)}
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
            
            <div className={`expenses-section ${selectedVendor ? 'open' : ''}`}>
              {selectedVendor && (
                <>
                  <div className="expenses-header">
                    <h2>
                      <span className="vendor-name">{selectedVendor.name}</span>
                      <span className="section-label">Expenses</span>
                    </h2>
                    <button 
                      onClick={closeExpensesPanel} 
                      className="close-panel" 
                      aria-label="Close panel"
                    >
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  </div>
                  <div className="expenses-content">
                    {renderExpensesList()}
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Vendor;