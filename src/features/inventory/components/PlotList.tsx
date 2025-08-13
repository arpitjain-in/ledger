import React, { useState, useEffect } from "react";
import { supabase } from "../../../core/supabaseClient";
import { Plot, PlotListProps } from "../types";
import "./PlotList.mobile.css"; // Import mobile-specific styles

interface Payment {
  plotId: string;
  amount: number;
  totalAmount?: number; // Total payments made for this plot
  date?: string;        // Date of the latest payment
  formattedDate?: string; // Formatted date for display
}

const PlotList: React.FC<PlotListProps> = ({ plots: propPlots, payments: propPayments, onAddPayment }) => {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [numberFilter, setNumberFilter] = useState<string>("");
  const [plots, setPlots] = useState<Plot[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // Verify Supabase client on initial render
  useEffect(() => {
    // Check if supabase client is initialized
    if (!supabase) {
      console.error('Supabase client is not initialized!');
      setError('Database connection error. Please check your configuration.');
    } else {
      console.log('Supabase client is initialized');
    }
  }, []);
  
  // Price editing states
  const [editingPlotId, setEditingPlotId] = useState<string | null>(null);
  const [editingPrice, setEditingPrice] = useState<string>("");
  const [savingPrice, setSavingPrice] = useState<boolean>(false);
  
  // Payment form states
  const [paymentPlotId, setPaymentPlotId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [savingPayment, setSavingPayment] = useState<boolean>(false);
  
  useEffect(() => {
    async function fetchPlots() {
      setLoading(true);
      try {
        console.log('Starting data fetch process...');
        
        // Fetch plots with their allocations and customer information in a single query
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
          console.error('Error fetching plots with allocations:', plotsError);
          // Check if it's an auth error
          if (plotsError.message && plotsError.message.includes('auth')) {
            console.error('There may be an authentication issue with Supabase');
            setError('Authentication error with database. Please check your credentials.');
          } else {
            setError(`Database error: ${plotsError.message}`);
          }
        } else {
          console.log('Plots data with allocations:', plotsData?.length || 0, 'plots found');
          
          if (!plotsData || plotsData.length === 0) {
            console.warn('No plots data returned from Supabase - check your table');
          } else {
            // Debug raw plot data
            console.log('Raw plot data structure:', plotsData[0]);
            console.log('Plot data array length:', plotsData.length);
            console.log('First plot ID:', plotsData[0]?.id || plotsData[0]?.plotid || 'unknown');
            console.log('First plot JSON:', JSON.stringify(plotsData[0], null, 2));
          }
          
          console.log('Starting to transform plot data...');
          
          // Transform the data to match the Plot interface
          const transformedPlots = plotsData.map((plot: any) => {
            console.log('Processing raw plot:', plot);
            
            // Check if the plot has allocations
            const hasAllocation = plot.plotallocations && plot.plotallocations.length > 0;
            let customerName = '';
            let plotId = '';
            
            // Ensure we get the correct ID
            if (plot.id) {
              plotId = plot.id;
            } else if (plot.plotid) {
              plotId = plot.plotid;
            } else if (plot.plot_id) {
              plotId = plot.plot_id;
            }
            
            console.log(`Processing plot: ID=${plotId}, Number=${plot.plotnumber || plot.number || 'unknown'}`);
            
            if (hasAllocation) {
              const allocation = plot.plotallocations[0]; // Get the first allocation
              if (allocation.customers && allocation.customers.fullname) {
                customerName = allocation.customers.fullname;
              }
            }
            
            // Parse price to ensure it's a number (now using sqftprice instead of price)
            const price = typeof plot.sqftprice === 'number' 
              ? plot.sqftprice 
              : (typeof plot.sqftprice === 'string' ? parseFloat(plot.sqftprice) : undefined);
            
            const transformedPlot = {
              id: plotId,
              number: plot.plotnumber || plot.number || '',
              size: plot.size || '',
              allocatedTo: customerName,
              price: price
            };
            
            console.log('Transformed plot:', transformedPlot);
            return transformedPlot;
          });
          
          console.log('All transformed plots:', transformedPlots);
          console.log(`Transformed ${transformedPlots.length} plots, with ${transformedPlots.filter(p => p.allocatedTo).length} allocated`);
          
          setPlots(transformedPlots);
        }
        
        // Fetch payments data from payments table with plotid and customerid from plotallocations
        console.log('Fetching payments data with plot info from allocations');
        
        // Fetch payments data with inner join to plotallocations
        // Using !inner to specify an inner join, ensuring we only get payments with valid allocations
        // Foreign key relationships in Supabase can be either objects or arrays depending on cardinality
        const { data: paymentsData, error: paymentsError } = await supabase
          .from('payments')
          .select(`
            paymentid,
            amount,
            paymentdate,
            paymentmethod,
            createdat,
            allocationid,
            plotallocations!inner (
              plotid,
              customerid
            )
          `)
          .order('createdat', { ascending: false }); // Order by created timestamp to ensure we get the latest payments first
        
        console.log('SQL Query explanation: Fetching payments with inner join to plotallocations');
        
        if (paymentsError) {
          console.error('Error fetching payments:', paymentsError);
        } else {
          console.log('Payments found:', paymentsData?.length || 0);
          
          if (!paymentsData || paymentsData.length === 0) {
            console.warn('No payment data returned - check your database for payment records');
          } else {
            // Detailed debugging for payment data structure
            console.log('First payment record structure:', paymentsData[0]);
            console.log('First payment record (JSON):', JSON.stringify(paymentsData[0], null, 2));
            console.log('Type of plotallocations:', typeof paymentsData[0].plotallocations);
            console.log('Is plotallocations an Array:', Array.isArray(paymentsData[0].plotallocations));
            
            try {
              console.log('plotallocations value:', JSON.stringify(paymentsData[0].plotallocations, null, 2));
            } catch (err) {
              console.error('Error stringifying plotallocations:', err);
            }
            
            // Store payment dates for better display in the UI
            // const paymentDates: Record<string, string> = {};
            
            // Extract and log the plotid and customerid to confirm structure
            const firstPayment = paymentsData[0];
            const samplePlotId = Array.isArray(firstPayment.plotallocations) 
              ? firstPayment.plotallocations[0]?.plotid 
              : (firstPayment.plotallocations as any)?.plotid;
            
            console.log('Sample plotId extracted:', samplePlotId);
            console.log('Sample plotallocations structure for reference:', 
                        Array.isArray(firstPayment.plotallocations)
                          ? 'Array - access with payment.plotallocations[0].plotid' 
                          : 'Object - access with payment.plotallocations.plotid');
          }
          
          // Process the payments by plot
          const paymentsByPlot: Record<string, number> = {};
          const latestPaymentByPlot: Record<string, { amount: number, date: string }> = {};
          const paymentDates: Record<string, string> = {}; // Store latest payment date for each plot
          
          // Group payments by plot ID
          const paymentsByPlotId: Record<string, any[]> = {};
          
          console.log('Raw payments data structure:', paymentsData && paymentsData.length > 0 ? paymentsData[0] : 'No payment data');
          
          paymentsData?.forEach(payment => {
            // Get plotId from the nested plotallocations relationship
            // Handle plotallocations regardless of whether it's an object or array
            let plotId, customerId;
            
            if (payment.plotallocations) {
              if (Array.isArray(payment.plotallocations)) {
                // If it's an array (as per TypeScript type), use the first element
                plotId = payment.plotallocations[0]?.plotid;
                customerId = payment.plotallocations[0]?.customerid;
              } else {
                // If it's an object (as per runtime observation)
                // Use type assertion to handle the TypeScript type mismatch
                const plotAlloc = payment.plotallocations as any;
                plotId = plotAlloc.plotid;
                customerId = plotAlloc.customerid;
              }
            }
            
            // Make sure plotId is a string for consistent comparison
            if (plotId) {
              plotId = String(plotId);
            }

            // Log detailed payment info for debugging
            console.log('Processing payment:', {
              paymentId: payment.paymentid,
              amount: payment.amount,
              allocationId: payment.allocationid,
              plotId: plotId,
              customerId: customerId,
              rawPlotAllocations: payment.plotallocations,
              isArray: Array.isArray(payment.plotallocations) // Show the raw data to understand structure
            });
            
            // Skip if no plot ID
            if (!plotId) {
              console.warn('Skipping payment due to missing plotId:', payment);
              return;
            }
            
            // Initialize array if doesn't exist
            if (!paymentsByPlotId[plotId]) {
              paymentsByPlotId[plotId] = [];
            }
            
            // Add payment to the array
            paymentsByPlotId[plotId].push(payment);
          });
          
          // Process each plot's payments
          Object.entries(paymentsByPlotId).forEach(([plotId, plotPayments]) => {
            console.log(`Processing payments for plot ${plotId}:`, plotPayments.length);
            
            // Sort payments by date descending to get the latest first
            // Prioritize createdat timestamp for accurate sorting
            const sortedPayments = [...plotPayments].sort((a, b) => {
              // Always use createdat for most accurate timestamp if available
              const dateA = new Date(a.createdat || a.paymentdate || 0).getTime();
              const dateB = new Date(b.createdat || b.paymentdate || 0).getTime();
              return dateB - dateA;
            });
            
            // Log the sorted payments to verify correct ordering
            console.log(`Sorted payments for plot ${plotId}:`, 
              sortedPayments.map(p => ({
                id: p.paymentid,
                date: p.createdat || p.paymentdate,
                amount: p.amount
              }))
            );
            
            // Calculate total payments for this plot
            let totalAmount = 0;
            
            sortedPayments.forEach(payment => {
              // Ensure amount is properly parsed as a number
              const amountRaw = payment.amount;
              let amount = 0;
              
              if (typeof amountRaw === 'number') {
                amount = amountRaw;
              } else if (typeof amountRaw === 'string') {
                amount = parseFloat(amountRaw) || 0;
              }
              
              console.log(`Adding payment amount: ${amount} for plot ${plotId}`);
              totalAmount += amount;
            });
            
            // Store the data
            paymentsByPlot[plotId] = totalAmount;
            console.log(`Total payments for plot ${plotId}: ₹${totalAmount}`);
            
            // Get the latest payment (first in sorted array)
            if (sortedPayments.length > 0) {
              // Double check we're getting the right payment (should be the most recent by createdat)
              const latestPayment = sortedPayments[0];
              
              // Verify this is truly the latest payment
              console.log(`Selected latest payment ID: ${latestPayment.paymentid}, created: ${latestPayment.createdat}, date: ${latestPayment.paymentdate}`);
              
              // Properly parse amount with more detailed handling
              const amountRaw = latestPayment.amount;
              let amount = 0;
              
              if (typeof amountRaw === 'number') {
                amount = amountRaw;
              } else if (typeof amountRaw === 'string') {
                const parsed = parseFloat(amountRaw);
                amount = isNaN(parsed) ? 0 : parsed;
              }
              
              console.log(`Latest payment amount (raw): ${amountRaw}, processed: ${amount}`);
              
              // Prioritize createdat for the true timestamp
              const paymentDate = latestPayment.createdat || latestPayment.paymentdate || '';
              const formattedDate = paymentDate ? new Date(paymentDate).toLocaleDateString() : '';
                
              latestPaymentByPlot[plotId] = {
                amount,
                date: paymentDate
              };
              
              // Store formatted date for UI display
              paymentDates[plotId] = formattedDate;
              
              console.log(`Latest payment for plot ${plotId}: ₹${amount} on ${formattedDate}`);
            }
          });
          
          console.log('Payment totals calculated:', Object.keys(paymentsByPlot).length);
          console.log('Latest payments by plot:', Object.keys(latestPaymentByPlot).length);
          
          // Transform to our Payment interface
          const processedPayments = Object.keys(paymentsByPlot).map(plotId => {
            // Convert amount values to numbers and ensure plotId is a string
            const amount = latestPaymentByPlot[plotId]?.amount || 0;
            const totalAmount = paymentsByPlot[plotId] || 0;
            
            return {
              plotId: String(plotId), // Ensure plotId is a string for consistent comparison
              amount: typeof amount === 'number' ? amount : parseFloat(String(amount)) || 0,
              totalAmount: typeof totalAmount === 'number' ? totalAmount : parseFloat(String(totalAmount)) || 0,
              date: latestPaymentByPlot[plotId]?.date || '',
              formattedDate: paymentDates[plotId] || ''
            };
          });
          
          console.log('Payment totals by plot:', paymentsByPlot);
          console.log('Final processed payments:', processedPayments);
          console.log('Number of plots with payments:', processedPayments.length);
          setPayments(processedPayments);
        }
      } catch (error) {
        console.error('Error in fetching data:', error);
        setError(error instanceof Error ? error.message : 'An unknown error occurred loading plot data');
      } finally {
        setLoading(false);
      }
    }
    
    // Use the prop values if provided, otherwise fetch from database
    if (propPlots && propPayments) {
      console.log('Using props for plots and payments');
      console.log('Prop plots:', propPlots);
      console.log('Prop payments:', propPayments);
      
      // Ensure payments have the totalAmount property
      const processedPayments = propPayments.map(payment => {
        if (payment.totalAmount === undefined) {
          // If totalAmount isn't provided, use the current amount
          return { ...payment, totalAmount: payment.amount };
        }
        return payment;
      });
      
      setPlots(propPlots);
      setPayments(processedPayments);
      setLoading(false);
    } else {
      fetchPlots();
    }
  }, [propPlots, propPayments]);
  
  // Handle opening the price edit modal
  const handleEditPrice = (plotId: string, currentPrice?: number) => {
    setEditingPlotId(plotId);
    setEditingPrice(currentPrice ? currentPrice.toString() : "");
  };

  // Handle saving the updated price
  const handleSavePrice = async () => {
    if (!editingPlotId) return;
    
    try {
      setSavingPrice(true);
      
      // Parse the price input
      const priceValue = parseFloat(editingPrice);
      
      if (isNaN(priceValue)) {
        alert("Please enter a valid price");
        return;
      }
      
      // Determine the right column name to use for the primary key
      // Log the plotsData structure to understand the column names
      const { data: plotData, error: fetchError } = await supabase
        .from('plots')
        .select('*')
        .limit(1);
      
      if (fetchError) {
        console.error('Error fetching plot structure:', fetchError);
        alert("Failed to determine table structure");
        return;
      }
      
      console.log("Plot table structure:", plotData && plotData[0] ? Object.keys(plotData[0]) : "No data");
      
      // Try to identify the primary key field
      let primaryKeyField = 'id';
      if (plotData && plotData[0]) {
        const keys = Object.keys(plotData[0]);
        if (keys.includes('plotid')) {
          primaryKeyField = 'plotid';
        } else if (keys.includes('plot_id')) {
          primaryKeyField = 'plot_id';
        }
        // If 'id' exists, keep using it
        else if (keys.includes('id')) {
          primaryKeyField = 'id';
        }
      }
      
      console.log(`Using ${primaryKeyField} as primary key field`);
      
      // Update the price in the database
      const { error } = await supabase
        .from('plots')
        .update({ sqftprice: priceValue }) // Changed from price to sqftprice
        .eq(primaryKeyField, editingPlotId);
      
      if (error) {
        console.error('Error updating plot price:', error);
        alert(`Failed to update price: ${error.message}`);
        return;
      }
      
      // Update the local state
      setPlots(plots.map(plot => 
        plot.id === editingPlotId 
          ? { ...plot, price: priceValue } 
          : plot
      ));
      
      // Close the edit modal
      setEditingPlotId(null);
      setEditingPrice("");
    } catch (error) {
      console.error('Error in updating price:', error);
      alert("An error occurred while updating the price");
    } finally {
      setSavingPrice(false);
    }
  };

  // Handle canceling the price edit
  const handleCancelPriceEdit = () => {
    setEditingPlotId(null);
    setEditingPrice("");
  };

  // Handle opening the payment form
  const handleOpenPaymentForm = (plotId: string) => {
    setPaymentPlotId(plotId);
    setPaymentAmount("");
    setPaymentMethod("cash");
    setPaymentDate(new Date().toISOString().split('T')[0]);
  };

  // Handle saving the payment
  const handleSavePayment = async () => {
    if (!paymentPlotId) return;
    
    try {
      setSavingPayment(true);
      
      // Parse the payment amount
      const amount = parseFloat(paymentAmount);
      
      if (isNaN(amount) || amount <= 0) {
        alert("Please enter a valid payment amount");
        setSavingPayment(false);
        return;
      }
      
      // Get the plot details
      const plot = plots.find(p => p.id === paymentPlotId);
      if (!plot) {
        alert("Plot not found");
        setSavingPayment(false);
        return;
      }
      
      // Check if the plot is allocated to a customer
      if (!plot.allocatedTo || plot.allocatedTo.trim() === "") {
        alert("This plot is not allocated to any customer");
        setSavingPayment(false);
        return;
      }
      
      console.log("Starting payment process for plot ID:", paymentPlotId);
      
      // We need to get allocation and customer information for this plot
      console.log("Getting allocation and customer information for plot:", paymentPlotId);
      
      // Fetch allocation data with customer info in a single query
      const { data: allocations, error: allocError } = await supabase
        .from('plotallocations')
        .select(`
          allocationid, 
          plotid, 
          customerid,
          customers:customerid (
            customerid,
            fullname
          )
        `)
        .eq('plotid', paymentPlotId)
        .limit(1);
      
      if (allocError) {
        console.error("Error fetching allocation:", allocError);
        alert("Failed to retrieve plot allocation information. Please try again.");
        setSavingPayment(false);
        return;
      }
      
      if (!allocations || allocations.length === 0) {
        console.error("No allocation found for this plot");
        alert("No allocation record found for this plot. Please allocate the plot to a customer first.");
        setSavingPayment(false);
        return;
      }
      
      // Get the allocation and customer information
      const allocation = allocations[0];
      const allocationId = allocation.allocationid;
      const customerId = allocation.customerid;
      
      // Extract customer name for logging
      let customerName = "Unknown";
      if (allocation.customers) {
        if (Array.isArray(allocation.customers) && allocation.customers.length > 0) {
          customerName = allocation.customers[0].fullname || "Unknown";
        } else if (typeof allocation.customers === 'object' && 'fullname' in allocation.customers) {
          customerName = (allocation.customers as any).fullname || "Unknown";
        }
      }
      
      if (!allocationId) {
        console.error("Allocation record found but no valid allocation ID:", allocation);
        alert("Invalid allocation record structure. Please contact your administrator.");
        setSavingPayment(false);
        return;
      }
      
      if (!customerId) {
        console.error("Allocation record found but no valid customer ID:", allocation);
        alert("Invalid allocation record structure. Please contact your administrator.");
        setSavingPayment(false);
        return;
      }
      
      console.log("Found allocation for plot:", {
        allocationId,
        customerId,
        plotId: paymentPlotId,
        customerName
      });
      
      // Create payment data object with allocation ID
      // Note: Both plotid and customerid are not stored directly in payments table
      // They are available through the allocation relationship
      // Create the current timestamp
      const currentTimestamp = new Date().toISOString();
      
      const paymentData = {
        allocationid: allocationId, // This links to plotallocations which has both plotid and customerid
        amount: amount,
        paymentdate: paymentDate,
        paymentmethod: paymentMethod,
        createdat: currentTimestamp // Using createdat as the source of truth for sorting
      };
      
      // Insert the payment record into the database
      const { data: insertedPayment, error } = await supabase
        .from('payments')
        .insert(paymentData)
        .select(); // Return the inserted record
      
      if (error) {
        console.error('Payment insertion failed:', error);
        alert(`Failed to add payment: ${error.message}. Please check with your administrator.`);
        setSavingPayment(false);
        return;
      }
      
      console.log('Payment added successfully:', insertedPayment);
      
      // Update the local payments state efficiently
      const existingPayment = payments.find(p => p.plotId === paymentPlotId);
      
      // Create a new payments array instead of modifying the existing one
      let updatedPayments: Payment[];
      
      // Format the current payment date for display
      const formattedCurrentDate = paymentDate ? new Date(paymentDate).toLocaleDateString() : '';
      
      // Use the same timestamp for all operations
      if (existingPayment) {
        // Update the existing payment in a new array
        updatedPayments = payments.map(p => 
          p.plotId === paymentPlotId 
            ? { 
                ...p, 
                amount: amount,  // Set latest payment amount - this is the most recent payment
                totalAmount: (p.totalAmount || 0) + amount, // Add to total
                date: currentTimestamp, // Always use current timestamp for latest payment
                formattedDate: formattedCurrentDate
              } 
            : p
        );
      } else {
        // Add new payment to a new array
        updatedPayments = [
          ...payments,
          { 
            plotId: paymentPlotId, 
            amount: amount, 
            totalAmount: amount,
            date: currentTimestamp, // Use current timestamp instead of payment date
            formattedDate: formattedCurrentDate
          }
        ];
      }
      
      console.log('New payment added with timestamp:', currentTimestamp);
      
      // Set the new payments state
      setPayments(updatedPayments);
      
      console.log("Updated payments state:", updatedPayments.length, "payments");
      
      // Notify parent component if available
      if (onAddPayment) {
        onAddPayment(paymentPlotId);
      }
      
      // Close the payment form
      setPaymentPlotId(null);
      
      // Show success message
      alert("Payment added successfully!");
      
    } catch (error) {
      console.error('Error in adding payment:', error);
      alert("An error occurred while adding the payment");
    } finally {
      setSavingPayment(false);
    }
  };

  // Handle canceling the payment form
  const handleCancelPayment = () => {
    setPaymentPlotId(null);
  };

  // Filter plots with error handling
  let filteredPlots: Plot[] = [];
  try {
    console.log('Filtering plots...', plots.length);
    console.log('Plot IDs before filtering:', plots.map(plot => plot?.id || 'unknown'));
    
    filteredPlots = plots.filter((plot) => {
      if (!plot) {
        console.warn('Encountered undefined plot in filter');
        return false;
      }
      
      // Debug info for this specific plot
      console.log(`Filtering plot #${plot.number || 'unknown'}, ID: ${plot.id || 'unknown'}, Has allocatedTo: ${Boolean(plot.allocatedTo)}`);
      
      
      // Calculate plot status for filtering
      const isAllocated = Boolean(plot.allocatedTo && plot.allocatedTo.trim() !== "");
      const payment = payments.find((p) => p.plotId === plot.id);
      const totalPayment = payment?.totalAmount || 0;
      
      // Calculate total plot value (size * per sqft price)
      const plotSize = parseFloat(plot.size) || 0;
      const plotValue = plotSize * (plot.price || 0);
      
      // Determine status for filtering
      let status = "available"; // Default status
      
      if (isAllocated) {
        if (totalPayment === 0) {
          status = "allocated"; // Allocated but no payment
        } else if (plotValue > 0 && totalPayment >= plotValue) {
          status = "sold"; // Full payment received
        } else {
          status = "allocated"; // Partial payment
        }
      }
      
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "sold" && status === "sold") ||
        (statusFilter === "allocated" && status === "allocated") ||
        (statusFilter === "available" && status === "available");
      
      const matchesNumber = plot.number ? plot.number.toLowerCase().includes(numberFilter.toLowerCase()) : true;
      
      return matchesStatus && matchesNumber;
    });
    
    console.log('Filtered plots:', filteredPlots.length);
  } catch (error) {
    console.error('Error filtering plots:', error);
  }

  return (
    <div className="plot-list-enhanced">
      <h2>Plots List</h2>
      <div className="plot-list-filters">
        <input
          type="text"
          placeholder="Search by plot number..."
          value={numberFilter}
          onChange={(e) => setNumberFilter(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All</option>
          <option value="sold">Sold</option>
          <option value="allocated">Allocated</option>
          <option value="available">Available</option>
        </select>
      </div>
      
      {loading ? (
        <div className="loading-indicator">Loading plots data...</div>
      ) : error ? (
        <div className="error-container">
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      ) : !plots || plots.length === 0 ? (
        <div className="error-container warning">
          <p>No plots available in the database.</p>
          <button onClick={() => window.location.reload()}>Refresh</button>
        </div>
      ) : (
        <>
          <div className="debug-info">
            <p>Debug Info: {plots.length} plots loaded, {payments.length} payments processed</p>
            {plots.length === 0 && <p><strong>Warning:</strong> No plots found in database. Check your connection and data.</p>}
          </div>
          <table className="plot-table responsive-table">
            <thead>
              <tr>
                <th>Plot Number</th>
                <th>Size</th>
                <th>Per sqft price</th>
                <th>Status</th>
                <th>Customer</th>
                <th>Payments</th>
                <th>Action</th>
              </tr>
            </thead>
          <tbody>
            {filteredPlots.length === 0 ? (
              <tr className="no-plots-row">
                <td colSpan={7} className="no-plots-message">No plots found.</td>
              </tr>
            ) : (
              filteredPlots.map((plot) => {
                // Find payment for this plot - ensure we compare string representations for consistency
                const payment = payments.find((p) => String(p.plotId) === String(plot.id));
                
                // Log payment lookup for debugging
                console.log(`Looking for payment with plotId=${plot.id}, found:`, payment);
                
                // For debugging plot-payment relationships - check ALL plots for better visibility
                if (plot.id) {
                  console.log(`Plot #${plot.number} (${plot.id}) details for debugging:`, {
                    plotId: plot.id,
                    plotIdType: typeof plot.id,
                    plotNumber: plot.number,
                    payment: payment ? 
                      { amount: payment.amount, total: payment.totalAmount } : 
                      'No payment found'
                  });
                  
                  // Check payment matching
                  const matchCandidates = payments.filter(p => {
                    // Show possible near matches or issues
                    return (
                      // Exact match
                      p.plotId === plot.id ||
                      // Substring match - convert to string before using includes()
                      (typeof p.plotId === 'string' && p.plotId.includes(String(plot.id))) ||
                      (typeof plot.id === 'string' && plot.id.includes(String(p.plotId))) ||
                      // Type mismatch possibility
                      p.plotId?.toString() === plot.id?.toString()
                    );
                  });
                  
                  if (matchCandidates.length > 0) {
                    console.log(`Found ${matchCandidates.length} payment matches for plot #${plot.number}:`, 
                      matchCandidates.map(p => ({
                        plotId: p.plotId,
                        amount: p.amount,
                        totalAmount: p.totalAmount
                      }))
                    );
                  }
                  
                  if (!payment) {
                    console.log(`No payment found for plot #${plot.number} (${plot.id}). Available payment plotIds:`, 
                      payments.slice(0, 5).map(p => ({ 
                        plotId: p.plotId, 
                        plotIdType: typeof p.plotId
                      }))
                    );
                  }
                }
                
                // Calculate plot status based on payments and allocation
                const isAllocated = Boolean(plot.allocatedTo && plot.allocatedTo.trim() !== "");
                const totalPayment = payment?.totalAmount || 0;
                
                // Calculate total plot value (size * per sqft price)
                const plotSize = parseFloat(plot.size) || 0;
                const plotValue = plotSize * (plot.price || 0);
                
                // Determine status based on payment and allocation
                let status = "available"; // Default status
                
                if (isAllocated) {
                  if (totalPayment === 0) {
                    status = "allocated"; // Allocated but no payment
                  } else if (plotValue > 0 && totalPayment >= plotValue) {
                    status = "sold"; // Full payment received
                  } else {
                    status = "allocated"; // Partial payment
                  }
                }
                
                return (
                  <tr key={plot.id} className={`${status}-row`}>
                    <td data-label="Plot Number">
                      {plot.number}
                      <div className="status-badge-mobile">
                        {status === "sold" ? (
                          <span className="sold-status">Sold</span>
                        ) : status === "allocated" ? (
                          <span className="allocated-status">Allocated</span>
                        ) : (
                          <span className="available-status">Available</span>
                        )}
                      </div>
                    </td>
                    <td data-label="Size">{plot.size}</td>
                                        <td data-label="Per sqft price">
                      <div className="price-container">
                        {plot.price 
                          ? <span className="plot-price">₹{plot.price.toLocaleString()}</span>
                          : <span className="no-price">-</span>
                        }
                        <button 
                          className="edit-price-button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditPrice(plot.id, plot.price);
                          }}
                          title="Edit price"
                        >
                          ✏️
                        </button>
                      </div>
                    </td>
                    <td data-label="Status" className="status-cell">
                      {status === "sold" ? (
                        <span className="sold-status">Sold</span>
                      ) : status === "allocated" ? (
                        <span className="allocated-status">Allocated</span>
                      ) : (
                        <span className="available-status">Available</span>
                      )}
                    </td>
                    <td data-label="Customer">
                      {isAllocated ? (
                        <span className="customer-name">{plot.allocatedTo}</span>
                      ) : (
                        <span className="no-customer">-</span>
                      )}
                    </td>
                    <td data-label="Payments">
                      <div className="payment-info">
                        <span className="latest-payment">
                          Latest: ₹
                          {(() => {
                            // Using IIFE for complex rendering logic
                            console.log(`Rendering latest payment for plot ${plot.number}, payment:`, payment);
                            if (!payment) return '0';
                            
                            // Explicitly log the amount value and type
                            const amount = payment.amount;
                            const amountType = typeof amount;
                            console.log(`Latest payment amount for plot ${plot.number}:`, amount, `(type: ${amountType})`);
                            
                            // Handle all possible cases for amount
                            if (amount === undefined || amount === null) return '0';
                            
                            let numAmount;
                            try {
                              numAmount = typeof amount === 'number' ? amount : parseFloat(String(amount));
                              if (isNaN(numAmount)) return '0';
                            } catch (err) {
                              console.error('Error parsing amount:', err);
                              return '0';
                            }
                            
                            return numAmount.toLocaleString();
                          })()}
                          {payment && payment.formattedDate && (
                            <span className="payment-date"> ({payment.formattedDate})</span>
                          )}
                        </span>
                        <span className="total-payment">
                          Total: ₹
                          {(() => {
                            if (!payment) return '0';
                            const total = payment.totalAmount;
                            const totalType = typeof total;
                            console.log(`Total payment amount for plot ${plot.number}:`, total, `(type: ${totalType})`);
                            
                            // Handle all possible cases for total amount
                            if (total === undefined || total === null) return '0';
                            
                            let numTotal;
                            try {
                              numTotal = typeof total === 'number' ? total : parseFloat(String(total));
                              if (isNaN(numTotal)) return '0';
                            } catch (err) {
                              console.error('Error parsing total:', err);
                              return '0';
                            }
                            
                            return numTotal.toLocaleString();
                          })()}
                        </span>
                      </div>
                    </td>
                    <td data-label="Action">
                      <button 
                        onClick={() => handleOpenPaymentForm(plot.id)} 
                        className="action-button"
                      >
                        Add Payment
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </>
      )}
      {/* Price Edit Modal */}
      {editingPlotId && (
        <div className="modal-overlay">
          <div className="price-edit-modal">
            <h3>Update Per sqft price</h3>
            
            <div className="modal-form">
              <div className="form-group">
                <label>Per sqft price (₹)</label>
                <input 
                  type="number"
                  value={editingPrice}
                  onChange={(e) => setEditingPrice(e.target.value)}
                  placeholder="Enter price"
                  min="0"
                  step="1000"
                  disabled={savingPrice}
                  autoFocus
                />
              </div>
              
              <div className="modal-actions">
                <button 
                  className="cancel-button"
                  onClick={handleCancelPriceEdit}
                  disabled={savingPrice}
                >
                  Cancel
                </button>
                <button 
                  className="save-button"
                  onClick={handleSavePrice}
                  disabled={savingPrice || !editingPrice}
                >
                  {savingPrice ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Payment Modal */}
      {paymentPlotId && (
        <div className="modal-overlay">
          <div className="payment-modal">
            <h3>Add Payment</h3>
            
            <div className="modal-form">
              {/* Payment Amount */}
              <div className="form-group">
                <label>Amount (₹)</label>
                <input 
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Enter payment amount"
                  min="1"
                  step="1000"
                  disabled={savingPayment}
                  autoFocus
                />
              </div>
              
              {/* Payment Method */}
              <div className="form-group">
                <label>Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={savingPayment}
                >
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi">UPI</option>
                  <option value="other">Other</option>
                </select>
              </div>
              
              {/* Payment Date */}
              <div className="form-group">
                <label>Payment Date</label>
                <input 
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  disabled={savingPayment}
                  max={new Date().toISOString().split('T')[0]} // No future dates
                />
              </div>
              
              <div className="modal-actions">
                <button 
                  className="cancel-button"
                  onClick={handleCancelPayment}
                  disabled={savingPayment}
                >
                  Cancel
                </button>
                <button 
                  className="save-button"
                  onClick={handleSavePayment}
                  disabled={savingPayment || !paymentAmount || parseFloat(paymentAmount) <= 0}
                >
                  {savingPayment ? "Saving..." : "Save Payment"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        .plot-list-enhanced {
          background: #fff;
          border-radius: 12px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.08);
          padding: 1.5rem;
          width: 100%;
          max-width: 100%;
          margin: 1rem auto;
          overflow-x: auto;
        }
        
        .price-container {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        
        .edit-price-button {
          background: none;
          border: none;
          font-size: 14px;
          cursor: pointer;
          opacity: 0.7;
          padding: 2px 4px;
          border-radius: 4px;
          transition: all 0.2s;
        }
        
        .edit-price-button:hover {
          background: #e2e8f0;
          opacity: 1;
        }
        
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
        }
        
        .price-edit-modal {
          background: white;
          border-radius: 8px;
          padding: 24px;
          width: 100%;
          max-width: 400px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        
        .price-edit-modal h3 {
          margin-top: 0;
          margin-bottom: 16px;
          color: #1e293b;
          text-align: center;
          font-size: 18px;
        }
        
        .modal-form {
          display: flex;
          flex-direction: column;
          gap: 20px;
        }
        
        .form-group {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        
        .form-group label {
          font-weight: 500;
          color: #4b5563;
        }
        
        .form-group input {
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 16px;
        }
        
        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 8px;
        }
        
        .cancel-button {
          padding: 8px 16px;
          border: 1px solid #d1d5db;
          background: white;
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s;
        }
        
        .cancel-button:hover:not(:disabled) {
          background: #f1f5f9;
        }
        
        .save-button {
          padding: 8px 16px;
          border: none;
          background: #6366f1;
          color: white;
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s;
        }
        
        .save-button:hover:not(:disabled) {
          background: #4f46e5;
        }
        
        .save-button:disabled,
        .cancel-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        /* Payment Modal Specific Styles */
        .payment-modal {
          background: white;
          border-radius: 8px;
          padding: 24px;
          width: 100%;
          max-width: 400px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        
        .payment-modal h3 {
          margin-top: 0;
          margin-bottom: 16px;
          color: #1e293b;
          text-align: center;
          font-size: 18px;
          font-weight: 600;
        }
        
        .payment-modal select {
          width: 100%;
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 16px;
          background-color: white;
          cursor: pointer;
        }
        .plot-list-enhanced h2 {
          margin-bottom: 1.5rem;
          color: #2d3748;
          font-size: 1.8rem;
          text-align: center;
        }
        .plot-list-filters {
          display: flex;
          gap: 0.75rem;
          margin-bottom: 1.5rem;
          justify-content: space-between;
          flex-wrap: wrap;
        }
        .plot-list-filters input {
          padding: 0.5rem 1rem;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          font-size: 1rem;
          flex: 1;
          min-width: 150px;
          margin-bottom: 0.5rem;
        }
        .plot-list-filters select {
          padding: 0.5rem 1rem;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          font-size: 1rem;
          min-width: 150px;
        }
        .plot-table {
          width: 100%;
          border-collapse: collapse;
          background: #f9fafb;
          border-radius: 8px;
          overflow: hidden;
          table-layout: auto;
        }
        .plot-table th, .plot-table td {
          padding: 0.75rem 0.75rem;
          text-align: left;
          color: #000000;
          vertical-align: middle;
        }
        .plot-table th {
          background: #e2e8f0;
          color: #374151;
          font-weight: 600;
          position: sticky;
          top: 0;
          z-index: 10;
        }
        
        /* Base responsive styles - detailed mobile styles are in PlotList.mobile.css */
        @media (max-width: 768px) {
          .plot-list-enhanced h2 {
            font-size: 1.5rem;
            margin-bottom: 1rem;
          }
          
          .plot-list-filters {
            gap: 0.5rem;
          }
        }
        .plot-table tr {
          transition: background 0.2s;
        }
        .plot-table tr.allocated-row {
          background: #fef2f2;
        }
        .plot-table tr.available-row {
          background: #f0fdf4;
        }
        .plot-table tr.sold-row {
          background: #eef2ff;
        }
        .allocated-status {
          color: #dc2626 !important;
          font-weight: 500;
        }
        .available-status {
          color: #16a34a !important;
          font-weight: 500;
        }
        .sold-status {
          color: #4f46e5 !important;
          font-weight: 500;
        }
        .status-badge-mobile {
          display: none; /* Hidden by default, shown only in mobile view */
        }
        
        /* Ensure status column is visible on desktop */
        @media (min-width: 769px) {
          .status-cell {
            display: table-cell !important;
          }
        }
        .customer-name {
          font-weight: 500;
          color: #1e40af;
        }
        .no-customer {
          color: #94a3b8;
          font-style: italic;
        }
        .plot-price {
          font-weight: 600;
          color: #047857;
        }
        .no-price {
          color: #94a3b8;
          font-style: italic;
        }
        .payment-info {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }
        .latest-payment {
          color: #4b5563;
          font-size: 0.95rem;
        }
        .payment-date {
          color: #6b7280;
          font-size: 0.85rem;
          font-style: italic;
        }
        .total-payment {
          color: #1e40af;
          font-weight: 600;
          font-size: 1rem;
        }
        .action-button {
          padding: 4px 10px;
          border-radius: 4px;
          background: #1976d2;
          color: #fff;
          border: none;
          cursor: pointer;
          transition: all 0.2s;
          text-align: center;
          min-width: 85px;
          font-weight: 500;
          letter-spacing: 0.2px;
        }
        .action-button:hover {
          background: #1565c0;
          transform: translateY(-1px);
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        .action-button:active {
          transform: translateY(0);
          box-shadow: none;
        }
        .loading-indicator {
          text-align: center;
          padding: 2rem;
          color: #6366f1;
          font-size: 1.2rem;
        }
        
        .no-plots-message {
          text-align: center;
          color: #888;
          padding: 2rem;
          font-size: 1.1rem;
        }
        
        .debug-info {
          background: #fffbeb;
          border: 1px dashed #f59e0b;
          padding: 10px 15px;
          margin-bottom: 15px;
          border-radius: 6px;
          color: #92400e;
        }
        
        .error-container {
          background: #fee2e2;
          border: 1px dashed #ef4444;
          padding: 20px;
          margin-bottom: 20px;
          border-radius: 6px;
          color: #b91c1c;
          text-align: center;
        }
        
        .error-container button {
          margin-top: 10px;
          padding: 8px 16px;
          background: #b91c1c;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
        }
        
        .error-container button:hover {
          background: #991b1b;
        }
        
        .error-container.warning {
          background: #fef3c7;
          border: 1px dashed #d97706;
          color: #92400e;
        }
        
        .error-container.warning button {
          background: #d97706;
        }
        
        .error-container.warning button:hover {
          background: #b45309;
        }
        
        @media (max-width: 768px) {
          .no-plots-row, .no-plots-message {
            display: block !important;
            padding: 2rem 1rem !important;
          }
        }
        
        /* Base responsive styles for small screens - detailed mobile styles are in PlotList.mobile.css */
        @media (max-width: 480px) {
          .plot-list-enhanced {
            padding: 1rem;
            border-radius: 8px;
            margin: 0.5rem auto;
          }
          
          .plot-list-enhanced h2 {
            font-size: 1.4rem;
            margin-bottom: 0.75rem;
          }
          
          .status-badge-mobile .allocated-status {
            background-color: #fecaca;
          }
          
          .status-badge-mobile .available-status {
            background-color: #dcfce7;
          }
          
          .status-badge-mobile .sold-status {
            background-color: #ddd6fe;
          }
          
          .plot-list-filters input, 
          .plot-list-filters select {
            padding: 0.4rem 0.75rem;
            font-size: 0.9rem;
          }
        }
      `}</style>
    </div>
  );
};

export default PlotList;
