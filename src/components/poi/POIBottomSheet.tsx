import {safeFacts,tr} from '../../utils/familyGuide';
import type {Lang} from '../../utils/dayCards';
import { wikiAudioExcerpt } from '../../utils/wikiLandmarkResearch';
import { TravelIcon, categoryIcon } from '../TravelIcon';
import { categoryLabel, categoryOf } from '../../data/categories';
import { useLandmarkPhoto } from '../../hooks/useLandmarkPhoto';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { POI } from '../../types/poi';
import type { UserPosition } from '../../hooks/useGeolocation';
import { t } from '../../i18n';
import { getNarrationProgress, speakInstantNarration, stopNaturalNarration } from '../../services/naturalTTS';

function distanceMeters(aLat:number, aLng:number, bLat:number, bLng:number) {
  const R = 6371000;
  const toRad = (v:number) => v * Math.PI / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const x = Math.sin(dLat/2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng/2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1-x));
}

function formatDistance(meters:number,language:string) {
  if (meters < 1000) return language==='es' ? `${Math.round(meters)} m` : `${Math.round(meters)} m away`;
  const value=(meters/1000).toFixed(meters<10000?1:0);
  return language==='es' ? `${value} km` : `${value} km away`;
}

function buildNarration(poi: POI, language:string) {
  if(poi.wikiResearch?.extract){
    const es=poi.wikiResearch.language==='es';
    return `${poi.name}. ${es?'Según Wikipedia':'From Wikipedia'}. ${wikiAudioExcerpt(poi.wikiResearch)}`;
  }
  if (language === 'es') return `Bienvenido a ${poi.nameEs ?? poi.name}. ${poi.shortDescriptionEs ?? poi.shortDescription} ${poi.longDescriptionEs ?? poi.longDescription} Datos interesantes: ${(poi.factsEs ?? poi.facts).join('. ')}. Disfruta explorando este lugar.`;
  return `Welcome to ${poi.name}! ${poi.shortDescription} Here's what makes this place special. ${poi.longDescription} A few quick things to notice: ${poi.facts.join('. ')}. Enjoy exploring!`;
}

