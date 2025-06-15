import React, { useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  InteractionMode
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Expense } from '@/shared/types/expense';
import './ExpenseChart.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface ExpenseChartProps {
  expenses: Expense[];
}

export const ExpenseChart: React.FC<ExpenseChartProps> = ({ expenses }) => {
  const [showPaymentMode, setShowPaymentMode] = useState(false);

  // Process expenses data to get cumulative daily totals by contributor and payment mode
  const processData = () => {
    const dailyData: { [key: string]: { [key: string]: number } } = {};
    const cumulativeData: { [key: string]: { [key: string]: number } } = {};
    const lastKnownAmounts: { [key: string]: number } = {};
    
    // First, calculate daily totals
    expenses.forEach((expense) => {
      const date = new Date(expense.date);
      const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD format
      const contributorName = expense.contributors?.name || 'Unknown';
      const key = showPaymentMode 
        ? `${contributorName}-${expense.paymentMode}`
        : contributorName;
      
      if (!dailyData[dateStr]) {
        dailyData[dateStr] = {};
      }
      
      if (!dailyData[dateStr][key]) {
        dailyData[dateStr][key] = 0;
      }
      
      dailyData[dateStr][key] += expense.amount;
    });

    // Get all unique contributors and their payment modes
    const uniqueKeys = Array.from(new Set(expenses.map(e => {
      const contributorName = e.contributors?.name || 'Unknown';
      return showPaymentMode 
        ? `${contributorName}-${e.paymentMode}`
        : contributorName;
    })));
    
    // Sort dates to calculate cumulative totals
    const sortedDates = Object.keys(dailyData).sort();
    
    // Calculate cumulative totals
    sortedDates.forEach((date) => {
      cumulativeData[date] = {};
      
      // For each key, either add their expense for this date or carry forward their last amount
      uniqueKeys.forEach((key) => {
        const currentDayAmount = dailyData[date][key] || 0;
        const lastKnownAmount = lastKnownAmounts[key] || 0;
        
        // Add current day's amount to last known amount
        cumulativeData[date][key] = lastKnownAmount + currentDayAmount;
        
        // Update the last known amount for this key
        lastKnownAmounts[key] = cumulativeData[date][key];
      });
    });

    return { cumulativeData, uniqueKeys };
  };

  const { cumulativeData, uniqueKeys } = processData();
  const labels = Object.keys(cumulativeData).sort();

  const getDatasetColor = (key: string, index: number) => {
    if (showPaymentMode) {
      const [, mode] = key.split('-');
      return mode === 'Cash' 
        ? `hsla(${index * (360 / (uniqueKeys.length/2))}, 70%, 50%, ${mode === 'Cash' ? 0.8 : 0.5})`
        : `hsla(${index * (360 / (uniqueKeys.length/2))}, 50%, 60%, ${mode === 'Bank' ? 0.8 : 0.5})`;
    }
    return `hsl(${index * (360 / uniqueKeys.length)}, 70%, 50%)`;
  };
  
  const data = {
    labels,
    datasets: uniqueKeys.map((key, index) => ({
      label: key,
      data: labels.map(date => cumulativeData[date][key] || 0),
      borderColor: getDatasetColor(key, index),
      backgroundColor: getDatasetColor(key, index),
      tension: 0.3,
      pointRadius: 3,
      pointHoverRadius: 5
    }))
  };

  const options = {
    responsive: true,
    plugins: {
        legend: {
            position: 'top' as const,
            labels: {
                color: '#f8fafc',
                font: {
                    size: 12
                }
            }
        },
        title: {
            display: true,
            text: showPaymentMode 
                ? 'Cumulative Expenses by Contributor and Payment Mode'
                : 'Cumulative Expenses by Contributor',
            color: '#f8fafc',
            font: {
                size: 16,
                weight: 'bolder'
            }
        },
        tooltip: {
            callbacks: {
                title: (context: any) => {
                    const date = new Date(context[0].label);
                    return date.toLocaleDateString('en-US', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                    });
                }
            }
        }
    },
    scales: {
        y: {
            beginAtZero: true,
            title: {
                display: true,
                text: 'Cumulative Amount',
                color: '#f8fafc'
            },
            grid: {
                color: 'rgba(148, 163, 184, 0.2)',
                drawBorder: true,
                drawOnChartArea: true
            },
            ticks: {
                color: '#94a3b8',
                font: {
                    size: 11
                }
            }
        },
        x: {
            title: {
                display: true,
                text: 'Date',
                color: '#f8fafc'
            },
            ticks: {
                maxRotation: 45,
                minRotation: 45,
                color: '#94a3b8',
                font: {
                    size: 11
                }
            },
            grid: {
                color: 'rgba(148, 163, 184, 0.2)',
                drawBorder: true,
                drawOnChartArea: true
            }
        }
    },
    interaction: {
        intersect: false,
        mode: 'index' as InteractionMode
    }
  };

  return (
    <div className="expense-chart">
      <div className="chart-header">
        <button 
          className={`toggle-button ${showPaymentMode ? 'active' : ''}`}
          onClick={() => setShowPaymentMode(prev => !prev)}
        >
          {showPaymentMode ? 'Hide Payment Mode' : 'Show Payment Mode'}
        </button>
      </div>
      <Line options={options} data={data} />
    </div>
  );
};