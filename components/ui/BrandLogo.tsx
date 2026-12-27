"use client";

import Link from "next/link";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  asLink?: boolean;
}

export function BrandLogo({ size = "md", asLink = true }: BrandLogoProps) {
  const iconSize = size === "lg" ? "h-12 w-12" : size === "sm" ? "h-8 w-8" : "h-10 w-10";
  const textSize =
    size === "lg" ? "text-3xl sm:text-4xl" : size === "sm" ? "text-lg" : "text-2xl";

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`relative flex ${iconSize} items-center justify-center rounded-xl bg-gradient-to-br from-saffron-brand via-marigold-brand to-saffron-deep shadow-saffron`}
      >
        <svg viewBox="0 0 40 40" className="h-[72%] w-[72%]" fill="none" aria-hidden="true">
          <path
            d="M20 3L35 19L20 37L5 19L20 3Z"
            fill="#FFFDF7"
            stroke="#0B1D3A"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M20 3V37" stroke="#0B1D3A" strokeWidth="1.8" />
          <path d="M6 19Q20 13 34 19" stroke="#0B1D3A" strokeWidth="1.8" />
          <path d="M20 3L35 19L20 19V3Z" fill="#FF6B1A" fillOpacity="0.9" />
          <path d="M20 37L16 40H24L20 37Z" fill="#FFC933" />
        </svg>
      </span>
      <span className={`${textSize} font-display font-black tracking-tight text-white drop-shadow`}>
        KAPO<span className="text-marigold-brand">!</span>
      </span>
    </span>
  );

  if (!asLink) return content;
  return (
    <Link href="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-marigold-brand rounded-lg">
      {content}
    </Link>
  );
}
