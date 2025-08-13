import React, { useState, useEffect } from "react";
import CreateCustomerForm, { Customer } from "./CreateCustomerForm";
import PlotList from "./PlotList";
import PlotAllocation from "./PlotAllocation";
import AddPlotForm from "./AddPlotForm";
import { useNavigate } from "react-router-dom";
import "@/shared/styles/PageStyles.css";
import { supabase } from "../../../core/supabaseClient";
import { Plot } from "../types";

const Inventory: React.FC = () => {
  const navigate = useNavigate();

  // State for customers
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [plots, setPlots] = useState<Plot[]>([]);
  const [activeTab, setActiveTab] = useState<'customer' | 'plots' | 'allocation' | 'add-plot'>("customer");
  const [loading, setLoading] = useState(true);

  // Fetch available plots and customers on component mount
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        // Fetch plots with their allocations
        const { data: plotsData, error: plotsError } = await supabase
          .from('plots')
          .select(`
            *,
            plotallocations (
              *,
              customers (
                fullname,
                customerid
              )
            )
          `);

        if (plotsError) {
          console.error('Error fetching plots:', plotsError);
        } else if (plotsData) {
          // Transform the data to match the Plot interface
          const formattedPlots: Plot[] = plotsData.map(plot => {
            // Check if the plot has allocations
            const hasAllocation = plot.plotallocations && plot.plotallocations.length > 0;
            let customerName = '';
            let customerId = '';
            
            if (hasAllocation) {
              const allocation = plot.plotallocations[0]; // Get the first allocation
              if (allocation.customers && allocation.customers.fullname) {
                customerName = allocation.customers.fullname;
                customerId = allocation.customers.customerid;
              }
            }
            
            // Parse price to ensure it's a number (using sqftprice instead of price)
            const price = typeof plot.sqftprice === 'number' 
              ? plot.sqftprice 
              : (typeof plot.sqftprice === 'string' ? parseFloat(plot.sqftprice) : undefined);
              
            return {
              id: plot.plotid,
              number: plot.plotnumber || plot.number || '',
              size: plot.size || '',
              allocatedTo: customerName || '',
              customerId: customerId || '',
              price: price
            };
          });
          
          setPlots(formattedPlots);
        }
        
        // Fetch customers
        const { data: customersData, error: customersError } = await supabase
          .from('customers')
          .select('*');
          
        if (customersError) {
          console.error('Error fetching customers:', customersError);
        } else if (customersData) {
          setCustomers(customersData);
        }
      } catch (error) {
        console.error('Error in fetchData:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // Handlers
  const handleCustomerCreated = (customer: Customer) => {
    setCustomers((prev) => [...prev, customer]);
  };
  
  const handlePlotAdded = (plot: Plot) => {
    setPlots((prev) => [...prev, plot]);
  };

  const handleAllocate = async (customerId: string, plotIds: string[]) => {
    try {
      const customerName = customers.find(c => c.customerid === customerId)?.fullname || 'Unknown';
      const allocationDate = new Date().toISOString();
      
      // First determine the plot table's primary key field
      const { data: plotData, error: fetchError } = await supabase
        .from('plots')
        .select('*')
        .limit(1);
      
      if (fetchError) {
        console.error('Error fetching plot structure:', fetchError);
        alert("Failed to determine database structure");
        return;
      }
      
      // Log the table structure to help troubleshoot
      console.log("Plot table structure:", plotData && plotData[0] ? Object.keys(plotData[0]) : "No data");
      
      // Create allocation records in the database
      const allocationPromises = plotIds.map(async (plotId) => {
        // Create a new allocation record
        const { data, error } = await supabase
          .from('plotallocations')
          .insert({
            customerid: customerId,
            plotid: plotId, // This is expected in plotallocations table
            allocationdate: allocationDate,
          })
          .select();
        
        if (error) {
          console.error(`Error creating plot allocation for plot ${plotId}:`, error);
          return { success: false, plotId, error };
        }
        
        return { success: true, plotId, allocationData: data[0] };
      });
      
      // Wait for all allocations to complete
      const results = await Promise.all(allocationPromises);
      
      // Check for any failures
      const failures = results.filter(r => !r.success);
      if (failures.length > 0) {
        console.error(`Failed to allocate ${failures.length} plots:`, failures);
      }
      
      // Update local state to reflect changes
      setPlots((prev) =>
        prev.map((plot) =>
          plotIds.includes(plot.id)
            ? { ...plot, allocatedTo: customerName, customerId: customerId }
            : plot
        )
      );
      
      // Show success message and close the allocation form
      alert(`Successfully allocated ${plotIds.length} plot(s) to ${customerName}`);
      setActiveTab('plots');
    } catch (error) {
      console.error('Error in handleAllocate:', error);
      alert('Failed to allocate plots. Please try again.');
    }
  };

  // Add payment for a plot
  const handleAddPayment = async (plotId: string) => {
    try {
      // Find the allocation ID for this plot
      const { data: allocations, error: allocationError } = await supabase
        .from('plotallocations')
        .select('*')
        .eq('plotid', plotId)
        .single();

      if (allocationError) {
        console.error('Error finding allocation for payment:', allocationError);
        return;
      }

      // Create a new payment record
      const { error: paymentError } = await supabase
        .from('payments')
        .insert({
          allocationid: allocations.id,
          customerid: allocations.customerid,
          amount: 10000, // Default amount
          payment_date: new Date().toISOString(),
          paymentmethod: 'Cash', // Default payment method
        });

      if (paymentError) {
        console.error('Error creating payment:', paymentError);
      }
    } catch (error) {
      console.error('Error in handleAddPayment:', error);
    }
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
        {loading ? (
          <div className="loading-container" style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "50px 0"
          }}>
            <div className="loading-spinner" style={{
              textAlign: "center",
              color: "#6366f1",
              fontSize: "16px",
              fontWeight: "500"
            }}>
              <div style={{
                border: "4px solid #f3f3f3",
                borderTop: "4px solid #6366f1",
                borderRadius: "50%",
                width: "40px",
                height: "40px",
                animation: "spin 1s linear infinite",
                margin: "0 auto 10px"
              }}></div>
              Loading data...
              <style>{`
                @keyframes spin {
                  0% { transform: rotate(0deg); }
                  100% { transform: rotate(360deg); }
                }
              `}</style>
            </div>
          </div>
        ) : (
          <div className="tab-container">
            <div className="tab-buttons">
              <button
                className={`tab-button ${activeTab === 'customer' ? 'active' : ''}`}
                onClick={() => setActiveTab('customer')}
              >
                Create Customer
              </button>
              <button
                className={`tab-button ${activeTab === 'add-plot' ? 'active' : ''}`}
                onClick={() => setActiveTab('add-plot')}
              >
                Add Plot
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
              <div className={activeTab === 'add-plot' ? 'active' : ''}>
                {activeTab === 'add-plot' && (
                  <AddPlotForm onPlotAdded={handlePlotAdded} />
                )}
              </div>
              <div className={activeTab === 'plots' ? 'active' : ''}>
                {activeTab === 'plots' && (
                  <PlotList 
                    plots={plots}
                    onAddPayment={handleAddPayment} 
                  />
                )}
              </div>
              <div className={activeTab === 'allocation' ? 'active' : ''}>
                {activeTab === 'allocation' && (
                  <PlotAllocation
                    customers={customers}
                    plots={plots.filter(p => !p.allocatedTo)} // Only show unallocated plots
                    onAllocate={handleAllocate}
                    onClose={() => setActiveTab('plots')}
                  />
                )}
              </div>
            </div>
          </div>
        )}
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
