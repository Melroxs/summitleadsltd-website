"use client";
import {useEffect,useRef,useState} from "react";
type Memory={id:string;contributor_name:string|null;message:string|null;media_kind:"photo"|"video"|"message";media_url:string|null};
const PHOTO_MS=7500;
export function EventSlideshow({eventName,slug,memories,designId}:{eventName:string;slug:string;memories:Memory[];designId?:string|null}){
 const [index,setIndex]=useState(0),[paused,setPaused]=useState(false);
 const videoRef=useRef<HTMLVideoElement|null>(null);
 const current=memories[index];
 const isVideo=!!current?.media_url&&current.media_kind==="video";
 useEffect(()=>{
  if(paused||memories.length<2||isVideo)return;
  const timer=window.setTimeout(()=>setIndex(i=>(i+1)%memories.length),PHOTO_MS);
  return()=>window.clearTimeout(timer);
 },[paused,memories.length,index,isVideo]);
 useEffect(()=>{const video=videoRef.current;if(!video)return;if(paused)video.pause();else void video.play().catch(()=>{})},[paused,index,isVideo]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key==="ArrowRight")setIndex(i=>(i+1)%memories.length);if(e.key==="ArrowLeft")setIndex(i=>(i-1+memories.length)%memories.length);if(e.key===" ")setPaused(p=>!p)};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[memories.length]);
 return <main className="event-slideshow" data-event-design={designId || undefined}><header><a href={"/e/"+slug}>← EVENT GALLERY</a><span>{eventName}</span><button onClick={()=>document.documentElement.requestFullscreen?.()}>FULL SCREEN ⛶</button></header>
 {current?<section className="slide-stage" key={current.id}>{current.media_url&&current.media_kind==="photo"?<img src={current.media_url} alt="Shared wedding memory"/>:null}{current.media_url&&current.media_kind==="video"?<video ref={videoRef} src={current.media_url} controls autoPlay muted playsInline preload="auto" onEnded={()=>setIndex(i=>(i+1)%memories.length)} onError={()=>setIndex(i=>(i+1)%memories.length)}/>:null}{current.message?<blockquote>{current.message}</blockquote>:null}<div className="slide-credit">{current.contributor_name?"SHARED BY "+current.contributor_name:"A SHARED MEMORY"}</div></section>:<section className="slide-empty">Approved memories will appear here once guests have contributed.</section>}
 <footer><button onClick={()=>setIndex(i=>(i-1+memories.length)%memories.length)}>← PREVIOUS</button><span>{memories.length?index+1:0} / {memories.length}</span><button onClick={()=>setPaused(p=>!p)}>{paused?"PLAY":"PAUSE"}</button><button onClick={()=>setIndex(i=>(i+1)%memories.length)}>NEXT →</button></footer>
 <style jsx global>{`.event-slideshow{position:fixed;inset:0;background:#080b10;color:#f5f1e9;display:flex;flex-direction:column;font-family:Arial,sans-serif}.event-slideshow header,.event-slideshow footer{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:18px 4vw;border-bottom:1px solid #ffffff20;font:10px monospace;letter-spacing:.12em}.event-slideshow footer{border:0;border-top:1px solid #ffffff20}.event-slideshow button,.event-slideshow a{background:none;border:0;color:#d6bf88;cursor:pointer;font:inherit}.slide-stage{position:relative;flex:1;min-height:0;display:grid;place-items:center;padding:24px}.slide-stage img,.slide-stage video{max-width:100%;max-height:100%;object-fit:contain}.slide-stage blockquote{max-width:900px;text-align:center;font:italic clamp(34px,6vw,76px)/1.2 Georgia,serif}.slide-credit{position:absolute;bottom:18px;right:24px;color:#c9b98f;font:10px monospace;letter-spacing:.12em}.slide-empty{flex:1;display:grid;place-items:center;color:#b7b0a4;padding:30px;text-align:center}`}</style></main>
}
