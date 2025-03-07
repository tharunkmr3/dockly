'use client';

import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database.types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

if (!supabaseUrl) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
if (!supabaseAnonKey) throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY");

// Create a singleton instance with a more robust approach
let supabaseInstance: ReturnType<typeof createClient<Database>> | null = null;

// Use a function to get the instance instead of an IIFE
export function getSupabaseClient() {
  if (!supabaseInstance) {
    supabaseInstance = createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        storageKey: 'design-dock-auth-storage',
      }
    });
  }
  return supabaseInstance;
}

// For backward compatibility
export const supabase = getSupabaseClient(); 