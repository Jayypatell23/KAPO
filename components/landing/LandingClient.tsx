"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Crown,
  Flame,
  Gamepad2,
  Play,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
  Wind,
} from "lucide-react";
import { KITE_DESIGN_LIST } from "@/lib/kites";
import { APP_TAGLINE } from "@/lib/constants";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/ui/Footer";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { KitePreview } from "@/components/ui/KitePreview";
import { RoomModals, type RoomModalKind } from "./RoomModals";
import { usePlayerStore } from "@/store/usePlayerStore";

const HeroCanvas = dynamic(
  () => import("./HeroCanvas").then((m) => m.HeroCanvas),
  { ssr: false }
);

const GAME_MODES = [
  {
    icon: Users,
    title: "Private Battle",
    badge: "Up to 8 Players",
    desc: "Generate a 6-character room code or invite URL and clash with friends across phones and desktops.",
  },
  {
    icon: Wind,
    title: "Free Flight",
    badge: "Play Instantly",
    desc: "Master wind gusts, banking arcs, khech pulls, and sparring practice bots with zero sign-up.",
  },
  {
    icon: Flame,
    title: "1v1 Battle",
    badge: "High Tension",
    desc: "Pure skill duel with synchronized wind shifts—one clean string cut decides the champion.",
  },
  {
    icon: Sparkles,
    title: "Quick Match",
    badge: "Coming Live",
    desc: "Jump straight into open skies when matchmaking queues are active via Supabase.",
  },
  {
    icon: Crown,
    title: "Tournament",
    badge: "Knockout Cup",
    desc: "Festival bracket format for Ahmedabad rooftop champions battling through elimination rounds.",
  },
];

