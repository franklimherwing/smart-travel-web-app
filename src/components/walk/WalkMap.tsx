import { useEffect, useRef, useState } from 'react';
import maplibregl, { type GeoJSONSource, type Map as MapLibreMap } from 'maplibre-gl';
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';
import L from 'leaflet';
import type { Coord, WalkRoute } from '../../utils/walkingRoute';

import {vectorStyle,addTrees,paintVector} from '../map/vectorStyle';
import {VectorBase} from '../map/VectorBase';
import { LocationMarker, paintLocationGlyph, type MarkerStyle } from '../map/LocationMarker';

const coord=(x:Coord):[number,number]=>[x.longitude,x.latitude];
export function WalkMap({position,goal,route,bearing,follow,markerStyle,name,recenterKey=0}:{position:Coord|null;goal:Coord;route:WalkRoute|null;bearing:number|null;follow:boolean;markerStyle:MarkerStyle;name:string;recenterKey?:number}){
  const node=useRef<HTMLDivElement>(null),map=useRef<MapLibreMap|null>(null);
  const marker=useRef<maplibregl.Marker|null>(null),destination=useRef<maplibregl.Marker|null>(null);
  const kids=markerStyle==='explorer';
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false);
  useEffect(()=>{
    if(!node.current||failed)return;
    setReady(false);
    let m:MapLibreMap;
    try {
      m=new maplibregl.Map({container:node.current,center:coord(goal),zoom:15,attributionControl:false,style:vectorStyle(kids)});
    }catch{setFailed(true);return}
    map.current=m;
    
    const pin=document.createElement('span');pin.className='walk-destination';const symbol=document.createElement('span');symbol.className='destination-symbol';symbol.textContent='●';const label=document.createElement('span');label.className='destination-label';label.textContent=name;pin.append(symbol,label);destination.current=new maplibregl.Marker({element:pin}).setLngLat(coord(goal)).addTo(m);
    let rendered=false;
    const fallback=setTimeout(()=>{if(!rendered)setFailed(true)},12000);
    const resize=new ResizeObserver(()=>m.resize());resize.observe(node.current);
    const glFailure=()=>setFailed(true);
    m.on('webglcontextlost',glFailure);
    const labelSide=()=>{const x=m.project(coord(goal)).x;pin.classList.toggle('label-left',x>m.getContainer().clientWidth*.62);pin.classList.toggle('label-right',x<m.getContainer().clientWidth*.22)};m.on('move',labelSide);m.on('idle',()=>{labelSide();if(m.isSourceLoaded('osm')&&m.querySourceFeatures('osm',{sourceLayer:'transportation'}).length>0){rendered=true;clearTimeout(fallback)}});
    m.on('style.load',()=>{
      addTrees(m);
      m.addSource('walk',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      m.addLayer({id:'walk-outline',type:'line',source:'walk',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':9}});
      m.addLayer({id:'walk-line',type:'line',source:'walk',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#0f766e','line-width':5}});
      setReady(true);
    });
    return()=>{clearTimeout(fallback);resize.disconnect();marker.current=null;map.current=null;m.remove()};
  },[goal.latitude,goal.longitude,failed]);
  useEffect(()=>{
    const m=map.current,src=m?.getSource<GeoJSONSource>('walk');
    if(!ready||!src||!m)return;
    const path=route?route.path.map(coord):[];
    if(path.length<2){src.setData({type:'FeatureCollection',features:[]});return;}
    
    src.setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:path}});
    const bounds=new maplibregl.LngLatBounds(path[0],path[0]);
    for(const p of path)bounds.extend(p);
    if(route&&!position)m.fitBounds(bounds,{padding:48,maxZoom:17,duration:450});
  },[route,ready,goal.latitude,goal.longitude,position]);
  useEffect(()=>{
    const m=map.current;if(!m||!position)return;
    if(!marker.current){
      const dot=document.createElement('span');dot.setAttribute('aria-label','Your location');dot.className='walk-gps-marker';dot.append(document.createElement('span'));const cone=document.createElement('b');cone.className='heading-cone';dot.prepend(cone);
      marker.current=new maplibregl.Marker({element:dot}).setLngLat(coord(position)).addTo(m);
    }else marker.current.setLngLat(coord(position));
    const el=marker.current.getElement();paintLocationGlyph(el.lastElementChild!,markerStyle);const cone=el.firstElementChild as HTMLElement;cone.style.display=bearing!==null&&!kids?'block':'none';cone.style.transform='translate(-50%, -50%) rotate('+String(bearing??0)+'deg)';
    if(follow)m.easeTo({center:coord(position),duration:400});
  },[position,bearing,follow,ready,markerStyle,recenterKey]);
  useEffect(()=>{
    const m=map.current;if(!m||!ready)return;
    const paint=()=>{try{if(!m.getLayer('walk-line'))return;
      paintVector(m,kids);
      m.setPaintProperty('walk-line','line-width',kids?8:5);
      m.setPaintProperty('walk-line','line-dasharray',kids?[.1,1.8]:[1,0]);
    }catch{/* Style is still loading; retain current rendering until idle. */}};
    if(m.isStyleLoaded())paint();else m.once('idle',paint);
    const pin=destination.current?.getElement();if(pin){pin.classList.toggle('treasure-star',kids);pin.firstElementChild!.textContent=kids?'★':'●';}
    return()=>{m.off('idle',paint)};
  },[kids,ready]);
  return <div className={"walk-map-shell"+(kids?' kids-map':'')} data-renderer={failed?'leaflet':'maplibre'}>
    {failed?<FallbackMap position={position} goal={goal} route={route} follow={follow} markerStyle={markerStyle} name={name} recenterKey={recenterKey}/>:<div ref={node} className="walk-map" aria-label="Walking route map"/>}
    <div className="walk-attribution"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>{!failed&&<> · <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · OpenMapTiles</>}</div><a className="walk-fix-map" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Fix the map</a>
  </div>;
}

const latLng=(c:Coord):[number,number]=>[c.latitude,c.longitude];
function FallbackMove({position,route,follow,recenterKey}:{position:Coord|null;route:WalkRoute|null;follow:boolean;recenterKey:number}){
  const m=useMap();const didFit=useRef(false);
  useEffect(()=>{
    m.invalidateSize();
    if(route){m.fitBounds(route.path.map(latLng),{padding:[35,35],maxZoom:17,animate:false});didFit.current=true}
  },[m,route]);
  useEffect(()=>{
    if(follow&&position){if(didFit.current)didFit.current=false;else m.panTo(latLng(position),{animate:false})}
  },[m,position,follow,route,recenterKey]);
  return null;
}
function FallbackMap({position,goal,route,follow,markerStyle,name,recenterKey}:{position:Coord|null;goal:Coord;route:WalkRoute|null;follow:boolean;markerStyle:MarkerStyle;name:string;recenterKey:number}){
  return <MapContainer center={latLng(goal)} zoom={15} zoomControl={false} className="walk-map" aria-label="Walking route map">
    <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors"/>
    {route&&<><Polyline positions={route.path.map(latLng)} pathOptions={{color:'#fff',weight:9}}/><Polyline positions={route.path.map(latLng)} pathOptions={{color:'#0f766e',weight:markerStyle==='explorer'?8:5,dashArray:markerStyle==='explorer'?'1 14':undefined,lineCap:'round'}}/></>}
    {markerStyle==='explorer'&&<VectorBase/>}{markerStyle==='explorer'?<Marker position={latLng(goal)} icon={L.divIcon({className:'treasure-star',html:'★',iconSize:[38,38],iconAnchor:[19,19]})}/>:<CircleMarker center={latLng(goal)} radius={8} pathOptions={{color:'#fff',weight:2,fillColor:'#0f766e',fillOpacity:1}}/>}
    {<Marker position={latLng(goal)} interactive={false} icon={L.divIcon({className:'fallback-destination-label',html:Object.assign(document.createElement('span'),{textContent:name}),iconSize:[160,30],iconAnchor:[80,-13]})}/>}
    {position&&<LocationMarker at={latLng(position)} style={markerStyle}/>}
    <FallbackMove position={position} route={route} follow={follow} recenterKey={recenterKey}/>
  </MapContainer>;
}
