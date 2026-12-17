import {useEffect,useRef,useState} from 'react';
import {useMap} from 'react-leaflet';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {addTrees,vectorStyle} from './vectorStyle';
export function VectorBase({language='en'}:{language?:string}){
 const map=useMap(),node=useRef<HTMLDivElement>(null),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{
  if(!node.current)return;const el=node.current;map.getContainer().classList.add('kids-map');map.getContainer().appendChild(el);
  let m:maplibregl.Map;
  try{const c=map.getCenter();m=new maplibregl.Map({container:el,center:[c.lng,c.lat],zoom:map.getZoom()-1,style:vectorStyle(true),interactive:false,attributionControl:false})}catch{setFailed(true);return()=>map.getContainer().classList.remove('kids-map')}
  let loaded=false;const timer=setTimeout(()=>{if(!loaded)setFailed(true)},12000);
  const sync=()=>{const c=map.getCenter();m.resize();m.jumpTo({center:[c.lng,c.lat],zoom:map.getZoom()-1})};
  map.on('move zoom resize',sync);m.on('style.load',()=>addTrees(m));m.on('idle',()=>{if(!m.areTilesLoaded()||!m.isSourceLoaded('osm')||!m.querySourceFeatures('osm',{sourceLayer:'transportation'}).length)return;loaded=true;clearTimeout(timer);setReady(true);setFailed(false)});
  return()=>{clearTimeout(timer);map.off('move zoom resize',sync);m.remove();map.getContainer().classList.remove('kids-map')};
 },[map]);
 return <><div ref={node} className={'treasure-vector-base'+(ready?' ready':'')} data-vector-ready={ready}/>{ready&&<span className="treasure-vector-attribution">© OpenStreetMap · OpenFreeMap · OpenMapTiles</span>}{failed&&!ready&&<span className="treasure-fallback" role="status">{language==='es'?'Mapa ilustrado no disponible':language==='pt'?'Mapa ilustrado indisponível':'Cartoon map unavailable · basic map'}</span>}</>
}
