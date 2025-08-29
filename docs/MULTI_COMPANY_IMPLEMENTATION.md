# Multi-Company Implementation Guide

This guide explains how to update your codebase to support multiple companies (Vidya Sagar Colony and Gokuldham) with the same UI but different database tables.

## Changes Made

1. **CompanyContext**: Created a context to manage the selected company throughout the application.
2. **Table Name Utility**: Added a `getTableName()` function to get the proper table name with company prefix.
3. **Company Selector**: Added a dropdown in Dashboard to switch between companies.
4. **Custom Hook**: Created `useCompanyTables` for easy access to company-specific tables.
5. **UI Updates**: Added visual indicators of the selected company.

## Required Updates Across the Application

To fully implement multi-company support, you need to update all components that interact with database tables:

### 1. Replace all direct table references:

Instead of:
```typescript
import { TABLES } from "@/shared/constants";

// ...
const { data, error } = await supabase
  .from(TABLES.EXPENSE)
  .select('*');
```

Use:
```typescript
import { useCompanyTables } from "@/shared/hooks/useCompanyTables";

// Inside component:
const { tables } = useCompanyTables();

// ...
const { data, error } = await supabase
  .from(tables.EXPENSE)
  .select('*');
```

### 2. Update string templates with table names:

Instead of:
```typescript
supabase.from(TABLES.EXPENSE)
  .select(`*, contributors:${TABLES.CONTRIBUTOR}!paid_by_id(id, name)`)
```

Use:
```typescript
supabase.from(tables.EXPENSE)
  .select(`*, contributors:${tables.CONTRIBUTOR}!paid_by_id(id, name)`)
```

### 3. Update database triggers and policies:

When setting up the database, you'll need to create identical tables, triggers, and policies for both company prefixes (`vs_` and `gk_`).

### 4. Migration strategy:

1. **Create new tables**: Create new company-specific tables with the proper prefixes
2. **Transfer existing data**: Move data from existing tables to the appropriate company table
3. **Update components**: Update all components to use the company-specific tables through the hook

## Database Structure

Each company should have identical table structures with different prefixes:

- Vidya Sagar Colony: `vs_ExpenseTable`, `vs_ContributorTable`, etc.
- Gokuldham: `gk_ExpenseTable`, `gk_ContributorTable`, etc.

## Testing

When testing the application:
1. Verify that switching companies properly changes the data source
2. Confirm that each company's data remains separate
3. Test all CRUD operations in both company contexts
