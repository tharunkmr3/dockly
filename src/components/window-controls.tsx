'use client';

import React, { useEffect } from 'react';

declare global {
  interface Window {
    __TAURI__?: {
      window: {
        appWindow: {
          minimize(): Promise<void>;
          maximize(): Promise<void>;
          unmaximize(): Promise<void>;
          isMaximized(): Promise<boolean>;
          close(): Promise<void>;
        };
      };
    };
  }
}

export function WindowControls() {
  useEffect(() => {
    // This will run when the component mounts
    console.log('WindowControls component mounted');
    console.log('Tauri available:', typeof window !== 'undefined' && !!window.__TAURI__);
    console.log('Window object:', typeof window !== 'undefined' ? window : 'undefined');
  }, []);

  const handleAction = async (action: 'close' | 'minimize' | 'toggleMaximize') => {
    console.log('Attempting window action:', action);
    
    if (typeof window === 'undefined' || !window.__TAURI__?.window?.appWindow) {
      console.warn('Tauri window API not available');
      return;
    }

    const { appWindow } = window.__TAURI__.window;

    try {
      console.log('Executing window action:', action);
      if (action === "minimize") {
        await appWindow.minimize();
      } else if (action === "toggleMaximize") {
        const isMaximized = await appWindow.isMaximized();
        if (isMaximized) {
          await appWindow.unmaximize();
        } else {
          await appWindow.maximize();
        }
      } else if (action === "close") {
        await appWindow.close();
      }
      console.log('Successfully executed action:', action);
    } catch (error) {
      console.error(`Failed to execute window action ${action}:`, error);
    }
  };

  return (
    <div 
      className="flex items-center gap-2 px-4 py-2 absolute left-0 top-2.5 z-50 drag-region"
      data-tauri-drag-region
    >
      <button
        onClick={() => handleAction("close")}
        className="w-3 h-3 rounded-full bg-[#FF5F57] hover:bg-[#FF5F57]/80 transition-colors no-drag"
        aria-label="Close"
      />
      <button
        onClick={() => handleAction("minimize")}
        className="w-3 h-3 rounded-full bg-[#FFBD2E] hover:bg-[#FFBD2E]/80 transition-colors no-drag"
        aria-label="Minimize"
      />
      <button
        onClick={() => handleAction("toggleMaximize")}
        className="w-3 h-3 rounded-full bg-[#28C840] hover:bg-[#28C840]/80 transition-colors no-drag"
        aria-label="Maximize"
      />
    </div>
  );
}