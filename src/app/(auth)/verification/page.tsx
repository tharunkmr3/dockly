'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowLeft, Loader2, CheckCircle2, Mail } from "lucide-react";
import { getSupabaseClient } from "@/lib/supabase";

export default function VerificationPage() {
  const [isVerifying, setIsVerifying] = useState(true);
  const [isSuccess, setIsSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const checkVerification = async () => {
      try {
        const supabase = getSupabaseClient();
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          throw error;
        }

        // Store the email for display
        setUserEmail(session?.user?.email ?? null);

        // If we have a session and the email is confirmed
        if (session?.user?.email_confirmed_at) {
          setIsSuccess(true);
          toast.success("Success", {
            description: "Your email has been verified successfully!"
          });
          
          // Redirect to home after 3 seconds
          setTimeout(() => {
            router.push('/');
          }, 3000);
        }
      } catch (err) {
        console.error('Verification error:', err);
      } finally {
        setIsVerifying(false);
      }
    };

    checkVerification();
  }, [router]);

  if (isVerifying) {
    return (
      <div className="min-h-screen grid lg:grid-cols-2">
        <div className="hidden lg:flex items-center justify-center bg-muted p-8">
          <div className="relative w-full max-w-lg">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-teal-500 rounded-lg opacity-20 blur-2xl" />
            <div className="relative space-y-4 text-center">
              <h2 className="text-3xl font-bold">Verifying your email</h2>
              <p className="text-muted-foreground">
                Please wait while we check your verification status.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center p-8">
          <Card className="w-full max-w-sm">
            <CardHeader className="space-y-2 text-center">
              <div className="flex justify-center mb-4">
                <Image
                  src="/dockly-app-icon.svg"
                  alt="Dockly Logo"
                  width={40}
                  height={40}
                  priority
                />
              </div>
              <CardTitle className="text-2xl font-bold">Checking verification</CardTitle>
              <CardDescription>Please wait a moment...</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center pt-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="hidden lg:flex items-center justify-center bg-muted p-8">
        <div className="relative w-full max-w-lg">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-teal-500 rounded-lg opacity-20 blur-2xl" />
          <div className="relative space-y-4 text-center">
            <h2 className="text-3xl font-bold">
              {isSuccess ? "Email verified!" : "Check your email"}
            </h2>
            <p className="text-muted-foreground">
              {isSuccess 
                ? "Thank you for verifying your email address. You can now access all features."
                : "We've sent you a verification link. Please check your email to continue."}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-8">
        <Card className="w-full max-w-sm">
          <CardHeader className="space-y-2 text-center">
            <div className="flex justify-center mb-4">
              <Image
                src="/dockly-app-icon.svg"
                alt="Dockly Logo"
                width={40}
                height={40}
                priority
              />
            </div>
            <div className="flex justify-center mb-4">
              {isSuccess ? (
                <CheckCircle2 className="h-12 w-12 text-green-500" />
              ) : (
                <Mail className="h-12 w-12 text-primary" />
              )}
            </div>
            <CardTitle className="text-2xl font-bold">
              {isSuccess ? "Email verified" : "Check your inbox"}
            </CardTitle>
            <CardDescription>
              {isSuccess 
                ? "Your email has been verified successfully. Redirecting..."
                : userEmail 
                  ? `We've sent a verification link to ${userEmail}. Please check your email to continue.`
                  : "We've sent you a verification link. Please check your email to continue."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Link 
              href="/login"
              className="flex items-center justify-center text-sm text-muted-foreground hover:text-primary"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to login
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 