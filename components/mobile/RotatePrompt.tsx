"use client";

import { Smartphone } from "lucide-react";
import { Button } from "@/components/ui/Button";

interface RotatePromptProps {
  onContinuePortrait: () => void;
}

export function RotatePrompt({ onContinuePortrait }: RotatePromptProps) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-navy-deep/95 px-6 text-center text-white backdrop-blur-md">
      <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-marigold-brand/40 bg-saffron-brand/15">
        <Smartphone className="h-12 w-12 animate-rotate-phone text-marigold-brand" />
      </div>
      <h2 className="font-display text-2xl font-black tracking-tight">
        Rotate for the Best Sky View
      </h2>
      <p className="mt-2 max-w-xs text-sm text-sky-pale/80">
        Landscape mode gives you dual-thumb control and a wider panoramic view over Ahmedabad&apos;s rooftops.
      </p>
      <Button
        variant="secondary"
        size="sm"
        className="mt-6"
        onClick={onContinuePortrait}
      >
        Continue in Portrait
      </Button>
    </div>
  );
}
