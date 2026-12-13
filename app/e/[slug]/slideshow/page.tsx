import {notFound} from "next/navigation";
import {EventSlideshow} from "@/components/event-slideshow";
type Memory={id:string;contributor_name:string|null;message:string|null;media_kind:"photo"|"video"|"message";media_url:string|null};
export const dynamic="force-dynamic";
export default async function SlideshowPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)notFound();
 const response=await fetch(url+"/functions/v1/event-guest?slug="+encodeURIComponent(slug),{headers:{apikey:key},cache:"no-store"});
 if(!response.ok)notFound();
 const data=await response.json() as {event:{event_name:string};memories:Memory[]};
 return <EventSlideshow eventName={data.event.event_name} slug={slug} memories={data.memories}/>;
}
