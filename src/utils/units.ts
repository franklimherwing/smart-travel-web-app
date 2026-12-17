import {useSyncExternalStore} from 'react';
export type Units='mi'|'km';
export function units(lang:string):Units {
 try {const v=localStorage.getItem('smarttravel-units-'+lang);if(v==='mi'||v==='km')return v}catch{}
 return lang==='en'?'mi':'km';
}
export function setUnits(lang:string,value:Units){localStorage.setItem('smarttravel-units-'+lang,value);window.dispatchEvent(new Event('smarttravel-units'))}
export function useUnits(lang:string){return useSyncExternalStore(cb=>{window.addEventListener('smarttravel-units',cb);return()=>window.removeEventListener('smarttravel-units',cb)},()=>units(lang))}
export function formatDistance(m:number,lang:string,spoken=false,override?:Units):string{
 const unit=override??units(lang), n=Math.max(0,m);
 if(unit==='mi'){
  if(n<160.9344)return Math.round(n/0.3048)+' '+(spoken?lang==='es'?'pies':lang==='pt'?'pés':'feet':'ft');
  return (n/1609.344).toFixed(n<1609.344?2:1)+' '+(spoken?lang==='en'?'miles':lang==='es'?'millas':'milhas':'mi');
 }
 if(n<1000)return Math.round(n)+' '+(spoken?lang==='en'?'meters':'metros':'m');
 return (n/1000).toFixed(1)+' '+(spoken?lang==='en'?'kilometers':lang==='es'?'kilómetros':'quilómetros':'km');
}
