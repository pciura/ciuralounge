import type { Metadata, Viewport } from "next";
import "@fontsource/cinzel/500.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/source-sans-3/400.css";
import "@fontsource/source-sans-3/600.css";
import "@fontsource/source-sans-3/700.css";
import Link from "next/link";
import { ServiceWorker } from "@/components/service-worker";
import { PageTitle, Wordmark } from "@/components/page-header";
import { currentPerson, listPeople } from "@/server/people";
import { Avatar, WhoPicker } from "./who/who-picker";
import { TabBar } from "@/components/tab-bar";
import { MoodButton } from "@/components/mood";
import { moodReady } from "@/server/mood";
import { Doorman } from "@/components/house-rules";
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

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const me = await currentPerson();
  const mood = me ? moodReady() : null;
  return (
    <html lang="en">
      <body className="min-h-dvh bg-lounge-bg font-sans text-lounge-text antialiased">
        <main className="relative mx-auto w-full max-w-xl px-5 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+96px)]">
          {me ? (
            <>
              <Link
                href="/who"
                aria-label={`Mixing as ${me.name}. Switch`}
                className="absolute top-[calc(env(safe-area-inset-top)+16px)] right-3 z-[5] flex size-[52px] items-center justify-center"
              >
                <Avatar person={me} size={34} />
              </Link>
              {mood && (mood.music || mood.lights) ? <MoodButton ready={mood} bartender={me.role === "bartender"} /> : null}
              {children}
              <Doorman name={me.name} />
            </>
          ) : (
            <div className="flex flex-col gap-5">
              <Wordmark />
              <PageTitle title="Who's Mixing?" />
              <p className="text-[15px] leading-relaxed text-lounge-muted">
                Tap your name. This phone remembers it, so your ratings and notes go under your name.
              </p>
              <WhoPicker people={listPeople()} current={null} />
            </div>
          )}
        </main>
        <TabBar />
        <ServiceWorker />
      </body>
    </html>
  );
}
