'use client';

import { useState, useEffect } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import { Session, User, AuthError } from '@supabase/supabase-js';
import { toast } from "sonner";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Get the current session
    const getSession = async () => {
      setLoading(true);
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.getSession();
        
        if (error) {
          throw error;
        }
        
        setSession(data.session);
        setUser(data.session?.user ?? null);
      } catch (error: unknown) {
        const authError = error as AuthError;
        setError(authError.message);
        console.error('Error getting session:', authError.message);
      } finally {
        setLoading(false);
      }
    };

    getSession();

    // Listen for auth changes
    const supabase = getSupabaseClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    // Cleanup subscription
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Sign up with email and password
  const signUp = async (email: string, password: string, name: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const supabase = getSupabaseClient();
      // Use tauri:// scheme for desktop app, fallback to http(s) for web
      const redirectUrl = typeof window !== 'undefined' && 'Deno' in window 
        ? 'tauri://verification'
        : `${window.location.origin}/verification`;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            name: name,
          }
        }
      });
      
      if (error) {
        toast.error("Sign up failed", {
          description: error.message
        });
        throw error;
      }

      if (data?.user?.identities?.length === 0) {
        toast.error("Sign up failed", {
          description: "An account with this email already exists."
        });
        throw new Error("Email already registered");
      }
      
      if (data?.user) {
        toast.success("Success", {
          description: "Please check your email to verify your account."
        });
      }

      return { data, error: null };
    } catch (error: unknown) {
      const authError = error as AuthError;
      setError(authError.message);
      console.error('Error signing up:', authError.message);
      return { data: null, error: authError.message };
    } finally {
      setLoading(false);
    }
  };

  // Sign in with email and password
  const signIn = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        if (error.message === "Invalid login credentials") {
          toast.error("Sign in failed", {
            description: "Incorrect email or password. Please try again.",
          });
        } else {
          toast.error("Error", {
            description: error.message,
          });
        }
        throw error;
      }
      
      toast.success("Success", {
        description: "Signed in successfully!",
      });
      return { data, error: null };
    } catch (error: unknown) {
      const authError = error as AuthError;
      setError(authError.message);
      console.error('Error signing in:', authError.message);
      return { data: null, error: authError.message };
    } finally {
      setLoading(false);
    }
  };

  // Sign out
  const signOut = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        throw error;
      }
      
      return { error: null };
    } catch (error: unknown) {
      const authError = error as AuthError;
      setError(authError.message);
      console.error('Error signing out:', authError.message);
      return { error: authError.message };
    } finally {
      setLoading(false);
    }
  };

  // Reset password
  const resetPassword = async (email: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const supabase = getSupabaseClient();
      const redirectUrl = typeof window !== 'undefined' && 'Deno' in window 
        ? 'tauri://reset-password'
        : `${window.location.origin}/reset-password`;
      
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: redirectUrl,
      });
      
      if (error) {
        toast.error("Password reset failed", {
          description: error.message
        });
        throw error;
      }

      toast.success("Success", {
        description: "Password reset instructions have been sent to your email."
      });
      
      return { data, error: null };
    } catch (error: unknown) {
      const authError = error as AuthError;
      setError(authError.message);
      console.error('Error resetting password:', authError.message);
      return { data: null, error: authError.message };
    } finally {
      setLoading(false);
    }
  };

  // Resend verification email
  const resendVerificationEmail = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const supabase = getSupabaseClient();
      if (!user?.email) {
        throw new Error('No email address found');
      }

      const redirectUrl = typeof window !== 'undefined' && 'Deno' in window 
        ? 'tauri://verification'
        : `${window.location.origin}/verification`;

      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
        redirectTo: redirectUrl,
      });
      
      if (error) {
        toast.error("Failed to resend verification email", {
          description: error.message
        });
        throw error;
      }

      toast.success("Success", {
        description: "Verification email has been resent. Please check your inbox."
      });
      
      return { error: null };
    } catch (error: unknown) {
      const authError = error as AuthError;
      setError(authError.message);
      console.error('Error resending verification email:', authError.message);
      return { error: authError.message };
    } finally {
      setLoading(false);
    }
  };

  // Update password
  const updatePassword = async (password: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const supabase = getSupabaseClient();
      const { error } = await supabase.auth.updateUser({
        password: password,
      });
      
      if (error) {
        throw error;
      }
      
      return { error: null };
    } catch (error: unknown) {
      const authError = error as AuthError;
      setError(authError.message);
      console.error('Error updating password:', authError.message);
      return { error: authError.message };
    } finally {
      setLoading(false);
    }
  };

  return {
    user,
    session,
    loading,
    error,
    signUp,
    signIn,
    signOut,
    resetPassword,
    resendVerificationEmail,
    updatePassword,
  };
} 