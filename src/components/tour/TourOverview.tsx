import {formatDistance} from '../../utils/units';
import { TravelIcon } from '../TravelIcon';
import type { POI } from '../../types/poi';
import { categoryLabel, categoryOf } from '../../data/categories';
import { routeDistanceKm,walkingMinutes } from '../../utils/tour';
import { t } from '../../i18n';
export function TourOverview({stops,onStart,onClose,language='en',minutes,onMinutes,elevation='flat',quick=false}:{stops:POI[];onStart:()=>void;onClose:()=>void;language?:string;minutes:number;onMinutes:(n:number)=>void;elevation?:'flat'|'hilly';quick?:boolean}) {
 const km=routeDistanceKm(stops), walk=walkingMinutes(km), estimated=Math.max(minutes,stops.length*8);
 return <section className="tour-overview"><header><div><small>{t(language,'smartWalk').toUpperCase()}</small><h2>{quick?(language==='es'?'Tour rápido':'Quick tour'):t(language,'tourName',{city:language==='es'?'tu destino':'your destination'})}</h2></div><button onClick={onClose}><TravelIcon name="close"/></button></header>
 <div className="tour-time-picker"><strong>{t(language,'timeAvailable')}</strong><div>{[15,30,45,60,90].map(n=><button key={n} className={minutes===n?'active':''} onClick={()=>onMinutes(n)}>{n} {t(language,'minutes')}</button>)}</div></div>
 <p className="tour-summary">{stops.length} {language==='es'?'paradas':'stops'} · {quick?(language==='es'?'Objetivo: '+minutes+' min (estimado)':'Target: '+minutes+' min (estimate)'):t(language,'fitsIn',{n:estimated})}</p>
 <div className="tour-metrics"><span>📏 {formatDistance(km*1000,language)}</span><span>🚶 {t(language,'walkTime',{n:walk})}</span><span>↕ {t(language,'elevation')}: {t(language,elevation)}</span><span>♿ {t(language,'stepFree')}: {t(language,'unknown')}</span></div>
 {quick&&<p className="simple-note">{stops.length?(language==='es'?'Incluye unos 5 min en cada lugar. El tiempo real depende de la ruta.':'Allows about 5 min at each stop. Actual time depends on the walking route.'):(language==='es'?'No hay sitios cerca para este tiempo. Elige más minutos o cambia la ubicación.':'No nearby sights fit this time. Choose more minutes or change location.')}</p>}<ol>{stops.map((p,i)=><li key={p.id}><span>{i+1}</span><div><strong>{language==='es'?(p.nameEs??p.name):p.name}</strong><small>{categoryLabel(categoryOf(p),language)}</small></div></li>)}</ol><button className="tour-start" disabled={!stops.length} onClick={onStart}>{language==='es'?'Comenzar tour':'Start tour'}</button></section>;
}