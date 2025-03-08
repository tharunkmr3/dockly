import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { WindowControls } from "@/components/window-controls";
import { AuthProvider } from "@/components/auth-provider";
import { AuthGuard } from "@/components/auth-guard";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
