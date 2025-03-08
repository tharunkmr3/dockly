'use client';

import { useSearchParams } from 'next/navigation';
import { MainLayout } from "@/components/main-layout";
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const projectId = searchParams.get('project');

  useEffect(() => {
    // If no project is selected, redirect to the first available project
    // This should be handled by your app's logic to get the user's projects
    if (!projectId) {
      // For now, we'll just remove the project param if it's invalid
      router.replace('/');
    }
  }, [projectId, router]);

  return <MainLayout />;
} 