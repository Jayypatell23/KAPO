import Link from "next/link";
import { BrandLogo } from "./BrandLogo";
import { APP_TAGLINE } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-navy-deep/85 text-white/75">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-2">
          <BrandLogo size="sm" />
          <p className="text-sm text-sky-pale/80">{APP_TAGLINE}</p>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/play?mode=free-flight" className="hover:text-marigold-brand transition">
            Free Flight
          </Link>
          <Link href="/how-to-play" className="hover:text-marigold-brand transition">
            How to Play
          </Link>
          <Link href="/leaderboard" className="hover:text-marigold-brand transition">
            Leaderboard
          </Link>
          <Link href="/profile" className="hover:text-marigold-brand transition">
            Profile
          </Link>
          <Link href="/settings" className="hover:text-marigold-brand transition">
            Settings
          </Link>
          <Link href="/privacy" className="hover:text-marigold-brand transition">
            Privacy
          </Link>
        </div>
      </div>
      <div className="border-t border-white/5 py-4 text-center text-xs text-white/45">
        Celebrating Ahmedabad Uttarayan • Built for Desktop, Android & iPhone Browsers
      </div>
    </footer>
  );
}
