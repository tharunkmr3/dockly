'use client';

import React, { useEffect, useState } from 'react';
import { Window, PhysicalSize } from '@tauri-apps/api/window';

declare global {
  interface Window {
    __TAURI__: {
      tauri: {
        invoke(cmd: string): Promise<void>;
      };
    };
  }
}

export function WindowControls() {
  const [isReady, setIsReady] = useState(false);
  const [currentWindow, setCurrentWindow] = useState<Window | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const initTauri = async () => {
      try {
        // Test if we're in a Tauri environment by trying to use the API
        const window = Window.getCurrent();
        if (window) {
          setCurrentWindow(window);
          setIsReady(true);
          // Initialize fullscreen state
          const fullscreen = await window.isFullscreen();
          setIsFullscreen(fullscreen);
          console.log('Tauri API is available');

          // Listen for fullscreen changes
          await window.listen('tauri://resize', async () => {
            const fullscreen = await window.isFullscreen();
            setIsFullscreen(fullscreen);
          });
        } else {
          console.error('Current window not found');
        }
      } catch (error) {
        console.error('Failed to initialize Tauri API:', error);
      }
    };

    initTauri();
  }, []);

  const handleAction = async (action: 'close' | 'minimize' | 'toggleMaximize') => {
    if (!isReady || !currentWindow) {
      console.error('Tauri API not initialized yet');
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
      console.log('Successfully executed action:', action);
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

  if (!isReady) {
    return null; // Don't render controls until Tauri is ready
  }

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