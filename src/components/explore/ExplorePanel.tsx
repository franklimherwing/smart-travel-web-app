import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { TravelIcon, categoryIcon } from '../TravelIcon';
import { categoryLabel, categoryOf, matchesCategory, type PlaceCategory } from '../../data/categories';
import { t } from '../../i18n';
import type { POI } from '../../types/poi';
import { distanceKm } from '../../utils/tour';
import { KM_PER_MILE, type OnlineNearbyStatus } from '../../utils/nearbyAttractions';

type Mode='all'|PlaceCategory|'saved';
type NearbySettings={
  center:{lat:number;lng:number};enabled:boolean;status:OnlineNearbyStatus;
  extraCount:number;update:(value:boolean)=>void;retry:()=>void;
};
export function ExplorePanel({pois,savedIds,onSelect,onClose,hasGps,exploringOtherPlace=false,destinationName,language='en',nearby}:{
  pois:POI[];savedIds:string[];onSelect:(p:POI)=>void;onClose:()=>void;hasGps:boolean;
  exploringOtherPlace?:boolean;destinationName:string;language?:string;nearby?:NearbySettings;
}){
  const [mode,setMode]=useState<Mode>('all');
  const es=language==='es';
  useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};
    window.addEventListener('keydown',escape);
    return()=>window.removeEventListener('keydown',escape);
  },[onClose]);
  const shown=pois.filter(p=>mode==='saved'?savedIds.includes(p.id):mode==='all'||matchesCategory(p,mode));
  const modes:Mode[]=['all','history','food','stories','facts','nature','saved'];
  const labels:Record<Mode,string>=es?{all:'Todo',history:'Historia',food:'Comida',stories:'Historias',facts:'Datos',nature:'Naturaleza',saved:'Guardados'}:{all:'All',history:'History',food:'Food',stories:'Stories',facts:'Facts',nature:'Nature',saved:'Saved'};
  return <><div className="explore-backdrop" onClick={onClose} aria-hidden="true"/><motion.section className="explore-panel" initial={{y:'100%'}} animate={{y:0}} exit={{y:'100%'}} aria-label={es?'Explorar':'Explore places'}>
    <header>
      <div>
        <small>{es?'EXPLORAR':'EXPLORE'}</small>
        <h2>{nearby?(es?'Cerca de ti':'Near you'):(es?'Lugares en '+destinationName:'Places in '+destinationName)}</h2>
        {nearby&&<small className="gps-context">{es?'A menos de 3.2 km en línea recta':'Within 2 miles in a straight line'}</small>}
        {!nearby&&!exploringOtherPlace&&<small className="gps-context">{hasGps?(es?'Esperando una ubicación más precisa':'Waiting for a more precise GPS fix'):(es?'GPS no disponible':'GPS unavailable')}</small>}
      </div>
      <div className="explore-head-actions">
        <button aria-label={t(language,'surprise')} title={t(language,'surprise')} disabled={!shown.length} onClick={()=>{if(shown.length)onSelect(shown[Math.floor(Math.random()*shown.length)])}}><TravelIcon name="shuffle"/></button>
        <button onClick={onClose} aria-label={es?'Cerrar':'Close Explore'}><TravelIcon name="close"/></button>
      </div>
    </header>
    {nearby&&<aside className="nearby-discovery">
      {!nearby.enabled?<><p>{es?'Descubre más lugares, aparte de los de tu itinerario. Solo se envía un área aproximada a Wikipedia; la distancia exacta se calcula aquí.':'Discover more places beyond your itinerary. Wikipedia receives only an approximate area; your exact GPS stays on this device for this search.'}</p><button onClick={()=>nearby.update(true)}>{es?'Buscar más lugares cercanos':'Find more nearby'}</button></>:<>
        <p role="status">{nearby.status==='loading'?(es?'Buscando lugares cercanos…':'Finding nearby places…'):
          nearby.status==='error'?(es?'No se pudieron cargar más lugares. Puedes ver los de la guía.':'Couldn’t load more places. Guide places are still available.'):
          (es?`${nearby.extraCount} lugares adicionales de Wikipedia`:`${nearby.extraCount} extra places from Wikipedia`)}</p>
        <div>{nearby.status==='ready'&&<button onClick={onClose}>{es?'Ver en el mapa':'Show on map'}</button>}{nearby.status==='error'&&<button onClick={nearby.retry}>{es?'Reintentar':'Retry'}</button>}<button onClick={()=>nearby.update(false)}>{es?'Desactivar búsqueda en línea':'Turn off online discovery'}</button></div>
      </>}
    </aside>}
    <div className="explore-filters">{modes.map(m=><button className={mode===m?'active':''} aria-pressed={mode===m} onClick={()=>setMode(m)} key={m}>{labels[m]}</button>)}</div>
    {shown.length?<div className="explore-list">
      {shown.map(p=>{
        const category=categoryOf(p);
        const km=nearby?distanceKm(p,nearby.center):null;
        const distance=km===null?'':es?` · ${km.toFixed(1)} km`:` · ${(km/KM_PER_MILE).toFixed(1)} mi`;
        const wik=p.id.startsWith('extra:wiki:')?' · Wikipedia':'';
        return <button key={p.id} onClick={()=>onSelect(p)}><TravelIcon name={categoryIcon(category)}/><div>
          <strong>{es?(p.nameEs??p.name):p.name}</strong>
          <small>{categoryLabel(category,language)}{distance}{wik}{savedIds.includes(p.id)?(es?' · Guardado':' · Saved'):''}</small>
        </div><TravelIcon name="right"/></button>;
      })}
    </div>:<div className="empty-state">{mode==='saved'?(es?'Aún no has guardado lugares aquí.':'No saved places here yet.'):(es?'No hay lugares en esta categoría.':'No places in this category.')}</div>}
  </motion.section></>;
}
