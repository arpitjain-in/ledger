import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Define available companies
export type Company = 'vidyaSagar' | 'gokuldham';

// Define the context type
type CompanyContextType = {
  company: Company;
  setCompany: (company: Company) => void;
  companyName: string;
};

// Create the context
const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

// Local storage key for persisting selection
const COMPANY_STORAGE_KEY = 'selectedCompany';

// Company display names mapping
const companyNames: Record<Company, string> = {
  vidyaSagar: 'Vidya Sagar Colony',
  gokuldham: 'Gokuldham'
};

// Provider component
export const CompanyProvider: React.FC<{children: ReactNode}> = ({ children }) => {
  // Initialize state with stored preference or default to vidyaSagar
  const [company, setCompanyState] = useState<Company>(() => {
    const storedCompany = localStorage.getItem(COMPANY_STORAGE_KEY);
    // Force default to vidyaSagar if stored value is invalid or missing
    return (storedCompany === 'vidyaSagar' || storedCompany === 'gokuldham') 
      ? (storedCompany as Company) 
      : 'vidyaSagar';
  });

  // Compute the company display name
  const companyName = companyNames[company];

  // Update local storage when company changes
  const setCompany = (newCompany: Company) => {
    setCompanyState(newCompany);
    localStorage.setItem(COMPANY_STORAGE_KEY, newCompany);
  };

  // Update local storage if company changes
  useEffect(() => {
    localStorage.setItem(COMPANY_STORAGE_KEY, company);
  }, [company]);

  return (
    <CompanyContext.Provider value={{ company, setCompany, companyName }}>
      {children}
    </CompanyContext.Provider>
  );
};

// Custom hook for using the company context
export const useCompany = (): CompanyContextType => {
  const context = useContext(CompanyContext);
  if (context === undefined) {
    throw new Error('useCompany must be used within a CompanyProvider');
  }
  return context;
};
