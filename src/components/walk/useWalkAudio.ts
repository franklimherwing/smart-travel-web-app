import { useEffect, useRef, useState } from 'react';
import type { Lang } from '../../utils/dayCards';
export type Line={kind:'turn'|'journey'|'arrival';text:string;file?:string;language?:Lang;title?:string};
let mediaPlayer:HTMLAudioElement|null=null;
export function primeWalkAudio(){
  if(mediaPlayer)return;
  // Prime the same element on GO so Safari can play subsequent real tracks.
  const a=new Audio('/city-packs/prime.mp3');mediaPlayer=a;
  void a.play().catch(()=>{});
}
const locale={en:'en-US',es:'es-ES',pt:'pt-PT'};
export function useWalkAudio(language:Lang,title:string){
  const [line,setLine]=useState<Line|null>(null),[playing,setPlaying]=useState(false),[paused,setPaused]=useState(false),[blocked,setBlocked]=useState(false);
  const current=useRef<Line|null>(null),token=useRef(0),queue=useRef<Line[]>([]),audio=useRef<HTMLAudioElement|null>(null),speech=useRef<SpeechSynthesisUtterance|null>(null),isPaused=useRef(false);
  function clean(){
    token.current++;
    if(audio.current){audio.current.pause();audio.current.onended=null;audio.current.onerror=null;audio.current=null}
    if(speech.current){window.speechSynthesis?.cancel();speech.current=null}
  }
  function stop(){
    clean();queue.current=[];current.current=null;setPlaying(false);setBlocked(false);setLine(null);setPaused(false);isPaused.current=false;
  }
  function play(x:Line){
    clean();const started=token.current;current.current=x;setLine(x);setBlocked(false);setPaused(false);isPaused.current=false;setPlaying(true);
    function done(){if(started!==token.current)return;setPlaying(false);const next=queue.current.shift();if(next)play(next)}
    function failed(){if(started!==token.current)return;setPlaying(false);setBlocked(true)}
    function speak(){
      if(started!==token.current)return;
      if(!window.speechSynthesis){failed();return}
      const voiceLanguage=x.language??language;
      const u=new SpeechSynthesisUtterance(x.text);u.lang=locale[voiceLanguage];u.rate=x.kind==='turn'?1.06:.92;
      const voice=window.speechSynthesis.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(voiceLanguage));
      if(voice)u.voice=voice;
      speech.current=u;u.onend=done;u.onerror=failed;window.speechSynthesis.speak(u);
    }
    if(x.file){
      const a=mediaPlayer??new Audio();mediaPlayer=a;audio.current=a;a.src=x.file;
      a.onended=done;a.onerror=()=>{if(started!==token.current)return;audio.current=null;speak()};
      void a.play().catch(()=>{if(started===token.current&&audio.current===a){if(a.error){audio.current=null;speak()}else failed()}});
    }else speak();
  }
  function announce(x:Line){
    // Walking facts yield immediately to turns; queued arrival chapters never overlap.
    if(isPaused.current)return;
    queue.current=[];play(x);
  }
  function tour(lines:Line[]){
    if(!lines.length)return;
    queue.current=lines.slice(1);play(lines[0]);
  }
  function toggle(){
    if(!current.current)return;
    if(blocked||(!playing&&!paused)){play(current.current);return}
    if(paused){
      if(audio.current)void audio.current.play().catch(()=>setBlocked(true));
      else window.speechSynthesis?.resume();
      isPaused.current=false;setPaused(false);
    }else{
      if(audio.current)audio.current.pause();else window.speechSynthesis?.pause();
      isPaused.current=true;setPaused(true);
    }
  }
  function repeat(){if(current.current)play(current.current)}
  useEffect(()=>{
    const ms=navigator.mediaSession;
    if(!ms)return;
    try{
      ms.metadata=new MediaMetadata({title,artist:'Smart Travel AI'});
      ms.playbackState=playing&&!paused?'playing':line?'paused':'none';
      ms.setActionHandler('play',()=>{if(paused||!playing)toggle()});
      ms.setActionHandler('pause',()=>{if(playing&&!paused)toggle()});
    }catch{/* Not supported on every web runtime. */}
    return()=>{try{ms.setActionHandler('play',null);ms.setActionHandler('pause',null)}catch{/* No action support. */}};
  },[title,playing,paused,line,blocked]);
  useEffect(()=>()=>{clean();if(navigator.mediaSession)navigator.mediaSession.metadata=null},[]);
  return {line,playing,paused,blocked,announce,tour,toggle,repeat,stop};
}
