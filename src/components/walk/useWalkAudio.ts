import { useEffect, useRef, useState } from 'react';
import {getSound,subscribeSound,unlockSound} from '../../utils/sound';
import type { Lang } from '../../utils/dayCards';
export type Line={kind:'turn'|'journey'|'arrival';text:string;file?:string;language?:Lang;title?:string;locale?:string;slow?:boolean};
let mediaPlayer:HTMLAudioElement|null=null;
export const readyText='Your walking guide is ready. Follow the route on your map.';
export function primeWalkAudio(language:Lang='en',speak=false){
  unlockSound();
  const native=window.speechSynthesis?.getVoices().some(v=>v.lang.toLowerCase().startsWith(language));
  if(speak&&language==='en'&&!native&&getSound().mode!=='mute'){
    const a=mediaPlayer??new Audio();mediaPlayer=a;a.src='/audio/guide-ready.mp3';a.volume=getSound().volume;void a.play().catch(()=>{});
  }
  if(speak&&(language!=='en'||native)&&getSound().mode!=='mute'&&window.speechSynthesis){
    const primer=new SpeechSynthesisUtterance({en:'Your guide is ready.',es:'Tu guía está lista.',pt:'O seu guia está pronto.'}[language]);
    primer.lang=locale[language];primer.volume=getSound().volume;
    window.speechSynthesis.resume();window.speechSynthesis.speak(primer);
  }
}
// Keep utterances short so long stories can advance and resume on mobile Safari.
export function speechChunks(text:string){
  const chunks:string[]=[];
  let rest=text.trim().replace(/\s+/g,' ');
  while(rest.length>190){
    const window=rest.slice(0,191);
    const boundaries=Array.from(window.matchAll(/[.!?…]\s/g));
    const sentence=boundaries[boundaries.length-1]?.index;
    const split=sentence!==undefined&&sentence>65?sentence+1:window.lastIndexOf(' ');
    const end=split>0?split:190;
    chunks.push(rest.slice(0,end));
    rest=rest.slice(end).trimStart();
  }
  if(rest)chunks.push(rest);
  return chunks;
}
const locale={en:'en-US',es:'es-ES',pt:'pt-PT'};
export function useWalkAudio(language:Lang,title:string){
  const [line,setLine]=useState<Line|null>(null),[playing,setPlaying]=useState(false),[paused,setPaused]=useState(false),[blocked,setBlocked]=useState(false);
  const current=useRef<Line|null>(null),token=useRef(0),queue=useRef<Line[]>([]),audio=useRef<HTMLAudioElement|null>(null),speech=useRef<SpeechSynthesisUtterance|null>(null),isPaused=useRef(false);
  const chunk=useRef(0),startTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const [rate,setRate]=useState(1);const rateRef=useRef(1);
  function changeRate(value:number){rateRef.current=value;setRate(value);if(audio.current)audio.current.playbackRate=value;if(speech.current&&current.current&&!isPaused.current)play(current.current,chunk.current)}
  function clean(){
    token.current++;clearTimeout(startTimer.current);
    if(audio.current){audio.current.pause();audio.current.onended=null;audio.current.onerror=null;audio.current=null}
    if(speech.current){window.speechSynthesis?.cancel();speech.current=null}
  }
  function stop(){
    mediaPlayer?.pause();clean();queue.current=[];current.current=null;setPlaying(false);setBlocked(false);setLine(null);setPaused(false);isPaused.current=false;
  }
  function play(x:Line,from=0){
    chunk.current=from;
    clean();const started=token.current;current.current=x;setLine(x);setBlocked(false);setPaused(false);isPaused.current=false;setPlaying(true);
    if(getSound().mode==="mute"){setPlaying(false);setPaused(true);isPaused.current=true;return;}
    function done(){if(started!==token.current)return;setPlaying(false);audio.current=null;speech.current=null;const next=queue.current.shift();if(next)play(next)}
    function failed(){if(started!==token.current)return;clearTimeout(startTimer.current);setPlaying(false);setBlocked(true)}
    const parts=speechChunks(x.text);
    function speak(){
      if(started!==token.current)return;
      if(!window.speechSynthesis){failed();return}
      if(chunk.current>=parts.length){done();return}
      const voiceLanguage=x.language??language;
      const u=new SpeechSynthesisUtterance(parts[chunk.current]);u.lang=x.locale??locale[voiceLanguage];u.rate=x.slow?.65:(x.kind==='turn'?1.06:.92)*rateRef.current;
      const matches=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith((x.locale??voiceLanguage).split('-')[0].toLowerCase()));const voice=matches.find(v=>v.localService)??matches[0];
      if(voice)u.voice=voice;u.volume=getSound().volume;
      speech.current=u;u.onstart=()=>clearTimeout(startTimer.current);startTimer.current=setTimeout(()=>{if(started===token.current){window.speechSynthesis.cancel();failed()}},8500);u.onend=()=>{if(started===token.current){chunk.current++;speak()}};u.onerror=failed;window.speechSynthesis.resume();window.speechSynthesis.speak(u);
    }
    if(x.file){
      const a=mediaPlayer??new Audio();mediaPlayer=a;audio.current=a;a.src=x.file;a.volume=getSound().volume;a.playbackRate=rateRef.current;
      a.onended=done;a.onerror=()=>{if(started!==token.current)return;audio.current=null;speak()};
      void a.play().catch(()=>{if(started===token.current&&audio.current===a){audio.current=null;speak()}});
    }else speak();
  }
  function announce(x:Line){
    // Walking facts yield immediately to turns; queued arrival chapters never overlap.
    if(isPaused.current)return;
    queue.current=[];play(x);
  }
  function tour(lines:Line[]){
    if(!lines.length)return;
    if(isPaused.current){clean();queue.current=lines;current.current=null;setPlaying(false);setBlocked(false);setLine(null);return}
    queue.current=lines.slice(1);play(lines[0]);
  }
  function toggle(){
    unlockSound();if(getSound().mode==="mute")return;
    if(paused){
      isPaused.current=false;setPaused(false);
      if(audio.current){
        const player=audio.current,started=token.current;
        void player.play().catch(()=>{if(started===token.current){setPlaying(false);setBlocked(true)}});
      }else if(current.current&&playing)play(current.current,chunk.current);
      else if(queue.current.length)play(queue.current.shift()!);
      return;
    }
    if(!playing&&!paused&&current.current){play(current.current);return}
    if(blocked&&current.current){play(current.current,chunk.current);return}
    if(audio.current)audio.current.pause();
    else if(speech.current)clean();
    isPaused.current=true;setPaused(true);
  }
  function skip(){
    const next=queue.current.shift();
    if(next){
      if(isPaused.current){clean();queue.current.unshift(next);current.current=null;setLine(null);setPlaying(false)}
      else play(next);
      return;
    }
    clean();current.current=null;setLine(null);setPlaying(false);setBlocked(false);
  }
  function repeat(){unlockSound();if(current.current)play(current.current)}
  useEffect(()=>subscribeSound(()=>{const s=getSound();if(audio.current)audio.current.volume=s.volume;if(speech.current)speech.current.volume=s.volume;if(s.mode==="mute"){mediaPlayer?.pause();clean();isPaused.current=true;setPaused(true);setPlaying(false)}}),[]);
  useEffect(()=>{const resume=()=>{if(!document.hidden&&getSound().mode!=="mute"&&!isPaused.current){unlockSound();window.speechSynthesis?.resume()}};document.addEventListener("visibilitychange",resume);return()=>document.removeEventListener("visibilitychange",resume)},[]);
  useEffect(()=>{
    const ms=navigator.mediaSession;
    if(!ms)return;
    try{
      ms.metadata=new MediaMetadata({title,artist:'Smart Travel AI'});
      ms.playbackState=playing&&!paused?'playing':line?'paused':'none';
      ms.setActionHandler('play',()=>{if(paused||blocked)toggle();else if(!playing&&current.current)repeat()});
      ms.setActionHandler('pause',()=>{if(playing&&!paused)toggle()});
    }catch{/* Not supported on every web runtime. */}
    return()=>{try{ms.setActionHandler('play',null);ms.setActionHandler('pause',null)}catch{/* No action support. */}};
  },[title,playing,paused,line,blocked]);
  useEffect(()=>()=>{clean();if(navigator.mediaSession)navigator.mediaSession.metadata=null},[]);
  return {line,playing,paused,blocked,rate,changeRate,announce,tour,toggle,repeat,skip,stop};
}
