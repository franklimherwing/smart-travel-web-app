import { useEffect, useRef, useState } from 'react';
import { readLocal, restoreValue, saveValue } from '../utils/tripStorage';
import { OfflineStatus } from './OfflineStatus';
import { Itinerary as GuideItinerary } from './Itinerary';
import { defaultDay, distanceMeters, icsForStop, localDay, maps, nextStop, parseTrip, type Stop } from '../utils/privateTrip';
import type { UserPosition } from '../hooks/useGeolocation';
const STORAGE='smarttravel-private-trip-v1';
const DONE='smarttravel-private-arrivals-v1';
const ACTIVE='smarttravel-private-active-arrival-v1';
const put=(key:string,value:string|null)=>{ void saveValue(key,value); };
type Check={at:number;mode:'gps'|'manual'};
function readDone(raw=readLocal(DONE)):Record<string,Check>{try{const v=JSON.parse(raw||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}}
const readTrip=()=>{try{const val=readLocal(STORAGE);return val?parseTrip(val):null}catch{return null}};
export function PrivateItinerary({onClose,position,language}:{onClose:()=>void;position:UserPosition|null;language:string}){
  const [trip,setTrip]=useState(readTrip);
  const [done,setDone]=useState(()=>readDone());
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [chosen,setChosen]=useState<string|null>(null);
  const [now,setNow]=useState(Date.now);
  const [notice,setNotice]=useState('');
  const [legacy,setLegacy]=useState(false);
  const [armed,setArmed]=useState<string|null>(()=>readLocal(ACTIVE)||null);
  const [lead,setLead]=useState(40);
  const [visible,setVisible]=useState(()=>!document.hidden);
  const nearby=useRef<{since:number;latest:number;key:string}|null>(null);
  const day=trip?(trip.days.find(d=>d.date===chosen)??defaultDay(trip.days,now)):null;
  const id=(s:Stop)=>`${trip?.tripId??''}|${s.id}`;
  const dayDone=Object.fromEntries((day?.schedule??[]).filter(s=>done[id(s)]||(s.statusLabel==='Arrival target'&&day?.schedule.some(p=>p.place.name===s.place.name&&p.place.address===s.place.address&&done[id(p)]))).map(s=>[s.id,true]));
  const today=!!day&&day.date===localDay(now,day.timeZone);
  const next=day?(today?nextStop(day,now,dayDone):day.schedule.find(s=>!dayDone[s.id])??null):null;
  const bookedCounterpart=(s:Stop)=>{
    if(!/arrival target/i.test(s.statusLabel)||!s.time.localDateTime)return null;
    const from=Date.parse(s.time.localDateTime);
    return day?.schedule.find(p=>{
      if(!/ticket/i.test(p.statusLabel)||p.suggestedCheckInMode!=='proximity-or-manual'||p.place.address!==s.place.address||p.place.name!==s.place.name)return false;
      const gap=Date.parse(p.time.localDateTime??'')-from;
      return gap>=0&&gap<=45*60_000;
    })??null;
  };
  const ticket=next?bookedCounterpart(next):null;
  const checkStop=ticket??next;
  const target=trip?.days.flatMap(d=>d.schedule).find(s=>id(s)===armed&&!done[id(s)])??null;
  const targetId=target?id(target):null;
  useEffect(()=>{
    let active=true;
    void Promise.all([restoreValue(STORAGE,parseTrip),restoreValue(DONE,JSON.parse),restoreValue(ACTIVE)]).then(([raw,checks,checkTarget])=>{
      if(!active)return;
      setTrip(raw?parseTrip(raw):null);setDone(readDone(checks));setArmed(checkTarget);setLoading(false);
    });
    return()=>{active=false};
  },[]);
  useEffect(()=>{
    const refresh=()=>{setNow(Date.now());setVisible(!document.hidden);if(document.hidden)nearby.current=null};
    const t=window.setInterval(refresh,10_000);
    document.addEventListener('visibilitychange',refresh);
    return()=>{clearInterval(t);document.removeEventListener('visibilitychange',refresh)};
  },[]);
  useEffect(()=>{
    if(!target||!targetId||!position||!visible||target.suggestedCheckInMode!=='proximity-or-manual'||!target.place.coordinates){nearby.current=null;return}
    const stamp=position.timestamp;
    const distance=distanceMeters(position,target.place.coordinates);
    if(Math.abs(Date.now()-stamp)>15_000||position.accuracy>45||distance+position.accuracy>100){nearby.current=null;return}
    const last=nearby.current;
    if(last?.key===targetId&&stamp<=last.latest)return;
    const sample=last?.key===targetId&&stamp-last.latest<=25_000?{...last,latest:stamp}:{key:targetId,since:stamp,latest:stamp};
    nearby.current=sample;
    if(sample.latest-sample.since>=30_000){
      setDone(previous=>{if(previous[targetId])return previous;const updated={...previous,[targetId]:{at:stamp,mode:'gps' as const}};put(DONE,JSON.stringify(updated));return updated});
      setArmed(null);put(ACTIVE,null);nearby.current=null;setNotice(`➜ Arrived near ${target.place.name}.`);
    }
  },[position,visible,targetId]);
  async function importFile(file?:File){
    if(!file||saving)return;
    setSaving(true);
    try{
      if(file.size>1_000_000)throw Error('Choose a Smart Travel JSON file smaller than 1 MB.');
      void navigator.storage?.persist?.().catch(()=>false);
      const raw=await file.text();const result=parseTrip(raw);
      const saved=await saveValue(STORAGE,raw);setTrip(result);setChosen(null);setArmed(null);put(ACTIVE,null);
      setNotice(saved?`Saved ${result.days.length} days on this app. No need to import again here.`:'Imported for this session. This browser blocked device storage.');
    }catch(error){setNotice(error instanceof Error&&!(error instanceof SyntaxError)?error.message:'Could not read the file. Choose the Smart Travel itinerary JSON.')}
    finally{setSaving(false)}
  }
  async function removeTrip(){
    if(saving)return;
    setSaving(true);
    const results=await Promise.all([saveValue(STORAGE,null),saveValue(DONE,null),saveValue(ACTIVE,null)]);
    setTrip(null);setDone({});setArmed(null);setSaving(false);
    setNotice(results.every(Boolean)?'Removed the private itinerary and checkmarks from this app.':'Removed from this view, but some browser storage could not be cleared.');
  }
  function arm(s:Stop){
    if(!done[id(s)]&&s.suggestedCheckInMode==='proximity-or-manual'&&s.place.coordinates){setArmed(id(s));put(ACTIVE,id(s));nearby.current=null}
  }
  function toggle(s:Stop){
    const key=id(s),updated={...done};
    if(updated[key])delete updated[key];else updated[key]={at:Date.now(),mode:'manual'};
    setDone(updated);put(DONE,JSON.stringify(updated));
    if(armed===key){setArmed(null);put(ACTIVE,null);nearby.current=null}
  }
  function calendar(s:Stop){
    if(!trip)return;
    const blob=new Blob([icsForStop(trip.tripId,s,lead)],{type:'text/calendar;charset=utf-8'});
    const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='SmartTravel-reminder.ics';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),30_000);
    setNotice('Open the .ics file in Calendar and save it to activate the alert.');
  }
  if(legacy)return <GuideItinerary onClose={()=>setLegacy(false)}/>;
  return <section className="practical-panel itinerary-panel private-trip" role="dialog" aria-modal="true" aria-labelledby="private-trip-title">
    <header><div><small>{trip?.title??'Smart AI Travel'}</small><h2 id="private-trip-title">{language==='es'?'Mi itinerario':'My Itinerary'}</h2></div><button onClick={onClose} aria-label="Close itinerary">×</button></header>
    <div className="practical-body">
      {loading&&<p role="status">Loading your saved itinerary…</p>}
      {!loading&&!trip&&<p>No itinerary is saved in this copy of the app. Add it once from Files. It stays private on this device.</p>}
      {!loading&&!trip&&<label className="trip-import">Import itinerary (.json)<input type="file" disabled={saving} accept=".json,application/json" onChange={e=>{void importFile(e.currentTarget.files?.[0]);e.currentTarget.value=''}}/></label>}
      {notice&&<p role="status" className={notice.startsWith("➜")?"trip-arrived":undefined}>{notice}</p>}
      {!loading&&!trip&&<><button className="trip-secondary" onClick={()=>setLegacy(true)}>Open the original Europe guide</button><OfflineStatus/></>}
      {!loading&&trip&&day&&<>
      <div className="trip-today-heading"><strong>{new Intl.DateTimeFormat('en',{weekday:'long',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(day.date+'T12:00Z'))} · {day.title}</strong></div>
      {next&&checkStop&&<aside className="trip-next trip-next-simple">
        <div><small>{today?'CURRENT OR NEXT STOP':'FIRST UNFINISHED STOP'}</small><strong>{next.place.name}</strong>
        <span>{ticket?`Arrive by ${next.time.display} · Booked ticket ${ticket.time.display}` : next.time.display}</span></div>
        <a className="trip-go" href={maps(next.place,true)} target="_blank" rel="noopener noreferrer" onClick={()=>arm(checkStop)}>GO NOW</a>
        <div className="trip-top-controls">
          {checkStop.suggestedCheckInMode==='proximity-or-manual'&&checkStop.place.coordinates&&!done[id(checkStop)]&&armed!==id(checkStop)&&<button className="trip-secondary" onClick={()=>arm(checkStop)}>Check GPS</button>}
          <button className="trip-secondary" onClick={()=>toggle(checkStop)}>{done[id(checkStop)]?'Undo':'Mark arrived'}</button>
          {checkStop.time.localDateTime&&Date.parse(checkStop.time.localDateTime)>now&&<button className="trip-secondary" onClick={()=>calendar(checkStop)}>Calendar reminder</button>}
        </div>
      </aside>}
      {target&&<p className="trip-gps" role="status">Arrival check on for {target.place.name}. Return here after walking. <button className="trip-secondary" onClick={()=>{setArmed(null);put(ACTIVE,null);nearby.current=null}}>Stop</button></p>}
      <details className="trip-tools"><summary>Change day or reminder time</summary>
        <div className="trip-date-row"><label>Travel day<select value={day.date} onChange={e=>setChosen(e.target.value)}>{trip.days.map(d=><option key={d.date} value={d.date}>{d.date} · {d.title}</option>)}</select></label><button className="trip-secondary" onClick={()=>{setChosen(null);setNow(Date.now())}}>Today</button></div>
        <label className="trip-lead">Calendar alert before a timed stop <select value={lead} onChange={e=>setLead(Number(e.target.value))}>{[15,30,40,60,90,120,180].map(n=><option value={n} key={n}>{n} minutes</option>)}</select></label>
      </details>
      <details className="trip-tools"><summary>Day notes</summary><p>{day.note}</p></details>
      <h3 className="trip-day-heading">Full day schedule</h3>
      <div className="trip-timeline">{day.schedule.map(s=>{
        const complete=done[id(s)];
        const canWatch=s.suggestedCheckInMode==='proximity-or-manual'&&s.place.coordinates;
        return <article className={'trip-stop'+(s.id===next?.id?' trip-highlight':'')} key={s.id}>
          <div className="trip-stop-meta"><b>{s.time.display}</b><small>{s.statusLabel}</small>{complete&&<strong className="trip-arrived">➜ Arrived</strong>}</div>
          <h3>{s.place.name}</h3><span>{s.place.address}</span><p>{s.details}</p>
          <div className="trip-actions"><a className="trip-go" href={maps(s.place,true)} target="_blank" rel="noopener noreferrer" onClick={()=>arm(bookedCounterpart(s)??s)}>GO NOW ↗</a><a href={maps(s.place)} target="_blank" rel="noopener noreferrer">Map pin ↗</a>
          <button className="trip-secondary" onClick={()=>toggle(s)}>{complete?'Undo':'Mark arrived'}</button>
          {canWatch&&!complete&&armed!==id(s)&&<button className="trip-secondary" onClick={()=>arm(s)}>Check GPS</button>}
          {s.time.localDateTime&&Date.parse(s.time.localDateTime)>now&&<button className="trip-secondary" onClick={()=>calendar(s)}>Calendar reminder</button>}</div>
        </article>;
      })}</div>
      {day.food.length>0&&<div className="trip-timeline"><h3>Food &amp; what to order</h3>{day.food.map(f=><article className="trip-stop" key={f.id}><small>{f.mealLabel}</small><h3>{f.place.name}</h3><span>{f.place.address}</span><p>{f.orderSuggestion}</p><div className="trip-actions"><a className="trip-go" href={maps(f.place,true)} target="_blank" rel="noopener noreferrer">GO NOW ↗</a><a href={f.menuUrl} target="_blank" rel="noopener noreferrer">Menu ↗</a></div></article>)}</div>}
      <details className="trip-tools"><summary>Trip file, privacy and offline use</summary><label className="trip-import">Import an updated itinerary<input type="file" disabled={saving} accept=".json,application/json" onChange={e=>{void importFile(e.currentTarget.files?.[0]);e.currentTarget.value=''}}/></label><p>GPS arrival checks run only while this panel is open and visible. Apple Maps receives your destination when you open directions. Calendar reminders require importing the file. The app does not send this itinerary or arrival history to its server.</p><OfflineStatus/><button className="trip-secondary" disabled={saving} onClick={()=>{void removeTrip()}}>Remove local trip and checkmarks</button></details>
      </>}
    </div>
  </section>;
}
