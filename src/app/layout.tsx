import type { Metadata, Viewport } from "next";
import "@fontsource/cinzel/500.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/source-sans-3/400.css";
import "@fontsource/source-sans-3/600.css";
import "@fontsource/source-sans-3/700.css";
import { ServiceWorker } from "@/components/service-worker";
import { TabBar } from "@/components/tab-bar";
import { APP_NAME, APP_SHORT_NAME, BRAND } from "@/lib/brand";
import "./globals.css";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Our cocktail recipes, our bar, and what we can make tonight.",
  robots: { index: false, follow: false },
  applicationName: APP_NAME,
  // iPhone "Add to Home Screen": open full-screen with a short label under the icon.
  appleWebApp: { capable: true, title: APP_SHORT_NAME, statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: BRAND.background,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-lounge-bg font-sans text-lounge-text antialiased">
        <main className="mx-auto w-full max-w-xl px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+96px)]">
          {children}
        </main>
        <TabBar />
        <ServiceWorker />
      </body>
    </html>
  );
}
