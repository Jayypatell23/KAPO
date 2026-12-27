"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { soundEngine } from "@/game/audio/soundEngine";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  onClick,
  children,
  ...rest
}: ButtonProps) {
  const variants = {
    primary:
      "bg-gradient-to-r from-saffron-brand to-marigold-brand text-navy-deep font-extrabold shadow-saffron hover:brightness-105 active:scale-[0.98]",
    secondary:
      "bg-white/12 text-white border border-white/25 hover:bg-white/20 active:scale-[0.98] backdrop-blur-md font-semibold",
    ghost:
      "bg-transparent text-white/90 hover:bg-white/10 active:scale-[0.98] font-medium",
    danger:
      "bg-crimson-cut text-white font-bold hover:brightness-110 active:scale-[0.98]",
  };

  const sizes = {
    sm: "px-3.5 py-2 text-xs rounded-xl gap-1.5",
    md: "px-5 py-2.5 text-sm rounded-xl gap-2",
    lg: "px-7 py-3.5 text-base rounded-2xl gap-2.5",
  };

  return (
    <button
      {...rest}
      onClick={(e) => {
        soundEngine.playClick();
        onClick?.(e);
      }}
      className={`inline-flex items-center justify-center transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-marigold-brand ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}
