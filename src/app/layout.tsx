'use client';

import { metadata } from './metadata';
import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { AuthGuard } from "@/components/AuthGuard";
import { Toaster } from "@/components/ui/sonner";
import { WindowControls } from "@/components/window-controls";
import { useEffect, useState } from "react";

const inter = Inter({ subsets: ["latin"] });

export { metadata };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [error, setError] = useState<Error | null>(null);

  // Error boundary for the entire app
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      console.error("Global error caught:", event.error);
      setError(event.error);
    };

    window.addEventListener('error', handleError);
    
    return () => {
      window.removeEventListener('error', handleError);
    };
  }, []);

  // If there's an error, show a simple error screen instead of a blank screen
  if (error) {
    return (
      <html lang="en">
        <body className="bg-background text-foreground flex items-center justify-center min-h-screen p-4">
          <div className="max-w-md w-full bg-card p-6 rounded-lg shadow-lg">
            <h1 className="text-xl font-bold mb-4">Something went wrong</h1>
            <p className="mb-4">The application encountered an error. Please try restarting the app.</p>
            <pre className="bg-muted p-2 rounded text-xs overflow-auto max-h-[200px]">
              {error.message}
            </pre>
            <button 
              onClick={() => window.location.reload()} 
              className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
            >
              Reload App
            </button>
          </div>
        </body>
      </html>
    );
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen bg-background antialiased dark relative`}>
        <WindowControls />
        <AuthProvider>
          <AuthGuard>
            <main className="flex-1 overflow-auto">
              {children}
            </main>
          </AuthGuard>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
