import { useEffect, useRef, useState } from 'react';
import maplibregl, { type GeoJSONSource, type Map as MapLibreMap } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Coord, WalkRoute } from '../../utils/walkingRoute';

const coord=(x:Coord):[number,number]=>[x.longitude,x.latitude];
export function WalkMap({position,goal,route,bearing,follow}:{position:Coord|null;goal:Coord;route:WalkRoute|null;bearing:number;follow:boolean}){
  const node=useRef<HTMLDivElement>(null),map=useRef<MapLibreMap|null>(null);
  const marker=useRef<maplibregl.Marker|null>(null);
  const [ready,setReady]=useState(false),[failed,setFailed]=useState(false);
  useEffect(()=>{
    if(!node.current)return;
    let m:MapLibreMap;
    try {
      m=new maplibregl.Map({container:node.current,center:coord(goal),zoom:15,attributionControl:false,style:{
        version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}},
        layers:[{id:'pale',type:'background',paint:{'background-color':'#edf1ee'}},{id:'map',type:'raster',source:'osm'}],
      }});
    }catch{setFailed(true);return}
    map.current=m;
    m.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-right');
    new maplibregl.Marker({color:'#0f766e'}).setLngLat(coord(goal)).addTo(m);
    m.on('style.load',()=>{
      m.addSource('walk',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
      m.addLayer({id:'walk-outline',type:'line',source:'walk',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':9}});
      m.addLayer({id:'walk-line',type:'line',source:'walk',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#0f766e','line-width':6}});
      setReady(true);
    });
    return()=>{marker.current=null;map.current=null;m.remove()};
  },[goal]);
  useEffect(()=>{
    const m=map.current,src=m?.getSource<GeoJSONSource>('walk');
    if(!ready||!src||!m||!route)return;
    const path=route.path.map(coord);
    src.setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:path}});
    const bounds=new maplibregl.LngLatBounds(path[0],path[0]);
    for(const p of path)bounds.extend(p);
    m.fitBounds(bounds,{padding:48,maxZoom:17,duration:450});
  },[route,ready]);
  useEffect(()=>{
    const m=map.current;if(!m||!position)return;
    if(!marker.current){
      const dot=document.createElement('span');dot.className='walk-blue-dot';dot.setAttribute('aria-label','Your location');
      marker.current=new maplibregl.Marker({element:dot}).setLngLat(coord(position)).addTo(m);
    }else marker.current.setLngLat(coord(position));
    if(follow&&!m.isMoving())m.easeTo({center:coord(position),bearing,duration:600});
  },[position,bearing,follow,ready]);
  return <div className="walk-map-shell"><div ref={node} className="walk-map" aria-label="Walking route map"/>
    {failed&&<p className="walk-map-problem">This device could not draw the map. You can still read directions and play the tour.</p>}
    <a className="walk-fix-map" href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noopener noreferrer">Fix the map</a>
  </div>;
}
