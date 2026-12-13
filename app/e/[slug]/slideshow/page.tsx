import { notFound } from "next/navigation";
import { EventSlideshow } from "@/components/event-slideshow";
import { getCommissionedEventDesignId } from "@/lib/event-themes";
import { getPublicEvent } from "@/lib/event-data";

type Memory = { id: string; contributor_name: string | null; message: string | null; media_kind: "photo" | "video" | "message"; media_url: string | null };
type SlideshowResponse = { event: { event_name: string; theme_config: unknown }; memories: Memory[] };

export const dynamic = "force-dynamic";
export default async function SlideshowPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicEvent<SlideshowResponse>(slug);
  if (!data) notFound();
  const designId = getCommissionedEventDesignId(data.event.theme_config);
  return <EventSlideshow eventName={data.event.event_name} slug={slug} memories={data.memories || []} designId={designId} />;
}
