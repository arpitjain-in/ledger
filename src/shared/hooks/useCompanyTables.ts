import { useCompany } from "@/core/CompanyContext";
import { getTableName } from "@/core/supabaseClient";
import { BASE_TABLES, TABLES } from "@/shared/constants";

/**
 * Hook for accessing the correct table names based on selected company
 */
export const useCompanyTables = () => {
  const { company } = useCompany();
  
  const getTables = () => {
    const tables: Record<string, string> = {};
    
    try {
      // Generate prefixed table names for all base tables
      Object.entries(BASE_TABLES).forEach(([key, baseTableName]) => {
        tables[key] = getTableName(baseTableName, company);
      });
    } catch (error) {
      // Fallback to standard tables if there's an error
      console.error('Error generating company-specific table names:', error);
      return TABLES;
    }
    
    return tables;
  };
  
  // For backward compatibility, if we're using Vidya Sagar during transition,
  // the companyId is empty string since tables aren't prefixed
  const companyId = company === 'vidyaSagar' ? '' : 'gk';
  
  return {
    tables: getTables(),
    company,
    companyId
  };
};
