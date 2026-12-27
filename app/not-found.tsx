import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-navy-brand to-navy-deep p-6 text-center text-white">
      <BrandLogo size="lg" />
      <h1 className="mt-6 font-display text-5xl font-black text-marigold-brand">404</h1>
      <p className="mt-2 max-w-md text-sm text-sky-pale/80">
        This kite drifted out of Ahmedabad&apos;s sky. Let&apos;s get you back to the terrace.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/">
          <Button>Back to Home</Button>
        </Link>
        <Link href="/play?mode=free-flight">
          <Button variant="secondary">Play Free Flight</Button>
        </Link>
      </div>
    </div>
  );
}
