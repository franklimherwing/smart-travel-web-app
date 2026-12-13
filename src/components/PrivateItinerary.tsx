import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { TravelIcon } from './TravelIcon';
import { readLocal, restoreValue, saveValue } from '../utils/tripStorage';
import { OfflineStatus } from './OfflineStatus';
import { Itinerary as GuideItinerary } from './Itinerary';
import { defaultDay, distanceMeters, icsForStop, localDay, maps, parseTrip } from '../utils/privateTrip';
import { displayPrice, makeCards, priceTotals, walkMetrics, type DayCard, type Lang } from '../utils/dayCards';
import { primeWalkAudio } from './walk/useWalkAudio';
import { fetchWalk } from '../utils/walkingRoute';
import type { UserPosition } from '../hooks/useGeolocation';
import type { POI } from '../types/poi';
import type { MarkerStyle } from './map/LocationMarker';
const GuidedWalk=lazy(()=>import('./walk/GuidedWalk').then(m=>({default:m.GuidedWalk})));
const STORAGE='smarttravel-private-trip-v1', OLD='smarttravel-private-arrivals-v1';
type Checks=Record<string,boolean>;
const json=(raw:string|null)=>{try{return JSON.parse(raw||'{}')}catch{return {}}};
const checkKey=(id:string)=>'visited:'+id;
function checksFrom(raw:string|null):Checks{
  const x=json(raw);if(!x||typeof x!=='object'||Array.isArray(x))return {};
  return Object.fromEntries(Object.entries(x).filter((entry):entry is [string,boolean]=>typeof entry[1]==='boolean'));
}
const words={
 en:{title:'My Itinerary',close:'Close itinerary',loading:'Loading your saved itinerary…',empty:'No itinerary is saved in this copy of the app. Add it once from Files.',file:'Import itinerary (.json)',guide:'Open the original Europe guide',today:'Today',day:'Travel day',lang:'Itinerary language',see:'YOU WILL SEE',eat:'YOU WILL EAT',drink:'YOU WILL DRINK',free:'FREE',missing:'Price not set',total:'Day total',estimate:'Known costs only',stops:'stops',of:'of',story:'Story',facts:'Quick facts',tip:'Don’t miss',go:'GO',visited:'Uncheck',unvisited:'Check in',arrival:'Checked in',manual:'Location unavailable. Check in by hand or allow location in your browser settings.',ticket:'Ticket booked',options:'Day and file options',remind:'Calendar reminder',save:'Save known routes for offline use',saving:'Saving route…',saved:'Saved walking routes',cant:'No additional walking routes were saved.',notice:'GO calculates a pedestrian route inside Smart Travel. The routing service receives your start and destination.',imported:'Itinerary loaded.',error:'Could not read the itinerary. Choose a valid Smart Travel JSON under 1 MB.',remove:'Remove local itinerary',removed:'The itinerary was removed from this app.',notes:'Day notes',cal:'Save the downloaded file in Calendar.',unavailable:'Exact coordinates missing',goTo:'Guide me to',meals:{breakfast:'BREAKFAST',lunch:'LUNCH',dinner:'DINNER',snack:'SNACK'}},
 es:{title:'Mi itinerario',close:'Cerrar itinerario',loading:'Cargando tu itinerario…',empty:'No hay un itinerario guardado en esta copia. Agrégalo una vez desde Archivos.',file:'Importar itinerario (.json)',guide:'Abrir la guía original de Europa',today:'Hoy',day:'Día de viaje',lang:'Idioma del itinerario',see:'VERÁS',eat:'COMERÁS',drink:'BEBERÁS',free:'GRATIS',missing:'Sin precio',total:'Total del día',estimate:'Solo costos conocidos',stops:'paradas',of:'de',story:'Historia',facts:'Datos rápidos',tip:'No te pierdas',go:'IR',visited:'Desmarcar',unvisited:'Marcar llegada',arrival:'Llegaste a',manual:'Ubicación no disponible. Marca la llegada a mano o permite la ubicación en tu navegador.',ticket:'Entrada reservada',options:'Opciones del día y archivo',remind:'Recordatorio de calendario',save:'Guardar rutas conocidas sin conexión',saving:'Guardando ruta…',saved:'Rutas a pie guardadas',cant:'No se guardaron más rutas a pie.',notice:'IR calcula la ruta a pie dentro de Smart Travel. El servicio recibe el origen y el destino.',imported:'Itinerario cargado.',error:'No se pudo leer el itinerario. Elige un JSON válido de Smart Travel de menos de 1 MB.',remove:'Quitar itinerario local',removed:'Se quitó el itinerario de esta copia.',notes:'Notas del día',cal:'Guarda el archivo descargado en el calendario.',unavailable:'Faltan coordenadas exactas',goTo:'Guiarme a',meals:{breakfast:'DESAYUNO',lunch:'ALMUERZO',dinner:'CENA',snack:'MERIENDA'}},
 pt:{title:'Meu itinerário',close:'Fechar itinerário',loading:'Carregando o itinerário…',empty:'Nenhum itinerário está salvo nesta cópia. Adicione uma vez pelo aplicativo Arquivos.',file:'Importar itinerário (.json)',guide:'Abrir o guia original da Europa',today:'Hoje',day:'Dia de viagem',lang:'Idioma do itinerário',see:'VOCÊ VAI VER',eat:'VOCÊ VAI COMER',drink:'VOCÊ VAI BEBER',free:'GRÁTIS',missing:'Sem preço',total:'Total do dia',estimate:'Somente custos conhecidos',stops:'paradas',of:'de',story:'História',facts:'Curiosidades',tip:'Não perca',go:'IR',visited:'Desmarcar',unvisited:'Marcar chegada',arrival:'Você chegou a',manual:'Localização indisponível. Marque a chegada manualmente ou permita a localização no navegador.',ticket:'Ingresso reservado',options:'Opções do dia e arquivo',remind:'Lembrete no calendário',save:'Salvar rotas conhecidas para uso offline',saving:'Salvando rota…',saved:'Rotas a pé salvas',cant:'Nenhuma rota adicional foi salva.',notice:'IR calcula uma rota a pé no Smart Travel. O serviço recebe a origem e o destino.',imported:'Itinerário carregado.',error:'Não foi possível ler o itinerário. Selecione um JSON válido do Smart Travel com menos de 1 MB.',remove:'Remover itinerário local',removed:'O itinerário foi removido deste aplicativo.',notes:'Notas do dia',cal:'Salve o arquivo baixado no calendário.',unavailable:'Sem coordenadas exatas',goTo:'Leve-me a',meals:{breakfast:'CAFÉ DA MANHÃ',lunch:'ALMOÇO',dinner:'JANTAR',snack:'LANCHE'}},
} as const;

