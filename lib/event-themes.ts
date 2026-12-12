import type { CSSProperties } from "react";

export type EventTheme = {
  id: string;
  name: string;
  description: string;
  mood: string;
  fontStyle: "editorial" | "classic" | "modern" | "playful";
  backgroundStyle: "midnight" | "ivory" | "garden" | "minimal" | "confetti" | "corporate" | "custom";
  palette: {
    background: string;
    surface: string;
    text: string;
    muted: string;
    accent: string;
    accentSoft: string;
  };
};

export const EVENT_THEMES: EventTheme[] = [
  { id: "midnight-gold", name: "Midnight Gold", description: "A polished, dramatic celebration with warm metallic accents.", mood: "Elegant, timeless and premium", fontStyle: "editorial", backgroundStyle: "midnight", palette: { background: "#080b12", surface: "#121a27", text: "#f6f3ed", muted: "#aeb7c1", accent: "#d6bf88", accentSoft: "#eadfc4" } },
  { id: "ivory-bloom", name: "Ivory Bloom", description: "Soft ivory, blush and graceful details for meaningful moments.", mood: "Romantic, gentle and refined", fontStyle: "classic", backgroundStyle: "ivory", palette: { background: "#fbf7f1", surface: "#fffdf9", text: "#382f31", muted: "#84777a", accent: "#b77e83", accentSoft: "#ead5d2" } },
  { id: "garden-party", name: "Garden Party", description: "Botanical greens and natural warmth for an outdoor gathering.", mood: "Fresh, relaxed and organic", fontStyle: "classic", backgroundStyle: "garden", palette: { background: "#f3f4ec", surface: "#fbfcf7", text: "#26372e", muted: "#6f8074", accent: "#718b69", accentSoft: "#dce6d5" } },
  { id: "modern-minimal", name: "Modern Minimal", description: "Crisp typography, generous space and a confident contemporary look.", mood: "Clean, modern and understated", fontStyle: "modern", backgroundStyle: "minimal", palette: { background: "#f4f5f6", surface: "#ffffff", text: "#171b20", muted: "#68727d", accent: "#397b88", accentSoft: "#d9e9eb" } },
  { id: "confetti-pop", name: "Confetti Pop", description: "Playful colour and upbeat energy for birthdays and school celebrations.", mood: "Joyful, colourful and youthful", fontStyle: "playful", backgroundStyle: "confetti", palette: { background: "#fff8ef", surface: "#ffffff", text: "#29243a", muted: "#777187", accent: "#e2765b", accentSoft: "#f9dfd4" } },
  { id: "corporate-noir", name: "Corporate Noir", description: "A confident, understated visual identity for professional events.", mood: "Executive, composed and contemporary", fontStyle: "modern", backgroundStyle: "corporate", palette: { background: "#111820", surface: "#1b2732", text: "#f1f4f6", muted: "#a4b0bb", accent: "#78a9b3", accentSoft: "#c8e0e2" } },
];

export const DEFAULT_EVENT_THEME = EVENT_THEMES[0];
const HEX = /^#[0-9a-fA-F]{6}$/;

export function normalizeEventTheme(value: unknown): EventTheme {
  const raw = value && typeof value === "object" ? value as Partial<EventTheme> : {};
  const id = typeof raw.id === "string" ? raw.id : "";
  const preset = EVENT_THEMES.find((theme) => theme.id === id);
  if (preset) return preset;
  const palette = raw.palette && typeof raw.palette === "object" ? raw.palette : null;
  if (!palette || !id.startsWith("custom-")) return DEFAULT_EVENT_THEME;
  const color = (key: keyof EventTheme["palette"], fallback: string) =>
    typeof palette[key] === "string" && HEX.test(palette[key] as string) ? palette[key] as string : fallback;
  return {
    id: id.slice(0, 72),
    name: typeof raw.name === "string" ? raw.name.slice(0, 70) : "Custom Theme",
    description: typeof raw.description === "string" ? raw.description.slice(0, 180) : "A custom-designed event theme.",
    mood: typeof raw.mood === "string" ? raw.mood.slice(0, 100) : "Personalised and distinctive",
    fontStyle: ["editorial", "classic", "modern", "playful"].includes(String(raw.fontStyle)) ? raw.fontStyle as EventTheme["fontStyle"] : "modern",
    backgroundStyle: "custom",
    palette: {
      background: color("background", DEFAULT_EVENT_THEME.palette.background),
      surface: color("surface", DEFAULT_EVENT_THEME.palette.surface),
      text: color("text", DEFAULT_EVENT_THEME.palette.text),
      muted: color("muted", DEFAULT_EVENT_THEME.palette.muted),
      accent: color("accent", DEFAULT_EVENT_THEME.palette.accent),
      accentSoft: color("accentSoft", DEFAULT_EVENT_THEME.palette.accentSoft),
    },
  };
}

export function getEventTheme(value: unknown): EventTheme {
  return normalizeEventTheme(value);
}

export function eventThemeStyle(theme: EventTheme) {
  return {
    "--event-bg": theme.palette.background,
    "--event-surface": theme.palette.surface,
    "--event-text": theme.palette.text,
    "--event-muted": theme.palette.muted,
    "--event-accent": theme.palette.accent,
    "--event-accent-soft": theme.palette.accentSoft,
  } as CSSProperties & Record<string, string>;
}
