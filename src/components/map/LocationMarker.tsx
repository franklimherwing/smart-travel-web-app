import { useEffect, useState } from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';
import { EXPLORER_GLYPH } from './ExplorerGlyph';

export type MarkerStyle = 'dot' | 'male' | 'female' | 'explorer';
export const markerOptions:MarkerStyle[]=['dot','male','female'];
export const markerLabel=(style:MarkerStyle,es:boolean)=>es
  ? {dot:'Punto azul',explorer:'Exploradora infantil',male:'Explorador con mochila',female:'Exploradora con mochila'}[style]
  : {dot:'Blue dot',explorer:'Kids explorer',male:'Male backpacker',female:'Female backpacker'}[style];

export function paintLocationGlyph(g:Element,style:MarkerStyle){
  g.className='gps-marker-glyph gps-marker-glyph--'+style;
    if(style==='explorer'){g.innerHTML=EXPLORER_GLYPH;return;}
    g.textContent=style==='dot'?'':style==='male'?'🚶‍♂️':'🚶‍♀️';
    if(style!=='dot'){const pack=document.createElement('span');pack.className='gps-marker-pack';pack.textContent='🎒';g.append(pack);}
}

export function LocationMarker({at,style,onCustomize,es=false}:{at:[number,number];style:MarkerStyle;onCustomize?:()=>void;es?:boolean}){
  const [dom]=useState(()=>{
    const b=document.createElement('button');
    b.type='button';b.className='gps-marker-target';
    const glyph=document.createElement('span');
    glyph.setAttribute('aria-hidden','true');
    b.append(glyph);
    return {button:b,icon:L.divIcon({className:'gps-marker-frame',html:b,iconSize:[48,48],iconAnchor:[24,24]})};
  });
  const canCustomize=!!onCustomize;
  useEffect(()=>{
    const b=dom.button;
    const g=b.firstElementChild!;
    paintLocationGlyph(g,style);
    b.setAttribute('aria-label',es?(canCustomize?'Tu ubicación. Mantén pulsado para cambiar el icono.':'Tu ubicación'):(canCustomize?'Your location. Hold to change the icon.':'Your location'));
    b.tabIndex=canCustomize?0:-1;
  },[style,es,canCustomize,dom]);
  useEffect(()=>{
    const b=dom.button;if(!onCustomize)return;
    let timer:number|undefined,x=0,y=0;
    const cancel=()=>{clearTimeout(timer);timer=undefined};
    const down=(e:PointerEvent)=>{
      if(e.button!==0||!e.isPrimary)return;
      cancel();x=e.clientX;y=e.clientY;
      timer=window.setTimeout(()=>{timer=undefined;onCustomize()},3000);
    };
    const move=(e:PointerEvent)=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)cancel()};
    const click=(e:MouseEvent)=>{e.stopPropagation();if(e.detail===0)onCustomize()};
    const context=(e:Event)=>e.preventDefault();
    b.addEventListener('pointerdown',down);b.addEventListener('click',click);b.addEventListener('contextmenu',context);
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',cancel);window.addEventListener('pointercancel',cancel);window.addEventListener('blur',cancel);
    return()=>{cancel();b.removeEventListener('pointerdown',down);b.removeEventListener('click',click);b.removeEventListener('contextmenu',context);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',cancel);window.removeEventListener('pointercancel',cancel);window.removeEventListener('blur',cancel)};
  },[onCustomize,dom]);
  return <Marker position={at} icon={dom.icon} keyboard={false} zIndexOffset={1000}/>;
}
