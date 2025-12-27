import { useState, useEffect } from "react";
import { supabase } from "@/core/supabaseClient";
import PageLayout from "@/shared/layouts/PageLayout";
import "./Backup.css";

interface BackupHistory {
  id: number;
  backup_date: string;
  tables_backed_up: string[];
  status: string;
  file_size?: number;
  created_at: string;
}

const Backup: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [backupHistory, setBackupHistory] = useState<BackupHistory[]>([]);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // List of all tables to backup
  const TABLES_TO_BACKUP = [
    "ExpenseTable",
    "ExpensePaymentTable",
    "ContributorTable",
    "VendorListTable",
    "CategoryListTable",
    "TypeListTable",
    "plots",
    "customers",
    "plotallocations",
    "payments",
    "LandDetails"
  ];

  useEffect(() => {
    fetchBackupHistory();
  }, []);

  const fetchBackupHistory = async () => {
    try {
      const { data, error } = await supabase
        .from("backup_history")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;

      if (data && data.length > 0) {
        setBackupHistory(data);
        setLastBackup(data[0].created_at);
      }
    } catch (error) {
      console.error("Error fetching backup history:", error);
    }
  };

  const downloadJSON = (data: any, filename: string) => {
    const jsonStr = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleBackup = async () => {
    setIsLoading(true);
    setMessage(null);
    
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const allData: Record<string, any[]> = {};
      const backedUpTables: string[] = [];
      let totalSize = 0;

      // Fetch data from all tables
      for (const tableName of TABLES_TO_BACKUP) {
        try {
          const { data, error } = await supabase
            .from(tableName)
            .select("*");

          if (error) {
            console.warn(`Warning: Could not backup ${tableName}:`, error.message);
            continue;
          }

          if (data && data.length > 0) {
            allData[tableName] = data;
            backedUpTables.push(tableName);
            totalSize += JSON.stringify(data).length;
          }
        } catch (err) {
          console.warn(`Warning: Error backing up ${tableName}:`, err);
        }
      }

      if (backedUpTables.length === 0) {
        setMessage({ type: "error", text: "No data found to backup" });
        setIsLoading(false);
        return;
      }

      // Create backup file
      const backupData = {
        backup_date: new Date().toISOString(),
        tables: backedUpTables,
        data: allData
      };

      // Download the backup file
      downloadJSON(backupData, `ledger-backup-${timestamp}.json`);

      // Record backup in history table
      try {
        const { error: insertError } = await supabase
          .from("backup_history")
          .insert({
            backup_date: new Date().toISOString(),
            tables_backed_up: backedUpTables,
            status: "success",
            file_size: totalSize
          });

        if (insertError) {
          console.warn("Warning: Could not record backup history:", insertError);
        }
      } catch (historyError) {
        console.warn("Warning: Could not record backup history:", historyError);
      }

      setMessage({
        type: "success",
        text: `Backup successful! ${backedUpTables.length} tables backed up.`
      });

      // Refresh backup history
      fetchBackupHistory();
    } catch (error: any) {
      console.error("Backup error:", error);
      setMessage({
        type: "error",
        text: `Backup failed: ${error.message || "Unknown error"}`
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "N/A";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(2)} KB`;
    return `${(kb / 1024).toFixed(2)} MB`;
  };

  return (
    <PageLayout title="Database Backup">
      <div className="backup-container">
        <div className="backup-header">
          <div className="backup-info">
            <h2>Backup Database</h2>
            <p className="backup-description">
              Download a complete backup of all database tables to your computer.
              The backup will be saved as a JSON file.
            </p>
            {lastBackup && (
              <p className="last-backup-info">
                Last backup: <strong>{formatDate(lastBackup)}</strong>
              </p>
            )}
          </div>
        </div>

        <div className="backup-action">
          <button
            className="backup-button"
            onClick={handleBackup}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner">⏳</span>
                Backing up...
              </>
            ) : (
              <>
                <span className="icon">💾</span>
                Create Backup Now
              </>
            )}
          </button>

          {message && (
            <div className={`backup-message ${message.type}`}>
              {message.text}
            </div>
          )}
        </div>

        <div className="tables-list">
          <h3>Tables to be backed up:</h3>
          <div className="tables-grid">
            {TABLES_TO_BACKUP.map((table) => (
              <div key={table} className="table-item">
                📊 {table}
              </div>
            ))}
          </div>
        </div>

        {backupHistory.length > 0 && (
          <div className="backup-history">
            <h3>Backup History</h3>
            <div className="history-table">
              <table>
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Tables</th>
                    <th>File Size</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {backupHistory.map((backup) => (
                    <tr key={backup.id}>
                      <td>{formatDate(backup.created_at)}</td>
                      <td>{backup.tables_backed_up.length} tables</td>
                      <td>{formatFileSize(backup.file_size)}</td>
                      <td>
                        <span className={`status-badge ${backup.status}`}>
                          {backup.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
};

export default Backup;
