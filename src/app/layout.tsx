import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { ClientLayout } from "@/components/client-layout";

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen bg-background antialiased dark relative`}>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  );
}
