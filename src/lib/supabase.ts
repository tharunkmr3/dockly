'use client';

import { createClient } from '@supabase/supabase-js';

// Get environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Check if we're in a browser environment and if the URL is a placeholder
const isBrowser = typeof window !== 'undefined';
const isPlaceholder = supabaseUrl.includes('your-supabase');

// Only create the client if we have valid credentials or if we're in the browser
export const supabase = (!isPlaceholder || isBrowser) 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Function to get the client safely
export function getSupabaseClient() {
  if (!supabase) {
    console.error('Supabase client not initialized. Please set valid NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables.');
    
    // Return a mock client for SSR when using placeholder values
    return {
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        signUp: async () => ({ data: null, error: null }),
        signInWithPassword: async () => ({ data: null, error: null }),
        signOut: async () => ({ error: null }),
        resetPasswordForEmail: async () => ({ data: null, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        updateUser: async () => ({ data: null, error: null }),
      }
    };
  }
  
  return supabase;
} 