# Database Migration Guide for Multi-Company Support

## Current Situation
- Current tables in Supabase are unprefixed and contain data for Vidya Sagar Colony
- We're implementing support for a second company (Gokuldham)

## Transition Plan

### Phase 1: Implement Company Selection with Existing Tables
1. Current implementation sets Vidya Sagar to use unprefixed tables
2. Gokuldham will use tables with the `gk_` prefix
3. Application shows a company selector but preserves all existing functionality

### Phase 2: Create Tables for Gokuldham
1. Create new tables with the `gk_` prefix matching the schema of existing tables:
   ```sql
   -- Example for creating a Gokuldham expense table
   CREATE TABLE gk_ExpenseTable (
     -- Copy the same schema as ExpenseTable
   );
   
   -- Repeat for all other tables
   ```

2. Ensure proper relationships and foreign keys are set up
3. Set up any required triggers and policies on the new tables

### Phase 3: Testing
1. Test switching between companies
2. Verify that existing data for Vidya Sagar Colony is accessible
3. Test creating new data for Gokuldham

### Final Phase (Optional): Rename Vidya Sagar Tables
If you want consistency with prefixes for all companies:

1. Create new tables with the `vs_` prefix
   ```sql
   CREATE TABLE vs_ExpenseTable AS SELECT * FROM ExpenseTable;
   -- Repeat for all tables
   ```

2. Update the `getTableName` function in supabaseClient.ts:
   ```typescript
   export const getTableName = (baseTable: string, company: Company) => {
     const prefix = company === 'vidyaSagar' ? 'vs_' : 'gk_';
     return `${prefix}${baseTable}`;
   };
   ```

3. Migrate all data from unprefixed tables to prefixed ones

## Implementation Notes

1. During the transition phase, the `getTableName` function is set to:
   - Return unprefixed table names for Vidya Sagar Colony
   - Return prefixed (`gk_`) table names for Gokuldham

2. Components using the `useCompanyTables` hook will automatically use the correct tables

3. For any issues that arise, check:
   - The company selected in the Dashboard dropdown
   - Console errors related to missing tables
   - That all SQL queries are using the correct table names
