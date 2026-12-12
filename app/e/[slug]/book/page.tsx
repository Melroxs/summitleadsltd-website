import {notFound} from "next/navigation";
import type {CSSProperties} from "react";
import {PrintBookButton} from "@/components/print-book-button";
export const dynamic="force-dynamic";
type Memory={id:string;contributor_name:string|null;message:string|null;media_kind:"photo"|"video"|"message";media_url:string|null};
export default async function DigitalBookPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params,url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)notFound();
 const response=await fetch(url+"/functions/v1/event-guest?slug="+encodeURIComponent(slug),{headers:{apikey:key},cache:"no-store"});
 if(!response.ok)notFound();
 const data=await response.json() as {event:{event_name:string;event_date:string|null;venue:string|null;welcome_message:string|null;cover_url:string|null;theme_config:{palette?:{background?:string;text?:string;accent?:string}}};memories:Memory[]};
 const palette=data.event.theme_config?.palette||{};
 return <main className="digital-book" style={{background:palette.background||"#faf7f1",color:palette.text||"#282523"} as CSSProperties}>
 <nav className="book-toolbar"><a href={"/e/"+slug}>← EVENT GALLERY</a><PrintBookButton/></nav>
 <section className="book-cover">{data.event.cover_url?<img src={data.event.cover_url} alt="Event cover"/>:null}<span>THE EVENT BOOK</span><h1>{data.event.event_name}</h1><p>{[data.event.event_date,data.event.venue].filter(Boolean).join(" · ")}</p></section>
 {data.event.welcome_message?<section className="book-intro"><p>{data.event.welcome_message}</p></section>:null}
 <section className="book-memories">{data.memories.map((m,i)=><article className="book-memory" key={m.id}>{m.media_url&&m.media_kind==="photo"?<img src={m.media_url} alt="A shared event memory"/>:null}{m.message?<blockquote>{m.message}</blockquote>:null}{m.contributor_name?<small>SHARED BY {m.contributor_name}</small>:null}{m.media_kind==="video"?<p className="video-note">VIDEO MEMORY — OPEN THE LIVE GALLERY TO WATCH</p>:null}<span className="book-page-no">{String(i+1).padStart(2,"0")}</span></article>)}</section>
 <footer className="book-end">THE MOMENTS THAT MATTER, KEPT TOGETHER.</footer></main>
}
