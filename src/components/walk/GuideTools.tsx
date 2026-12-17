import {formatDistance} from '../../utils/units';
import {useState} from 'react';
import {tr,localPhraseSet} from '../../utils/familyGuide';
import {snapToRoute,type Coord,type WalkRoute} from '../../utils/walkingRoute';
import type {Lang} from '../../utils/dayCards';
import type {POI} from '../../types/poi';
export function GuideTools({lang,city,places,route,along,accessibility,setAccessibility,onSpeak}:{lang:Lang;city:string;places:POI[];route:WalkRoute|null;along:number;accessibility:boolean;setAccessibility:(v:boolean)=>void;onSpeak:(text:string,locale:string)=>void}){
 const [facility,setFacility]=useState<'toilet'|'water'|'bench'|null>(null);
 const local=localPhraseSet(city);
 const kinds=[['toilet',tr(lang,'Restroom','Baño','Casa de banho')],['water',tr(lang,'Water','Agua','Água')],['bench',tr(lang,'Bench','Banco','Banco')]] as const;
 const nearest=facility&&route?places.filter(p=>p.placeKind===facility).map(p=>({p,...snapToRoute(route,{latitude:p.lat,longitude:p.lng} as Coord)})).filter(p=>p.off<=120&&p.at>=along-25).sort((a,b)=>a.at-b.at||a.off-b.off)[0]:undefined;
 return <div className="guide-extras">
 <details><summary>{tr(lang,'Along the route','En la ruta','Ao longo da rota')}</summary><div className="guide-tools">{kinds.map(([id,label])=><button key={id} aria-pressed={facility===id} onClick={()=>setFacility(id)}>{label}</button>)}</div>{facility&&<p role="status">{nearest?<>{nearest.p.name} · ~{formatDistance(nearest.at-along,lang)} {tr(lang,'ahead','adelante','à frente')} · {formatDistance(nearest.off,lang)} {tr(lang,'from route','de la ruta','da rota')}</>:tr(lang,'No mapped amenity found ahead on this route.','No hay un servicio registrado más adelante.','Não há um serviço registado mais à frente.')}</p>}</details>
 <details><summary>{tr(lang,'Say it local','Dilo como local','Diga na língua local')}</summary>{local?<div className="local-phrases">{local.phrases.map((p,i)=><button key={p} onClick={()=>onSpeak(p,local.locale)}><strong>{[tr(lang,'Ticket','Billete','Bilhete'),tr(lang,'Food / bill','La cuenta','A conta'),tr(lang,'Help','Ayuda','Ajuda')][i]}</strong><span>{p} · ♪</span></button>)}</div>:<p>{tr(lang,'Local phrase pack unavailable for this city.','Frases no disponibles para esta ciudad.','Frases indisponíveis nesta cidade.')}</p>}</details>
 <label className="guide-accessibility"><input type="checkbox" checked={accessibility} onChange={e=>setAccessibility(e.target.checked)}/> {tr(lang,'Accessibility reminders','Recordatorios de accesibilidad','Avisos de acessibilidade')}</label>
 {accessibility&&<p>{tr(lang,'Check steps, bridges and elevators before entering. The route provider does not verify step-free access.','Comprueba escalones, puentes y ascensores. El proveedor de rutas no verifica el acceso sin escalones.','Verifique degraus, pontes e elevadores. O fornecedor não verifica percursos sem degraus.')}</p>}
 </div>
}
