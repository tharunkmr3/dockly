import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { MainLayout } from "@/components/main-layout";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "DesignDock",
  description: "Your all-in-one design workspace",
  icons: {
    icon: [
      {
        url: "/dockly-app-icon.svg",
        type: "image/svg+xml",
      }
    ]
  }
};

export default function RootLayout() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen bg-background antialiased dark`}>
        <MainLayout />
      </body>
    </html>
  );
}
