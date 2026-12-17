import {SoundControl} from './SoundControl';
import {formatDistance} from '../../utils/units';
import {unlockSound} from '../../utils/sound';
import {EXPLORER_GLYPH} from '../map/ExplorerGlyph';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { TravelIcon } from '../TravelIcon';
import type { DayCard, Lang } from '../../utils/dayCards';
import { distanceMeters, maps } from '../../utils/privateTrip';
import { fetchWalk, localRoute, snapToRoute, turnStage, headingMatches, arrivalWithin60m, type Coord, type WalkRoute, type Turn } from '../../utils/walkingRoute';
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
export function GuidedWalk({card,next,position,denied,lang,tripId,landmarks,markerStyle,storySources,storyLicense,storyLanguage,initialRoute,minimized=false,onMinimize,onEnd,onArrive,onNext,city="",phraseHistory,onToggleKids,onRecap,onRoute,stops=[],onExpand,showMinimized=true,onRetryLocation}:{
  card:DayCard;next:DayCard|null;position:UserPosition|null;denied:boolean;lang:Lang;tripId:string;landmarks:POI[];markerStyle:MarkerStyle;storySources?:POISource[];storyLicense?:boolean;storyLanguage?:Lang;
  city?:string;phraseHistory?:Set<number>;onToggleKids?:()=>void;onRecap?:()=>void;onRoute?:(route:WalkRoute)=>void;initialRoute?:WalkRoute;minimized?:boolean;onMinimize?:()=>void;onEnd:()=>void;onArrive:(id:string)=>void;onNext:(card:DayCard)=>void;stops?:DayCard[];onExpand?:()=>void;showMinimized?:boolean;onRetryLocation?:()=>void;
}){
  const appleLabel={en:'Apple Maps',es:'Mapas de Apple',pt:'Mapas da Apple'}[lang];
  const kids=markerStyle==='explorer';
  const [accessible,setAccessible]=useState(()=>localStorage.getItem('smarttravel-accessibility')==='1');
  const localHistory=useRef(new Set<number>());const welcome=useRef('');
  const l=word[lang],audio=useWalkAudio(lang,card.place.name),goal=card.place.coordinates;
  const [route,setRoute]=useState<WalkRoute|null>(()=>initialRoute??(position&&goal?localRoute(`${tripId}:${card.id}`,fix(position),goal):null)),[problem,setProblem]=useState(false),[loading,setLoading]=useState(false);
  const [arrived,setArrived]=useState(false),[confirmClose,setConfirmClose]=useState(false),[follow,setFollow]=useState(true),[heading,setHeading]=useState<number|null>(null),[attempt,setAttempt]=useState(0);
  const activeRequest=useRef<AbortController|null>(null),started=useRef(false),arrivalRef=useRef(false),lastFact=useRef(Date.now()),factIndex=useRef(0),spoken=useRef(new Set<string>()),offAt=useRef(0),lastReroute=useRef(0),progress=useRef(0);
  const sectionRef=useRef<HTMLElement>(null),footerRef=useRef<HTMLElement>(null);
  useEffect(()=>{const section=sectionRef.current,footer=footerRef.current;if(!section||!footer)return;const update=()=>section.style.setProperty('--sheet-height',footer.getBoundingClientRect().height+'px');const resize=new ResizeObserver(update);resize.observe(footer);update();return()=>resize.disconnect()},[minimized]);
  const [preview,setPreview]=useState<number|null>(null),[sheetOpen,setSheetOpen]=useState(false),[recenterKey,setRecenterKey]=useState(0);const dragY=useRef(0);const stopIndex=Math.max(0,stops.findIndex(s=>s.id===card.id));
  const actualHeading=position?.heading!=null&&Number.isFinite(position.heading)?position.heading:heading;
  const heard=useRef(new Set<string>()),intro=useRef(false);
  const exact=position&&position.accuracy<=60&&Date.now()-position.timestamp<25_000?position:null;
  const snapped=useMemo(()=>route&&exact?snapToRoute(route,fix(exact)):null,[route,exact]);
  const directionKnown=!!snapped&&snapped.off<=40&&headingMatches(actualHeading,snapped.bearing);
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
    arrivalRef.current=true;setArrived(true);setSheetOpen(true);onArrive(card.id);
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
    if(arrivalWithin60m(exact,goal)){arrive();return}
    if(exact.accuracy>35)return;
    if(snapped&&(snapped.off>40||snapped.at<progress.current-40)){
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
        const prefix=tr(lang,'In ','En ','Em ')+formatDistance(real,lang,true);
        audio.announce({kind:'turn',text:`${prefix}. ${!directionKnown?tr(lang,"Follow the route ahead","Sigue la ruta","Siga a rota"):instruction(turn,lang)}.`});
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
  const local=(en:string,es:string,pt:string)=>tr(lang,en,es,pt);
  const close=()=>setConfirmClose(true);
  const metrics=remaining!==null?`${min??Math.max(1,Math.round(remaining/80))} min · ${formatDistance(remaining,lang)}`:local('Route pending','Ruta pendiente','Rota pendente');
  const direction=arrived?l.arrived:denied&&!exact?l.permission:problem?l.noroute:loading?l.routing:!exact?l.waiting:turn?(!directionKnown?l.ready:instruction(turn,lang)):l.ready;
  function recenter(){if(!position)onRetryLocation?.();setFollow(true);setRecenterKey(n=>n+1);const D=window.DeviceOrientationEvent as typeof DeviceOrientationEvent&{requestPermission?:()=>Promise<string>};void D?.requestPermission?.().catch(()=>null)}
  const arrows=stops.length>1&&<div className="walk-preview-arrows"><button aria-label={local('Preview previous stop','Vista previa anterior','Prévia anterior')} disabled={(preview??stopIndex)<=0} onClick={()=>setPreview((preview??stopIndex)-1)}><TravelIcon name="left"/></button><button aria-label={local('Preview next stop','Vista previa siguiente','Prévia seguinte')} disabled={(preview??stopIndex)>=stops.length-1} onClick={()=>setPreview((preview??stopIndex)+1)}><TravelIcon name="right"/></button></div>;
  const previewPanel=preview!==null&&stops[preview]&&<div className="walk-preview-panel"><p>{local('Preview only · current walk continues','Vista previa · la caminata continúa','Prévia · a caminhada continua')}</p><h3>{stops[preview].place.name}</h3><div className="walk-window-actions"><button className="simple-secondary" onClick={()=>setPreview(null)}>{local('Cancel','Cancelar','Cancelar')}</button><button className="simple-primary" disabled={preview===stopIndex} onClick={()=>{const target=stops[preview];setPreview(null);audio.stop();onNext(target)}}>{local('Walk there','Caminar allí','Caminhar até lá')}</button></div></div>;
  const confirmation=confirmClose&&<div className="walk-confirm-overlay"><div className="walk-close-confirm" role="alertdialog" aria-label={local('End walking tour?','¿Terminar el recorrido?','Encerrar o passeio?')}><strong>{local('End this walking tour?','¿Terminar este recorrido?','Encerrar este passeio?')}</strong><p>{local('Completed stops will be saved.','Las paradas completadas se guardarán.','As paragens concluídas serão guardadas.')}</p><div className="walk-window-actions"><button className="simple-secondary" onClick={()=>setConfirmClose(false)}>{local('Keep walking','Seguir caminando','Continuar a caminhar')}</button><button className="simple-secondary" onClick={()=>{audio.stop();onEnd()}}>{local('End tour','Terminar tour','Encerrar passeio')}</button></div></div></div>;
  const retryAudio=()=>{unlockSound();if(audio.line)audio.repeat();else audio.announce(welcomeLine())};
  if(minimized)return <>{showMinimized&&<div className="walk-minimized-bar">{previewPanel}{arrows}<div className="walk-mini-pill"><button onClick={onExpand} aria-label={local('Expand walk','Ampliar ruta','Expandir caminhada')}><span><strong>{arrived?'✓ '+l.arrived:metrics}</strong> · {card.place.name}</span><span className="walk-up">⌃</span></button><button aria-label={local('Close','Cerrar','Fechar')} onClick={close}><TravelIcon name="close"/></button></div></div>}{confirmation}</>;
  return <section ref={sectionRef} className={"guided-walk simple-walk walk-v0240"+(kids?" kids-walk":"")} role="region" aria-label={local('Guided walk','Caminata guiada','Caminhada guiada')}>
    <Suspense fallback={<p role="status">{l.routing}</p>}><WalkMap position={position?fix(position):null} goal={goal} route={route} bearing={actualHeading} follow={follow} markerStyle={markerStyle} name={card.place.name} recenterKey={recenterKey}/></Suspense>
    <header className="walk-b-card"><div className="walk-b-top"><button className="round-map-control" aria-label={local('Minimize','Minimizar','Minimizar')} onClick={onMinimize}><TravelIcon name="left"/></button><strong>{arrived?'✓ '+l.arrived:metrics}</strong><button className="round-map-control" aria-label={local('Close','Cerrar','Fechar')} onClick={close}><TravelIcon name="close"/></button></div><h2>{card.place.name}</h2><p role="status">{direction}{!arrived&&actualHeading!==null&&distance!==null&&exact?' · '+formatDistance(distance,lang):''}</p></header>
    <div className="walk-stop-pill">{local('Stop','Parada','Paragem')} {stopIndex+1} {local('of','de','de')} {Math.max(1,stops.length)}</div>
    {kids&&<div className="walk-treasure-banner">★ {local('Kids Mode ON','Modo infantil','Modo infantil')} · {local('Treasure ahead!','¡Tesoro adelante!','Tesouro à frente!')}</div>}
    <div className="walk-map-controls"><SoundControl lang={lang} voice={audio} onEnable={retryAudio}/>{onToggleKids&&<button className="round-map-control" aria-pressed={kids} aria-label={local('Kids Mode','Modo infantil','Modo infantil')} onClick={onToggleKids}><span className="walk-kid-glyph" dangerouslySetInnerHTML={{__html:EXPLORER_GLYPH}}/></button>}<button className="round-map-control" aria-label={local('Recenter on me','Mi ubicación','A minha localização')} onClick={recenter}><TravelIcon name="locate"/></button></div>
    {previewPanel&&<div className="walk-float-preview">{previewPanel}</div>}
    <footer ref={footerRef} className={'walk-c-sheet'+(sheetOpen?' expanded':'')}>
      <button className="walk-sheet-handle" aria-label={sheetOpen?local('Collapse story','Reducir historia','Recolher história'):local('Expand story','Ampliar historia','Expandir história')} onPointerDown={e=>{dragY.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerUp={e=>{const dy=e.clientY-dragY.current;if(Math.abs(dy)>18)setSheetOpen(dy<0);else setSheetOpen(v=>!v)}}><span/></button>
      {arrows}
      <div className="walk-sheet-content">
      {arrived&&<div className="walk-arrival-story"><p role="status"><strong>✓ {l.arrived}</strong></p>{kids&&<><span className="treasure-confetti">★ ✦ ★ ✧ ★</span><p>{local('Stamp collected! Find a detail in the guide.','¡Sello conseguido! Busca un detalle.','Selo conquistado! Encontre um pormenor.')}</p><details><summary>{local('Treasure trivia','Pregunta del tesoro','Pergunta do tesouro')}</summary>{card.text.facts?.[0]??local('What did you notice?','¿Qué encontraste?','O que encontrou?')}</details></>}{sheetOpen&&<p>{audio.line?.kind==="arrival"?audio.line.text:card.text.arrivalStory||card.note||l.noStory}</p>}</div>}
      {audio.blocked&&<button className="sound-enable" role="status" onClick={retryAudio}>{local('Tap to enable sound','Toca para activar sonido','Toque para ativar som')}</button>}
      {sheetOpen&&<>{audio.line&&!arrived&&<p className="guide-transcript" aria-live="polite">{audio.line.text}</p>}{!!storySources?.length&&arrived&&<div className="poi-sources">{storySources.map(s=><a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.label} ↗</a>)}</div>}<details><summary>{local('Travel tools','Herramientas de viaje','Ferramentas de viagem')}</summary><GuideTools lang={lang} city={city} places={landmarks} route={route} along={along} accessibility={accessible} setAccessibility={v=>{setAccessible(v);localStorage.setItem("smarttravel-accessibility",v?"1":"0")}} onSpeak={(text,locale)=>audio.announce({kind:"journey",text,locale,slow:true})}/></details></>}
      </div><div className="walk-sheet-actions">
      {!arrived&&<button className="simple-primary" onClick={()=>{unlockSound();arrive()}}>{l.arrive}</button>}
      {arrived&&<button className="simple-primary" onClick={()=>{unlockSound();if(audio.playing&&!audio.paused)audio.toggle();else if(audio.line)audio.repeat();else audio.announce({kind:'arrival',text:card.text.arrivalStory||card.note,language:storyLanguage,file:card.text.audio?.arrival})}}>{audio.playing&&!audio.paused?l.pause:local('Start story','Iniciar historia','Iniciar história')}</button>}
      {arrived&&next&&<button className="simple-secondary" onClick={()=>{const i=stops.findIndex(s=>s.id===next.id);if(i>=0)setPreview(i);else{audio.stop();onNext(next)}}}>{l.next}</button>}
      {arrived&&!next&&onRecap&&<button className="simple-secondary" onClick={()=>{audio.stop();onRecap()}}>{local('Tour recap','Resumen del tour','Resumo do passeio')}</button>}
      {problem&&!arrived&&<button className="simple-secondary" onClick={()=>{started.current=false;setAttempt(v=>v+1)}}>{l.retry}</button>}
      <div className="walk-window-actions"><button className="simple-secondary" onClick={onMinimize}>{local('Minimize','Minimizar','Minimizar')}</button><button className="simple-secondary" onClick={close}>{local('Close','Cerrar','Fechar')}</button></div>
      </div>
    </footer>{confirmation}
  </section>;
}
