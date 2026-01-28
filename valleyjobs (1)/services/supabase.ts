
import { createClient } from '@supabase/supabase-js';

// Using the credentials provided by the user
const supabaseUrl = 'https://uivqblaozbkvaxjqwojt.supabase.co';
const supabaseAnonKey = 'sb_publishable_c1aca7juBrSNashR-ubyEg_eXmtLXh1';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
