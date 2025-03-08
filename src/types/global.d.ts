interface Window {
  __TAURI_INTERNALS__?: unknown;
  __TAURI__?: {
    tauri: {
      invoke(cmd: string): Promise<void>;
    };
  };
} 