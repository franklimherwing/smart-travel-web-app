import { useEffect, useRef, useState } from 'react';
import { TravelIcon } from '../TravelIcon';
import { motion } from 'framer-motion';
import { speakInstantNarration, stopNaturalNarration } from '../../services/naturalTTS';

// Re-encode on the device; avoids uploading original metadata, including GPS EXIF.
async function preparePhoto(file:File):Promise<string>{
  if(file.size>35*1024*1024)throw new Error('size');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();
    img.src=url;
    await img.decode();
    if(!img.naturalWidth||!img.naturalHeight)throw new Error('decode');
    const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('decode');
    ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    for(const quality of [.84,.72,.58,.42]){
      const photo=canvas.toDataURL('image/jpeg',quality);
      if(photo.startsWith('data:image/jpeg;base64,')&&photo.length<=1_000_000)return photo;
    }
    throw new Error('size');
  }finally{URL.revokeObjectURL(url)}
}

export function CameraGuide({onClose,language='en',destination}:{onClose:()=>void;language?:string;destination:string}){
  const es=language==='es';
  const capture=useRef<HTMLInputElement>(null),gallery=useRef<HTMLInputElement>(null),request=useRef<AbortController|null>(null),generation=useRef(0);
  const [photo,setPhoto]=useState(''),[question,setQuestion]=useState(''),[result,setResult]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[preparing,setPreparing]=useState(false);
  useEffect(()=>()=>{request.current?.abort();generation.current++;stopNaturalNarration()},[]);
  async function selectPhoto(e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];e.target.value='';
    if(!file)return;
    const token=++generation.current;request.current?.abort();setBusy(false);setPreparing(true);setError('');setResult('');setPhoto('');stopNaturalNarration();
    try{const img=await preparePhoto(file);if(token===generation.current)setPhoto(img)}
    catch{if(token===generation.current)setError(es?'No se pudo abrir la foto. Intenta tomar otra o elegir una imagen JPEG/PNG más pequeña.':'Could not open the photo. Try taking another or choosing a smaller JPEG/PNG image.')}
    finally{if(token===generation.current)setPreparing(false)}
  }
  async function analyze(){
    if(!photo||busy)return;
    if(!navigator.onLine){setError(es?'La cámara IA necesita conexión a internet.':'AI Camera needs an internet connection.');return}
    const controller=new AbortController();request.current?.abort();request.current=controller;setBusy(true);setError('');setResult('');
    const timeout=setTimeout(()=>controller.abort(),45000);
    try{
      const response=await fetch('/api/camera',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:photo,question:question.trim(),language,destination}),signal:controller.signal});
      const data=await response.json().catch(()=>({}));
      if(!response.ok||typeof data.text!=='string'||!data.text.trim()){
        const msg=response.status===503?(es?'El servicio de IA no está disponible. Intenta más tarde.':'The AI service is unavailable. Try again later.'):response.status===429?(es?'Demasiadas solicitudes. Intenta más tarde.':'Too many requests. Try again later.'):(es?'No se pudo analizar la foto. Vuelve a intentarlo.':'Could not analyze the photo. Try again.');
        throw new Error(msg);
      }
      if(request.current===controller)setResult(data.text.trim());
    }catch(err){
      if(request.current===controller)setError(controller.signal.aborted?(es?'El análisis tardó demasiado. Intenta de nuevo.':'Analysis timed out. Try again.'):(err instanceof Error?err.message:(es?'Error de conexión.':'Connection error.')));
    }finally{clearTimeout(timeout);if(request.current===controller){request.current=null;setBusy(false)}}
  }
  const clear=()=>{generation.current++;request.current?.abort();request.current=null;setBusy(false);setPreparing(false);setPhoto('');setResult('');setError('');stopNaturalNarration()};
  return <motion.section className="camera-guide ai-camera-panel" aria-label={es?'Cámara IA':'AI Camera'} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}>
    <header><div><h2>{es?'Cámara IA':'AI Camera'}</h2><small>{destination}</small></div><button aria-label={es?'Cerrar cámara':'Close camera'} onClick={onClose}><TravelIcon name="close"/></button></header>
    <div className="camera-body ai-camera-body">
      <input ref={capture} type="file" accept="image/*" capture="environment" onChange={selectPhoto} hidden aria-label={es?'Tomar foto':'Take photo'}/>
      <input ref={gallery} type="file" accept="image/*" onChange={selectPhoto} hidden aria-label={es?'Elegir foto':'Choose photo'}/>
      {photo?<div className="camera-preview"><img src={photo} alt={es?'Tu foto':'Your photo'}/><button className="simple-secondary" onClick={clear} aria-label={es?'Eliminar foto':'Remove photo'}><TravelIcon name="close"/></button></div>:<div className="camera-empty"><TravelIcon name="camera"/><p>{es?'¿Qué estás viendo? Fotografía un monumento, una placa, un menú o un lugar.':'What are you looking at? Photograph a landmark, a sign, a menu or a place.'}</p></div>}
      <div className="camera-pick-actions"><button className="simple-secondary" disabled={preparing||busy} onClick={()=>capture.current?.click()}><TravelIcon name="camera"/>{es?'Tomar foto':'Take photo'}</button><button className="simple-secondary" disabled={preparing||busy} onClick={()=>gallery.current?.click()}>{es?'Elegir foto':'Choose photo'}</button></div>
      {preparing&&<p role="status">{es?'Preparando foto…':'Preparing photo…'}</p>}
      {photo&&<><label className="camera-question">{es?'Pregunta (opcional)':'Question (optional)'}<textarea value={question} onChange={e=>setQuestion(e.target.value)} maxLength={400} rows={2} placeholder={es?'¿Qué es y cuál es su historia?':'What is this and what is its history?'}/></label>
      <p className="camera-privacy">{es?'Al analizar, se envía una copia reducida de tu foto y tu ciudad a OpenAI. Se necesita internet. Evita información personal.':'Analyze sends a resized copy of your photo and selected city to OpenAI. Internet required. Avoid personal information.'}</p><button className="simple-primary" disabled={busy||preparing} onClick={analyze}>{busy?(es?'Analizando…':'Analyzing…'):(es?'Analizar foto':'Analyze photo')}</button></>}
      {error&&<p role="alert" className="camera-error">{error}</p>}
      {result&&<article className="camera-result" aria-live="polite"><h3>{es?'Tu guía IA':'Your AI guide'}</h3><p>{result}</p><button className="simple-secondary" onClick={()=>speakInstantNarration(result,()=>undefined,language)}><TravelIcon name="speaker"/>{es?'Escuchar':'Listen'}</button></article>}
    </div>
  </motion.section>
}
