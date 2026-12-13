# Event Book — product requirements

## Product experience

The Summit Leads Event Book remains a bespoke digital event experience, designed and provisioned by Summit Leads for each customer. The commercial landing page stays at `/services/event-experiences` and must retain the current package names, indicative starting prices, qualifications, inclusions/exclusions, contact routes, quick enquiry form, partner pathway, and organiser-portal link. The existing root page and root metadata are not part of this change.

The product page has one call to action leading to `/services/event-experiences/concepts`. That archive presents three distinct wedding directions from the supplied concept archive: Editorial Estate, Modern Atelier, and Grand Celebration. Each opens its own read-only concept website beneath the Event Book route and is clearly labelled as a fictional design demonstration. The concept sites preserve their original first-generation design. They are not completed client work and do not simulate a persistent guest upload or moderator decision.

## Real event guest experience

An event’s commissioned visual direction is applied from its stored `theme_config.id` by application code provisioned by Summit Leads. The same registered palette and typography carry through the public event page, contributor album, venue slideshow, and printable book; the primary event page may retain its bespoke composition. There is no customer-facing event builder, theme builder, theme picker, or theme selector. An unrecognised/legacy theme continues to use the existing public event page and the registry’s existing fallback.

Each of the three real event designs must use the existing Supabase data contracts and preserve the end-to-end paths:

- Public event data is fetched through `lib/event-data.ts` and `event-guest`.
- Guests can select or create a shared album, enter their name, submit a message and/or photo/video, consent to organiser review/display, and receive truthful success/error feedback.
- Upload limits remain enforced as currently implemented: 50 MB server-side and 60-second video length checked in the browser; HEIC conversion remains supported.
- Only consented, approved memories are shown in public event, album, slideshow, and book views. Public media URLs remain signed and temporary.
- Existing album, slideshow, printable-book, and organiser/moderator URLs remain intact.
- Event cover videos and slideshow video/timed progression do not start automatically when `prefers-reduced-motion: reduce` is active. Explicit user playback remains available through visible video controls or the slideshow control.

## Organiser and moderator experience

Only authorised moderator accounts can access `/event-book/dashboard`. Authentication remains email-link based with account creation disabled in the client. The existing `event-admin` bearer-authentication, event-owner scoping, moderation, pagination, undo, media download, and event controls remain authoritative. Event provisioning remains a Summit Leads operation. No self-service event creation, event editing, or theme selection is added.

## Design and accessibility

The three designs must be compositionally distinct, not palette-only variations: European estate editorial, architectural Mediterranean atelier, and cinematic black-tie celebration. Their responsive layouts, typography, imagery, and section rhythm follow the supplied design references. Section and button motion is subtle and short, and respects `prefers-reduced-motion`; autoplaying video and timed slideshow movement must also stop by default for that preference. Keyboard focus, semantic controls, and usable mobile layouts are required.

## Delivery boundaries

Prepare the implementation on `feat/event-book-luxury-experiences` for a separate PR against `main`, leaving PR #10 untouched (do not modify, merge, close, or retarget it). Keep the lockfile reconciliation commit in the Event Book branch so this PR independently passes frozen-lockfile installation while PR #10 remains unmerged. Push only to the verified GitHub remote; never push to the Manus artifact remote. Do not alter production data/schema/RLS/storage or deployed functions, and do not merge or deploy. Validate frontend behavior with isolated mocks; do not run the existing real-backend Playwright suite against production. The current Supabase schema, bucket settings, deployed functions, and RLS cannot be treated as verified from the dated audit; avoid live mutation and report any remaining verification limitation.