export function POIBottomSheet({
  poi,
  position,
  origin,
  onCamera,
  nextPOI,
  previousPOI,
  destinationName,
  saved,
  onToggleSaved,
  onAskAI,
  onNextPOI,
  onPreviousPOI,
  onClose,
  onDirections,
  tourActive = false,
  language = 'en',
  kidMode = false,
}: {
  poi: POI;
  position: UserPosition | null;
  origin?: {lat:number;lng:number};
  onCamera?:()=>void;
  nextPOI: POI | null;
  previousPOI: POI | null;
  destinationName: string;
  saved: boolean;
  onToggleSaved: () => void;
  onAskAI: () => void;
  onNextPOI: () => void;
  onPreviousPOI: () => void;
  onClose: () => void;
  onDirections: () => void;
  tourActive?: boolean;
  language?: string;
  kidMode?: boolean;
}) {
  const photo=poi.imageUrl; // Bundled/licensed POI photos only; no live Wikipedia lookup.
  const swipe=useRef<{x:number;y:number}|null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [loadingSpeech, setLoadingSpeech] = useState(false);
  const [notice, setNotice] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [speechError, setSpeechError] = useState(false);
  const feedbackKey = `smarttravel-feedback:${poi.id}:${Array.from(poi.longDescription).reduce((a,ch)=>((a*31+ch.charCodeAt(0))|0),0)}`;
  const [feedback,setFeedback]=useState<string>(()=>localStorage.getItem(feedbackKey)||'');
  const speechLang = poi.wikiResearch?.language??language;
  const spanishMissing = poi.wikiResearch?.language!=='es' && language === 'es' && (!poi.nameEs?.trim() || !poi.shortDescriptionEs?.trim() || !poi.longDescriptionEs?.trim() || !poi.factsEs?.length);
  const displayName = language === 'pt' ? poi.namePt??poi.name : language === 'es' ? (poi.nameEs?.trim() || poi.name) : poi.name;
  const shortWiki=poi.wikiResearch?.extract?wikiAudioExcerpt(poi.wikiResearch):'';
  const rawShort = shortWiki || (language==='pt'?poi.shortDescriptionPt??poi.shortDescription:language === 'es' ? (poi.shortDescriptionEs?.trim() || poi.shortDescription) : poi.shortDescription);
  const rawLong = poi.story?.[language as Lang]??(language==='pt'?poi.longDescriptionPt??poi.longDescription:language === 'es' ? (poi.longDescriptionEs?.trim() || poi.longDescription) : poi.longDescription);
  const guideLang:Lang=language==="es"?"es":language==="pt"?"pt":"en";
  const verifiedFacts=safeFacts(poi,guideLang);
  const displayFacts = language==='pt'?poi.factsPt??poi.facts:language === 'es' ? (poi.factsEs?.length ? poi.factsEs : poi.facts) : poi.facts;
  const displayShort = kidMode ? rawShort.split(/(?<=[.!?])\s+/)[0] : rawShort;
  const displayLong = kidMode ? rawLong.split(/(?<=[.!?])\s+/).slice(0,2).join(' ') : rawLong;
  const mission=language==='es'?'Encuentra un detalle de esta guía. ¿Puedes describirlo?':language==='pt'?'Encontre um detalhe deste guia. Você consegue descrevê-lo?':'Find a detail from this guide. Can you describe it?';
  const kidNarration=displayShort+' '+displayLong+' '+mission;
  const from=position??origin;
  const distance = from ? distanceMeters(from.lat, from.lng, poi.lat, poi.lng) : null;
  const walkMinutes = distance !== null && distance < 50000 ? Math.max(1, Math.round(distance / 80)) : null;

  useEffect(() => {
    const handler = (event: Event) => {
      const state = (event as CustomEvent<{active:boolean;loading:boolean}>).detail;
      setSpeaking(state.active);
      setLoadingSpeech(state.active && state.loading);
    };
    window.addEventListener('smarttravel-speech-state', handler);
    return () => window.removeEventListener('smarttravel-speech-state', handler);
  }, []);

  useEffect(() => {
    setNotice('');
    setExpanded(false);
    setFeedback(localStorage.getItem(feedbackKey)||'');
  }, [poi.id,feedbackKey]);


  useEffect(() => {
    if (!speaking) return;
    const progress = getNarrationProgress();
    const text = kidMode?kidNarration:(poi.story?.[language as 'en'|'es'|'pt']??buildNarration(poi, language));
    speakInstantNarration(text, () => setSpeaking(false), speechLang, progress);
  }, [language]);

  useEffect(() => {
    if (!speaking || tourActive) return;
    const text = kidMode?kidNarration:(poi.story?.[language as 'en'|'es'|'pt']??buildNarration(poi, language));
    speakInstantNarration(text, () => setSpeaking(false), speechLang);
  }, [poi.id]);

  const listen = async () => {
    if (speaking) {
      stopNaturalNarration();
      window.speechSynthesis?.cancel();
      setSpeaking(false);
      return;
    }

    const text = kidMode?kidNarration:(poi.story?.[language as 'en'|'es'|'pt']??buildNarration(poi, language));
    if (!('speechSynthesis' in window)) { setNotice(language==='es'?'Audio no disponible en este navegador.':'Audio is unavailable in this browser.'); return; }
    setNotice('');
    setSpeechError(false);
    setSpeaking(true);
    setLoadingSpeech(true);
    speakInstantNarration(text, () => setSpeaking(false), speechLang, 0, () => { setSpeechError(true); setNotice(language==='es'?'No se pudo iniciar el audio. Comprueba el volumen o prueba otro navegador.':'Audio could not start. Check your volume or try another browser.'); });
  };

  return (
    <motion.section
      className="poi-sheet"
      initial={{ y: '110%' }}
      animate={{ y: 0 }}
      exit={{ y: '110%' }}
      transition={{ type: 'spring', stiffness: 360, damping: 34 }}
      aria-label={language==='es'?'Detalles de '+displayName:'Details for '+displayName}
      onTouchStart={e=>{swipe.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}}
      onTouchEnd={e=>{const start=swipe.current;swipe.current=null;if(!start)return;const x=e.changedTouches[0].clientX-start.x,y=e.changedTouches[0].clientY-start.y;if(y>80&&Math.abs(y)>Math.abs(x)*1.5&&e.currentTarget.querySelector(".simple-card-scroll")?.scrollTop===0){onClose();return}if(Math.abs(x)>60&&Math.abs(x)>Math.abs(y)*1.5){if(x<0&&nextPOI)onNextPOI();if(x>0&&previousPOI)onPreviousPOI()}}}
    >
      <button className="sheet-close" onClick={onClose} aria-label={language==='es'?'Cerrar detalles':'Close place details'}><TravelIcon name="close"/></button>
      <div className="simple-card-scroll">
      <div className="simple-card-photo">{photo||poi.imageUrl?<img src={photo??poi.imageUrl} alt={displayName} referrerPolicy="no-referrer"/>:<div className="simple-photo-placeholder"><TravelIcon name={categoryIcon(categoryOf(poi))}/></div>}</div>
      {poi.photoCredit&&<p className="map-photo-credit">{poi.photoCredit.author} · <a href={poi.photoCredit.source} target="_blank" rel="noreferrer">Wikimedia Commons</a> · <a href={poi.photoCredit.licenseUrl} target="_blank" rel="noreferrer">{poi.photoCredit.license}</a></p>}
      <div className="simple-card-body">
      <h2>{displayName}</h2><p className="poi-distance">{distance!==null?formatDistance(distance,language):(language==='es'?'Distancia con GPS':'Distance with GPS')}{walkMinutes?` · ~${walkMinutes} min`:''}{poi.price&&poi.priceVerification&&<> · <span className={poi.price==='FREE'?'map-price-free':''}>{poi.price==='FREE'&&language==='es'?'GRATIS':poi.price}</span></>}{poi.openingHours&&poi.hoursVerification&&<> · {poi.openingHours}</>}</p>{poi.priceVerification&&poi.price&&<p className="simple-note"><a href={poi.priceVerification.url} target="_blank" rel="noreferrer">{tr(guideLang,"Price source","Fuente de precio","Fonte do preço")} · {poi.priceVerification.checked}</a></p>}{poi.hoursVerification&&poi.openingHours&&<p className="simple-note"><a href={poi.hoursVerification.url} target="_blank" rel="noreferrer">{tr(guideLang,"Hours source","Fuente de horario","Fonte do horário")} · {poi.hoursVerification.checked}</a></p>}
      {!!verifiedFacts.length&&<details className="kid-mission"><summary>{tr(guideLang,"Did you know?","¿Sabías que?","Sabia que?")}</summary><ul>{verifiedFacts.map((fact,i)=><li key={i}>{fact}</li>)}</ul><div className="poi-sources">{poi.sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label}</a>)}</div></details>}
      {!!displayFacts.length&&<div className="simple-card-facts"><h3>{poi.placeKind==='coffee'||poi.placeKind==='gelato'?(language==='es'?'BEBERÁS / PROBARÁS':'YOU WILL DRINK / TASTE'):categoryOf(poi)==='food'?(language==='es'?'COMERÁS':'YOU WILL EAT'):(language==='es'?'VERÁS':'YOU WILL SEE')}</h3><ul>{displayFacts.slice(0,5).map((fact,i)=><li key={i}>{fact}</li>)}</ul></div>}
      {(!poi.story||spanishMissing||shortWiki)&&<p className="poi-description">{displayShort}{shortWiki&&<> · <a href={poi.wikiResearch!.article} target="_blank" rel="noreferrer">Wikipedia</a></>} {(spanishMissing||(language==="pt"&&!poi.story?.pt&&!poi.longDescriptionPt))&&<small className="english-only-badge">{t(language,'englishOnly')}</small>}</p>}
      {(poi.localTip||poi.localTipEs)&&<aside className="map-local-tip"><strong>{language==='es'?'Consejo local':'Local tip'}</strong><p>{language==='es'?poi.localTipEs??poi.localTip:poi.localTip}</p></aside>}
      <p className="poi-story">{displayLong}</p>{kidMode&&<div className="kid-mission"><h3>{language==='es'?'Misión de exploración':language==='pt'?'Missão de exploração':'Explorer mission'}</h3><p>{mission}</p>{displayFacts[0]&&<details><summary>{language==='es'?'Pregunta: ¿qué detalle hace especial este lugar?':language==='pt'?'Pergunta: qual detalhe torna este lugar especial?':'Trivia: what makes this place special?'}</summary><p>{displayFacts[0]}</p></details>}</div>}
      <div className="simple-card-actions">{onCamera&&<button onClick={onCamera}><TravelIcon name="camera"/>{language==='es'?'Cámara':'Camera'}</button>}<button onClick={()=>setExpanded(v=>!v)}>{expanded?(language==='es'?'Menos':'Less'):(language==='es'?'Historia completa':'Full story')}</button><button onClick={onAskAI}>{language==='es'?'Preguntar IA':'Ask AI'}</button><button onClick={onToggleSaved} aria-pressed={saved} aria-label={saved?(language==='es'?'Quitar de guardados':'Remove from saved'):(language==='es'?'Guardar lugar':'Save place')}><TravelIcon name="star" solid={saved}/></button></div>
      {notice && <p className="poi-notice" role="status">{notice}</p>}

      {expanded && (
        <motion.div className="poi-story" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h3>{language === 'es' ? 'La historia' : 'The story'}</h3>
          {poi.wikiResearch?.extract?<><p className="poi-wiki-extract" lang={poi.wikiResearch.language}>{poi.wikiResearch.extract}</p>
            <p className="poi-source-credit"><a href={poi.wikiResearch.article} target="_blank" rel="noreferrer">{language==='es'?'Leer el artículo y sus referencias':'Read the full article and references'}</a> · Wikipedia · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a></p></>:<p>{displayLong}</p>}
          {(!poi.wikiResearch||displayFacts.length>0)&&<h3>{language === 'es' ? 'Datos interesantes' : 'Quick facts'}</h3>}
          {displayFacts.length ? <ul>{displayFacts.map(fact => <li key={fact}>{fact}</li>)}</ul> : !poi.wikiResearch&&<p>{language === 'es' ? 'No hay datos disponibles.' : 'No facts available.'}</p>}
          {kidMode && displayFacts[0] && <><h3>{t(language,'kidFact')}</h3><p>{displayFacts[0]}</p></>}<div className="story-feedback"><span>{t(language,'storyHelpful')}</span><button className={feedback==='up'?'active':''} onClick={()=>{localStorage.setItem(feedbackKey,'up');setFeedback('up')}} aria-label={language==='es'?'Sí, útil':'Helpful'}><TravelIcon name="like"/></button><button className={feedback==='down'?'active':''} onClick={()=>{localStorage.setItem(feedbackKey,'down');setFeedback('down')}} aria-label={language==='es'?'No fue útil':'Not helpful'}><TravelIcon name="like" reversed/></button>{feedback&&<small>{t(language,'thanksFeedback')}</small>}</div><h3>{language === 'es' ? 'Fuentes' : 'Sources'}</h3>
          <div className="poi-sources">
            {poi.sources.map(source => (
              <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a>
            ))}
          </div>
        </motion.div>
      )}



      </div>
      </div>
      <footer className="simple-card-footer">      <button className="simple-primary" onClick={onDirections}>{language==='es'?'IR':'GO'}</button>
      <div className="simple-card-actions">
        <button onClick={listen} aria-live="polite" aria-busy={loadingSpeech}><TravelIcon name={loadingSpeech?'loading':speaking?'stop':'headphones'}/>{loadingSpeech?(language==='es'?'Cargando…':'Loading…'):speaking?(language==='es'?'Detener':'Stop'):(language==='es'?'Escuchar':'Listen')}</button>
        <button onClick={onNextPOI} disabled={!nextPOI}>{language==='es'?'Siguiente lugar':'Next place'}<TravelIcon name="chevron"/></button>
      </div>
      </footer>
    </motion.section>
  );
}
