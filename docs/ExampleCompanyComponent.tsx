// Example of how to modify a component to use company-specific tables
// Note: This is an example file only and is not part of the actual application
// The paths below would be correct in a real component
import { supabase, getTableName } from "../core/supabaseClient";
import { useCompany } from "../core/CompanyContext";
import { useCompanyTables } from "../shared/hooks/useCompanyTables";
import { BASE_TABLES } from "../shared/constants";

const ExampleComponent = () => {
  // Get company context and table names
  const { company, companyName } = useCompany();
  const { tables } = useCompanyTables();
  
  // Example function showing how to query data from company-specific tables
  const fetchData = async () => {
    try {
      // Use the company-specific tables
      const { data: expenses, error: expensesError } = await supabase
        .from(tables.EXPENSE)
        .select('*')
        .limit(10);
      
      if (expensesError) throw expensesError;
      
      // You can also join with other company-specific tables
      const { data: contributors, error: contributorsError } = await supabase
        .from(tables.CONTRIBUTOR)
        .select('*')
        .limit(10);
        
      if (contributorsError) throw contributorsError;
      
      // Alternative approach using getTableName directly
      const vendorTableName = getTableName(BASE_TABLES.VENDOR_LIST, company);
      const { data: vendors, error: vendorsError } = await supabase
        .from(vendorTableName)
        .select('*')
        .limit(10);
        
      if (vendorsError) throw vendorsError;
      
      // Process data...
      console.log(`Data for ${companyName}:`, { expenses, contributors, vendors });
      
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };
  
  return (
    <div>
      <h2>Working with {companyName} Data</h2>
      <button onClick={fetchData}>Fetch Data</button>
    </div>
  );
};

export default ExampleComponent;
