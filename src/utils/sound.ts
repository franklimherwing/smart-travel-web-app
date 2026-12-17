import {useSyncExternalStore} from 'react';
export type SoundMode='speaker'|'headphones'|'mute';
type Sound={mode:SoundMode;volume:number};
let settings:Sound={mode:'speaker',volume:.85};
try{const s=JSON.parse(localStorage.getItem('smarttravel-sound')||'null');if(s&&['speaker','headphones','mute'].includes(s.mode)&&Number.isFinite(s.volume))settings={mode:s.mode,volume:Math.min(1,Math.max(0,s.volume))}}catch{}
const listeners=new Set<()=>void>();
export const getSound=()=>settings;
export function subscribeSound(cb:()=>void){listeners.add(cb);return()=>{listeners.delete(cb)}}
export function setSound(p:Partial<Sound>){settings={...settings,...p};localStorage.setItem('smarttravel-sound',JSON.stringify(settings));listeners.forEach(f=>f())}
export const useSound=()=>useSyncExternalStore(subscribeSound,getSound);
let context:AudioContext|undefined;
export function unlockSound(){
 try{const C=window.AudioContext||(window as typeof window&{webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(C){context??=new C();void context.resume().catch(()=>{})}window.speechSynthesis?.resume()}catch{}
}
export async function testSound(){
 unlockSound();
 if(settings.mode==='mute'||settings.volume===0)return true;
 if(!context)return false;
 try{await Promise.race([context.resume(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('blocked')),1500))]);if(context.state!=='running')return false;
 const now=context.currentTime;[660,880].forEach((hz,i)=>{const o=context!.createOscillator(),g=context!.createGain();o.frequency.value=hz;o.connect(g);g.connect(context!.destination);const t=now+i*.14;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(settings.volume*.12,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.start(t);o.stop(t+.14)});return true}catch{return false}
}
