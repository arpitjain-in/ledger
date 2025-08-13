import React, { useState } from "react";
import { PlotAllocationProps } from "../types";
import "./PlotAllocation.css";

const PlotAllocation: React.FC<PlotAllocationProps> = ({ customers, plots, onAllocate, onClose }) => {
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedPlots, setSelectedPlots] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePlotChange = (plotId: string) => {
    setSelectedPlots((prev) =>
      prev.includes(plotId) ? prev.filter((id) => id !== plotId) : [...prev, plotId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (!selectedCustomer) {
      setError("Please select a customer");
      return;
    }
    
    if (selectedPlots.length === 0) {
      setError("Please select at least one plot");
      return;
    }
    
    try {
      setIsSubmitting(true);
      await onAllocate(selectedCustomer, selectedPlots);
      setSelectedCustomer("");
      setSelectedPlots([]);
    } catch (err) {
      setError("Failed to allocate plots. Please try again.");
      console.error("Error in plot allocation:", err);
    } finally {
      setIsSubmitting(false);
    }
  };
  console.log("Available plots:", plots);
  return (
    <div className="plot-allocation-modal">
      <div className="modal-content">
        <button 
          className="close-btn" 
          onClick={onClose} 
          disabled={isSubmitting}
        >×</button>
        <h2>Plot Allocation to Customer</h2>
        
        {error && (
          <div className="error-message">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="form-row">
            <label>Customer:</label>
            <select
              value={selectedCustomer}
              onChange={e => setSelectedCustomer(e.target.value)}
              required
              disabled={isSubmitting}
            >
              <option value="">Select Customer</option>
              {customers.map(c => (
                <option key={c.customerid} value={c.customerid}>{c.fullname}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label>Available Plots:</label>
            <div className="plots-container">
              {plots.length === 0 ? (
                <span style={{ color: "#64748b", fontSize: 15 }}>No available plots</span>
              ) : (
                plots.map(plot => (
                  <label key={plot.id} className="plot-checkbox">
                    <input
                      type="checkbox"
                      value={plot.id}
                      checked={selectedPlots.includes(plot.id)}
                      onChange={() => handlePlotChange(plot.id)}
                      disabled={isSubmitting}
                    />
                    <span className="plot-name">{plot.number}</span>
                    <span className="plot-size">({plot.size})</span>
                    {plot.price && <span className="plot-price">₹{plot.price.toLocaleString()}/sqft</span>}
                  </label>
                ))
              )}
            </div>
          </div>
          <button
            type="submit"
            className="submit-button"
            disabled={!selectedCustomer || selectedPlots.length === 0 || isSubmitting}
          >
            {isSubmitting ? "Allocating..." : "Allocate"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PlotAllocation;
