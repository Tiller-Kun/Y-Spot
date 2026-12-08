import { createClient } from '@supabase/supabase-js';

// The shared Y-Spot project, so a fresh clone connects without any setup.
// Both values are public by design: the publishable key ships inside every copy of the app,
// and the database's row-level security policies decide what it can do. NEVER put the
// service role (secret) key here or anywhere in the app.
const PUBLIC_SUPABASE_URL = 'https://qolztnafreggfebryvtc.supabase.co';
const PUBLIC_SUPABASE_KEY = 'sb_publishable_RuXUvwhzNkq5UhUyQSRldg_91fYLU9S';

// EXPO_PUBLIC_ env vars (.env, or EAS for cloud builds) override these, e.g. to use your own project.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL || PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || PUBLIC_SUPABASE_KEY;

/**
 * No login yet, so sessions aren't persisted. When accounts are added, pass
 * AsyncStorage as `auth.storage` and turn `persistSession` on.
 */
export const supabase = url && anonKey ? createClient(url, anonKey, { auth: { persistSession: false } }) : null;
