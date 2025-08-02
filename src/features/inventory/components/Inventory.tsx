import React, { useState } from "react";
import CreateCustomerForm, { Customer } from "./CreateCustomerForm";
import PlotList, { Plot } from "./PlotList";
import PlotAllocation from "./PlotAllocation";
import { useNavigate } from "react-router-dom";
import "@/shared/styles/PageStyles.css";


type Payment = {
  plotId: string;
  amount: number;
};

const Inventory: React.FC = () => {
  const navigate = useNavigate();

  // State for customers and plots
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [plots, setPlots] = useState<Plot[]>([
    { id: "1", number: "P-101", size: "1000 sqft" },
    { id: "2", number: "P-102", size: "1200 sqft" },
    { id: "3", number: "P-103", size: "900 sqft" },
  ]);
  const [payments, setPayments] = useState<Payment[]>([
    { plotId: "1", amount: 50000 },
    { plotId: "2", amount: 30000 },
    // Add more as needed
  ]);
  const [activeTab, setActiveTab] = useState<'customer' | 'plots' | 'allocation'>("customer");

  // Handlers
  const handleCustomerCreated = (customer: Customer) => {
    setCustomers((prev) => [...prev, customer]);
  };

  const handleAllocate = (customerId: string, plotIds: string[]) => {
    setPlots((prev) =>
      prev.map((plot) =>
        plotIds.includes(plot.id)
          ? { ...plot, allocatedTo: customers.find((c) => c.customerid === customerId)?.fullname }
          : plot
      )
    );
  };

  // Add payment for a plot (for demo, just increments by 10k)
  const handleAddPayment = (plotId: string) => {
    setPayments((prev) => {
      const existing = prev.find((p) => p.plotId === plotId);
      if (existing) {
        return prev.map((p) =>
          p.plotId === plotId ? { ...p, amount: p.amount + 10000 } : p
        );
      } else {
        return [...prev, { plotId, amount: 10000 }];
      }
    });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Inventory Management</h1>
        <button onClick={() => navigate("/dashboard")} className="back-button">
          Back to Dashboard
        </button>
      </div>
      <div className="page-content">
        <div className="tab-container">
          <div className="tab-buttons">
            <button
              className={`tab-button ${activeTab === 'customer' ? 'active' : ''}`}
              onClick={() => setActiveTab('customer')}
            >
              Create Customer
            </button>
            <button
              className={`tab-button ${activeTab === 'plots' ? 'active' : ''}`}
              onClick={() => setActiveTab('plots')}
            >
              Plots List
            </button>
            <button
              className={`tab-button ${activeTab === 'allocation' ? 'active' : ''}`}
              onClick={() => setActiveTab('allocation')}
              disabled={customers.length === 0 || plots.filter(p => !p.allocatedTo).length === 0}
            >
              Plot Allocation
            </button>
          </div>
          <div className="tab-content">
            <div className={activeTab === 'customer' ? 'active' : ''}>
              {activeTab === 'customer' && (
                <>
                  <CreateCustomerForm onCustomerCreated={handleCustomerCreated} />
                </>
              )}
            </div>
            <div className={activeTab === 'plots' ? 'active' : ''}>
              {activeTab === 'plots' && (
                <PlotList
                  plots={plots}
                  payments={payments}
                  onAddPayment={handleAddPayment}
                />
              )}
            </div>
            <div className={activeTab === 'allocation' ? 'active' : ''}>
              {activeTab === 'allocation' && (
                <PlotAllocation
                  customers={customers}
                  plots={plots}
                  onAllocate={handleAllocate}
                  onClose={() => setActiveTab('plots')}
                />
              )}
            </div>
          </div>
        </div>
      </div>
      <style>{`
        .tab-container {
          margin-bottom: 24px;
        }
        .tab-buttons {
          display: flex;
          gap: 8px;
          margin-bottom: 0;
        }
        .tab-button {
          padding: 8px 20px;
          border: none;
          background: #f0f0f0;
          cursor: pointer;
          border-radius: 6px 6px 0 0;
          font-weight: 500;
          font-size: 16px;
          transition: background 0.2s, color 0.2s;
        }
        .tab-button.active {
          background: #fff;
          border-bottom: 2px solid #1976d2;
          color: #1976d2;
        }
        .tab-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .tab-content > div {
          display: none;
        }
        .tab-content > .active {
          display: block;
        }
      `}</style>
    </div>
  );
};

export default Inventory;