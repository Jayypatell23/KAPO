"use client";

import type { ReactNode } from "react";

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
  tone?: "dark" | "light";
}

export function GlassPanel({
  children,
  className = "",
  tone = "dark",
}: GlassPanelProps) {
  const base =
    tone === "dark"
      ? "bg-navy-deep/65 border-white/15 text-white"
      : "bg-white/15 border-white/30 text-white";

  return (
    <div
      className={`rounded-2xl border backdrop-blur-md shadow-glass ${base} ${className}`}
    >
      {children}
    </div>
  );
}
