'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Session, User, AuthError, AuthChangeEvent } from '@supabase/supabase-js';
import { toast } from "sonner";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    // Get the current session
    const getSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          throw error;
        }
        
        if (mounted) {
          setSession(session);
          setUser(session?.user ?? null);
        }
      } catch (error: unknown) {
        const authError = error as AuthError;
        setError(authError.message);
        console.error('Error getting session:', authError.message);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    getSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event: AuthChangeEvent, currentSession: Session | null) => {
        if (mounted) {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          setLoading(false);
        }
      }
    );

    // Cleanup subscription and mounted flag
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Sign up with email and password
  const signUp = async (email: string, password: string, name: string) => {
    setLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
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
      // Clear local state first
      setUser(null);
      setSession(null);

      // Clear local storage
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('design-dock-auth-storage');
      }

      // Sign out from Supabase
      const { error } = await supabase.auth.signOut({
        scope: 'local'  // Only sign out locally
      });
      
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
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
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
      if (!user?.email) {
        throw new Error('No email address found');
      }

      const { error } = await supabase.auth.resetPasswordForEmail(user.email, {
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