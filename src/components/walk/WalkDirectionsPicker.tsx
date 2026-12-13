import { useEffect, useId, useRef } from 'react';
import { TravelIcon } from '../TravelIcon';
import type { Lang } from '../../utils/dayCards';
import { maps, type Place } from '../../utils/privateTrip';

const labels={
 en:{title:'Walking directions',close:'Close directions',inside:'Walk in Smart Travel',apple:'Open Apple Maps',notice:'For an in-app route, the routing provider receives your start and destination.'},
 es:{title:'Indicaciones a pie',close:'Cerrar indicaciones',inside:'Caminar en Smart Travel',apple:'Abrir Mapas de Apple',notice:'Para calcular la ruta, el proveedor recibe el origen y el destino.'},
 pt:{title:'Direções a pé',close:'Fechar direções',inside:'Caminhar no Smart Travel',apple:'Abrir Mapas da Apple',notice:'Para calcular a rota, o provedor recebe a origem e o destino.'},
} as const;

export function WalkDirectionsPicker({place,lang,onClose,onWalk}:{place:Place|null;lang:Lang;onClose:()=>void;onWalk:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),id=useId(),l=labels[lang];
  useEffect(()=>{
    const d=dialog.current;if(place&&!d?.open)d?.showModal();
    if(!place&&d?.open)d.close();
  },[place]);
  return <dialog className="walk-chooser" ref={dialog} onClose={onClose} aria-labelledby={id}>
    {place&&<>
      <header className="walk-picker-head">
        <span className="walk-picker-badge" aria-hidden="true"><TravelIcon name="pin"/></span>
        <div><small>{l.title}</small><h2 id={id}>{place.name}</h2></div>
        <button className="app-close" aria-label={l.close} onClick={onClose}><TravelIcon name="close"/></button>
      </header>
      <div className="walk-chooser-options">
        <button onClick={onWalk}><TravelIcon name="pin"/>{l.inside}</button>
        <a href={maps(place,true)} target="_blank" rel="noopener noreferrer" onClick={onClose}><TravelIcon name="external"/>{l.apple}</a>
        <small className="walk-route-disclosure">{l.notice}</small>
      </div>
    </>}
  </dialog>;
}
