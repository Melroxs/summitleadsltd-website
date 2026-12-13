# Event Book audit and Release 1 plan

Date: 12 December 2026
Branch: `refactor/moderator-only` (head `0381feb` plus this change)
Backend: Supabase project `uokatifyufwmltdqmyvs`

This audit re-checked the repository and the live Supabase project before any
Release 1 change. It found no reason for a schema change.

## 1. What the live backend has now

| Item | Finding |
|---|---|
| Tables | `events`, `contributor_albums`, `memory_items`, `guest_submission_rate_limits`. No extra tables. |
| Row-level security | On for all four tables. Policy only for the event owner. |
| Anonymous reads | `memory_items` returns `[]`. `contributor_albums` returns 401. Direct client access stays closed. |
| Storage | One private bucket, `event-memories`, 50 MB file limit, media MIME list. |
| Edge Functions | `event-guest` and `event-admin`, `verify_jwt = false`; both check access in the function body. |
| Data now | 2 events, 8 albums, 25 memories (19 pending, 5 approved, 1 rejected). |
| Rate-limit rows | 0. |

I could not read the deployed function versions. That needs a Supabase access
token. The last audit on 12 December read `event-guest` v8 and `event-admin`
v10, and no deploy has happened since. So the live functions do not yet have
the per-device limit, the undo action or the closed doors described below.

## 2. Findings

### F1 — Public account registration is open (security, high)

`GET /auth/v1/settings` returns `disable_signup: false`. Any visitor can ask
for a one-time link with a new email and get an account.

The dashboard used `shouldCreateUser: true`, so this was also a one-click path.

Fix applied: the dashboard now sends `shouldCreateUser: false`. The project
setting still allows sign-up at the auth endpoint, so it must also be turned
off in the Supabase dashboard: Authentication → Sign In / Providers → disable
"Allow new users to sign up". That needs dashboard access.

### F2 — The `create` action let any signed-in user make an event (security, high)

`event-admin` accepted `action: "create"` from any valid session and inserted
an event owned by that user. With F1 open, any visitor could sign up and create
events. The moderator dashboard no longer calls it.

Fix applied: the action and its slug helper are removed from `event-admin`.

Provisioning is now a deliberate step: insert the `events` row and add the
moderator's user in the Supabase dashboard or table editor. See the
architecture doc. No new endpoint and no schema change.

### F3 — Anonymous album creation had no limit (abuse, medium)

`event-guest` accepted `action=create_album` from anyone, with no limit. A
script could fill the table.

Fix applied: album creation now uses the same rate-limit table with its own
budget: 5 albums per device per 10 minutes, 60 per network. The guest form
sends its device id for this call too. Uploads keep their own budget.

### F4 — Rejected media is kept, but the history is thin (data safety, medium)

The undo change keeps the file and restores the item. There is no rejection
reason, no moderator name and no date column. The audit trail is one JSON line
in the Edge Function log, and the log needs dashboard access to read.

A durable history needs new columns (`rejected_reason`, `moderated_by`,
`moderated_at`, `restored_at`) plus a policy to read them. That is a schema
change and needs a decision. It is not required to undo a mistake.

### F5 — The review query must page through large events (reliability, high)

The original `event-admin` query stopped at 200 rows, making older pending
items unreachable for large events. The current PR replaces that hard cap with
100-item pages and a moderator-side LOAD MORE control. Browser and live-function
verification of multiple pages is still required before release.

### F6 — Videos have a size cap but no length cap (reliability, medium)

The bucket and the function stop files over 50 MB. A 49 MB clip can still run
for ten minutes and slow the slideshow.

Fix applied: the guest browser reads the video length and refuses anything over
60 seconds, before the upload starts. The Edge Function cannot read length
(no ffprobe in the runtime), so the 50 MB cap stays as the server-side guard.
The form text now says "videos up to 60 seconds".

### F7 — The QA event is live in production (housekeeping)

`event-book-qa-test-december-2026-aa694d` is `live` and public, with test
albums and 25 test memories. It should be unpublished or deleted before a real
customer goes live.

### F8 — Smaller items

- `/event-book/dashboard` QR codes are made by `api.qrserver.com`, a third
  party that receives the guest link. Release 3.
- Downloads are one file at a time. Release 2 adds the event and album ZIP.
- There is no CI and no monitoring. Release 3.
- `delete` removes the event and every file. It stays explicit and confirmed.

## 3. Release 1 plan

| # | Item | State |
|---|---|---|
| 1 | Per-device upload limit, high network ceiling | Code ready, deploy pending |
| 6 | Close `create`, stop account creation from the dashboard, limit album creation | Done here, deploy pending |
| 3 | Undo a rejection, keep the file, audit line | Code ready, deploy pending |
| 5 | Video length and size check before upload | Done here |

Both Edge Functions and the frontend need a deploy before any of this is live.
