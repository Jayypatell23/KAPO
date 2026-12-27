"use client";

import Link from "next/link";
import { AlertTriangle, Home } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/GlassPanel";

export function WebGLFallback({ reason }: { reason?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-navy-brand via-sky-brand/40 to-navy-deep p-6 text-white">
      <GlassPanel className="max-w-md p-6 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-marigold-brand" />
        <h2 className="font-display text-2xl font-black">3D Graphics Unavailable</h2>
        <p className="mt-2 text-sm text-sky-pale/85">
          {reason ||
            "Your browser or device could not start WebGL. Try enabling hardware acceleration, updating your browser, or closing heavy tabs."}
        </p>
        <div className="mt-6 flex justify-center">
          <Link href="/">
            <Button>
              <Home className="h-4 w-4" /> Back to Home
            </Button>
          </Link>
        </div>
      </GlassPanel>
    </div>
  );
}
