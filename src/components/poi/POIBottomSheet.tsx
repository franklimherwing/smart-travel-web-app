import { TravelIcon, categoryIcon } from '../TravelIcon';
import { categoryLabel, categoryOf } from '../../data/categories';
import { useEffect, useState } from 'react';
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
  if (language === 'es') return `Bienvenido a ${poi.nameEs ?? poi.name}. ${poi.shortDescriptionEs ?? poi.shortDescription} ${poi.longDescriptionEs ?? poi.longDescription} Datos interesantes: ${(poi.factsEs ?? poi.facts).join('. ')}. Disfruta explorando este lugar.`;
  return `Welcome to ${poi.name}! ${poi.shortDescription} Here's what makes this place special. ${poi.longDescription} A few quick things to notice: ${poi.facts.join('. ')}. Enjoy exploring!`;
}

export function POIBottomSheet({
  poi,
  position,
  nextPOI,
  previousPOI,
  destinationName,
  saved,
  onToggleSaved,
  onAskAI,
  onNextPOI,
  onPreviousPOI,
  onClose,
  tourActive = false,
  language = 'en',
  kidMode = false,
}: {
  poi: POI;
  position: UserPosition | null;
  nextPOI: POI | null;
  previousPOI: POI | null;
  destinationName: string;
  saved: boolean;
  onToggleSaved: () => void;
  onAskAI: () => void;
  onNextPOI: () => void;
  onPreviousPOI: () => void;
  onClose: () => void;
  tourActive?: boolean;
  language?: string;
  kidMode?: boolean;
}) {
  const [speaking, setSpeaking] = useState(false);
  const [loadingSpeech, setLoadingSpeech] = useState(false);
  const [notice, setNotice] = useState('');
  const [expanded, setExpanded] = useState(false);
  const [speechError, setSpeechError] = useState(false);
  const feedbackKey = `smarttravel-feedback:${poi.id}:${Array.from(poi.longDescription).reduce((a,ch)=>((a*31+ch.charCodeAt(0))|0),0)}`;
  const [feedback,setFeedback]=useState<string>(()=>localStorage.getItem(feedbackKey)||'');
  const spanishMissing = language === 'es' && (!poi.nameEs?.trim() || !poi.shortDescriptionEs?.trim() || !poi.longDescriptionEs?.trim() || !poi.factsEs?.length);
  const displayName = language === 'es' ? (poi.nameEs?.trim() || poi.name) : poi.name;
  const rawShort = language === 'es' ? (poi.shortDescriptionEs?.trim() || poi.shortDescription) : poi.shortDescription;
  const rawLong = language === 'es' ? (poi.longDescriptionEs?.trim() || poi.longDescription) : poi.longDescription;
  const displayFacts = language === 'es' ? (poi.factsEs?.length ? poi.factsEs : poi.facts) : poi.facts;
  const displayShort = kidMode ? rawShort.split(/(?<=[.!?])\s+/)[0] : rawShort;
  const displayLong = kidMode ? rawLong.split(/(?<=[.!?])\s+/).slice(0,2).join(' ') : rawLong;
  const distance = position ? distanceMeters(position.lat, position.lng, poi.lat, poi.lng) : null;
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
    const text = buildNarration(poi, language);
    speakInstantNarration(text, () => setSpeaking(false), language, progress);
  }, [language]);

  useEffect(() => {
    if (!speaking || tourActive) return;
    const text = buildNarration(poi, language);
    speakInstantNarration(text, () => setSpeaking(false), language);
  }, [poi.id]);

  const listen = async () => {
    if (speaking) {
      stopNaturalNarration();
      window.speechSynthesis?.cancel();
      setSpeaking(false);
      return;
    }

    const text = buildNarration(poi, language);
    if (!('speechSynthesis' in window)) { setNotice(language==='es'?'Audio no disponible en este navegador.':'Audio is unavailable in this browser.'); return; }
    setNotice('');
    setSpeechError(false);
    setSpeaking(true);
    setLoadingSpeech(true);
    speakInstantNarration(text, () => setSpeaking(false), language, 0, () => { setSpeechError(true); setNotice(language==='es'?'No se pudo iniciar el audio. Comprueba el volumen o prueba otro navegador.':'Audio could not start. Check your volume or try another browser.'); });
  };

  const directions = () => {
    if (!position) {
      setNotice(language==='es'?'GPS no disponible — necesitas tu ubicación para obtener indicaciones.':'GPS unavailable — directions need your location.');
      return;
    }
    const url = `https://www.google.com/maps/dir/?api=1&destination=${poi.lat},${poi.lng}&travelmode=walking`;
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened) setNotice(language==='es'?'Permite ventanas emergentes para abrir las indicaciones.':'Allow pop-ups to open directions.');
  };

  return (
    <motion.section
      className="poi-sheet"
      initial={{ y: '110%' }}
      animate={{ y: 0 }}
      exit={{ y: '110%' }}
      transition={{ type: 'spring', stiffness: 360, damping: 34 }}
      aria-label={`Details for ${poi.name}`}
    >
      <div className="sheet-handle" />
      <button className={`favorite-corner ${saved ? "saved" : ""}`} onClick={onToggleSaved} aria-pressed={saved} aria-label={saved ? "Remove from favorites" : "Add to favorites"}><TravelIcon name="star" solid={saved}/></button>
      <button className="sheet-close" onClick={onClose} aria-label="Close place details"><TravelIcon name="close"/></button>

      <div className="poi-title-row">
        <div className="poi-hero-icon" aria-hidden="true"><TravelIcon name={categoryIcon(categoryOf(poi))}/></div>
        <div>
          <span className="poi-category">{categoryLabel(categoryOf(poi), language)}</span>
          <h2>{displayName}</h2>
          <p className="poi-distance">
            {distance !== null ? formatDistance(distance, language) : (language === 'es' ? 'Distancia disponible con GPS' : 'Distance available with GPS')}
            {walkMinutes ? (language === 'es' ? ` · aprox. ${walkMinutes} min caminando` : ` · about ${walkMinutes} min walk`) : ''}
          </p>
        </div>
      </div>


      {(previousPOI || nextPOI) && <div className="poi-skip-nav">
        <button onClick={onPreviousPOI} disabled={!previousPOI} aria-label={language==='es'?'Lugar anterior':'Previous place'}><TravelIcon name="left"/></button>
        <span>{language==='es'?'Cambiar lugar':'Switch place'}</span>
        <button onClick={onNextPOI} disabled={!nextPOI} aria-label={language==='es'?'Siguiente lugar':'Next place'}><TravelIcon name="right"/></button>
      </div>}

      <p className="poi-description">{displayShort} {spanishMissing&&<small className="english-only-badge">{t(language,'englishOnly')}</small>}</p>

      <div className="poi-actions four">
        <button onClick={listen} aria-live="polite" aria-busy={loadingSpeech} className={speaking ? 'listening' : ''}>
          <TravelIcon name={loadingSpeech?'loading':speaking?'stop':'headphones'}/>
          <strong>{loadingSpeech ? (language === 'es' ? 'Cargando audio…' : 'Loading audio…') : speaking ? (language === 'es' ? 'Reproduciendo · detener' : 'Playing · stop') : speechError ? (language === 'es' ? 'Reintentar audio' : 'Retry audio') : (language === 'es' ? 'Escuchar' : 'Listen')}</strong>
        </button>
        <button onClick={() => setExpanded(value => !value)}>
          <TravelIcon name="book"/>
          <strong>{expanded ? (language === 'es' ? 'Menos' : 'Less') : (language === 'es' ? 'Historia' : 'Full Story')}</strong>
        </button>
        <button onClick={onAskAI}>
          <TravelIcon name="spark"/>
          <strong>{language === 'es' ? 'Preguntar IA' : 'Ask AI'}</strong>
        </button>
        <button onClick={directions}>
          <TravelIcon name="external"/>
          <strong>{language === 'es' ? 'Cómo llegar' : 'Directions'}</strong>
        </button>
      </div>

      {notice && <p className="poi-notice" role="status">{notice}</p>}

      {expanded && (
        <motion.div className="poi-story" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h3>{language === 'es' ? 'La historia' : 'The story'}</h3>
          <p>{displayLong}</p>
          <h3>{language === 'es' ? 'Datos interesantes' : 'Quick facts'}</h3>
          {displayFacts.length ? <ul>{displayFacts.map(fact => <li key={fact}>{fact}</li>)}</ul> : <p>{language === 'es' ? 'No hay datos disponibles.' : 'No facts available.'}</p>}
          {kidMode && displayFacts[0] && <><h3>{t(language,'kidFact')}</h3><p>{displayFacts[0]}</p></>}<div className="story-feedback"><span>{t(language,'storyHelpful')}</span><button className={feedback==='up'?'active':''} onClick={()=>{localStorage.setItem(feedbackKey,'up');setFeedback('up')}} aria-label={language==='es'?'Sí, útil':'Helpful'}><TravelIcon name="like"/></button><button className={feedback==='down'?'active':''} onClick={()=>{localStorage.setItem(feedbackKey,'down');setFeedback('down')}} aria-label={language==='es'?'No fue útil':'Not helpful'}><TravelIcon name="like" reversed/></button>{feedback&&<small>{t(language,'thanksFeedback')}</small>}</div><h3>{language === 'es' ? 'Fuentes' : 'Sources'}</h3>
          <div className="poi-sources">
            {poi.sources.map(source => (
              <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label} ↗</a>
            ))}
          </div>
        </motion.div>
      )}



      {nextPOI && (
        <button className="next-stop-card next-stop-button" onClick={onNextPOI}>
          <TravelIcon name="pin"/>
          <div>
            <small>{language === 'es' ? 'PRÓXIMA PARADA CERCANA' : 'NEXT NEARBY STOP'}</small>
            <strong>{language === 'es' && nextPOI.nameEs ? nextPOI.nameEs : nextPOI.name}</strong>
            <em>{language === 'es' ? 'Toca para ir allí y abrir su historia' : 'Tap to fly there and open its story'}</em>
          </div>
          <TravelIcon name="right"/>
        </button>
      )}

      <div className="poi-meta">
        {position && <span><TravelIcon name="pin"/> {language === 'es' ? 'Radio de aviso' : 'Trigger radius'}: {poi.triggerRadius} m</span>}
        <span><TravelIcon name="all"/> {destinationName}</span>
      </div>
    </motion.section>
  );
}
