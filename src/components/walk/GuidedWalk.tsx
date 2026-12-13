import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { TravelIcon } from '../TravelIcon';
import type { DayCard, Lang } from '../../utils/dayCards';
import { distanceMeters, maps } from '../../utils/privateTrip';
import { fetchWalk, localRoute, snapToRoute, turnStage, type Coord, type WalkRoute, type Turn } from '../../utils/walkingRoute';
import type { UserPosition } from '../../hooks/useGeolocation';
import { useWalkAudio, type Line } from './useWalkAudio';

import type { POI, POISource } from '../../types/poi';
import type { MarkerStyle } from '../map/LocationMarker';
import { findWalkLandmark } from '../../utils/walkLandmarks';

const WalkMap=lazy(()=>import('./WalkMap').then(m=>({default:m.WalkMap})));
const word={
 en:{end:'End',follow:'Follow',pause:'Pause',play:'Play',repeat:'Repeat',arrive:'I’m here',arrived:'You arrived',next:'Next stop',waiting:'Waiting for GPS…',routing:'Finding a walking route…',ready:'Follow the walking route',noroute:'No walking route available. The destination pin and guide are still available.',offline:'Offline route saved',retry:'Retry route',intro:'Let’s walk to',journey:'On the way',story:'Arrival story',turn:'Directions',needplay:'Tap Play to start the audio.',noStory:'No full tour has been added for this stop yet.',done:'Tour complete',permission:'Allow location in your browser settings, or tap I’m here.',browse:'Day cards',return:'Back to walk',distance:'remaining'},
 es:{end:'Finalizar',follow:'Seguir',pause:'Pausa',play:'Reproducir',repeat:'Repetir',arrive:'Ya llegué',arrived:'Llegaste',next:'Próxima parada',waiting:'Esperando GPS…',routing:'Buscando ruta a pie…',ready:'Sigue la ruta a pie',noroute:'No hay ruta a pie. El punto y la guía siguen disponibles.',offline:'Ruta guardada',retry:'Reintentar ruta',intro:'Caminemos hacia',journey:'En camino',story:'Historia al llegar',turn:'Indicaciones',needplay:'Toca Reproducir para iniciar el audio.',noStory:'Aún no hay un recorrido completo para esta parada.',done:'Recorrido completo',permission:'Permite la ubicación en el navegador o toca Ya llegué.',browse:'Itinerario',return:'Volver a la ruta',distance:'restantes'},
 pt:{end:'Encerrar',follow:'Seguir',pause:'Pausar',play:'Reproduzir',repeat:'Repetir',arrive:'Já cheguei',arrived:'Você chegou',next:'Próxima parada',waiting:'Aguardando GPS…',routing:'Buscando um caminho a pé…',ready:'Siga o caminho a pé',noroute:'Não há rota a pé. O ponto e o guia continuam disponíveis.',offline:'Rota salva',retry:'Tentar rota novamente',intro:'Vamos caminhar até',journey:'No caminho',story:'História ao chegar',turn:'Direções',needplay:'Toque em Reproduzir para iniciar o áudio.',noStory:'Ainda não há um passeio completo para esta parada.',done:'Passeio concluído',permission:'Permita a localização no navegador ou toque Já cheguei.',browse:'Itinerário',return:'Voltar à rota',distance:'restantes'},
} as const;
function instruction(t:Turn,lang:Lang){
  const m=t.modifier,road=t.street;
  const left=m.includes('left'),right=m.includes('right');
  if(t.type==='roundabout'||t.type==='rotary')return {en:'Enter the roundabout',es:'Entra en la rotonda',pt:'Entre na rotatória'}[lang];
  const base=lang==='en'?(left?'Turn left':right?'Turn right':'Continue'):lang==='es'?(left?'Gira a la izquierda':right?'Gira a la derecha':'Sigue recto'):(left?'Vire à esquerda':right?'Vire à direita':'Siga em frente');
  return road?`${base} ${{en:'onto',es:'hacia',pt:'na'}[lang]} ${road}`:base;
}
const fix=(p:UserPosition):Coord=>({latitude:p.lat,longitude:p.lng});
export function GuidedWalk({card,next,position,denied,lang,tripId,landmarks,markerStyle,storySources,storyLicense,onEnd,onArrive,onNext}:{
  card:DayCard;next:DayCard|null;position:UserPosition|null;denied:boolean;lang:Lang;tripId:string;landmarks:POI[];markerStyle:MarkerStyle;storySources?:POISource[];storyLicense?:boolean;
  onEnd:()=>void;onArrive:(id:string)=>void;onNext:(card:DayCard)=>void;
}){
  const appleLabel={en:'Apple Maps',es:'Mapas de Apple',pt:'Mapas da Apple'}[lang];
  const l=word[lang],audio=useWalkAudio(lang,card.place.name),goal=card.place.coordinates;
  const [route,setRoute]=useState<WalkRoute|null>(()=>position&&goal?localRoute(`${tripId}:${card.id}`,fix(position),goal):null),[problem,setProblem]=useState(false),[loading,setLoading]=useState(false);
  const [arrived,setArrived]=useState(false),[minimized,setMinimized]=useState(false),[follow,setFollow]=useState(true),[heading,setHeading]=useState(0),[attempt,setAttempt]=useState(0);
  const activeRequest=useRef<AbortController|null>(null),started=useRef(false),arrivalRef=useRef(false),lastFact=useRef(Date.now()),factIndex=useRef(0),spoken=useRef(new Set<string>()),offAt=useRef(0),lastReroute=useRef(0),progress=useRef(0);
  const began=useRef(Date.now()),heard=useRef(new Set<string>());
  const exact=position&&position.accuracy<=60&&Date.now()-position.timestamp<25_000?position:null;
  const snapped=useMemo(()=>route&&exact?snapToRoute(route,fix(exact)):null,[route,exact]);
  const along=snapped&&snapped.off<=40?Math.max(progress.current,snapped.at):progress.current;
  const turn=route?.turns.find(t=>t.at>=along-5);
  const distance=turn?Math.max(0,turn.at-along):null;
  const remaining=route?Math.max(0,route.length-along):null;
  const min=remaining!==null&&route?.length?Math.max(1,Math.round(route.seconds*(remaining/route.length)/60)):null;

  async function load(p:UserPosition,reroute=false){
    if(!goal||activeRequest.current)return;
    const ctrl=new AbortController();activeRequest.current=ctrl;
    const timeout=setTimeout(()=>ctrl.abort(),10_000);
    if(!reroute){setLoading(true);setProblem(false)}
    try{
      const data=await fetchWalk(`${tripId}:${card.id}`,fix(p),goal,ctrl.signal,reroute);
      if(!ctrl.signal.aborted){progress.current=0;spoken.current.clear();setRoute(data);setProblem(false)}
    }catch{if(!reroute)setProblem(true)}
    finally{clearTimeout(timeout);if(activeRequest.current===ctrl){activeRequest.current=null;setLoading(false)}}
  }
  useEffect(()=>{
    if(!exact||!goal||started.current||arrivalRef.current)return;
    started.current=true;
    if(!route&&distanceMeters(exact,goal)>60)void load(exact);
  },[exact,goal,attempt]);
  useEffect(()=>()=>activeRequest.current?.abort(),[]);
  useEffect(()=>{
    const cb=(event:DeviceOrientationEvent)=>{
      const e=event as DeviceOrientationEvent&{webkitCompassHeading?:number};
      if(Number.isFinite(e.webkitCompassHeading))setHeading(e.webkitCompassHeading!);
      else if(e.absolute&&e.alpha!==null)setHeading((360-e.alpha)%360);
    };
    window.addEventListener('deviceorientation',cb);return()=>window.removeEventListener('deviceorientation',cb);
  },[]);
  useEffect(()=>{
    let gone=false;let sentinel:WakeLockSentinel|undefined;
    const wake=async()=>{if(document.hidden||sentinel&&!sentinel.released)return;
      try{const copy=await navigator.wakeLock?.request('screen');if(gone)void copy?.release();else sentinel=copy}catch{/* Battery saver and browser rules may prevent wake lock. */}
    };
    void wake();document.addEventListener('visibilitychange',wake);
    return()=>{gone=true;document.removeEventListener('visibilitychange',wake);void sentinel?.release()};
  },[]);
  function arrive(){
    if(arrivalRef.current)return;
    arrivalRef.current=true;setArrived(true);onArrive(card.id);
    const story=card.text.arrivalStory||card.note;
    const storyLines=storyLicense?[(lang==='es'?'Según Wikipedia.':'From Wikipedia.'),...(story.match(/[^.!?]+[.!?]+|[^.!?]+$/g)??[story])]:[story];
    const lines:Line[]=[...storyLines.map(text=>({text,file:card.text.audio?.arrival,kind:'arrival' as const})),...(card.text.facts??[]).map(text=>({text,kind:'arrival' as const})),{text:card.text.dontMiss??'',kind:'arrival'}].filter(x=>x.text.trim()) as Line[];
    if(lines.length)audio.tour(lines);
  }
  useEffect(()=>{
    if(!exact||!goal||arrivalRef.current||document.hidden)return;
    if(distanceMeters(exact,goal)<=60&&exact.accuracy<=35){arrive();return}
    if(!route||!snapped||exact.accuracy>35)return;
    if(snapped.off>40){
      if(!offAt.current)offAt.current=Date.now();
      if(Date.now()-offAt.current>=15_000&&Date.now()-lastReroute.current>45_000&&navigator.onLine){
        lastReroute.current=Date.now();offAt.current=0;void load(exact,true);
      }
      return;
    }
    offAt.current=0;progress.current=along;
    if(turn&&distance!==null){
      const stage=turnStage(distance),turnKey=`${turn.at}:${stage}`;
      if(stage&&!spoken.current.has(turnKey)){
        spoken.current.add(turnKey);
        if(stage===20)spoken.current.add(`${turn.at}:80`);
        const real=Math.max(5,Math.round(distance/5)*5);
        const prefix={en:`In ${real} meters`,es:`En ${real} metros`,pt:`Em ${real} metros`}[lang];
        audio.announce({kind:'turn',text:`${prefix}. ${instruction(turn,lang)}.`});
        return;
      }
    }
    if((distance!==null&&distance<=120)||audio.playing||audio.paused||audio.blocked)return;
    const now=Date.now(),elapsed=now-lastFact.current;
    if(now-began.current>=12_000&&(!heard.current.size&&!factIndex.current||elapsed>=60_000)){
      const place=findWalkLandmark(landmarks,exact,{lat:goal.latitude,lng:goal.longitude},card.place.name,heard.current,lang);
      if(place){
        heard.current.add(place.key);lastFact.current=now;
        audio.announce({kind:'journey',text:place.text,language:place.voiceLang,title:place.title});return;
      }
    }
    if(elapsed>=150_000){
      const i=factIndex.current,text=card.text.journeyFacts?.[i];
      if(text){lastFact.current=now;factIndex.current++;audio.announce({kind:'journey',text,file:card.text.audio?.journey?.[i]||undefined})}
    }
  },[exact,goal,route,snapped,along,turn,distance]);

  if(!goal)return null;
  const activeLabel=audio.line?.kind==='turn'?l.turn:audio.line?.kind==='journey'?l.journey:audio.line?l.story:l.journey;
  return <section className={'guided-walk '+(minimized?'walk-mini':'')} role="region" aria-label="Guided walk">
    <header className="walk-header"><div><small>{arrived?l.arrived:l.journey}</small><h2>{card.place.name}</h2></div><button onClick={()=>{audio.stop();onEnd()}}>{l.end}</button></header>
    {!minimized&&<>
      {!arrived&&<div className="walk-turn" role="status"><TravelIcon name={turn?.modifier.includes('left')?'left':'right'}/><strong>{turn?instruction(turn,lang):denied?l.permission:problem?l.noroute:loading?l.routing:!position?l.waiting:l.ready}</strong>{distance!==null&&<b>{Math.round(distance)} m</b>}</div>}
      {!arrived&&<Suspense fallback={<p role="status">{l.routing}</p>}><WalkMap position={position?fix(position):null} goal={goal} route={route} bearing={heading} follow={follow} markerStyle={markerStyle}/></Suspense>}
      {!arrived&&<div className="walk-actions"><button aria-pressed={follow} onClick={()=>{setFollow(!follow);if(!follow){const D=window.DeviceOrientationEvent as typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>};void D?.requestPermission?.().catch(()=>null)}}}>{l.follow}</button>{problem&&<button onClick={()=>{started.current=false;setAttempt(v=>v+1)}}>{l.retry}</button>}<button onClick={arrive}>{l.arrive}</button><a className="walk-apple" href={maps(card.place,true)} target="_blank" rel="noopener noreferrer">{appleLabel}</a></div>}
      {arrived&&<div className="walk-story">
        {card.photo&&<img src={card.photo} alt={card.place.name} loading="lazy" referrerPolicy="no-referrer"/>}
        <h3>{l.story}</h3>{(audio.line?.kind==='arrival'&&audio.line.text)?<p aria-live="polite">{audio.line.text}</p>:<p>{card.text.arrivalStory||card.note||l.noStory}</p>}
        {!!storySources?.length&&<div className="poi-sources">{storySources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.label} ↗</a>)}{storyLicense&&<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>}</div>}
      </div>}
    </>}
    <button type="button" style={{position:'absolute',right:16,bottom:'calc(110px + env(safe-area-inset-bottom, 0px))',zIndex:1000,width:52,height:52,borderRadius:'50%',background:'#1769d2',color:'#fff',border:'2px solid white',boxShadow:'0 2px 12px #0005',display:'grid',placeItems:'center'}} aria-label={audio.playing&&!audio.paused?l.pause:l.play} onClick={()=>{if(audio.line)audio.toggle();else audio.announce({kind:'journey',text:card.text.journeyFacts?.[0]??`${l.intro} ${card.place.name}.`,file:card.text.audio?.journey?.[0]||undefined})}}><TravelIcon name={audio.playing&&!audio.paused?'pause':'play'}/></button>
    <footer className="walk-audio">
      <div><strong>{activeLabel}</strong>{audio.line?.title&&<span>{audio.line.title}</span>}{remaining!==null&&!arrived&&<span>{Math.round(remaining)} m · {min} min {l.distance}</span>}{audio.blocked&&<span>{l.needplay}</span>}</div>
      <button onClick={()=>{if(audio.line)audio.toggle();else if(!arrived)audio.announce({kind:'journey',text:card.text.journeyFacts?.[0]??`${l.intro} ${card.place.name}.`,file:card.text.audio?.journey?.[0]||undefined})}} aria-label={audio.playing&&!audio.paused?l.pause:l.play}><TravelIcon name={audio.playing&&!audio.paused?'pause':'play'}/></button>
      <button onClick={audio.repeat} disabled={!audio.line}>{l.repeat}</button>
      {arrived&&<button onClick={()=>setMinimized(v=>!v)}>{minimized?l.return:l.browse}</button>}
      {arrived&&!audio.playing&&next&&<button onClick={()=>{audio.stop();onNext(next)}}>{l.next}</button>}
    </footer>
  </section>;
}
