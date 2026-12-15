import { notFound } from "next/navigation";
import { EventSlideshow } from "@/components/event-slideshow";
import { getPublicEvent } from "@/lib/event-data";
import { getEventTheme } from "@/lib/event-themes";
import "./slideshow.css";

export const dynamic = "force-dynamic";

 type Memory = {
  id: string;
  contributor_name: string | null;
  message: string | null;
  media_kind: "photo" | "video" | "message";
  media_url: string | null;
};

type SlideshowResponse = {
  event: { event_name: string; theme_config: unknown };
  memories: Memory[];
};

export default async function SlideshowPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicEvent<SlideshowResponse>(slug);
  if (!data) notFound();

  return (
    <EventSlideshow
      eventName={data.event.event_name}
      slug={slug}
      memories={data.memories}
      theme={getEventTheme(data.event.theme_config)}
    />
  );
}
