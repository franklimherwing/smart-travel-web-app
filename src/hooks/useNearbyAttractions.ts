import { useEffect, useMemo, useState } from 'react';
import { localAttractions, nearbyArea, type OnlineNearbyStatus } from '../utils/nearbyAttractions';
import { nearbyPublicLandmarks, type SavedPlace } from '../utils/placeDiscovery';
import type { UserPosition } from './useGeolocation';
import type { POI } from '../types/poi';

const setting='smarttravel-online-nearby-v1';
const cache = new Map<string,{places:SavedPlace[];expires:number}>();
export function useNearbyAttractions(position:UserPosition|null, guide:POI[], language:string){
  const [enabled,setEnabled]=useState(()=>{try{return localStorage.getItem(setting)==='1'}catch{return false}});
  const center=position&&position.accuracy<=1600?position:null;
  const area=enabled&&center?nearbyArea(center):null;
  const lat=area?.lat,lng=area?.lng;
  const key=area?`${language}:${lat}:${lng}`:'';
  const [result,setResult]=useState<{key:string;places:SavedPlace[];failed:boolean}|null>(null);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(lat===undefined||lng===undefined)return;
    const previous=cache.get(key);
    if(previous&&previous.expires>Date.now()){setResult({key,places:previous.places,failed:false});return;}
    const ctrl=new AbortController();
    const timeout=setTimeout(()=>ctrl.abort(),9000);
    let active=true;
    void nearbyPublicLandmarks({lat,lng},language,ctrl.signal).then(places=>{
      if(cache.size>=12){const oldest=cache.keys().next().value;if(oldest)cache.delete(oldest);}
      cache.set(key,{places,expires:Date.now()+20*60_000});
      if(active)setResult({key,places,failed:false});
    }).catch(()=>{if(active)setResult({key,places:[],failed:true})}).finally(()=>clearTimeout(timeout));
    return()=>{active=false;clearTimeout(timeout);ctrl.abort()};
  },[key,lat,lng,language,attempt]);
  const status:OnlineNearbyStatus=!key?'off':result?.key!==key?'loading':result.failed?'error':'ready';
  const places=useMemo(()=>{
    if(!center)return {all:[],extra:[]};
    return localAttractions(guide,key&&result?.key===key?result.places:[],center,language==='es');
  },[center,guide,key,result,language]);
  function update(value:boolean){
    try{localStorage.setItem(setting,value?'1':'0')}catch{/* Use the setting for this session. */}
    setEnabled(value);if(!value)setResult(null);
  }
  return {center,enabled,status,places,update,retry:()=>{setResult(null);setAttempt(v=>v+1)}};
}
