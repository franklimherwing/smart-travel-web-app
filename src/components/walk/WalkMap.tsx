import { useEffect, useRef, useState } from 'react';
import maplibregl, { type GeoJSONSource, type Map as MapLibreMap } from 'maplibre-gl';
import { CircleMarker, MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet';
import 'maplibre-gl/dist/maplibre-gl.css';
import L from 'leaflet';
import type { Coord, WalkRoute } from '../../utils/walkingRoute';

import { LocationMarker, paintLocationGlyph, type MarkerStyle } from '../map/LocationMarker';

const coord=(x:Coord):[number,number]=>[x.longitude,x.latitude];
export function WalkMap({position,goal,route,bearing,follow,markerStyle}:{position:Coord|null;goal:Coord;route:WalkRoute|null;bearing:number;follow:boolean;markerStyle:MarkerStyle}){
  const node=useRef<HTMLDivElement>(null),map=useRef<MapLibreMap|null>(null);
  const marker=useRef<maplibregl.Marker|null>(null),destination=useRef<maplibregl.Marker|null>(null);
  const kids=markerStyle==='explorer';
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false);
  useEffect(()=>{
    if(!node.current||failed)return;
    setReady(false);
    let m:MapLibreMap;
    try {
      m=new maplibregl.Map({container:node.current,center:coord(goal),zoom:15,attributionControl:false,style:{
        version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}},
        layers:[{id:'pale',type:'background',paint:{'background-color':'#F3F4F6'}},{id:'map',type:'raster',source:'osm',paint:{'raster-saturation':-.65,'raster-brightness-min':.05}}],
      }});
    }catch{setFailed(true);return}
    map.current=m;
    m.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-right');
    const pin=document.createElement('span');pin.className='walk-destination';pin.textContent='●';destination.current=new maplibregl.Marker({element:pin}).setLngLat(coord(goal)).addTo(m);
    let rendered=false;
    const fallback=setTimeout(()=>{if(!rendered)setFailed(true)},4500);
    const resize=new ResizeObserver(()=>m.resize());resize.observe(node.current);
    const glFailure=()=>setFailed(true);
    m.on('webglcontextlost',glFailure);
    m.once('load',()=>{rendered=true;clearTimeout(fallback)});
    m.on('style.load',()=>{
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
      const dot=document.createElement('span');dot.setAttribute('aria-label','Your location');dot.append(document.createElement('span'));
      marker.current=new maplibregl.Marker({element:dot}).setLngLat(coord(position)).addTo(m);
    }else marker.current.setLngLat(coord(position));
    paintLocationGlyph(marker.current.getElement().firstElementChild!,markerStyle);
    if(follow&&!m.isMoving())m.easeTo({center:coord(position),bearing,duration:600});
  },[position,bearing,follow,ready,markerStyle]);
  useEffect(()=>{
    const m=map.current;if(!m||!ready)return;
    const paint=()=>{try{if(!m.getLayer('walk-line'))return;
      m.setPaintProperty('pale','background-color',kids?'#fff1cf':'#F3F4F6');
      m.setPaintProperty('walk-line','line-width',kids?8:5);
      m.setPaintProperty('walk-line','line-dasharray',kids?[.1,1.8]:[1,0]);
    }catch{/* Style is still loading; retain current rendering until idle. */}};
    if(m.isStyleLoaded())paint();else m.once('idle',paint);
    const pin=destination.current?.getElement();if(pin){pin.className='walk-destination'+(kids?' treasure-star':'');pin.textContent=kids?'★':'●';}
    return()=>{m.off('idle',paint)};
  },[kids,ready]);
  return <div className={"walk-map-shell"+(kids?' kids-map':'')} data-renderer={failed?'leaflet':'maplibre'}>
    {failed?<FallbackMap position={position} goal={goal} route={route} follow={follow} markerStyle={markerStyle}/>:<div ref={node} className="walk-map" aria-label="Walking route map"/>}
    <a className="walk-fix-map" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Fix the map</a>
  </div>;
}

const latLng=(c:Coord):[number,number]=>[c.latitude,c.longitude];
function FallbackMove({position,route,follow}:{position:Coord|null;route:WalkRoute|null;follow:boolean}){
  const m=useMap();const didFit=useRef(false);
  useEffect(()=>{
    m.invalidateSize();
    if(route){m.fitBounds(route.path.map(latLng),{padding:[35,35],maxZoom:17,animate:false});didFit.current=true}
  },[m,route]);
  useEffect(()=>{
    if(follow&&position){if(didFit.current)didFit.current=false;else m.panTo(latLng(position),{animate:false})}
  },[m,position,follow,route]);
  return null;
}
function FallbackMap({position,goal,route,follow,markerStyle}:{position:Coord|null;goal:Coord;route:WalkRoute|null;follow:boolean;markerStyle:MarkerStyle}){
  return <MapContainer center={latLng(goal)} zoom={15} zoomControl={false} className="walk-map" aria-label="Walking route map">
    <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="© OpenStreetMap contributors"/>
    {route&&<><Polyline positions={route.path.map(latLng)} pathOptions={{color:'#fff',weight:9}}/><Polyline positions={route.path.map(latLng)} pathOptions={{color:'#0f766e',weight:markerStyle==='explorer'?8:5,dashArray:markerStyle==='explorer'?'1 14':undefined,lineCap:'round'}}/></>}
    {markerStyle==='explorer'?<Marker position={latLng(goal)} icon={L.divIcon({className:'treasure-star',html:'★',iconSize:[38,38],iconAnchor:[19,19]})}/>:<CircleMarker center={latLng(goal)} radius={8} pathOptions={{color:'#fff',weight:2,fillColor:'#0f766e',fillOpacity:1}}/>}
    {position&&<LocationMarker at={latLng(position)} style={markerStyle}/>}
    <FallbackMove position={position} route={route} follow={follow}/>
  </MapContainer>;
}
