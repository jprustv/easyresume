
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "REDACTED";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "REDACTED";

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
}

// Server-side client with admin privileges (Service Role)
// NEVER expose this client to the browser
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
