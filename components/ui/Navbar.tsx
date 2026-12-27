"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { getAvatarById } from "@/lib/kites";
import { usePlayerStore } from "@/store/usePlayerStore";

const NAV_LINKS = [
  { href: "/play?mode=free-flight", label: "Play" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/how-to-play", label: "How to Play" },
  { href: "/settings", label: "Settings" },
];

export function Navbar() {
  const pathname = usePathname();
  const profile = usePlayerStore((s) => s.profile);
  const [open, setOpen] = useState(false);
  const avatar = getAvatarById(profile.avatarId);

  return (
    <header className="sticky top-0 z-40 border-b border-white/15 bg-navy-deep/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <BrandLogo size="sm" />

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href.split("?")[0];
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-white/15 text-marigold-brand"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/profile"
            className="hidden items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white/20 sm:inline-flex"
          >
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br ${avatar.bg} text-xs`}
            >
              {avatar.emoji}
            </span>
            <span className="max-w-[110px] truncate">{profile.nickname || "Guest Flyer"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white md:hidden"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-navy-deep/95 px-4 pb-4 pt-2 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-white/90 hover:bg-white/10"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="mt-1 flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-sm font-semibold text-white"
            >
              <span>{avatar.emoji}</span>
              <span>{profile.nickname || "Guest Profile"}</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
