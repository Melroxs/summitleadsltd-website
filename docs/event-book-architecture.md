# The Event Book architecture

The Event Book is a bespoke service. Summit Leads designs and builds one event
website for one customer. There is no self-service builder.

## What guests use

Each event has a public website and a private memory collection:

- `app/e/[slug]` is the shared default design: hero, guest upload form, albums.
- `app/e/[slug]/album/[albumId]` is one contributor album.
- `app/e/[slug]/slideshow` plays approved memories at the venue.
- `app/e/[slug]/book` is the printable digital book.

Every page reads its data through `lib/event-data.ts`. That file is the one
place that knows the public endpoint (`/functions/v1/event-guest`) and the
publishable key.

## What the organiser uses

`app/event-book/dashboard` is the only dashboard. It lets an authorised
moderator:

- sign in with a one-time email link,
- see the events they own,
- publish or unpublish an event and open or pause guest uploads,
- copy the guest link and QR code,
- review every submission, with its photo or video,
- create albums while reviewing,
- approve, reject or move a memory,
- download the media of a reviewed memory.

Moderator actions go through the `event-admin` Edge Function with the
moderator's own access token. Every call checks that the event belongs to that
user.

## Adding a bespoke event website

A customer's bespoke website is a new route in this repository. It does not use
a template picker or a theme editor.

1. Create a route for the customer, for example `app/(events)/acme-gala/page.tsx`
   or `app/wedding/[slug]/page.tsx` for a reusable family of designs.
2. Read the event with `getPublicEvent<YourType>(slug)` from `lib/event-data.ts`.
   Do not call Supabase directly and do not copy the publishable key.
3. Build the layout, type, colour and motion for that customer. Reuse the
   components that already meet the contract: `EventGuestForm`, `EventSlideshow`.
4. Keep links to the album, slideshow and book pages relative to `/e/<slug>`.
5. Do not change the database schema, the storage bucket or the Edge Functions
   for a design change.

## Data rules

- Each event is isolated by `event_id` and by RLS policies.
- Guests never receive a service key. The public endpoint signs media URLs for
  3,600 seconds.
- Only approved memories with consent are public.
- Rejecting a submission removes its stored file.

## What was removed and why

The dashboard used to include an event creation form and a theme studio with
six preset themes. Both are gone:

- Events are now created by the development workflow (a database row plus a
  bespoke front end), not by a customer in a browser.
- Themes were a self-service design choice. Each customer now gets a design
  built for them.

`components/event-theme-studio.tsx` was deleted. `lib/event-themes.ts` stays so
that existing events, which store a `theme_config` value, keep their current
look. New bespoke sites can ignore it.

## What was kept on the backend

No backend code changed for this architecture change.

- `supabase/functions/event-guest` is unchanged.
- `supabase/functions/event-admin` is unchanged. Its `create` action is no
  longer called by the app, but it stays deployed until a separate, tested
  backend change removes it. Removing it is not required for the product and
  would need an Edge Function deploy.
- Tables, the `event-memories` bucket and every RLS policy are unchanged.
