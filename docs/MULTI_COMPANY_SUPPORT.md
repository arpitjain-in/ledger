# Multi-Company Support

This application supports managing data for multiple companies with identical UI structure but separate data tables.

## Features

- Company selector in the Dashboard UI
- Separate database tables for each company
- Consistent UI across both company views
- Persistent selection (remembered between sessions)

## Companies

Currently supported:

- **Vidya Sagar Colony** - Uses tables with `vs_` prefix
- **Gokuldham** - Uses tables with `gk_` prefix

## Implementation Details

### Company Selection

The company selection is implemented using React Context API. The selection is persisted in local storage so that users don't need to select their company every time they log in.

### Database Tables

Each company has its own set of tables with a prefix:
- `vs_` for Vidya Sagar Colony
- `gk_` for Gokuldham

### How to Use in Components

To access the correct table names in your components, use the `useCompanyTables` hook:

```tsx
import { useCompanyTables } from "@/shared/hooks/useCompanyTables";

const MyComponent = () => {
  const { tables, company, companyId } = useCompanyTables();
  
  // Example: Access the expense table for the selected company
  const fetchExpenses = async () => {
    const { data, error } = await supabase
      .from(tables.EXPENSE)
      .select('*');
    
    // Process data...
  };
  
  return (
    // Component JSX
  );
};
```

### Database Setup

When setting up the database, you'll need to create tables for each company with the appropriate prefixes. For example:

- `vs_ExpenseTable` and `gk_ExpenseTable`
- `vs_ContributorTable` and `gk_ContributorTable`
- etc.

Both sets of tables should have identical schemas.
