import type { Metadata } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/jetbrains-mono";
import { app } from "@/lib/lab/config";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: app.name,
  description: app.tagline,
  icons: "/favicon.svg",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-card focus:p-4"
        >
          Skip to content
        </a>
        {children}
        <Toaster theme="light" />
      </body>
    </html>
  );
}
