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

-- Add index on created_at for faster queries
CREATE INDEX IF NOT EXISTS idx_backup_history_created_at ON backup_history(created_at DESC);

-- Add index on status for filtering
CREATE INDEX IF NOT EXISTS idx_backup_history_status ON backup_history(status);

-- Add comment to table
COMMENT ON TABLE backup_history IS 'Tracks all database backup operations';

-- Add comments to columns
COMMENT ON COLUMN backup_history.id IS 'Unique identifier for each backup record';
COMMENT ON COLUMN backup_history.backup_date IS 'Date and time when the backup was performed';
COMMENT ON COLUMN backup_history.tables_backed_up IS 'Array of table names that were backed up';
COMMENT ON COLUMN backup_history.status IS 'Status of the backup operation (success, failed, pending)';
COMMENT ON COLUMN backup_history.file_size IS 'Size of the backup file in bytes';
COMMENT ON COLUMN backup_history.created_at IS 'Timestamp when this record was created';
COMMENT ON COLUMN backup_history.updated_at IS 'Timestamp when this record was last updated';

-- Create a trigger to automatically update the updated_at column
CREATE OR REPLACE FUNCTION update_backup_history_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_backup_history_updated_at
    BEFORE UPDATE ON backup_history
    FOR EACH ROW
    EXECUTE FUNCTION update_backup_history_updated_at();
