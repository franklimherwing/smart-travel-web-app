import { useEffect, useRef, useState } from 'react';
import { TravelIcon } from './TravelIcon';

const voices = [
  ['natural','English · Natural Guide'],
  ['warm','English · Warm Guide'],
  ['bright','English · Bright Guide'],
  ['spanish','Español · Guía Latina'],
] as const;

export function AudioControls({es,enabled,onEnabled,voice,onVoice}:{
  es:boolean;enabled:boolean;onEnabled:(value:boolean)=>void;voice:string;onVoice:(value:string)=>void;
}){
  const [menu,setMenu]=useState<'main'|'phone'|'headphones'|'voices'|null>(null);
  const root=useRef<HTMLDivElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!menu)return;
    const dismiss=(e:PointerEvent)=>{if(e.target instanceof Node&&!root.current?.contains(e.target))setMenu(null)};
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMenu(null);trigger.current?.focus()}};
    document.addEventListener('pointerdown',dismiss);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',escape)};
  },[menu]);
  const labels={main:es?'Audio':'Audio',phone:es?'Altavoz del teléfono':'Phone speaker',headphones:es?'Audífonos':'Headphones',voices:es?'Elegir voz':'Choose voice'};
  return <div className="audio-wrap" ref={root}>
    <button className="icon-button solid-tool" type="button" ref={trigger} aria-label={labels.main} aria-expanded={!!menu} aria-controls="audio-controls" onClick={()=>setMenu(menu?null:'main')}><TravelIcon name="speaker"/></button>
    {menu&&<section className="audio-popover" id="audio-controls" aria-labelledby="audio-controls-title">
      <header>{menu!=='main'&&<button className="audio-back" aria-label={es?'Volver':'Back'} onClick={()=>setMenu('main')}><TravelIcon name="left"/></button>}<strong id="audio-controls-title">{labels[menu]}</strong><button className="app-close" aria-label={es?'Cerrar audio':'Close audio'} onClick={()=>{setMenu(null);trigger.current?.focus()}}><TravelIcon name="close"/></button></header>
      {menu==='main'&&<>
        <button className="audio-choice" onClick={()=>setMenu('phone')}><TravelIcon name="speaker"/> {labels.phone}</button>
        <button className="audio-choice" onClick={()=>setMenu('headphones')}><TravelIcon name="headphones"/> {labels.headphones}</button>
        <button className="audio-choice" onClick={()=>setMenu('voices')}><TravelIcon name="voice"/> {labels.voices}</button>
      </>}
      {(menu==='phone'||menu==='headphones')&&<>
        <p>{menu==='headphones'
          ? (es?'Conecta tus audífonos y selecciónalos en el Centro de control del iPhone.':'Connect your headphones, then select them under Playback Destination in iPhone Control Center.')
          : (es?'Selecciona iPhone como destino de reproducción en el Centro de control.':'Choose iPhone under Playback Destination in Control Center to use its speaker.')}</p>
        <button className="audio-toggle" aria-pressed={enabled} onClick={()=>onEnabled(!enabled)}>
          {enabled ? (es?'Desactivar narración cercana':'Turn off nearby narration') : (es?'Activar narración cercana':'Turn on nearby narration')}
        </button>
      </>}
      {menu==='voices'&&voices.map(([id,label])=><button key={id} className="audio-choice" aria-pressed={voice===id} onClick={()=>{onVoice(id);setMenu('main')}}>{label}</button>)}
    </section>}
  </div>
}
