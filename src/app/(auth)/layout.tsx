'use client';

import { AuthLeftPanel } from '@/components/auth/left-panel';
import { WindowControls } from '@/components/window-controls';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 relative">
      <WindowControls />
      <AuthLeftPanel />
      <div className="flex items-center justify-center p-8">
        {children}
      </div>
    </div>
  );
} 