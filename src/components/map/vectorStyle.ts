import type {StyleSpecification,Map as GLMap} from 'maplibre-gl';
export function vectorStyle(kids:boolean):StyleSpecification{
 const ground=kids?'#fff0cc':'#f5f4ee',road=kids?'#fff9e9':'#ffffff',edge=kids?'#d7ad78':'#dddcd5';
 return {version:8,sources:{osm:{type:'vector',url:'https://tiles.openfreemap.org/planet',attribution:'© OpenStreetMap contributors · OpenFreeMap · © OpenMapTiles'}},layers:[
  {id:'ground',type:'background',paint:{'background-color':ground}},
  {id:'landcover',type:'fill',source:'osm','source-layer':'landcover',paint:{'fill-color':kids?'#c9dfa5':'#e8eee1','fill-opacity':.8}},
  {id:'landuse',type:'fill',source:'osm','source-layer':'landuse',paint:{'fill-color':kids?'#ecd8a8':'#efeee7','fill-opacity':.55}},
  {id:'park',type:'fill',source:'osm','source-layer':'park',paint:{'fill-color':kids?'#b8d78e':'#dce8d7','fill-outline-color':kids?'#91b678':'#dce8d7'}},
  {id:'water',type:'fill',source:'osm','source-layer':'water',paint:{'fill-color':kids?'#9ddce4':'#cbdfe8'}},
  {id:'waterway',type:'line',source:'osm','source-layer':'waterway',paint:{'line-color':kids?'#9ddce4':'#cbdfe8','line-width':2}},
  {id:'buildings',type:'fill',source:'osm','source-layer':'building',minzoom:13,paint:{'fill-color':kids?'#e7b891':'#e4e3de','fill-outline-color':kids?'#c28b65':'#d9d8d1'}},
  {id:'roads-edge',type:'line',source:'osm','source-layer':'transportation',filter:['!', ['in',['get','class'],['literal',['rail','ferry','aerialway']]]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':edge,'line-width':['interpolate',['linear'],['zoom'],10,1,14,kids?6:3,18,kids?19:12,20,30]}},
  {id:'roads',type:'line',source:'osm','source-layer':'transportation',filter:['!', ['in',['get','class'],['literal',['rail','ferry','aerialway']]]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':road,'line-width':['interpolate',['linear'],['zoom'],10,.5,14,kids?4:2,18,kids?16:10,20,26]}},
  {id:'trees',type:'symbol',source:'osm','source-layer':'park',minzoom:13,layout:{'icon-image':'treasure-tree','icon-size':.65,'icon-allow-overlap':false,visibility:kids?'visible':'none'}}
 ]};
}
export function addTrees(m:GLMap){if(m.hasImage('treasure-tree'))return;const c=document.createElement('canvas');c.width=48;c.height=48;const g=c.getContext('2d');if(!g)return;g.fillStyle='#956c44';g.fillRect(21,27,6,16);g.fillStyle='#6b9b58';g.strokeStyle='#4b7941';g.lineWidth=2;for(const [x,y,r] of [[15,23,11],[32,23,11],[24,12,12]]){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();g.stroke()}m.addImage('treasure-tree',g.getImageData(0,0,48,48))}
export function paintVector(m:GLMap,kids:boolean){for(const layer of vectorStyle(kids).layers){if(!m.getLayer(layer.id))continue;if('paint' in layer)for(const [k,v] of Object.entries(layer.paint??{}))m.setPaintProperty(layer.id,k,v);if(layer.id==='trees')m.setLayoutProperty('trees','visibility',kids?'visible':'none')}}
