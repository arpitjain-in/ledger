# Database Backup Feature

This feature allows you to backup all database tables to your local computer and track backup history.

## Setup Instructions

### 1. Create the backup_history table in Supabase

You need to run the SQL migration to create the `backup_history` table in your Supabase database.

**Steps:**
1. Go to your Supabase Dashboard
2. Navigate to the SQL Editor
3. Copy the contents of `db/migrations/create_backup_history_table.sql`
4. Paste it into the SQL Editor
5. Click "Run" to execute the migration

Alternatively, you can run it directly from the Supabase SQL Editor:

```sql
-- Create backup_history table to track database backups

CREATE TABLE IF NOT EXISTS backup_history (
    id BIGSERIAL PRIMARY KEY,
    backup_date TIMESTAMP WITH TIME ZONE NOT NULL,
    tables_backed_up TEXT[] NOT NULL,
    status TEXT NOT NULL DEFAULT 'success',
    file_size BIGINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_backup_history_created_at ON backup_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_backup_history_status ON backup_history(status);
```

### 2. Configure Row Level Security (RLS) - Optional but Recommended

If you have RLS enabled on your database, you may need to add policies for the backup_history table:

```sql
-- Enable RLS
ALTER TABLE backup_history ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read backup history
CREATE POLICY "Allow authenticated users to read backup history"
ON backup_history FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert backup records
CREATE POLICY "Allow authenticated users to insert backup records"
ON backup_history FOR INSERT
TO authenticated
WITH CHECK (true);
```

### 3. Access the Backup Page

1. Log in to your application
2. Go to the Dashboard
3. Click on "Database Backup" (💾 icon)
4. Click "Create Backup Now" button
5. The backup file will be downloaded to your computer as a JSON file

## Features

### Backup Functionality
- Backs up all configured database tables
- Downloads backup as a JSON file with timestamp
- Includes metadata (backup date, table list)
- Gracefully handles missing tables

### Backup History
- Tracks all backup operations
- Shows date, number of tables, file size, and status
- Displays last 10 backup records
- Shows when the last backup was performed

### Tables Included in Backup
The following tables are backed up:
- ExpenseTable
- ExpensePaymentTable
- ContributorTable
- VendorListTable
- CategoryListTable
- TypeListTable
- plots
- customers
- plotallocations
- payments
- LandDetails

## Backup File Format

The backup file is a JSON file with the following structure:

```json
{
  "backup_date": "2024-12-26T10:30:00.000Z",
  "tables": ["ExpenseTable", "ContributorTable", ...],
  "data": {
    "ExpenseTable": [...],
    "ContributorTable": [...],
    ...
  }
}
```

## Customization

### Adding More Tables to Backup

Edit [Backup.tsx](src/features/backup/components/Backup.tsx) and update the `TABLES_TO_BACKUP` array:

```typescript
const TABLES_TO_BACKUP = [
  "ExpenseTable",
  "YourNewTable",
  // ... add more tables
];
```

### Changing Backup File Format

You can modify the `downloadJSON` function to change the file format (e.g., CSV, Excel, etc.).

## Troubleshooting

### "No data found to backup" Error
- Ensure your database tables contain data
- Check that table names in `TABLES_TO_BACKUP` match your actual table names
- Verify your Supabase connection is working

### Backup History Not Showing
- Make sure you've run the SQL migration to create the `backup_history` table
- Check that RLS policies allow reading from the table
- Verify your user is authenticated

### Tables Not Being Backed Up
- Check the browser console for error messages
- Ensure the table names are correct
- Verify your Supabase user has read permissions on all tables

## Security Considerations

- Backup files contain sensitive data - store them securely
- Only authenticated users can access the backup page (protected by ProtectedRoute)
- Consider encrypting backup files for sensitive data
- Regularly clean up old backup files from your local storage

## Future Enhancements

Potential improvements:
- Add automatic scheduled backups
- Implement backup restoration functionality
- Add encryption for backup files
- Support for selective table backups
- Export to different formats (CSV, Excel)
- Cloud storage integration (S3, Google Drive, etc.)