export function PrivateItinerary({onClose,position,locationError,language,narrationPlaces,markerStyle}:{onClose:()=>void;position:UserPosition|null;locationError:string|null;language:string;narrationPlaces:POI[];markerStyle:MarkerStyle}){
 const initial=language==='es'?'es':'en';
 const [lang,setLang]=useState<Lang>(()=>{const v=readLocal('smarttravel-day-lang');return v==='es'||v==='pt'||v==='en'?v:initial});
 const l=words[lang];
 const [trip,setTrip]=useState<ReturnType<typeof parseTrip>|null>(null),[old,setOld]=useState<Record<string,unknown>>({});
 const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[savingRoutes,setSavingRoutes]=useState(false);
 const [chosen,setChosen]=useState<string|null>(null),[now,setNow]=useState(Date.now),[notice,setNotice]=useState(''),[legacy,setLegacy]=useState(false);
 const [choice,setChoice]=useState<DayCard|null>(null);
 const chooser=useRef<HTMLDialogElement>(null);
 const [open,setOpen]=useState<string|null>(null),[guided,setGuided]=useState<string|null>(null),[launch,setLaunch]=useState(0);
 const [visited,setVisited]=useState<Checks>({}),[visitTrip,setVisitTrip]=useState('');
 const visits=useRef<Checks>({}),routeAbort=useRef<AbortController|null>(null);
 const day=trip?(trip.days.find(d=>d.date===chosen)??defaultDay(trip.days,now)):null;
 const cards=useMemo(()=>day?makeCards(day,lang):[],[day,lang]);
 const mapLabels={en:['Walking directions','Walk in Smart Travel','Open Apple Maps'],es:['Indicaciones a pie','Caminar en Smart Travel','Abrir Mapas de Apple'],pt:['Direções a pé','Caminhar no Smart Travel','Abrir Mapas da Apple']}[lang];
 useEffect(()=>{
   if(choice&&!chooser.current?.open)chooser.current?.showModal();
   if(!choice&&chooser.current?.open)chooser.current.close();
 },[choice]);
 const selected=cards.find(c=>c.id===guided);
 const next=selected?cards.slice(cards.indexOf(selected)+1).find(c=>c.place.coordinates)??null:null;
 const present=position&&!locationError&&position.accuracy<=120?position:null;
 useEffect(()=>{
   // Load code, not routes or public map tiles, before GO.
   void Promise.allSettled([import('./walk/GuidedWalk'),import('./walk/WalkMap')]);
 },[]);
 const checksReady=!!trip&&visitTrip===trip.tripId&&!loading;
 const completed=cards.filter(c=>visited[c.id]).length,totals=priceTotals(cards,lang);

 useEffect(()=>{
   let active=true;
   void Promise.all([restoreValue(STORAGE,parseTrip),restoreValue(OLD,JSON.parse)]).then(([raw,checks])=>{
     if(!active)return;
     setTrip(raw?parseTrip(raw):null);setOld(json(checks)??{});setLoading(false);
   });return()=>{active=false;routeAbort.current?.abort()};
 },[]);
 useEffect(()=>{
   if(!trip)return;let active=true;
   void restoreValue(checkKey(trip.tripId),JSON.parse).then(raw=>{
     if(!active)return;const migrated:Checks={};
     for(const d of trip.days)for(const card of makeCards(d,'en')){
       if([card.id,...card.oldIds].some(id=>old[`${trip.tripId}|${id}`]))migrated[card.id]=true;
     }
     visits.current={...migrated,...checksFrom(raw)};
     setVisited(visits.current);setVisitTrip(trip.tripId);
     if(raw===null&&Object.keys(migrated).length)void saveValue(checkKey(trip.tripId),JSON.stringify(migrated));
   });return()=>{active=false};
 },[trip,old]);
 useEffect(()=>{
   const timer=setInterval(()=>setNow(Date.now()),10_000);
   return()=>clearInterval(timer);
 },[]);
 function update(entries:Checks){
   if(!trip)return;
   visits.current={...visits.current,...entries};setVisited(visits.current);
   void saveValue(checkKey(trip.tripId),JSON.stringify(visits.current));
 }
 function arrived(id:string){
   if(visits.current[id]===true)return;
   update({[id]:true});navigator.vibrate?.(200);
   const name=cards.find(c=>c.id===id)?.place.name;
   if(name)setNotice(`${l.arrival}: ${name}`);
 }
 useEffect(()=>{
   if(!checksReady||!day||!present||selected||document.hidden||present.accuracy>35||Math.abs(Date.now()-present.timestamp)>30_000||day.date!==localDay(Date.now(),day.timeZone))return;
   const near=cards.filter(c=>visits.current[c.id]===undefined&&c.place.coordinates&&distanceMeters(present,c.place.coordinates)<=60);
   if(near.length){update(Object.fromEntries(near.map(c=>[c.id,true])));setNotice(`${l.arrival}: ${near.map(c=>c.place.name).join(', ')}`);navigator.vibrate?.(200)}
 },[checksReady,day,present,selected,cards,lang]);
 async function importFile(file?:File){
   if(!file||saving)return;setSaving(true);
   try{
     if(file.size>1_000_000)throw Error();
     void navigator.storage?.persist?.().catch(()=>false);
     const raw=await file.text(),data=parseTrip(raw);
     setVisitTrip('');await saveValue(STORAGE,raw);setTrip(data);setChosen(null);setOpen(null);setGuided(null);setNotice(l.imported);
   }catch{setNotice(l.error)}finally{setSaving(false)}
 }
 async function removeTrip(){
   if(!trip||saving)return;setSaving(true);
   await Promise.all([saveValue(STORAGE,null),saveValue(checkKey(trip.tripId),null),saveValue(OLD,null)]);
   setTrip(null);setOld({});setVisited({});setVisitTrip('');setGuided(null);setSaving(false);setNotice(l.removed);
 }
 function showWalk(c:DayCard){primeWalkAudio();setLaunch(v=>v+1);setGuided(c.id)}
 function reminder(c:DayCard){
   if(!trip||!c.scheduled?.time.localDateTime)return;
   const blob=new Blob([icsForStop(trip.tripId,c.scheduled,40)],{type:'text/calendar;charset=utf-8'});
   const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='SmartTravel-reminder.ics';a.click();
   setTimeout(()=>URL.revokeObjectURL(u),30_000);setNotice(l.cal);
 }
 async function saveRoutes(){
   if(savingRoutes||!trip)return;
   const stops=cards.filter(c=>c.place.coordinates).slice(0,20);
   let count=0,start=present?{latitude:present.lat,longitude:present.lng}:null;
   const ctrl=new AbortController();routeAbort.current=ctrl;setSavingRoutes(true);setNotice(l.saving);
   try{
     await Promise.all([import('./walk/GuidedWalk'),import('./walk/WalkMap')]);
     const audioPaths=[...new Set((['en','es','pt'] as const).flatMap(locale=>day?makeCards(day,locale).flatMap(c=>[c.text.audio?.arrival,...(c.text.audio?.journey??[])]):[]).filter((path):path is string=>!!path))];
     if(audioPaths.length&&'caches' in window){
       const cache=await caches.open('smartwalk-citypack-v1');
       await Promise.allSettled(['/city-packs/prime.mp3',...audioPaths].map(path=>cache.add(path)));
     }
     for(const stop of stops){
       const end=stop.place.coordinates!;
       if(ctrl.signal.aborted)break;
       if(start&&distanceMeters({lat:start.latitude,lng:start.longitude},end)<15_000){
         const timeout=setTimeout(()=>ctrl.abort(),12_000);
         try{await fetchWalk(`${trip.tripId}:${stop.id}`,start,end,ctrl.signal);count++}catch{/* Unavailable leg; continue without inventing directions. */}finally{clearTimeout(timeout)}
       }
       start=end;
     }
   }catch{/* Offline route support could not load. */}finally{setSavingRoutes(false);setNotice(count?`${l.saved}: ${count}`:l.cant);routeAbort.current=null}
 }
 if(legacy)return <GuideItinerary onClose={()=>setLegacy(false)}/>;
 return <section className="practical-panel itinerary-panel private-trip card-itinerary" role="dialog" aria-modal="true" aria-labelledby="private-trip-title" lang={lang}>
   <header><div><small>{trip?.title??'Smart Travel AI'}</small><h2 id="private-trip-title">{l.title}</h2></div><button onClick={onClose} aria-label={l.close}><TravelIcon name="close"/></button></header>
   <div className="practical-body">
     {(loading||trip&&!checksReady)&&<p role="status">{l.loading}</p>}
     {!loading&&!trip&&<><p>{l.empty}</p><label className="trip-import">{l.file}<input type="file" disabled={saving} accept=".json,application/json" onChange={e=>{void importFile(e.currentTarget.files?.[0]);e.currentTarget.value=''}}/></label><button className="trip-secondary" onClick={()=>setLegacy(true)}>{l.guide}</button><OfflineStatus/></>}
     {notice&&<p role="status" className={notice.startsWith(l.arrival)?'trip-arrived':undefined}>{notice}</p>}
     {checksReady&&trip&&day&&<>
       <div className="day-progress">
         <strong>{new Intl.DateTimeFormat(lang,{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(day.date+'T12:00Z'))} · {day.title}</strong>
         <div><span>{completed} {l.of} {cards.length} {l.stops}</span><b>{l.total} {totals.value&&!(totals.missing>0&&!cards.some(c=>c.price&&c.price.amount>0))?'≈ '+totals.value:'—'}</b></div>
         <progress aria-label={`${completed} ${l.of} ${cards.length} ${l.stops}`} value={completed} max={Math.max(1,cards.length)}/>
       </div>
       {locationError&&<p>{l.manual}</p>}
       <div className="day-card-list">{cards.map((c,index)=>{
         const isOpen=open===c.id,previous=cards[index-1]?.place.coordinates;
         const start=present??(previous?{lat:previous.latitude,lng:previous.longitude}:null);
         const metric=walkMetrics(start,c.place,lang),checked=visited[c.id]===true,meal=l.meals[c.meal as keyof typeof l.meals];
         return <article className="day-card" key={c.id}>
           <div className="day-card-top"><button className="day-card-check" aria-pressed={checked} aria-label={`${checked?l.visited:l.unvisited}: ${c.place.name}`} onClick={()=>update({[c.id]:!checked})}><span aria-hidden="true">{checked?'✓':''}</span></button>
             <span className="day-card-time">{[c.time,meal].filter(Boolean).join(' · ')} {c.booked&&<span role="img" aria-label={l.ticket}>🎟</span>}</span>
             <span className={'day-card-price'+(c.price?.isFree?' free':'')} aria-label={!c.price?l.missing:undefined}>{c.price?(c.price.isFree?l.free:displayPrice(c.price,lang)):'—'}</span>
           </div>
           <div className="day-card-content">
             <button className="day-card-toggle" aria-expanded={isOpen} onClick={()=>setOpen(isOpen?null:c.id)}>
               <strong>{c.place.name}</strong>
               <span className="day-card-rule"><b>{c.kind==='coffee'?l.drink:c.kind==='sight'?l.see:l.eat}</b>{c.text.seeItems?.map((t,i)=><span className="day-card-bullet" key={i}>• {t}</span>)}</span>
               <span className="day-card-rule day-card-address">📍 {c.place.address}{metric?' · '+metric:''}</span>
             </button>
             <button className="day-card-go" disabled={!c.place.coordinates} title={!c.place.coordinates?l.unavailable:undefined} aria-label={`${l.goTo} ${c.place.name}`} aria-haspopup="dialog" onClick={()=>setChoice(c)}>{l.go} →</button>
           </div>
           {isOpen&&<div className="day-card-expanded">
             {c.photo&&<img src={c.photo} alt={c.place.name} loading="lazy" referrerPolicy="no-referrer"/>}
             {(c.text.arrivalStory||c.note)&&<><h4>{l.story}</h4><p>{c.text.arrivalStory||c.note}</p></>}
             {c.text.arrivalStory&&c.note&&<><h4>{l.notes}</h4><p>{c.note}</p></>}
             {!!c.text.facts?.length&&<><h4>{l.facts}</h4><ul>{c.text.facts.map((t,i)=><li key={i}>{t}</li>)}</ul></>}
             {c.text.dontMiss&&<><h4>{l.tip}</h4><p>{c.text.dontMiss}</p></>}
             {c.scheduled?.time.localDateTime&&<button className="trip-secondary" onClick={()=>reminder(c)}>{l.remind}</button>}
           </div>}
         </article>
       })}</div>
       <details className="trip-tools"><summary>{l.options}</summary>
         <div className="trip-date-row"><label>{l.day}<select value={day.date} onChange={e=>{setChosen(e.target.value);setOpen(null);setGuided(null)}}>{trip.days.map(d=><option key={d.date} value={d.date}>{d.date} · {d.title}</option>)}</select></label><button className="trip-secondary" onClick={()=>{setChosen(null);setNow(Date.now());setOpen(null);setGuided(null)}}>{l.today}</button></div>
         <label>{l.lang}<select value={lang} onChange={e=>{const v=e.target.value as Lang;setLang(v);void saveValue('smarttravel-day-lang',v)}}><option value="en">English</option><option value="es">Español</option><option value="pt">Português</option></select></label>
         <label className="trip-import">{l.file}<input type="file" disabled={saving} accept=".json,application/json" onChange={e=>{void importFile(e.currentTarget.files?.[0]);e.currentTarget.value=''}}/></label>
         {totals.missing>0&&<p>{l.estimate}</p>}<p>{l.notice} <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noreferrer">FOSSGIS · OSRM</a></p><button className="trip-secondary" disabled={savingRoutes||!navigator.onLine} onClick={()=>{void saveRoutes()}}>{savingRoutes?l.saving:l.save}</button>
         <OfflineStatus/><button className="trip-secondary" disabled={saving} onClick={()=>{void removeTrip()}}>{l.remove}</button>
       </details>
       {day.note&&<details className="trip-tools"><summary>{l.notes}</summary><p>{day.note}</p></details>}
       <dialog className="walk-chooser" ref={chooser} onClose={()=>setChoice(null)} aria-labelledby="walk-chooser-title">
         <header><div><h2 id="walk-chooser-title">{mapLabels[0]}</h2><p>{choice?.place.name}</p></div><button className="app-close" aria-label={l.close} onClick={()=>setChoice(null)}><TravelIcon name="close"/></button></header>
         {choice&&<div className="walk-chooser-options">
           <button onClick={()=>{setChoice(null);showWalk(choice)}}><TravelIcon name="pin"/>{mapLabels[1]}</button>
           <a href={maps(choice.place,true)} target="_blank" rel="noopener noreferrer" onClick={()=>setChoice(null)}><TravelIcon name="external"/>{mapLabels[2]}</a>
           <small className="walk-route-disclosure">{l.notice}</small>
         </div>}
       </dialog>
       {selected&&createPortal(<Suspense fallback={<div className="walk-loading" role="status">{l.loading}</div>}><GuidedWalk key={launch} card={selected} next={next} position={present} denied={!!locationError} lang={lang} tripId={trip.tripId} landmarks={narrationPlaces} markerStyle={markerStyle} onEnd={()=>setGuided(null)} onNext={showWalk} onArrive={arrived}/></Suspense>,document.body)}

     </>}
   </div>
 </section>;
}
