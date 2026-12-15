import http from "node:http";

const HOST = "127.0.0.1";
const PORT = 4321;
const ACCESS_TOKEN = "local-e2e-moderator-access-token";
const USER = {
  id: "local-e2e-owner-1",
  aud: "authenticated",
  role: "authenticated",
  email: "moderator@example.test",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: {},
  created_at: "2026-01-01T00:00:00.000Z",
};
const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const ALBUM_ID = "22222222-2222-4222-8222-222222222222";
const MEMORY_ID = "33333333-3333-4333-8333-333333333333";
const REJECTED_MEMORY_ID = "44444444-4444-4444-8444-444444444444";
const EVENT_SLUG = "mock-wedding";
const FIXTURE_IMAGE = `http://${HOST}:${PORT}/storage/v1/object/sign/event-memories/approved-memory.jpg?token=local-e2e-signed-token&expires=1800000000`;
const FIXTURE_VIDEO = `http://${HOST}:${PORT}/storage/v1/object/sign/event-memories/approved-memory.mp4?token=local-e2e-signed-video-token&expires=1800000000`;

function resetState() {
  return {
    calls: [],
    event: {
      id: EVENT_ID,
      slug: EVENT_SLUG,
      event_name: "Amelia & James — Mock Event",
      event_type: "Wedding",
      event_date: "2026-12-12",
      venue: "The Mock Estate",
      welcome_message: "A shared day, kept together.",
      cover_url: FIXTURE_IMAGE,
      guest_upload_enabled: true,
      status: "live",
      theme_config: { id: "editorial-estate" },
    },
    albums: [{ id: ALBUM_ID, album_title: "The October Family", first_name: "Alex", last_name: "October" }],
    memories: [
      { id: MEMORY_ID, contributor_name: "Maya Guest", contributor_album_id: ALBUM_ID, album_title: "The October Family", message: "The best dance floor and the kindest hosts.", media_kind: "message", media_url: null, moderation_status: "pending", consent_to_display: true, created_at: "2026-12-12T20:00:00.000Z" },
      { id: REJECTED_MEMORY_ID, contributor_name: "Oliver Guest", contributor_album_id: ALBUM_ID, album_title: "The October Family", message: "A previously rejected sample that can be restored.", media_kind: "message", media_url: null, moderation_status: "rejected", consent_to_display: true, created_at: "2026-12-12T19:00:00.000Z" },
      { id: "55555555-5555-4555-8555-555555555555", contributor_name: "Approved Guest", contributor_album_id: ALBUM_ID, album_title: "The October Family", message: "An approved message visible to guests.", media_kind: "photo", media_url: FIXTURE_IMAGE, moderation_status: "approved", consent_to_display: true, created_at: "2026-12-12T18:00:00.000Z" },
      { id: "99999999-9999-4999-8999-999999999999", contributor_name: "Unconsented Guest", contributor_album_id: ALBUM_ID, album_title: "The October Family", message: "An approved but unconsented sample that must remain private.", media_kind: "message", media_url: null, moderation_status: "approved", consent_to_display: false, created_at: "2026-12-12T17:00:00.000Z" },
    ],
    nextAlbum: 1,
    paginationEnabled: false,
  };
}
let state = resetState();

function json(res, data, status = 200, origin = "*") {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": origin || "*",
    "access-control-allow-credentials": "true",
    "access-control-allow-headers": "authorization, apikey, x-client-info, x-supabase-api-version, content-type",
    "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
    vary: "Origin",
  });
  res.end(JSON.stringify(data));
}

