import { Inter } from "next/font/google";
import "@/styles/globals.css";
import "@/styles/calendar.css";
import "@/styles/calendar-fix.css";
import { WindowControls } from "@/components/window-controls";
import { AuthProvider } from "@/contexts/AuthContext";
import { AuthGuard } from "@/components/AuthGuard";
import { Toaster } from "@/components/ui/sonner";

const inter = Inter({ subsets: ["latin"] });

// Script to remove attributes added by browser extensions
const removeAttributesScript = `
  (function() {
    document.addEventListener('DOMContentLoaded', function() {
      if (document.body.hasAttribute('cz-shortcut-listen')) {
        document.body.removeAttribute('cz-shortcut-listen');
      }
    });
  })();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: removeAttributesScript }} />
      </head>
      <body className={`${inter.className} min-h-screen bg-background antialiased dark relative`} suppressHydrationWarning>
        <WindowControls />
        <AuthProvider>
          <AuthGuard>
            <main className="flex-1 overflow-hidden">
              {children}
            </main>
          </AuthGuard>
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
