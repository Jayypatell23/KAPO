import type { KiteColors, KiteDesign, KiteDesignId, KitePatternId } from "@/types/game";

export const KITE_DESIGNS: Record<KiteDesignId, KiteDesign> = {
  classic: {
    id: "classic",
    name: "Classic Patang",
    gujaratiName: "સદા પતંગ",
    description: "Balanced Ahmedabad diamond fighter ideal for smooth turns and crisp khech pulls.",
    defaultColors: {
      primary: "#FF6B1A",
      secondary: "#FFC933",
      accent: "#0B1D3A",
      tail: "#FF6B1A",
    },
    defaultPattern: "diamond",
    widthScale: 1.0,
    heightScale: 1.08,
    tailLength: 2.2,
    tailCount: 1,
    agility: 8,
    stability: 9,
    cutBonus: 1.0,
  },
  fighter: {
    id: "fighter",
    name: "Fighter Patang",
    gujaratiName: "ચાંદદાર પતંગ",
    description: "Taut bamboo frame built for aggressive cutting angles and high-tension duels.",
    defaultColors: {
      primary: "#EF233C",
      secondary: "#FFFDF7",
      accent: "#0B1D3A",
      tail: "#FFC933",
    },
    defaultPattern: "stripe",
    widthScale: 0.94,
    heightScale: 1.15,
    tailLength: 1.9,
    tailCount: 1,
    agility: 10,
    stability: 7,
    cutBonus: 1.12,
  },
  butterfly: {
    id: "butterfly",
    name: "Butterfly Patang",
    gujaratiName: "પતંગિયું",
    description: "Wide twin-wing silhouette with flowing ribbon tails and effortless glide.",
    defaultColors: {
      primary: "#1BA8F0",
      secondary: "#FFC933",
      accent: "#FFFFFF",
      tail: "#FF6B1A",
    },
    defaultPattern: "sunburst",
    widthScale: 1.24,
    heightScale: 0.96,
    tailLength: 3.1,
    tailCount: 2,
    agility: 8,
    stability: 10,
    cutBonus: 0.98,
  },
  traditional: {
    id: "traditional",
    name: "Traditional Patang",
    gujaratiName: "આંખેદાર",
    description: "Heritage pol-market pattern with bold festive geometry and steady wind tracking.",
    defaultColors: {
      primary: "#8A2BE2",
      secondary: "#FF6B1A",
      accent: "#FFC933",
      tail: "#1BA8F0",
    },
    defaultPattern: "checker",
    widthScale: 1.04,
    heightScale: 1.1,
    tailLength: 2.6,
    tailCount: 1,
    agility: 9,
    stability: 8,
    cutBonus: 1.04,
  },
  premium: {
    id: "premium",
    name: "Royal Uttarayan",
    gujaratiName: "મહારાજા",
    description: "Gold-accented festive champion patang crafted with double streamer tails.",
    defaultColors: {
      primary: "#0B1D3A",
      secondary: "#FFC933",
      accent: "#FF6B1A",
      tail: "#FFC933",
    },
    defaultPattern: "mandala",
    widthScale: 1.08,
    heightScale: 1.16,
    tailLength: 3.4,
    tailCount: 3,
    agility: 10,
    stability: 9,
    cutBonus: 1.1,
    unlockRequirement: "Available for festival season",
  },
};

export const KITE_DESIGN_LIST: KiteDesign[] = Object.values(KITE_DESIGNS);

export const KITE_PATTERN_OPTIONS: Array<{ id: KitePatternId; label: string }> = [
  { id: "diamond", label: "Diamond" },
  { id: "stripe", label: "Stripe" },
  { id: "sunburst", label: "Sunburst" },
  { id: "checker", label: "Festive Grid" },
  { id: "mandala", label: "Mandala" },
];

export const KITE_COLOR_SWATCHES: Array<{ name: string; colors: KiteColors }> = [
  {
    name: "Matka Classic",
    colors: { primary: "#E8DE38", secondary: "#F062A2", accent: "#6B2FB3", tail: "#6B2FB3" },
  },
  {
    name: "Saffron Sun",
    colors: { primary: "#FF6B1A", secondary: "#FFC933", accent: "#0B1D3A", tail: "#FF6B1A" },
  },
  {
    name: "Ahmedabad Sky",
    colors: { primary: "#1BA8F0", secondary: "#FFFFFF", accent: "#FF6B1A", tail: "#FFC933" },
  },
  {
    name: "Fighter Crimson",
    colors: { primary: "#EF233C", secondary: "#FFF7E6", accent: "#0B1D3A", tail: "#EF233C" },
  },
  {
    name: "Peacock Royal",
    colors: { primary: "#0E9F6E", secondary: "#FFC933", accent: "#0B1D3A", tail: "#1BA8F0" },
  },
  {
    name: "Navratri Gold",
    colors: { primary: "#0B1D3A", secondary: "#FFC933", accent: "#FF6B1A", tail: "#FFC933" },
  },
  {
    name: "Magenta Pop",
    colors: { primary: "#E11D84", secondary: "#FFE066", accent: "#1BA8F0", tail: "#E11D84" },
  },
];

export const PLAYER_AVATARS = [
  { id: "saffron-kite", label: "Patang Pro", emoji: "🪁", bg: "from-orange-500 to-amber-400" },
  { id: "sky-hawk", label: "Sky Hawk", emoji: "🦅", bg: "from-sky-500 to-blue-700" },
  { id: "sun-king", label: "Surya Ace", emoji: "☀️", bg: "from-yellow-400 to-orange-500" },
  { id: "pol-champ", label: "Pol Legend", emoji: "🏆", bg: "from-indigo-500 to-navy-brand" },
  { id: "wind-rider", label: "Wind Rider", emoji: "🌪️", bg: "from-cyan-400 to-teal-600" },
  { id: "dhol-master", label: "Dhol Star", emoji: "🥁", bg: "from-rose-500 to-orange-500" },
  { id: "spark-queen", label: "Spark Ace", emoji: "✨", bg: "from-fuchsia-500 to-purple-600" },
  { id: "terrace-boss", label: "Terrace Boss", emoji: "👑", bg: "from-amber-400 to-yellow-600" },
] as const;

export function getAvatarById(avatarId: string) {
  return PLAYER_AVATARS.find((a) => a.id === avatarId) ?? PLAYER_AVATARS[0];
}
