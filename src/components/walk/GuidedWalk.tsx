import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { TravelIcon } from '../TravelIcon';
import type { DayCard, Lang } from '../../utils/dayCards';
import { distanceMeters, maps } from '../../utils/privateTrip';
import { fetchWalk, localRoute, snapToRoute, turnStage, type Coord, type WalkRoute, type Turn } from '../../utils/walkingRoute';
import type { UserPosition } from '../../hooks/useGeolocation';
import { useWalkAudio, type Line } from './useWalkAudio';

import type { POI, POISource } from '../../types/poi';
import type { MarkerStyle } from '../map/LocationMarker';
import {tr,opener} from '../../utils/familyGuide';
import {GuideTools} from './GuideTools';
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
export function GuidedWalk({card,next,position,denied,lang,tripId,landmarks,markerStyle,storySources,storyLicense,storyLanguage,initialRoute,minimized=false,onMinimize,onEnd,onArrive,onNext,city="",phraseHistory,onToggleKids,onRecap,onRoute}:{
  card:DayCard;next:DayCard|null;position:UserPosition|null;denied:boolean;lang:Lang;tripId:string;landmarks:POI[];markerStyle:MarkerStyle;storySources?:POISource[];storyLicense?:boolean;storyLanguage?:Lang;
  city?:string;phraseHistory?:Set<number>;onToggleKids?:()=>void;onRecap?:()=>void;onRoute?:(route:WalkRoute)=>void;initialRoute?:WalkRoute;minimized?:boolean;onMinimize?:()=>void;onEnd:()=>void;onArrive:(id:string)=>void;onNext:(card:DayCard)=>void;
}){
  const appleLabel={en:'Apple Maps',es:'Mapas de Apple',pt:'Mapas da Apple'}[lang];
  const kids=markerStyle==='explorer';
  const [accessible,setAccessible]=useState(()=>localStorage.getItem('smarttravel-accessibility')==='1');
  const localHistory=useRef(new Set<number>());const welcome=useRef('');
  const l=word[lang],audio=useWalkAudio(lang,card.place.name),goal=card.place.coordinates;
  const [route,setRoute]=useState<WalkRoute|null>(()=>initialRoute??(position&&goal?localRoute(`${tripId}:${card.id}`,fix(position),goal):null)),[problem,setProblem]=useState(false),[loading,setLoading]=useState(false);
  const [arrived,setArrived]=useState(false),[confirmClose,setConfirmClose]=useState(false),[follow,setFollow]=useState(true),[heading,setHeading]=useState(0),[attempt,setAttempt]=useState(0);
  const activeRequest=useRef<AbortController|null>(null),started=useRef(false),arrivalRef=useRef(false),lastFact=useRef(Date.now()),factIndex=useRef(0),spoken=useRef(new Set<string>()),offAt=useRef(0),lastReroute=useRef(0),progress=useRef(0);
  const heard=useRef(new Set<string>()),intro=useRef(false);
  const exact=position&&position.accuracy<=60&&Date.now()-position.timestamp<25_000?position:null;
  const snapped=useMemo(()=>route&&exact?snapToRoute(route,fix(exact)):null,[route,exact]);
  const along=snapped&&snapped.off<=40?Math.max(progress.current,snapped.at):progress.current;
  const turn=route?.turns.find(t=>t.at>=along-5);
  const distance=turn?Math.max(0,turn.at-along):null;
  const remaining=route?Math.max(0,route.length-along):null;
  const goalDistance=remaining;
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
    if(distanceMeters(exact,goal)>60&&(!route||snapToRoute(route,fix(exact)).off>85)){setRoute(null);void load(exact);}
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
  useEffect(()=>{if(route)onRoute?.(route)},[route]);
  useEffect(()=>{if(!intro.current&&!arrivalRef.current)audio.announce(welcomeLine())},[]);
  function welcomeLine(){
    if(!welcome.current)welcome.current=opener(lang,phraseHistory??localHistory.current,city||card.place.name);
    intro.current=true;lastFact.current=Date.now();
    const target=tr(lang,'Next stop','Próxima parada','Próxima paragem')+': '+card.place.name+'.';
    return {kind:'journey' as const,text:[welcome.current,target,min!==null?tr(lang,`About ${min} minutes on foot.`,`Unos ${min} minutos a pie.`,`Cerca de ${min} minutos a pé.`):'',kids?tr(lang,'Treasure ahead! Follow the dotted path.','¡Tesoro adelante! Sigue el camino de puntos.','Tesouro à frente! Siga o caminho pontilhado.'):''].filter(Boolean).join(' ')};
  }
  const voiceMode=useRef(lang+":"+kids);
  useEffect(()=>{if(voiceMode.current===lang+":"+kids)return;voiceMode.current=lang+":"+kids;if(!arrivalRef.current&&intro.current){welcome.current="";if(audio.line?.kind==="journey"&&!audio.paused)audio.announce(welcomeLine())}},[lang,kids]);
  function arrive(){
    if(arrivalRef.current)return;
    arrivalRef.current=true;setArrived(true);onArrive(card.id);
    const story=card.text.arrivalStory||card.note;
    const storyLines=storyLicense?[tr(storyLanguage??lang,'From Wikipedia.','Según Wikipedia.','Segundo a Wikipédia.'),story]:[story];
    const lines:Line[]=[
      ...storyLines.map(text=>({text,file:card.text.audio?.arrival,kind:'arrival' as const,language:storyLanguage})),
      ...(card.text.facts??[]).slice(0,kids?1:3).map(text=>({text:tr(storyLanguage??lang,'Did you know?','¿Sabías que?','Sabia que?')+' '+text,kind:'arrival' as const,language:storyLanguage})),
      {text:next?tr(lang,'Next stop: ','Próxima parada: ','Próxima paragem: ')+next.place.name+'.':tr(lang,'Thanks for walking with me.','Gracias por caminar conmigo.','Obrigado por caminhar comigo.'),kind:'arrival'},
      {text:card.text.dontMiss??'',kind:'arrival'},
    ].filter(x=>x.text.trim()) as Line[];
    if(lines.length)audio.tour(lines);
  }
  useEffect(()=>{
    if(!exact||!goal||arrivalRef.current||document.hidden)return;
    if(distanceMeters(exact,goal)<=60&&exact.accuracy<=35){arrive();return}
    if(exact.accuracy>35)return;
    if(snapped&&snapped.off>40){
      if(!offAt.current)offAt.current=Date.now();
      if(Date.now()-offAt.current>=15_000&&Date.now()-lastReroute.current>45_000&&navigator.onLine){
        lastReroute.current=Date.now();offAt.current=0;void load(exact,true);
      }
    }else{
      offAt.current=0;progress.current=along;
    }
    if(audio.paused||audio.blocked)return;
    if(snapped&&snapped.off<=40&&turn&&distance!==null){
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
    if((snapped&&snapped.off<=40&&distance!==null&&distance<=95)||audio.playing)return;
    const now=Date.now(),elapsed=now-lastFact.current;
    if(!intro.current){audio.announce(welcomeLine());return;}
    if(elapsed>=150_000){
      const place=findWalkLandmark(landmarks,exact,{lat:goal.latitude,lng:goal.longitude},card.place.name,heard.current,lang);
      if(place){
        heard.current.add(place.key);lastFact.current=now;
        audio.announce({kind:'journey',text:place.text,language:place.voiceLang,title:place.title});return;
      }
    }
    
    if(elapsed>=150_000){
      const i=factIndex.current,text=[...(card.text.journeyFacts??[]),...(card.text.facts??[])][i];
      if(text){lastFact.current=now;factIndex.current++;audio.announce({kind:'journey',text,language:storyLanguage,file:card.text.audio?.journey?.[i]||undefined})}
    }
  },[exact,goal,route,snapped,along,turn,distance,audio.paused,audio.blocked]);

  if(!goal)return null;
  const activeLabel=audio.line?.kind==='turn'?l.turn:audio.line?.kind==='journey'?l.journey:audio.line?l.story:l.journey;
  const playIcon=audio.paused||audio.blocked||!audio.playing?'play':'pause';
  const playLabel=playIcon==='play'?l.play:l.pause;
  return <section className={"guided-walk simple-walk"+(kids?" kids-walk":"")+(minimized?" walk-hidden":"")} aria-hidden={minimized||undefined} role="region" aria-label={lang==='es'?'Caminata guiada':lang==='pt'?'Caminhada guiada':'Guided walk'}>
    <header className="walk-header"><div className="simple-walk-pill">{arrived&&<span className="simple-arrival-check">✓</span>}<h2>{card.place.name}</h2>{!arrived&&goalDistance!==null&&<span> · {min??Math.max(1,Math.round(goalDistance/80))} min · {(goalDistance/1000).toFixed(1)} km</span>}</div></header>
    {kids&&<p className="treasure-pill">★ {tr(lang,"Kids Mode ON · Treasure ahead!","Modo infantil · ¡Tesoro adelante!","Modo infantil · Tesouro à frente!")}</p>}
    {!arrived&&<><Suspense fallback={<p role="status">{l.routing}</p>}><WalkMap position={position?fix(position):null} goal={goal} route={route} bearing={heading} follow={follow} markerStyle={markerStyle}/></Suspense><div className="simple-walk-message" role="status">{denied&&!exact?l.permission:problem?l.noroute:loading?l.routing:!exact?l.waiting:turn?instruction(turn,lang):l.ready}{exact&&distance!==null&&<strong> · {Math.round(distance)} m</strong>}</div></>}
    {arrived&&<div className="walk-story">{kids&&<span className="treasure-confetti" aria-hidden="true">★ ✦ ★ ✧ ★</span>}<p role="status" className="simple-arrival"><span className="simple-arrival-check">✓</span> {l.arrived}</p>{card.photo&&<img src={card.photo} alt={card.place.name} loading="lazy" referrerPolicy="no-referrer"/>}<h3>{l.story}</h3>{kids&&<div className="kid-mission"><strong>★ {tr(lang,"Stamp collected!","¡Sello conseguido!","Selo conquistado!")}</strong><p>{tr(lang,"Mission: find a detail in the guide. Can you describe it?","Misión: encuentra un detalle de la guía. ¿Puedes describirlo?","Missão: encontre um pormenor no guia. Consegue descrevê-lo?")}</p><details><summary>{tr(lang,"Treasure trivia","Pregunta del tesoro","Pergunta do tesouro")}</summary>{card.text.facts?.[0]??tr(lang,"What detail did you notice?","¿Qué detalle encontraste?","Que pormenor encontrou?")}</details></div>}{(audio.line?.kind==='arrival'&&audio.line.text)?<p aria-live="polite">{audio.line.text}</p>:<p>{card.text.arrivalStory||card.note||l.noStory}</p>}{!!storySources?.length&&<div className="poi-sources">{storySources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.label} ↗</a>)}{storyLicense&&<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>}</div>}</div>}
    <footer className="simple-walk-footer">
      {audio.line&&<p className="guide-transcript" aria-live="polite"><strong>{activeLabel}: </strong>{audio.line.text}</p>}{audio.blocked&&<p className="simple-note">{l.needplay}</p>}
      <button className="simple-primary" onClick={()=>!audio.line&&!arrived?audio.announce(welcomeLine()):arrived&&!audio.line?audio.announce({kind:"arrival",text:card.text.arrivalStory||card.note,language:storyLanguage}):arrived&&!audio.paused&&!audio.blocked&&!audio.playing&&audio.line?audio.repeat():audio.toggle()}>{arrived?(audio.playing&&!audio.paused?l.pause:({en:'Listen to story',es:'Escuchar historia',pt:'Ouvir história'})[lang]):audio.playing&&!audio.paused?l.pause:({en:'Continue',es:'Continuar',pt:'Continuar'})[lang]}</button>
      <div className="walk-window-actions">{onMinimize&&<button className="simple-secondary" onClick={onMinimize}>{({en:'Minimize',es:'Minimizar',pt:'Minimizar'})[lang]}</button>}<button className="simple-secondary simple-stop" onClick={()=>setConfirmClose(true)}>{({en:'Close',es:'Cerrar',pt:'Fechar'})[lang]}</button></div>
      {confirmClose&&<div className="walk-close-confirm" role="alertdialog" aria-label={({en:'End walking tour?',es:'¿Terminar el recorrido?',pt:'Encerrar o passeio?'})[lang]}><p>{({en:'End this walking tour? Completed stops will be saved.',es:'¿Terminar este recorrido? Las paradas completadas se guardarán.',pt:'Encerrar este passeio? As paradas concluídas serão salvas.'})[lang]}</p><div className="walk-window-actions"><button className="simple-secondary" onClick={()=>setConfirmClose(false)}>{({en:'Keep walking',es:'Seguir caminando',pt:'Continuar caminhando'})[lang]}</button><button className="simple-secondary" onClick={()=>{audio.stop();onEnd()}}>{({en:'End tour',es:'Terminar tour',pt:'Encerrar passeio'})[lang]}</button></div></div>}
      <details className="simple-extra"><summary>{lang==='es'?'Opciones de caminata':lang==='pt'?'Opções de caminhada':'Walking options'}</summary><div className="guide-tools"><button onClick={audio.repeat} disabled={!audio.line}>{l.repeat}</button><label>{tr(lang,"Speed","Velocidad","Velocidade")} <select aria-label={tr(lang,"Voice speed","Velocidad de voz","Velocidade da voz")} value={audio.rate} onChange={e=>audio.changeRate(Number(e.target.value))}>{[.75,1,1.25,1.5].map(r=><option key={r} value={r}>{r}×</option>)}</select></label>{onToggleKids&&<button aria-pressed={kids} onClick={onToggleKids}>{kids?tr(lang,"Parent settings","Ajustes de padres","Definições parentais"):tr(lang,"Kids Mode","Modo infantil","Modo infantil")}</button>}</div><GuideTools lang={lang} city={city} places={landmarks} route={route} along={along} accessibility={accessible} setAccessibility={v=>{setAccessible(v);localStorage.setItem("smarttravel-accessibility",v?"1":"0")}} onSpeak={(text,locale)=>audio.announce({kind:"journey",text,locale,slow:true})}/><div className="simple-card-actions">{!arrived&&<><button aria-pressed={follow} onClick={()=>{setFollow(!follow);if(!follow){const D=window.DeviceOrientationEvent as typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>};void D?.requestPermission?.().catch(()=>null)}}}>{l.follow}</button>{problem&&<button onClick={()=>{started.current=false;setAttempt(v=>v+1)}}>{l.retry}</button>}<button onClick={arrive}>{l.arrive}</button></>}<button onClick={audio.repeat} disabled={!audio.line}>{l.repeat}</button><button onClick={audio.skip} disabled={!audio.line}>{({en:'Skip',es:'Saltar',pt:'Pular'})[lang]}</button></div></details>
      {arrived&&!next&&onRecap&&<button className="simple-secondary" onClick={()=>{audio.stop();onRecap()}}>{tr(lang,"Tour recap","Resumen del tour","Resumo do passeio")}</button>}{arrived&&!audio.playing&&next&&<button className="simple-secondary" onClick={()=>{audio.stop();onNext(next)}}>{l.next}</button>}
    </footer>
  </section>;
}
