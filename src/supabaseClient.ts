import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://nhbhdphffaegoilhqgca.supabase.co';
const supabaseKey = 'sb_publishable_LN0aFw4KoU3N8ShzgqMlPg_WJxfcRvS'; // Your public API key

export const supabase = createClient(supabaseUrl, supabaseKey); 