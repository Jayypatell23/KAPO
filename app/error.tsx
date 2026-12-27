"use client";

import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { GlassPanel } from "@/components/ui/GlassPanel";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-deep p-6 text-white">
      <GlassPanel className="max-w-md p-8 text-center">
        <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-marigold-brand" />
        <h1 className="font-display text-2xl font-black">Something Went Wrong</h1>
        <p className="mt-2 text-sm text-sky-pale/80">
          {error.message || "An unexpected gust knocked us off course."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={reset}>
            <RefreshCw className="h-4 w-4" /> Try Again
          </Button>
          <Link href="/">
            <Button variant="secondary">Home</Button>
          </Link>
        </div>
      </GlassPanel>
    </div>
  );
}