export function LandingClient() {
  const router = useRouter();
  const [modalKind, setModalKind] = useState<RoomModalKind>(null);
  const profile = usePlayerStore((s) => s.profile);

  useEffect(() => {
    router.prefetch("/play");
  }, [router]);

  const handlePlayNow = () => {
    if (profile.nickname.trim().length >= 2) {
      router.push("/play?mode=free-flight");
    } else {
      setModalKind("guest");
    }
  };

  return (
    <div className="min-h-screen bg-navy-deep text-white">
      {/* HERO SECTION WITH LIVE 3D AHMEDABAD SKY */}
      <section className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-gradient-to-r from-[#C4CDD4] via-[#DCCBC0] to-[#F6BE84]">
        <HeroCanvas />
        {/* Subtle readability scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-navy-deep/55 via-navy-deep/20 to-navy-deep/90" />

        {/* Top Header */}
        <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6">
          <BrandLogo size="md" />
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/how-to-play"
              className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-white/90 hover:bg-white/10 sm:inline-block"
            >
              How to Play
            </Link>
            <Link
              href="/leaderboard"
              className="hidden rounded-xl px-3 py-2 text-sm font-semibold text-white/90 hover:bg-white/10 sm:inline-block"
            >
              Leaderboard
            </Link>
            <Link href="/profile">
              <Button variant="secondary" size="sm">
                {profile.nickname || "Profile"}
              </Button>
            </Link>
          </div>
        </header>

        {/* Hero Copy & CTAs */}
        <div className="relative z-10 mx-auto flex flex-1 flex-col items-center justify-center px-4 pb-16 pt-6 text-center sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-marigold-brand/40 bg-navy-deep/55 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-marigold-brand backdrop-blur-md"
          >
            <span>Ahmedabad Uttarayan • 3D Multiplayer</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="font-display text-5xl font-black leading-[1.02] tracking-tight text-white drop-shadow-lg sm:text-7xl lg:text-8xl"
          >
            The Sky Is <span className="text-marigold-brand">Yours.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mt-4 max-w-xl text-base font-medium text-sky-pale drop-shadow sm:text-xl"
          >
            Fly high. Cut strings. Rule the sky. {APP_TAGLINE}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-8 flex w-full max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center"
          >
            <Button size="lg" onClick={handlePlayNow} className="w-full sm:w-auto">
              <Play className="h-5 w-5 fill-current" /> Play Now
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => setModalKind("create")}
              className="w-full sm:w-auto"
            >
              <Users className="h-5 w-5" /> Create Private Room
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => setModalKind("join")}
              className="w-full sm:w-auto"
            >
              Join Room <ArrowRight className="h-4 w-4" />
            </Button>
          </motion.div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-white/85">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-deep/45 px-3 py-1 backdrop-blur-sm">
              <Smartphone className="h-3.5 w-3.5 text-marigold-brand" /> Android, iPhone & Desktop
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-deep/45 px-3 py-1 backdrop-blur-sm">
              <Users className="h-3.5 w-3.5 text-sky-bright" /> Up to 8 Players / Room
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-deep/45 px-3 py-1 backdrop-blur-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> No App Install Needed
            </span>
          </div>
        </div>
      </section>

      {/* HOW TO PLAY */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10 text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-marigold-brand">
            Master the Manjha
          </p>
          <h2 className="mt-2 font-display text-3xl font-black sm:text-5xl">
            How to Fight &amp; Win
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {[
            {
              step: "01",
              icon: Gamepad2,
              title: "Ride the Wind",
              desc: "Steer with WASD / Arrows on desktop or the left virtual joystick on mobile. Feel gusts, drag, and realistic patang banking.",
            },
            {
              step: "02",
              icon: Wind,
              title: "Khech & Dheel Timing",
              desc: "Hold Space (KHECH) to pull tight and surge upward during duels. Hold Shift (DHEEL) to release slack and glide into cutting angles.",
            },
            {
              step: "03",
              icon: Trophy,
              title: "Shout KAI PO CHE!",
              desc: "Cross opponent strings under high tension with relative motion to slice their manjha, burst paper fragments, and climb the leaderboard.",
            },
          ].map((item) => (
            <GlassPanel key={item.step} className="p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-saffron-brand/20 text-marigold-brand">
                  <item.icon className="h-5 w-5" />
                </span>
                <span className="font-display text-2xl font-black text-white/20">{item.step}</span>
              </div>
              <h3 className="mt-4 font-display text-xl font-black">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-sky-pale/80">{item.desc}</p>
            </GlassPanel>
          ))}
        </div>
      </section>

      {/* GAME MODES */}
      <section className="border-y border-white/10 bg-navy-brand/55 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-sky-bright">
                Cross-Platform Skies
              </p>
              <h2 className="mt-2 font-display text-3xl font-black sm:text-5xl">
                Game Modes
              </h2>
            </div>
            <Link href="/play?mode=free-flight">
              <Button variant="secondary" size="sm">
                Start Free Flight <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GAME_MODES.map((m) => (
              <GlassPanel key={m.title} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <m.icon className="h-6 w-6 text-marigold-brand" />
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-sky-pale">
                      {m.badge}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-black">{m.title}</h3>
                  <p className="mt-1.5 text-sm text-sky-pale/75">{m.desc}</p>
                </div>
              </GlassPanel>
            ))}
          </div>
        </div>
      </section>

      {/* KITE COLLECTION */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-10 text-center">
          <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-saffron-bright">
            Handcrafted Digital Kagaj
          </p>
          <h2 className="mt-2 font-display text-3xl font-black sm:text-5xl">
            Traditional Patang Collection
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {KITE_DESIGN_LIST.map((kite) => (
            <GlassPanel
              key={kite.id}
              className="group flex flex-col items-center p-5 text-center transition hover:-translate-y-1 hover:border-marigold-brand/50"
            >
              <div className="animate-float">
                <KitePreview
                  designId={kite.id}
                  colors={kite.defaultColors}
                  pattern={kite.defaultPattern}
                  className="h-28 w-24"
                />
              </div>
              <h3 className="mt-2 font-display text-base font-black">{kite.name}</h3>
              <p className="text-xs text-marigold-brand/90">{kite.gujaratiName}</p>
              <div className="mt-3 flex w-full justify-between rounded-xl bg-white/5 px-3 py-1.5 text-[11px] font-bold text-sky-pale/85">
                <span>AGI {kite.agility}</span>
                <span>STB {kite.stability}</span>
              </div>
            </GlassPanel>
          ))}
        </div>

        <div className="mt-10 flex justify-center gap-3">
          <Link href="/profile">
            <Button variant="secondary">Customize Your Patang</Button>
          </Link>
          <Link href="/leaderboard">
            <Button variant="ghost">
              <Trophy className="h-4 w-4 text-marigold-brand" /> Global Leaderboard
            </Button>
          </Link>
        </div>
      </section>

      {/* FESTIVAL ATMOSPHERE CTA */}
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <div className="rounded-3xl border border-marigold-brand/40 bg-gradient-to-br from-saffron-brand/25 via-navy-surface to-sky-brand/20 p-8 text-center shadow-2xl sm:p-12">
          <h2 className="font-display text-3xl font-black sm:text-5xl">
            Bring the Rooftop Energy Anywhere
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-sky-pale/85 sm:text-base">
            Open one link on your phone or laptop, pick your patang, invite seven friends, and battle above Ahmedabad&apos;s sunlit terraces.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" onClick={() => setModalKind("create")}>
              Create Private Room
            </Button>
            <Button size="lg" variant="secondary" onClick={handlePlayNow}>
              Fly Free Flight Now
            </Button>
          </div>
        </div>
      </section>

      <Footer />

      <RoomModals kind={modalKind} onClose={() => setModalKind(null)} />
    </div>
  );
}
