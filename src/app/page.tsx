'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function Home() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  useEffect(() => {
    const query = new URLSearchParams();
    
    const projectParam = searchParams.get('project');
    const taskParam = searchParams.get('task');
    
    if (projectParam) {
      query.set('project', projectParam);
    }
    if (taskParam) {
      query.set('task', taskParam);
    }

    const queryString = query.toString();
    router.replace(`/tasks${queryString ? `?${queryString}` : ''}`);
  }, [router, searchParams]);

  return null; // or you could return a loading spinner here
}
