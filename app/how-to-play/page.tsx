import Link from "next/link";
import { ArrowDown, ArrowUp, Keyboard, Scissors, Smartphone, Wind } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/ui/Footer";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { Navbar } from "@/components/ui/Navbar";

export default function HowToPlayPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-brand via-navy-deep to-navy-deep text-white">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-marigold-brand">
          Flight Manual
        </p>
        <h1 className="mt-1 font-display text-3xl font-black sm:text-5xl">
          How to Play KAPO!
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-sky-pale/85 sm:text-base">
          KAPO! simulates traditional Gujarati patang aerodynamics: wind gusts, banking drag, string sag, tension, and real manjha string-intersection cutting.
        </p>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <GlassPanel className="p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-black">
              <Keyboard className="h-5 w-5 text-marigold-brand" /> Desktop Controls
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-sky-pale/90">
              <li className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Move Up / Climb</span>
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs">W / ↑</kbd>
              </li>
              <li className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Dive Down</span>
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs">S / ↓</kbd>
              </li>
              <li className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Bank Left / Right</span>
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs">A / D or ← / →</kbd>
              </li>
              <li className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Pull String (Khech)</span>
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs">Space</kbd>
              </li>
              <li className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Release String (Dheel)</span>
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs">Shift</kbd>
              </li>
              <li className="flex items-center justify-between">
                <span>Relaunch (Free Flight) / Camera</span>
                <kbd className="rounded bg-white/15 px-2 py-0.5 font-mono text-xs">R / C</kbd>
              </li>
            </ul>
          </GlassPanel>

          <GlassPanel className="p-6">
            <h2 className="flex items-center gap-2 font-display text-xl font-black">
              <Smartphone className="h-5 w-5 text-sky-bright" /> Mobile Controls
            </h2>
            <p className="mt-3 text-sm text-sky-pale/85">
              Rotate your phone to <strong>landscape</strong> for the widest view over Ahmedabad&apos;s skyline and comfortable dual-thumb controls.
            </p>
            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-xl bg-white/5 p-3">
                <strong className="text-marigold-brand">Left Thumb — Virtual Joystick:</strong>{" "}
                Smoothly steer your kite in any direction. Choose fixed or floating mode in Settings.
              </div>
              <div className="flex gap-2">
                <div className="flex-1 rounded-xl bg-saffron-brand/20 p-3">
                  <div className="flex items-center gap-1 font-extrabold text-marigold-brand">
                    <ArrowUp className="h-4 w-4" /> KHECH
                  </div>
                  <p className="mt-1 text-xs text-sky-pale/80">Pull taut &amp; climb sharply.</p>
                </div>
                <div className="flex-1 rounded-xl bg-sky-brand/20 p-3">
                  <div className="flex items-center gap-1 font-extrabold text-sky-bright">
                    <ArrowDown className="h-4 w-4" /> DHEEL
                  </div>
                  <p className="mt-1 text-xs text-sky-pale/80">Release slack &amp; drift wider.</p>
                </div>
              </div>
            </div>
          </GlassPanel>
        </div>

        <GlassPanel className="mt-6 p-6">
          <h2 className="flex items-center gap-2 font-display text-xl font-black">
            <Scissors className="h-5 w-5 text-marigold-brand" /> How Kite Cutting Works
          </h2>
          <div className="mt-4 grid gap-4 text-sm text-sky-pale/85 sm:grid-cols-3">
            <div>
              <strong className="text-white">1. Cross the Strings</strong>
              <p className="mt-1">
                Kites never get cut simply by overlapping sails. Position your manjha line across your opponent&apos;s line mid-air.
              </p>
            </div>
            <div>
              <strong className="text-white">2. Build Tension &amp; Speed</strong>
              <p className="mt-1">
                Hold <strong>Khech</strong> or time a fast <strong>Dheel</strong> to maximize combined tension and relative string motion while locked.
              </p>
            </div>
            <div>
              <strong className="text-white">3. Read the Wind</strong>
              <p className="mt-1 flex items-center gap-1">
                <Wind className="h-4 w-4 text-sky-bright" /> Dynamic gusts boost lift—fight from slightly above and upwind for an edge!
              </p>
            </div>
          </div>
        </GlassPanel>

        <div className="mt-8 flex justify-center">
          <Link href="/play?mode=free-flight">
            <Button size="lg">Try Free Flight Now</Button>
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
