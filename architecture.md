# Event Book architecture and design

## Product and route ownership

This Next.js 15 App Router repository contains Summit Leads’ existing commercial site and a bespoke Event Book service. `/services/event-experiences` is the product and enquiry page, with one CTA to the concepts archive at `/services/event-experiences/concepts`. The existing `/` route and root metadata are left unchanged because the root currently belongs to a separate wedding demonstration.

The concepts archive presents the three original design directions and links to the fictional, read-only concept websites at `/services/event-experiences/concepts/[concept]`. They retain the original first-generation compositions and use explicitly illustrative Amelia & James copy and reference photography. Their guest-upload affordances lead to an enquiry rather than pretending a mock contribution was stored.

Commissioned event pages continue to use `/e/[slug]`. `theme_config.id` maps to one of the three Summit Leads-provisioned design directions; the map is application-owned and no selector is exposed to customers. The public event, contributor album, slideshow, and printable book resolve the same ID through `getEventTheme`; the landing event page may use its bespoke composition, while secondary views reuse the registered palette and typography. Existing/unknown legacy values continue through the generic public-event renderer and the registry's established default. Public route data continues through `getPublicEvent` from `lib/event-data.ts`, including its existing album-scoped query.

## Data and security boundaries

- `event-guest` remains the public API for reading live event details, approved/consented memories, and signed media URLs, and for guest album creation and contributions.
- `event-admin` remains the only moderator action API. The dashboard uses the moderator bearer token, and the function scopes events to the authenticated `owner_id`.
- Summit Leads provisions event records and moderator accounts. There is no customer-facing event builder or design selector.
- This implementation requires no schema, RLS, storage-bucket, or Edge Function change. Local schema/deployment state is not verified because no Supabase connector is enabled; do not infer live state from the dated audit.
- The existing moderation controls, approval gate, upload validation, pagination, undo, and signed-URL behavior are not reimplemented in the concept preview.

## Shared application components

- `app/services/event-experiences/page.tsx`: commercial content, indicative packages, contact pathways, and one CTA to the wedding concepts archive.
- `app/services/event-experiences/concepts/page.tsx`: concept archive with links to the three individual design websites.
- `lib/event-book-concepts.ts`: immutable design definitions and fictional preview content; it does not create event records or persist guest data.
- `app/services/event-experiences/concepts/[concept]/page.tsx`: three individual concept demonstration routes.
- `app/e/[slug]/page.tsx`: fetches event data and dispatches to a bespoke design only when a recognised provisioned concept ID is present; otherwise preserves the existing generic design. Cover/album ambient video uses a reduced-motion-aware client component.
- `components/event-experience-public.tsx`: three tailored presentations of the same live event data and guest form.
- `/e/[slug]/album/[albumId]`, `/e/[slug]/slideshow`, and `/e/[slug]/book`: existing public-display routes using the same app-owned theme tokens without changing their URLs or public data contract.
- `/event-book/dashboard`: existing moderator-only login, event list, review, album management, and download workflow.

## Design direction

The product page remains Summit Leads’ dark editorial brand, with its existing commercial information intact. The three wedding directions keep distinct composition and tone:

1. **Editorial Estate** — fine-art European château editorial; ivory and champagne with olive detailing, Cormorant Garamond and DM Sans, invitation-like rules, spacious copy, and a gallery-led rhythm.
2. **Modern Atelier** — contemporary Mediterranean architecture; warm stone, espresso, and bronze, Bodoni Moda and Manrope, asymmetric framing, a strong architectural image/copy split, and precise negative space.
3. **Grand Celebration** — cinematic black-tie romance; midnight, burgundy, champagne, Cormorant Garamond and DM Sans, full-bleed imagery, formal event details, and a darker memory-room treatment.

The fictional preview includes an explicit demonstration notice. Live event pages use actual event names, dates, venue, welcome copy, approved memories, and album metadata; no story or submission is fabricated for a live event.

## Motion, accessibility, and assets

Section reveals and button responses are brief and restrained; reduced-motion mode removes non-essential movement and prevents ambient/slideshow videos and timed slideshow progression from starting automatically. Video controls remain available for explicit playback. Native links/forms, visible focus, keyboard-operable gallery controls, descriptive image alternatives, responsive columns, and mobile-safe controls are required. Photography uses the Unsplash URLs supplied by the design-reference archive; no unprovided wedding client imagery is implied.
