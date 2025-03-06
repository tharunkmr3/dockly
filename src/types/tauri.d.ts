declare module '@tauri-apps/api/dialog' {
  export function open(options?: { multiple?: boolean, filters?: Array<{ name: string, extensions: string[] }> }): Promise<string | string[] | null>;
}

declare module '@tauri-apps/api/fs' {
  export function readBinaryFile(path: string): Promise<Uint8Array>;
} 