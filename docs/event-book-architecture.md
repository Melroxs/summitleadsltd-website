# The Event Book architecture

The Event Book is a bespoke service. Summit Leads designs and builds one event
website for one customer. There is no self-service builder.

## What guests use

Each event has a public website and a private memory collection:

- `app/e/[slug]` is the shared default design: hero, guest upload form, albums.
- `app/e/[slug]/album/[albumId]` is one contributor album.
- `app/e/[slug]/slideshow` plays approved memories at the venue.
- `app/e/[slug]/book` is the printable digital book.

Every public event view reads through `lib/event-data.ts`. Its optional album
query preserves the existing `album_id` request; the helper owns the public
endpoint (`/functions/v1/event-guest`) and publishable key.

The application-owned `theme_config.id` registry applies the commissioned
palette and typography consistently to the event page, album, slideshow, and
printable book. The event page retains its bespoke composition for known
commissioned IDs; unknown and legacy IDs retain the existing generic fallback.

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
a template picker or a theme editor. Summit Leads creates the event record and
the moderator account; the customer never does.

1. Create the event row with the service role (Supabase table editor or SQL):
   `owner_id` is the moderator's user id, plus `slug`, `event_name`,
   `event_type` and `status = 'draft'`. The dashboard no longer creates events
   and `event-admin` no longer offers a `create` action.
2. Create the moderator's account in Authentication → Users, and set
   `owner_id` to that user id. Dashboard sign-in never creates an account
   (`shouldCreateUser: false`). Turn off "Allow new users to sign up" in the
   project auth settings as well.
3. Create a route for the customer, for example `app/(events)/acme-gala/page.tsx`
   or `app/wedding/[slug]/page.tsx` for a reusable family of designs.
4. Read the event with `getPublicEvent<YourType>(slug)` from `lib/event-data.ts`.
   Do not call Supabase directly and do not copy the publishable key.
5. Build the layout, type, colour and motion for that customer. Reuse the
   components that already meet the contract: `EventGuestForm`, `EventSlideshow`.
6. Keep links to the album, slideshow and book pages relative to `/e/<slug>`.
7. Do not change the database schema, the storage bucket or the Edge Functions
   for a design change.

## Data rules

- Each event is isolated by `event_id` and by RLS policies.
- Guests never receive a service key. The public endpoint signs media URLs for
  3,600 seconds.
- Only approved memories with consent are public.
- A rejected submission stays hidden from guests. Its file is kept so the
  decision can be undone.

## What was removed and why

The dashboard used to include an event creation form and a theme studio with
six preset themes. Both are gone:

- Events are now created by the development workflow (a database row plus a
  bespoke front end), not by a customer in a browser.
- Themes were a self-service design choice. Each customer now gets a design
  built for them.

`components/event-theme-studio.tsx` was deleted. `lib/event-themes.ts` stays as
the app-owned map from stored `theme_config.id` values to safe visual tokens;
it does not expose a customer-facing theme selector. Three commissioned IDs
also select the bespoke event-page compositions.

## Upload limits

One venue Wi-Fi gives every guest the same network address. A limit per address
blocked the whole room, so the limit is now per guest device:

- 10 submissions per device per 10 minutes.
- 300 submissions per network per 10 minutes, as an abuse stop.
- The guest form sends a random `device_id` that it keeps in the browser.
- A blocked request returns 429 and `Retry-After: 300`.
- Creating an album has its own budget: 5 per device and 60 per network every
  10 minutes, so a script cannot fill the album table.

The limits use the existing `guest_submission_rate_limits` table. Each request
writes one row per key. No table change was needed.

## Media limits

- Each upload is 50 MB or smaller. The bucket and `event-guest` enforce this.
- A video may be 60 seconds or less. The guest browser reads the length before
  it uploads. The Edge Function cannot read video length, so the size cap is
  its guard.
- iPhone HEIC photos become JPG in the browser before upload.

## Moderation undo

A moderator can undo a decision:

- Reject no longer deletes the file. The item becomes `rejected` and stays
  hidden from guests.
- The review panel lists rejected items and offers `RESTORE FOR REVIEW`, which
  puts the item back in the pending queue.
- Each approve, reject, move or restore writes one JSON audit line to the Edge
  Function log: actor, event, memory, action, status and time.
- There is no stored rejection reason or moderator name yet. That needs new
  columns; see `docs/event-book-release-1-audit.md`, finding F4.
- Rejected files stay in the bucket until the event is deleted. Deleting the
  event still removes every file for that event.

## What stays in the backend

- `supabase/functions/event-guest` and `event-admin` keep their existing
  contracts. `event-admin` gains a `restore` action and stops deleting files on
  reject. Both need a deploy before the new behaviour is live.
- The `create` action in `event-admin` is gone. Events are provisioned by
  Summit Leads, as described above.
- Album creation in `event-guest` is rate limited but stays public, because a
  guest can start a shared album from the guest page.
- Tables, the `event-memories` bucket and every RLS policy are unchanged.
