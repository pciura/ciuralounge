"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Make Now", icon: "coupe" },
  { href: "/recipes", label: "Recipes", icon: "book" },
  { href: "/gallery", label: "Gallery", icon: "gallery" },
  { href: "/bar", label: "Bar", icon: "bottle" },
  { href: "/shopping", label: "Shopping", icon: "cart" },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-lounge-line bg-lounge-tab pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-xl">
        {TABS.map((t) => {
          const active = t.href === "/" ? path === "/" : path.startsWith(t.href);
          return (
            <li key={t.href} className="flex-1">
              <Link
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-[64px] flex-col items-center justify-center gap-1 text-[11px] font-bold tracking-wide ${
                  active ? "text-lounge-gold" : "text-[#c9bba3]"
                }`}
              >
                <Icon name={t.icon} />
                <span>{t.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
