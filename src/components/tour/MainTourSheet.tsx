import {useEffect,useRef,useState} from 'react';
import {TravelIcon} from '../TravelIcon';
import {MobileSheet} from '../SimpleUI';
import {makeRoutedPlan,type RoutedPlan} from '../../utils/mainScreen';
import {nearestPlaces} from '../../data/mapFirst';
import type {POI} from '../../types/poi';
type Origin={lat:number;lng:number};
type Mode='menu'|'choose'|'plan';
export function MainTourSheet({places,origin,es,onClose,onStart}:{places:POI[];origin:Origin;es:boolean;onClose:()=>void;onStart:(plan:RoutedPlan,minutes:number)=>void}){
 const [mode,setMode]=useState<Mode>('menu'),[minutes,setMinutes]=useState<number|null>(30),[chosen,setChosen]=useState<string[]>([]),[plan,setPlan]=useState<RoutedPlan|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(false);
 const ctl=useRef<AbortController|null>(null);
 useEffect(()=>()=>ctl.current?.abort(),[]);
 function prepare(n:number|null,selection:POI[]){ctl.current?.abort();const ctrl=new AbortController();ctl.current=ctrl;setMode('plan');setPlan(null);setBusy(true);setError(false);setMinutes(n);
 const timeout=setTimeout(()=>ctrl.abort('timeout'),35000);
 void makeRoutedPlan(selection,origin,n,ctrl.signal).then(p=>{if(ctl.current===ctrl&&!ctrl.signal.aborted)setPlan(p)}).catch(()=>{if(ctl.current===ctrl)setError(true)}).finally(()=>{clearTimeout(timeout);if(ctl.current===ctrl){setBusy(false);if(ctrl.signal.aborted)setError(true)}})
 }
 const title=mode==='choose'?(es?'Crear mi tour':'Build my tour'):'Tour';
 return <MobileSheet title={title} es={es} onClose={onClose}>
 {mode==='menu'&&<div className="radius-tour-options"><button onClick={()=>prepare(30,places)}>{es?'30 minutos':'30 minutes'}<TravelIcon name="chevron"/></button><button onClick={()=>prepare(60,places)}>{es?'1 hora':'1 hour'}<TravelIcon name="chevron"/></button><button onClick={()=>setMode('choose')}>{es?'Crear mi tour':'Build my tour'}<TravelIcon name="chevron"/></button></div>}
 {mode==='choose'&&<><p className="simple-note">{es?'Elige hasta 20 lugares dentro de 3 millas.':'Choose up to 20 places within 3 miles.'}</p><div className="radius-pick-list">{nearestPlaces(places,origin).map(p=><label key={p.id}><input type="checkbox" checked={chosen.includes(p.id)} disabled={!chosen.includes(p.id)&&chosen.length>=20} onChange={()=>setChosen(ids=>ids.includes(p.id)?ids.filter(id=>id!==p.id):[...ids,p.id])}/><span>{es?p.nameEs??p.name:p.name}</span></label>)}</div><button className="simple-primary" disabled={!chosen.length} onClick={()=>prepare(null,places.filter(p=>chosen.includes(p.id)))}>{es?'Calcular ruta':'Calculate route'}</button></>}
 {mode==='plan'&&<><button className="simple-secondary" onClick={()=>{ctl.current?.abort();ctl.current=null;setMode('menu')}}><TravelIcon name="left"/>{es?'Volver':'Back'}</button>{busy&&<p role="status">{es?'Calculando rutas a pie…':'Calculating walking routes…'}</p>}{error&&<p role="alert">{es?'Ruta a pie no disponible. Inténtalo de nuevo cuando tengas conexión.':'Walking route unavailable. Please try again when connected.'}</p>}{plan&&<><p className="simple-summary">{plan.stops.length} {es?'paradas':'stops'} · {plan.km.toFixed(2)} km · {plan.minutes} min {es?'incluidas las visitas':'including visits'}</p><ol className="radius-plan-list">{plan.stops.map(({place,route,visitMinutes})=><li key={place.id}><strong>{es?place.nameEs??place.name:place.name}</strong><small>{Math.ceil(route.seconds/60)} min · {(route.length/1000).toFixed(2)} km · {visitMinutes} min {es?'visita':'visit'}</small></li>)}</ol>{!plan.stops.length&&<p>{es?'Ninguna parada cabe en ese tiempo.':'No stops fit this time budget.'}</p>}<button className="simple-primary" disabled={!plan.stops.length} onClick={()=>onStart(plan,minutes??plan.minutes)}>{es?'IR':'GO'}</button></>}</>}
 </MobileSheet>
}
