import { useEffect, useRef, useState, type FormEvent } from 'react';
import { destinations, type Destination } from '../data/destinations';
import type { POI } from '../types/poi';
import { asSavedPlace, searchPlaces, type SavedPlace } from '../utils/placeDiscovery';
import { TravelIcon } from './TravelIcon';

const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
export function DestinationPicker({open,onClose,language,current,preferred,saved,guidePlaces,onChoose,onAdd}:{
  open:boolean; onClose:()=>void; language:string;current:Destination|null;preferred:string;saved:SavedPlace[];guidePlaces:POI[];
  onChoose:(id:string)=>void;onAdd:(place:SavedPlace)=>boolean;
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const request=useRef<AbortController|null>(null);
  const [query,setQuery]=useState('');
  const [results,setResults]=useState<SavedPlace[]>([]);
  const [status,setStatus]=useState<'ready'|'loading'|'done'|'error'>('ready');
  const [saveError,setSaveError]=useState(false);
  const es=language==='es';
  useEffect(()=>{
    if(open && !dialog.current?.open)dialog.current?.showModal();
    if(!open && dialog.current?.open)dialog.current.close();
    if(!open){request.current?.abort();setQuery('');setResults([]);setStatus('ready');setSaveError(false);}
    return()=>request.current?.abort();
  },[open]);
  function update(value:string){
    request.current?.abort();setQuery(value);setResults([]);setStatus('ready');setSaveError(false);
  }
  async function submit(e:FormEvent){
    e.preventDefault();
    if(query.trim().length<2||status==='loading')return;
    request.current?.abort();
    const ctrl=new AbortController();request.current=ctrl;
    let timedOut=false;
    const timeout=setTimeout(()=>{timedOut=true;ctrl.abort()},8500);
    setStatus('loading');setResults([]);
    try {const found=await searchPlaces(query.trim(),language,ctrl.signal);if(!ctrl.signal.aborted){setResults(found);setStatus('done')}}
    catch{if(!ctrl.signal.aborted||timedOut)setStatus('error')}
    finally{clearTimeout(timeout)}
  }
  const q=normalize(query);
  const builtIn=destinations.filter(p=>p.id!==current && (!q||normalize(p.en+' '+p.es).includes(q)));
  const matchingSaved=saved.filter(p=>!q||normalize(p.name).includes(q));
  const local=q.length>=2?guidePlaces.filter(p=>normalize(p.name+' '+(p.nameEs??'')).includes(q)).slice(0,8).map(p=>asSavedPlace(p,es)):[];
  const choices=[...local,...results].filter((p,i,all)=>!saved.some(s=>s.id===p.id||normalize(s.name)===normalize(p.name))&&!destinations.some(d=>[d.en,d.es].some(n=>normalize(n)===normalize(p.name)))&&all.findIndex(x=>normalize(x.name)===normalize(p.name))===i).slice(0,14);
  const pick=(id:string)=>{onChoose(id);onClose()};
  const add=(p:SavedPlace)=>{if(onAdd(p)){onClose()}else setSaveError(true)};
  return <dialog className="city-picker destination-picker" ref={dialog} onClose={onClose} aria-labelledby="city-picker-title">
    <header><h2 id="city-picker-title">{es?'¿A dónde vamos?':'Where to next?'}</h2><button className="app-close" aria-label={es?'Cerrar':'Close'} onClick={onClose}><TravelIcon name="close"/></button></header>
    <form className="destination-search" onSubmit={submit}>
      <label htmlFor="place-query">{es?'Buscar ciudades o lugares':'Search cities or places'}</label>
      <div><input id="place-query" value={query} onChange={e=>update(e.target.value)} maxLength={100} placeholder={es?'Ej. Atenas':'e.g. Athens'} type="search" autoComplete="off"/><button type="submit" className="search-submit" disabled={q.length<2||status==='loading'}><TravelIcon name="search"/><span>{es?'Buscar en línea':'Search online'}</span></button></div>
    </form>
    <div className="city-picker-list">
      {builtIn.map(p=><button key={p.id} onClick={()=>pick(p.id)}><TravelIcon name="pin"/><span>{p[es?'es':'en']}</span>{p.id===preferred&&<span aria-label={es?'Seleccionada':'Selected'}>✓</span>}</button>)}
      {matchingSaved.map(p=><button key={p.id} onClick={()=>pick(p.id)}><TravelIcon name="pin"/><span>{p.name}<small>{es?'Guardado':'Saved'}</small></span>{p.id===preferred&&<span aria-label={es?'Seleccionada':'Selected'}>✓</span>}</button>)}
    </div>
    {q.length>=2&&<div className="destination-results">
      {choices.map(p=><article key={p.id}><div><strong>{p.name}</strong>{p.description&&<small>{p.description}</small>}</div><button onClick={()=>add(p)} aria-label={(es?'Agregar ':'Add ')+p.name}>{es?'Agregar':'Add to places'}</button></article>)}
      {saveError&&<p role="status">{es?'No se pudo guardar este lugar en el dispositivo.':'This place couldn’t be saved on this device.'}</p>}
      {status==='ready'&&choices.length===0&&builtIn.length===0&&matchingSaved.length===0&&<p>{es?'Busca en línea para agregar otro lugar.':'Search online to add a place not in the list.'}</p>}
      {status==='loading'&&<p role="status">{es?'Buscando…':'Searching…'}</p>}
      {status==='done'&&choices.length===0&&<p role="status">{es?'No hay más resultados. Agrega el país o la región a tu búsqueda.':'No more matches. Try adding the country or region.'}</p>}
      {status==='error'&&<p role="status">{es?'La búsqueda en línea no está disponible. Los lugares guardados siguen disponibles.':'Online search is unavailable. You can still open listed and saved places.'}</p>}
      <small>{es?'La búsqueda en línea usa Wikipedia.':'Online search uses Wikipedia.'}</small>
    </div>}
  </dialog>
}
