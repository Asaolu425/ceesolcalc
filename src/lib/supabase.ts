import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://jqmlygdaaeobdryyxgvt.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpxbWx5Z2RhYWVvYmRyeXl4Z3Z0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM3Mjk1NDUsImV4cCI6MjA4OTMwNTU0NX0.vRi8Ce9O-gPN9sBehWH8Z7cALO2PwkM6ejC-7TjFqa8";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);