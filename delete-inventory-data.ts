import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Simple .env file parser
function loadEnvFile() {
  const envPath = path.join(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      const match = line.match(/^([^=:#]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        const value = match[2].trim().replace(/^["']|["']$/g, '');
        process.env[key] = value;
      }
    });
  }
}

loadEnvFile();

const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = process.env.VITE_ANNON_KEY || "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Error: Missing VITE_SUPABASE_URL or VITE_ANNON_KEY environment variables');
  console.log('Please ensure your .env file contains these variables.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function deleteInventoryData() {
  console.log('Starting to delete inventory data...\n');

  // Delete in proper order to respect foreign key constraints
  // Delete payments first (likely has foreign keys to customers and plots)
  console.log('Deleting payments...');
  const { error: paymentsError } = await supabase
    .from('payments')
    .delete()
    .not('paymentid', 'is', null); // Delete all records

  if (paymentsError) {
    console.error('Error deleting payments:', paymentsError);
  } else {
    console.log(`✓ Deleted all payments`);
  }

  // Delete plot allocations (likely has foreign keys to plots and customers)
  console.log('Deleting plotallocations...');
  const { error: allocationsError } = await supabase
    .from('plotallocations')
    .delete()
    .not('allocationid', 'is', null); // Delete all records

  if (allocationsError) {
    console.error('Error deleting plotallocations:', allocationsError);
  } else {
    console.log(`✓ Deleted all plotallocations`);
  }

  // Delete customers
  console.log('Deleting customers...');
  const { error: customersError } = await supabase
    .from('customers')
    .delete()
    .not('customerid', 'is', null); // Delete all records

  if (customersError) {
    console.error('Error deleting customers:', customersError);
  } else {
    console.log(`✓ Deleted all customers`);
  }

  // Delete plots
  console.log('Deleting plots...');
  const { error: plotsError } = await supabase
    .from('plots')
    .delete()
    .not('plotid', 'is', null); // Delete all records

  if (plotsError) {
    console.error('Error deleting plots:', plotsError);
  } else {
    console.log(`✓ Deleted all plots`);
  }

  console.log('\n✓ Inventory data deletion completed!');
}

deleteInventoryData().catch(console.error);
