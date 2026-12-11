import {useEffect,useState} from 'react';
export function OfflineStatus(){
 const [online,setOnline]=useState(navigator.onLine);
 const [status,setStatus]=useState('Not checked');
 useEffect(()=>{const update=()=>setOnline(navigator.onLine);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{window.removeEventListener('online',update);window.removeEventListener('offline',update)}},[]);
 const check=async()=>{if(!('serviceWorker' in navigator)){setStatus('Offline storage unsupported');return}const worker=navigator.serviceWorker.controller;if(!worker){setStatus('Open the deployed app online and reload once.');return}setStatus('Checking…');const channel=new MessageChannel();const timer=setTimeout(()=>{channel.port1.close();setStatus('Could not verify offline cache')},4000);channel.port1.onmessage=e=>{clearTimeout(timer);channel.port1.close();setStatus(e.data?.ready?'App cache present — test in airplane mode':'Offline cache not ready')};worker.postMessage({type:'OFFLINE_STATUS'},[channel.port2])};
 return <div className="offline-status"><h3>Offline travel guide</h3><p>{online?'Online':'Offline'} · {status}</p><button onClick={check}>Check offline readiness</button><p><small>Open the deployed app while online, then test with airplane mode. Stories and itinerary are bundled locally. Maps, natural AI voice and live AI may require internet. Storage may be cleared by your device.</small></p></div>
}
