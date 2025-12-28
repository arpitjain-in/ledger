import React, { useState } from 'react';
import { supabase } from '../../../core/supabaseClient';
import { Plot } from '../types';
import './AddPlotForm.css';

interface AddPlotFormProps {
  onPlotAdded: (plot: Plot) => void;
}

const AddPlotForm: React.FC<AddPlotFormProps> = ({ onPlotAdded }) => {
  const [plotNumber, setPlotNumber] = useState('');
  const [plotSize, setPlotSize] = useState('');
  const [price, setPrice] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [calculatedArea, setCalculatedArea] = useState<number | null>(null);
  const [totalPrice, setTotalPrice] = useState<number | null>(null);

  // Calculate total price based on area and per sqft price
  const calculateTotalPrice = (area: number | null, perSqftPrice: string) => {
    if (area !== null && perSqftPrice) {
      const priceValue = parseFloat(perSqftPrice);
      if (!isNaN(priceValue)) {
        setTotalPrice(area * priceValue);
      } else {
        setTotalPrice(null);
      }
    } else {
      setTotalPrice(null);
    }
  };

  // Validate and calculate area whenever plot size changes
  const handlePlotSizeChange = (value: string) => {
    setPlotSize(value);
    
    // Validate dimension format (e.g., "10x15", "10X15")
    const dimensionMatch = value.match(/^(\d+\.?\d*)\s*[xX]\s*(\d+\.?\d*)$/);
    if (dimensionMatch) {
      const width = parseFloat(dimensionMatch[1]);
      const length = parseFloat(dimensionMatch[2]);
      const area = width * length;
      setCalculatedArea(area);
      calculateTotalPrice(area, price);
    } else {
      setCalculatedArea(null);
      setTotalPrice(null);
    }
  };

  // Handle price change and recalculate total
  const handlePriceChange = (value: string) => {
    setPrice(value);
    calculateTotalPrice(calculatedArea, value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    
    if (!plotNumber || !plotSize) {
      setError('Plot number and size are required');
      return;
    }
    
    // Validate dimension format (e.g., "10x15", "10X15")
    const dimensionMatch = plotSize.match(/^(\d+\.?\d*)\s*[xX]\s*(\d+\.?\d*)$/);
    if (!dimensionMatch) {
      setError('Please enter plot size in format: 10x15 or 10X15');
      return;
    }
    
    const plotPrice = price ? parseFloat(price) : null;
    if (price && isNaN(plotPrice as number)) {
      setError('Please enter a valid price');
      return;
    }
    
    try {
      setLoading(true);
      
      // First check the table structure to determine field names
      const { data: tableInfo, error: tableError } = await supabase
        .from('plots')
        .select('*')
        .limit(1);
      
      if (tableError) {
        console.error('Error fetching table structure:', tableError);
        setError('Failed to determine database structure. Please try again.');
        return;
      }
      
      // Determine the column name for plot number
      let plotNumberField = 'plotnumber';
      if (tableInfo && tableInfo[0]) {
        const keys = Object.keys(tableInfo[0]);
        if (keys.includes('plot_number')) {
          plotNumberField = 'plot_number';
        } else if (keys.includes('number')) {
          plotNumberField = 'number';
        }
      }
      
      console.log(`Using ${plotNumberField} as plot number field`);
      
      // Create a dynamic object for insertion
      const plotData: Record<string, any> = {
        [plotNumberField]: plotNumber,
        size: plotSize, // Store original dimension format (e.g., "10x15")
        totalarea: calculatedArea, // Store the calculated total area
        sqftprice: plotPrice // Changed from price to sqftprice to match the column name
      };
      
      // Insert the new plot
      const { data, error } = await supabase
        .from('plots')
        .insert(plotData)
        .select();
      
      if (error) {
        console.error('Error adding plot:', error);
        setError(`Failed to add plot: ${error.message}`);
        return;
      }
      
      // Reset the form
      setPlotNumber('');
      setPlotSize('');
      setPrice('');
      setCalculatedArea(null);
      setTotalPrice(null);
      setSuccess(true);
      
      // Determine the primary key field name
      let primaryKeyField = 'id';
      if (data && data[0]) {
        const keys = Object.keys(data[0]);
        if (keys.includes('plotid')) {
          primaryKeyField = 'plotid';
        } else if (keys.includes('plot_id')) {
          primaryKeyField = 'plot_id';
        }
      }
      
      // Notify parent component
      if (data && data[0]) {
        const newPlot: Plot = {
          id: data[0][primaryKeyField] || data[0].id,
          number: data[0][plotNumberField] || data[0].plotnumber,
          size: data[0].size,
          totalarea: data[0].totalarea,
          price: data[0].sqftprice || undefined // Changed from price to sqftprice
        };
        onPlotAdded(newPlot);
      }
      
    } catch (err) {
      console.error('Error in adding plot:', err);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-plot-form">
      <h2>Add New Plot</h2>
      
      {error && (
        <div className="error-message">
          {error}
        </div>
      )}
      
      {success && (
        <div className="success-message">
          Plot added successfully!
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="plotNumber">Plot Number*</label>
          <input
            id="plotNumber"
            type="text"
            value={plotNumber}
            onChange={(e) => setPlotNumber(e.target.value)}
            placeholder="Enter plot number"
            disabled={loading}
            required
          />
        </div>
        
        <div className="form-group">
          <label htmlFor="plotSize">Plot Size* (in format: WIDTHxLENGTH)</label>
          <input
            id="plotSize"
            type="text"
            value={plotSize}
            onChange={(e) => handlePlotSizeChange(e.target.value)}
            placeholder="e.g., 10x15 or 20X30"
            disabled={loading}
            required
            pattern="\d+\.?\d*\s*[xX]\s*\d+\.?\d*"
            title="Please enter dimensions in format: 10x15 or 10X15"
          />
          {calculatedArea !== null && (
            <div className="plot-size-info" style={{ marginTop: '8px', fontSize: '14px', color: '#666' }}>
              <strong>Total Area:</strong> {calculatedArea} sq ft
            </div>
          )}
        </div>
        
        <div className="form-group">
          <label htmlFor="plotPrice">Per sqft price (₹)</label>
          <input
            id="plotPrice"
            type="text"
            inputMode="numeric"
            value={price}
            onChange={(e) => {
              const value = e.target.value.replace(/[^\d.]/g, '').trim();
              handlePriceChange(value);
            }}
            onPaste={(e) => {
              e.preventDefault();
              const pastedText = e.clipboardData.getData('text');
              const cleanedValue = pastedText.replace(/[^\d.]/g, '').trim();
              handlePriceChange(cleanedValue);
            }}
            placeholder="Enter per sqft price"
            disabled={loading}
          />
        </div>

        {totalPrice !== null && (
          <div className="form-group">
            <label>Total Plot Price</label>
            <div className="calculated-price" style={{ 
              padding: '12px', 
              backgroundColor: '#f0f8ff', 
              border: '2px solid #4CAF50',
              borderRadius: '8px',
              fontSize: '18px',
              fontWeight: 'bold',
              color: '#2E7D32'
            }}>
              ₹ {totalPrice.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
            </div>
            <div style={{ marginTop: '4px', fontSize: '12px', color: '#666' }}>
              {calculatedArea} sq ft × ₹{parseFloat(price).toLocaleString('en-IN')} per sq ft
            </div>
          </div>
        )}
        
        <button 
          type="submit" 
          className="submit-button"
          disabled={loading || !plotNumber || !plotSize}
        >
          {loading ? "Adding..." : "Add Plot"}
        </button>
      </form>
    </div>
  );
};

export default AddPlotForm;
