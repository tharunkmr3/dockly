'use client';

// Add diagnostic logging at the top of the file
console.log('AuthGuard component initializing');

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthContext } from '@/contexts/AuthContext';

interface AuthGuardProps {
  children: React.ReactNode;
}

export function AuthGuard({ children }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading } = useAuthContext();

  // Check if current page is an auth page (login, signup, forgot-password, etc.)
  const isAuthPage = pathname === '/login' || 
                    pathname === '/signup' || 
                    pathname === '/forgot-password' ||
                    pathname === '/reset-password' ||
                    pathname === '/verification';

  useEffect(() => {
    if (!loading) {
      if (!user && !isAuthPage) {
        // If there's no user and we're not on an auth page, redirect to login
        router.push(`/login?redirectTo=${encodeURIComponent(pathname || '/')}`);
      } else if (user && isAuthPage) {
        // If we have a user and we're on an auth page, redirect to home
        router.push('/');
      }
    }
  }, [user, loading, isAuthPage, pathname, router]);

  // Show nothing while loading
  if (loading) {
    return null;
  }

  // If we're on an auth page, or we have a user, render the children
  if (isAuthPage || user) {
    return <>{children}</>;
  }

  // Otherwise, render nothing while redirecting
  return null;
} 