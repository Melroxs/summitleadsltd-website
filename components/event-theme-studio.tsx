"use client";

import { useState } from "react";
import { EVENT_THEMES, DEFAULT_EVENT_THEME, type EventTheme } from "@/lib/event-themes";

type Props = { value?: EventTheme; onChange: (theme: EventTheme) => void };

export function EventThemeStudio({ value = DEFAULT_EVENT_THEME, onChange }: Props) {
  const [active, setActive] = useState(value.id);\n  const selected = active.startsWith("custom-") && active === value.id ? value : EVENT_THEMES.find((theme) => theme.id === active) || DEFAULT_EVENT_THEME;
  const selected = EVENT_THEMES.find((theme) => theme.id === active) || DEFAULT_EVENT_THEME;

  function choose(theme: EventTheme) {
    setActive(theme.id);
    onChange(theme);
  }

  return (
    <section className="event-theme-studio" aria-label="Event theme designer">
      <div className="event-theme-studio-heading">
        <div><span className="event-dashboard-eyebrow">THE LOOK AND FEEL</span><h3>Choose your <em>theme.</em></h3></div>
        <span className="event-theme-count">6 CURATED DESIGN DIRECTIONS</span>
      </div>
      <div className="event-theme-options">
        {EVENT_THEMES.map((theme) => (
          <button type="button" key={theme.id} className={`event-theme-option ${selected.id === theme.id ? "is-selected" : ""}`} onClick={() => choose(theme)} aria-pressed={selected.id === theme.id}>
            <span className="event-theme-swatches" aria-hidden="true">
              <i style={{ background: theme.palette.background }} /><i style={{ background: theme.palette.surface }} /><i style={{ background: theme.palette.accent }} /><i style={{ background: theme.palette.accentSoft }} />
            </span>
            <strong>{theme.name}</strong><small>{theme.description}</small>
            <span className="event-theme-choice">{selected.id === theme.id ? "SELECTED ✓" : "CHOOSE THEME"}</span>
          </button>
        ))}
      </div>
      <div className="event-theme-preview" style={{ background: selected.palette.background, color: selected.palette.text, borderColor: selected.palette.accent }}>
        <div className="event-theme-preview-top"><span style={{ color: selected.palette.accent }}>THE EVENT BOOK</span><span>YOUR CELEBRATION · YOUR STORY</span></div>
        <div className="event-theme-preview-content">
          <span style={{ color: selected.palette.accent }}>{selected.mood.toUpperCase()}</span>
          <h4>Moments worth<br /><em style={{ color: selected.palette.accent }}>remembering.</em></h4>
          <p style={{ color: selected.palette.muted }}>A beautiful place to gather the photographs, messages and memories shared by everyone who made the day special.</p>
          <span className="event-theme-preview-cta" style={{ background: selected.palette.accent, color: selected.palette.background }}>SHARE A MEMORY ↗</span>
        </div>
        <div className="event-theme-preview-footer" style={{ borderColor: selected.palette.accent + "55", color: selected.palette.muted }}>{selected.name} · LIVE THEME PREVIEW</div>
      </div>
      <p className="event-theme-hint">You can change this design later. Your event link, QR code and guest memories will stay the same.</p>
    </section>
  );
}