async function bodyBuffer(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function record(req, url, body) {
  state.calls.push({
    method: req.method,
    path: url.pathname,
    query: Object.fromEntries(url.searchParams.entries()),
    authorization: req.headers.authorization || "",
    body,
  });
}

function eventPublicPayload() {
  const approved = state.memories.filter((memory) => memory.moderation_status === "approved" && memory.consent_to_display);
  const albums = state.albums.map((album) => {
    const items = approved.filter((memory) => memory.contributor_album_id === album.id);
    return {
      id: album.id,
      contributor_name: [album.first_name, album.last_name].filter(Boolean).join(" "),
      album_title: album.album_title,
      item_count: items.length,
      cover_url: items.find((item) => item.media_url)?.media_url || null,
    };
  }).filter((album) => album.item_count > 0);
  return {
    event: {
      slug: state.event.slug,
      event_name: state.event.event_name,
      event_type: state.event.event_type,
      event_date: state.event.event_date,
      venue: state.event.venue,
      welcome_message: state.event.welcome_message,
      cover_url: state.event.cover_url,
      guest_upload_enabled: state.event.guest_upload_enabled,
      theme_config: state.event.theme_config,
    },
    albums,
    selectable_albums: state.albums.map(({ id, album_title, first_name, last_name }) => ({ id, album_title, first_name, last_name })),
    memories: approved.map(({ id, contributor_name, message, media_kind, created_at, media_url, contributor_album_id }) => ({ id, contributor_name, message, media_kind, created_at, media_url, contributor_album_id })),
  };
}

function adminEvent() {
  const visible = state.memories;
  const pending = visible.filter((memory) => memory.moderation_status === "pending").length;
  const approved = visible.filter((memory) => memory.moderation_status === "approved").length;
  return {
    id: state.event.id,
    slug: state.event.slug,
    event_name: state.event.event_name,
    event_type: state.event.event_type,
    event_date: state.event.event_date,
    venue: state.event.venue,
    status: state.event.status,
    guest_upload_enabled: state.event.guest_upload_enabled,
    counts: { pending, approved },
    guest_url: `http://${HOST}:3011/e/${state.event.slug}`,
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://${req.headers.host || `${HOST}:${PORT}`}`);
  const origin = req.headers.origin || "*";
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin": origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers": "authorization, apikey, x-client-info, x-supabase-api-version, content-type",
      "access-control-allow-methods": "GET, POST, PUT, DELETE, OPTIONS",
      vary: "Origin",
    });
    res.end();
    return;
  }
  if (url.pathname === "/__health") return json(res, { ok: true }, 200, origin);
  if (url.pathname === "/__reset" && req.method === "POST") {
    state = resetState();
    return json(res, { ok: true }, 200, origin);
  }
  if (url.pathname === "/__calls" && req.method === "GET") return json(res, { calls: state.calls }, 200, origin);
  if (url.pathname === "/__set-theme" && req.method === "POST") {
    const raw = await bodyBuffer(req);
    let payload = {};
    try { payload = JSON.parse(raw.toString("utf8")); } catch { /* invalid input is represented as an empty payload */ }
    const id = payload.id;
    if (!["editorial-estate", "modern-atelier", "grand-celebration"].includes(id)) return json(res, { error: "Unknown local concept fixture." }, 400, origin);
    state.event.theme_config = { id };
    return json(res, { theme_config: state.event.theme_config }, 200, origin);
  }
  if (url.pathname === "/__enable-video-fixtures" && req.method === "POST") {
    state.event.cover_url = FIXTURE_VIDEO;
    const approved = state.memories.find((memory) => memory.moderation_status === "approved" && memory.consent_to_display);
    if (approved) {
      approved.media_kind = "video";
      approved.media_url = FIXTURE_VIDEO;
    }
    return json(res, { ok: true }, 200, origin);
  }
  if (url.pathname === "/__enable-pagination" && req.method === "POST") {
    state.paginationEnabled = true;
    return json(res, { ok: true }, 200, origin);
  }
  if (url.pathname.startsWith("/storage/v1/object/sign/event-memories/") && req.method === "GET" && url.pathname.endsWith(".mp4")) {
    res.writeHead(200, {
      "content-type": "video/mp4",
      "content-length": "0",
      "cache-control": "no-store",
      "access-control-allow-origin": origin || "*",
      vary: "Origin",
    });
    res.end();
    return;
  }
  if (url.pathname.startsWith("/storage/v1/object/sign/event-memories/") && req.method === "GET") {
    res.writeHead(200, {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": origin || "*",
      vary: "Origin",
    });
    res.end('<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><rect width="2" height="2" fill="#d6c5a7"/></svg>');
    return;
  }

  if (url.pathname === "/auth/v1/user" && req.method === "GET") {
    record(req, url, null);
    if (req.headers.authorization !== `Bearer ${ACCESS_TOKEN}`) return json(res, { message: "Invalid token" }, 401, origin);
    return json(res, USER, 200, origin);
  }
  if (url.pathname === "/auth/v1/otp" && req.method === "POST") {
    const raw = await bodyBuffer(req);
    let body = {};
    try { body = JSON.parse(raw.toString("utf8")); } catch { /* keep body empty for an invalid request */ }
    record(req, url, body);
    return json(res, { message: "Mock email link queued." }, 200, origin);
  }

  if (url.pathname === "/functions/v1/event-guest") {
    if (req.method === "GET") {
      const slug = url.searchParams.get("slug");
      record(req, url, null);
      if (slug !== EVENT_SLUG) return json(res, { error: "This event is not available." }, 404, origin);
      const payload = eventPublicPayload();
      const albumId = url.searchParams.get("album_id");
      if (albumId !== null) {
        const album = payload.albums.find((item) => item.id === albumId);
        if (!album) return json(res, { error: "This album is not available." }, 404, origin);
        return json(res, {
          ...payload,
          album,
          memories: payload.memories.filter((memory) => memory.contributor_album_id === albumId),
        }, 200, origin);
      }
      return json(res, payload, 200, origin);
    }
    if (req.method === "POST") {
      const raw = await bodyBuffer(req);
      const content = raw.toString("latin1");
      const fields = Object.fromEntries([...content.matchAll(/Content-Disposition: form-data; name="([^"]+)"\r\n\r\n([^\r\n]*)/g)]
        .map(([, name, value]) => [name, Buffer.from(value, "latin1").toString("utf8")]));
      const action = fields.action || "contribute";
      record(req, url, { ...fields, action, multipart: true, rawBytes: raw.length, containsFile: /filename="[^"]+"/.test(content) });
      if (url.searchParams.get("slug") !== EVENT_SLUG) return json(res, { error: "This event is not available." }, 404, origin);
      if (!state.event.guest_upload_enabled) return json(res, { error: "Guest contributions are currently closed." }, 403, origin);
      if (action === "create_album") {
        const id = `66666666-6666-4666-8666-${String(state.nextAlbum++).padStart(12, "0")}`;
        const album = { id, album_title: "The October Family — E2E", first_name: "Casey", last_name: "Guest" };
        state.albums.unshift(album);
        return json(res, { success: true, album, message: "Your shared album has been created. Anyone can now contribute from their own device." }, 201, origin);
      }
      const message = "Thank you. Your contribution has been added to the selected album and sent to the event organiser for review.";
      state.memories.unshift({ id: "77777777-7777-4777-8777-777777777777", contributor_name: "Casey Guest", contributor_album_id: ALBUM_ID, album_title: "The October Family", message: "A local mock submission.", media_kind: "photo", media_url: null, moderation_status: "pending", consent_to_display: true, created_at: new Date().toISOString() });
      return json(res, { success: true, album_id: ALBUM_ID, message }, 201, origin);
    }
  }

  if (url.pathname === "/functions/v1/event-admin") {
    const auth = req.headers.authorization || "";
    if (req.method === "GET") {
      const action = url.searchParams.get("action") || "list";
      record(req, url, null);
      if (auth !== `Bearer ${ACCESS_TOKEN}`) return json(res, { error: "Please sign in to manage your events." }, 401, origin);
      if (action === "list") return json(res, { events: [adminEvent()] }, 200, origin);
      if (action === "memories") {
        if (url.searchParams.get("event_id") !== EVENT_ID) return json(res, { error: "Event not found." }, 404, origin);
        const status = url.searchParams.get("status") || "pending";
        const offset = Number(url.searchParams.get("offset") || 0);
        const items = state.memories.filter((memory) => status === "all" || memory.moderation_status === status);
        const pageSize = state.paginationEnabled ? 2 : 100;
        const page = items.slice(offset, offset + pageSize);
        const hasMore = offset + pageSize < items.length;
        return json(res, {
          albums: state.albums,
          memories: page,
          has_more: hasMore,
          next_offset: hasMore ? offset + pageSize : null,
        }, 200, origin);
      }
      return json(res, { error: "Unknown action." }, 400, origin);
    }
    if (req.method === "POST") {
      const raw = await bodyBuffer(req);
      let body = {};
      try { body = JSON.parse(raw.toString("utf8")); } catch { /* invalid request is represented as an empty body */ }
      record(req, url, body);
      if (auth !== `Bearer ${ACCESS_TOKEN}`) return json(res, { error: "Please sign in to manage your events." }, 401, origin);
      if (body.event_id && body.event_id !== EVENT_ID) return json(res, { error: "Event not found." }, 404, origin);
      if (body.action === "update") {
        if (body.guest_upload_enabled !== undefined) state.event.guest_upload_enabled = Boolean(body.guest_upload_enabled);
        if (body.status) state.event.status = String(body.status);
        return json(res, { event: adminEvent() }, 200, origin);
      }
      if (body.action === "create_album") {
        const album = { id: `88888888-8888-4888-8888-${String(state.nextAlbum++).padStart(12, "0")}`, album_title: String(body.album_title), first_name: "Event", last_name: "Organiser" };
        state.albums.push(album);
        return json(res, { success: true, album }, 201, origin);
      }
      if (["moderate", "move_memory", "restore"].includes(String(body.action))) {
        const memory = state.memories.find((item) => item.id === body.memory_id);
        if (!memory || !state.albums.some((album) => album.id === body.album_id)) return json(res, { error: "Memory or event album not found." }, 404, origin);
        memory.contributor_album_id = String(body.album_id);
        memory.album_title = state.albums.find((album) => album.id === body.album_id)?.album_title || memory.album_title;
        if (body.action === "moderate") memory.moderation_status = String(body.moderation_status);
        if (body.action === "restore") memory.moderation_status = "pending";
        return json(res, { success: true, album_id: body.album_id, moderation_status: memory.moderation_status }, 200, origin);
      }
      return json(res, { error: "Unknown action." }, 400, origin);
    }
  }

  return json(res, { error: `Unhandled local mock endpoint: ${req.method} ${url.pathname}` }, 404, origin);
});

server.listen(PORT, HOST, () => console.log(`Local mock Supabase listening on http://${HOST}:${PORT}`));
