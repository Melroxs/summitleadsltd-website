import { createServer } from "node:http";

const designs = {
  "mock-estate": "editorial-estate",
  "mock-atelier": "modern-atelier",
  "mock-grand": "grand-celebration",
  "mock-legacy": "ivory-bloom",
};
const albums = [{ id: "album-shared", contributor_name: "October Family", album_title: "Family Moments", item_count: 1, cover_url: null, created_at: "2026-12-12T12:00:00Z" }];
const memories = [{ id: "memory-approved", contributor_name: "A Guest", message: "A beautiful day shared with everyone.", media_kind: "message", media_url: null, created_at: "2026-12-12T12:00:00Z", contributor_album_id: "album-shared" }];

createServer((request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Headers", "apikey, content-type, authorization");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (request.method === "OPTIONS") { response.writeHead(204).end(); return; }
  const url = new URL(request.url || "/", "http://127.0.0.1:54321");
  if (url.pathname === "/health") { response.writeHead(200).end("ok"); return; }
  if (url.pathname !== "/functions/v1/event-guest") { response.writeHead(404).end(); return; }
  const slug = url.searchParams.get("slug") || "mock-estate";
  const event = {
    slug,
    event_name: slug === "mock-legacy" ? "Legacy Event" : "Amelia & James",
    event_type: "Wedding",
    event_date: "2026-12-12",
    venue: "The fictional Rosewood Estate",
    welcome_message: "A fictional celebration, brought together through the memories of friends and family.",
    cover_url: null,
    guest_upload_enabled: true,
    theme_config: { id: designs[slug] || "unknown-legacy-theme" },
  };
  const albumId = url.searchParams.get("album_id");
  const payload = albumId
    ? { event, album: albums.find((item) => item.id === albumId) || null, memories }
    : { event, albums, memories };
  response.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(payload));
}).listen(54321, "127.0.0.1", () => console.log("Mock event-guest server listening on 54321"));
