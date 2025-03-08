'use client';

import React, { useEffect, useState } from 'react';
import { isTauri } from '@/lib/utils';
import type { Window as TauriWindowType } from '@tauri-apps/api/window';

// Dynamically import Tauri modules to prevent browser errors
let TauriWindow: typeof import('@tauri-apps/api/window').Window;
let PhysicalSize: typeof import('@tauri-apps/api/window').PhysicalSize;

// Initialize Tauri modules safely
async function initTauriModules() {
  if (isTauri()) {
    const windowModule = await import('@tauri-apps/api/window');
    TauriWindow = windowModule.Window;
    PhysicalSize = windowModule.PhysicalSize;
    return true;
  }
  return false;
}

declare global {
  interface Window {
    __TAURI__?: {
      tauri: {
        invoke(cmd: string): Promise<void>;
      };
    };
  }
}

export function WindowControls() {
  const [isReady, setIsReady] = useState(false);
  const [currentWindow, setCurrentWindow] = useState<TauriWindowType | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      try {
        // Check if we're in Tauri environment and initialize modules
        const isTauriEnv = await initTauriModules();
        if (!isTauriEnv || !mounted) return;

        const window = TauriWindow.getCurrent();
        if (window) {
          setCurrentWindow(window);
          setIsReady(true);
          // Initialize fullscreen state
          const fullscreen = await window.isFullscreen();
          setIsFullscreen(fullscreen);

          // Listen for fullscreen changes
          await window.listen('tauri://resize', async () => {
            if (mounted) {
              const fullscreen = await window.isFullscreen();
              setIsFullscreen(fullscreen);
            }
          });
        }
      } catch (error) {
        console.error('Failed to initialize Tauri window controls:', error);
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, []);

  // Don't render in browser environment
  if (!isTauri()) {
    return null;
  }

  // Don't render until Tauri is ready
  if (!isReady) {
    return null;
  }

  const handleAction = async (action: 'close' | 'minimize' | 'toggleMaximize') => {
    if (!isReady || !currentWindow) {
      console.error('Tauri window controls not initialized');
      return;
    }

    try {
      switch (action) {
        case 'minimize':
          await currentWindow.minimize();
          break;
        case 'toggleMaximize':
          const isFullscreen = await currentWindow.isFullscreen();
          if (isFullscreen) {
            // Set size before exiting fullscreen
            await currentWindow.setSize(new PhysicalSize(1200, 800));
            await currentWindow.center();
            await currentWindow.setFullscreen(false);
          } else {
            await currentWindow.setFullscreen(true);
          }
          break;
        case 'close':
          await currentWindow.close();
          break;
      }
    } catch (error) {
      console.error(`Failed to execute window action ${action}:`, error);
      if (error instanceof Error) {
        console.error('Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      }
    }
  };

  return (
    <div 
      className="flex items-center gap-2 px-4 py-2 absolute left-0 top-2.5 z-[100]"
      data-tauri-drag-region
    >
      <button
        onClick={() => handleAction("close")}
        className="w-3 h-3 rounded-full bg-[#FF5F57] hover:bg-[url('/mac_close.svg')] bg-contain bg-no-repeat ease-in-out cursor-pointer"
        aria-label="Close"
      />
      <button
        onClick={() => handleAction("minimize")}
        className={`w-3 h-3 rounded-full transition-all cursor-pointer ${
          isFullscreen 
            ? 'bg-neutral-600 hover:bg-neutral-600' 
            : 'bg-[#FFBD2E] hover:bg-[url("/mac_minimize.svg")] hover:bg-contain hover:bg-no-repeat'
        }`}
        aria-label="Minimize"
      />
      <button
        onClick={() => handleAction("toggleMaximize")}
        className={`w-3 h-3 rounded-full bg-contain bg-no-repeat transition-all cursor-pointer ${
          isFullscreen 
            ? 'bg-[#28C840] hover:bg-[url("/mac_unmax.svg")] hover:bg-contain hover:bg-no-repeat' 
            : 'bg-[#28C840] hover:bg-[url("/mac_max.svg")] hover:bg-contain hover:bg-no-repeat'
        }`}
        aria-label="Maximize"
      />
    </div>
  );
}