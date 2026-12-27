import { Footer } from "@/components/ui/Footer";
import { GlassPanel } from "@/components/ui/GlassPanel";
import { Navbar } from "@/components/ui/Navbar";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-brand via-navy-deep to-navy-deep text-white">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-3xl font-black sm:text-4xl">Privacy Information</h1>
        <p className="mt-2 text-sm text-sky-pale/75">Last updated: December 2026</p>

        <GlassPanel className="mt-6 space-y-5 p-6 text-sm leading-relaxed text-sky-pale/85">
          <section>
            <h2 className="font-display text-lg font-black text-white">1. Local Browser Storage</h2>
            <p className="mt-1.5">
              KAPO! lets you play as a guest without creating an account. Your nickname, chosen avatar, patang colors, audio/graphics settings, and local Free Flight history are stored in your browser&apos;s <code>localStorage</code> so they persist across visits.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-black text-white">2. Multiplayer &amp; Supabase</h2>
            <p className="mt-1.5">
              When you join a private multiplayer room (and Supabase is configured), your guest ID, nickname, avatar, selected kite, room membership, and completed match scores are stored in PostgreSQL. High-frequency kite movement snapshots travel ephemerally over Supabase Realtime Broadcast and are never written continuously to the database.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-black text-white">3. Security &amp; Credentials</h2>
            <p className="mt-1.5">
              No private server keys are ever shipped to the browser. Room mutations and competitive match scoring are validated server-side with Row Level Security (RLS) enabled on all database tables.
            </p>
          </section>

          <section>
            <h2 className="font-display text-lg font-black text-white">4. Removing Your Data</h2>
            <p className="mt-1.5">
              You can reset your local profile and settings anytime by clearing site data in your browser settings. Rooms automatically expire after 2 hours and empty rooms are purged by database maintenance functions.
            </p>
          </section>
        </GlassPanel>
      </main>

      <Footer />
    </div>
  );
}
