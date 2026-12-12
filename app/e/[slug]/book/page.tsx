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
 <footer className="book-end">THE MOMENTS THAT MATTER, KEPT TOGETHER.</footer>
 <style jsx global>{`.digital-book{min-height:100vh;padding:30px 5vw 70px;font-family:Georgia,serif}.book-toolbar{display:flex;justify-content:space-between;gap:15px;font:10px Arial,sans-serif;letter-spacing:.1em}.book-toolbar a,.print-button{color:inherit;background:none;border:0;cursor:pointer}.book-cover{min-height:75vh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;border-bottom:1px solid #8885;padding:50px 20px}.book-cover img{max-width:min(600px,90%);max-height:42vh;object-fit:cover;margin-bottom:34px}.book-cover>span,.book-cover>p,.book-memory small,.video-note{font:10px Arial,sans-serif;letter-spacing:.15em}.book-cover h1{font-size:clamp(42px,8vw,88px);font-weight:400;margin:25px 0}.book-intro{max-width:750px;margin:65px auto;text-align:center;font-size:26px;line-height:1.5}.book-memories{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:26px;max-width:1100px;margin:auto}.book-memory{position:relative;min-height:260px;padding:16px;border:1px solid #8885;break-inside:avoid}.book-memory img{width:100%;max-height:620px;object-fit:contain}.book-memory blockquote{font-size:25px;line-height:1.45}.book-memory small{display:block;margin-top:15px}.book-page-no{display:block;text-align:right;margin-top:20px;color:var(--book-accent,#b89c69)}.book-end{text-align:center;margin-top:70px;font:10px Arial,sans-serif;letter-spacing:.15em}@media(max-width:650px){.book-memories{grid-template-columns:1fr}}@media print{body{background:white!important}.book-toolbar{display:none}.digital-book{padding:0}.book-cover{min-height:90vh;break-after:page}.book-memory{break-inside:avoid}.book-memories{gap:14px}.book-end{break-before:page}}`}</style></main>
}
