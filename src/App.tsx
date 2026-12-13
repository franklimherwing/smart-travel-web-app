import { createPortal } from 'react-dom';
import { useLandmarkResearch } from './hooks/useLandmarkResearch';
import { WalkDirectionsPicker } from './components/walk/WalkDirectionsPicker';
import { primeWalkAudio } from './components/walk/useWalkAudio';
import { wikiAudioExcerpt } from './utils/wikiLandmarkResearch';
import type { DayCard, Lang } from './utils/dayCards';
import { PrivateItinerary } from './components/PrivateItinerary';
import { europePOIs } from './data/europe-pois';
import { cityDetails, destinations, detectCity, exploreNext, type Destination as Demo } from './data/destinations';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { TravelMap } from './components/map/TravelMap';
import { POIBottomSheet } from './components/poi/POIBottomSheet';
import { GuideChat } from './components/ai/GuideChat';
import { TourOverview } from './components/tour/TourOverview';
import { DestinationPicker } from './components/DestinationPicker';
import { AudioControls } from './components/AudioControls';
import { TravelIcon } from './components/TravelIcon';
import { asMarker, highlightPlaces, placesAround, readPlaces, storePlaces, type SavedPlace } from './utils/placeDiscovery';
import { ExplorePanel } from './components/explore/ExplorePanel';
import { CameraGuide } from './components/camera/CameraGuide';
import { useGeolocation } from './hooks/useGeolocation';
import { useNearbyAttractions } from './hooks/useNearbyAttractions';
import { useNearbyNarration } from './hooks/useNearbyNarration';
import { useNearbyPOI } from './hooks/useNearbyPOI';
import { bostonPOIs } from './data/boston-pois';
import { romePOIs } from './data/rome-pois';
import { romeExploreResearch } from './data/rome-explore-research';
import { guatemalaCityPOIs, zacapaPOIs } from './data/guatemala-pois';
import { zacapaExtraPOIs } from './data/zacapa-extra-pois';
import { romeExpansionPOIs, guatemalaExpansionPOIs, zacapaExpansionPOIs } from './data/expansion-pois';
import { pauseNaturalNarration, resumeNaturalNarration, speakInstantNarration, stopNaturalNarration } from './services/naturalTTS';
import type { POI } from './types/poi';
import { withSpanishPOIs } from './data/spanish-pois';
import { categoryOf, type PlaceCategory } from './data/categories';
import { MapCategories, mapCategories } from './components/map/MapCategories';
import { markerLabel, markerOptions, type MarkerStyle } from './components/map/LocationMarker';
import { buildTour,bearingArrow,distanceKm,routeDistanceKm,walkingMinutes } from './utils/tour';
import { practicalInfo } from './data/practical-info';
import { t } from './i18n';

const GuidedWalk=lazy(()=>import('./components/walk/GuidedWalk').then(m=>({default:m.GuidedWalk})));

function landmarkCard(poi:POI,language:Lang):DayCard{
  const es=language==='es';
  const name=es?poi.nameEs??poi.name:poi.name;
  const source=poi.wikiResearch;
  const story=source?.extract||((es?poi.longDescriptionEs:undefined)??poi.longDescription);
  const note=source?.extract?((es?'Según Wikipedia. ':'From Wikipedia. ')+wikiAudioExcerpt(source)):((es?poi.shortDescriptionEs:undefined)??poi.shortDescription);
  return {id:poi.id,place:{name,address:name,coordinates:{latitude:poi.lat,longitude:poi.lng}},time:'',scheduled:null,meal:'',kind:'sight',booked:false,price:null,
    text:{arrivalStory:story,journeyFacts:[note],facts:es?poi.factsEs??poi.facts:poi.facts},
    photo:poi.imageUrl??null,note,oldIds:[]};
}

type ResumeData={demo:Demo;ids:string[];index:number;minutes:number};

function narrationText(poi: POI, language:string) {
  if (language === 'es') { const name=poi.nameEs ?? poi.name; const short=poi.shortDescriptionEs ?? poi.shortDescription; const long=poi.longDescriptionEs ?? poi.longDescription; const facts=poi.factsEs ?? poi.facts; return `Bienvenido a ${name}. ${short} ${long} Datos interesantes: ${facts.join('. ')}. Disfruta explorando este lugar.`; }
  return `Welcome to ${poi.name}! ${poi.shortDescription} Here's what makes this place special. ${poi.longDescription} A few quick things to notice: ${poi.facts.join('. ')}. Enjoy exploring!`;
}

export default function App() {
  const { position, error } = useGeolocation();
  const allPOIs = useMemo(() => withSpanishPOIs([...europePOIs, ...romePOIs, ...romeExploreResearch, ...romeExpansionPOIs, ...bostonPOIs, ...guatemalaCityPOIs, ...guatemalaExpansionPOIs, ...zacapaPOIs, ...zacapaExtraPOIs, ...zacapaExpansionPOIs]), []);
  const [gpsAlerts,setGpsAlerts]=useState(()=>localStorage.getItem('smarttravel-gps-alerts')!=='off');
  const [gpsRadius,setGpsRadius]=useState(()=>{const n=Number(localStorage.getItem('smarttravel-gps-radius'));return [50,100,200,300].includes(n)?n:100});
  const [showGpsSettings,setShowGpsSettings]=useState(false);
  const lastAlert=useRef<Record<string,number>>({});
  const nearbyPOI = useNearbyPOI(gpsAlerts?position:null, allPOIs,gpsRadius);
  useEffect(()=>{localStorage.setItem('smarttravel-gps-alerts',gpsAlerts?'on':'off');localStorage.setItem('smarttravel-gps-radius',String(gpsRadius))},[gpsAlerts,gpsRadius]);
  const [selectedPOI, setSelectedPOI] = useState<POI | null>(null);
  const [placeDirections,setPlaceDirections]=useState(false);
  const [placeWalk,setPlaceWalk]=useState<{card:DayCard;place:POI}|null>(null);
  const currentCity = useMemo(() => detectCity(position), [position]);
  const [viewedCity, setViewedCity] = useState<Demo | null>(null);
  const demo = viewedCity ?? currentCity ?? 'rome';
  const [preferredCity, setPreferredCity] = useState(() => localStorage.getItem('smarttravel-explore-next'));
  const [savedPlaces,setSavedPlaces]=useState(readPlaces);
  const [viewedPlace,setViewedPlace]=useState<SavedPlace|null>(null);
  const pinnedNext=savedPlaces.find(place=>place.id===preferredCity);
  const nextCity = exploreNext(currentCity, preferredCity);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [focusLocation, setFocusLocation] = useState(false);
  const [demoFocusKey, setDemoFocusKey] = useState(0);
  const [dismissedNearbyId, setDismissedNearbyId] = useState<string | null>(null);
  const [audioMode, setAudioMode] = useState(false);
  const [speechState, setSpeechState] = useState({active:false,paused:false,loading:false});
  const [language, setLanguage] = useState('en');
  const [voice, setVoice] = useState(() => localStorage.getItem('smarttravel-voice') || 'natural');
  const [autoNarratedId, setAutoNarratedId] = useState<string | null>(null);
  const [showItinerary,setShowItinerary]=useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [showExplore, setShowExplore] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreButton = useRef<HTMLButtonElement>(null);
  const moreMenu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!showMoreMenu) return;
    function closeOutside(event: PointerEvent) {
      if (!(event.target instanceof Node)) return;
      if (!moreButton.current?.contains(event.target) && !moreMenu.current?.contains(event.target)) setShowMoreMenu(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setShowMoreMenu(false);
      moreButton.current?.focus();
    }
    document.addEventListener('pointerdown', closeOutside, true);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [showMoreMenu]);
  const [chatPrompt, setChatPrompt] = useState('');
  const [showWelcome, setShowWelcome] = useState(() => localStorage.getItem('smarttravel-welcomed') !== '1');
  const [mapFilter, setMapFilter] = useState<PlaceCategory[]>(mapCategories);
  const [locationMarker,setLocationMarker]=useState<MarkerStyle>(()=>{const v=localStorage.getItem('smarttravel-location-marker');return v==='male'||v==='female'?v:'dot'});
  const markerDialog=useRef<HTMLDialogElement>(null);
  const showMarkerSettings=useCallback(()=>{if(!markerDialog.current?.open)markerDialog.current?.showModal()},[]);
  const setMarker=(style:MarkerStyle)=>{setLocationMarker(style);localStorage.setItem('smarttravel-location-marker',style);markerDialog.current?.close()};

  const [tourMinutes,setTourMinutes]=useState(30);
  const [showPractical,setShowPractical]=useState(false);
  const [darkMode,setDarkMode]=useState(()=>localStorage.getItem('smarttravel-theme')==='dark');
  const [kidMode,setKidMode]=useState(()=>localStorage.getItem('smarttravel-kid-mode')==='1');
  const [resumeData,setResumeData]=useState<ResumeData|null>(()=>{try{return JSON.parse(localStorage.getItem('smarttravel-active-tour')||'null')}catch{return null}});
  const [activeTour, setActiveTour] = useState<POI[]>([]);
  const [tourIndex, setTourIndex] = useState(-1);
  const tourIndexRef = useRef(-1);
  const [savedIds, setSavedIds] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('smarttravel-saved') || '[]'); } catch { return []; } });

  useEffect(() => { localStorage.setItem('smarttravel-saved', JSON.stringify(savedIds)); }, [savedIds]);
  useEffect(() => { const handler=(event:Event)=>setSpeechState((event as CustomEvent).detail); window.addEventListener('smarttravel-speech-state',handler); return()=>window.removeEventListener('smarttravel-speech-state',handler); }, []);
  useEffect(() => { localStorage.setItem('smarttravel-voice', voice); }, [voice]);
  useEffect(()=>localStorage.setItem('smarttravel-theme',darkMode?'dark':'light'),[darkMode]);
  useEffect(()=>localStorage.setItem('smarttravel-kid-mode',kidMode?'1':'0'),[kidMode]);
  useEffect(()=>{if(activeTour.length&&tourIndex>=0&&!viewedPlace&&demo!=='madrid')localStorage.setItem('smarttravel-active-tour',JSON.stringify({demo,ids:activeTour.map(p=>p.id),index:tourIndex,minutes:tourMinutes}))},[activeTour,tourIndex,demo,tourMinutes,viewedPlace]);

  const city = cityDetails(demo);
  const curatedPOIs = useMemo(() => demo === 'boston' ? allPOIs.filter(p=>p.id.startsWith('boston-')) : demo === 'guatemala' ? allPOIs.filter(p=>p.id.startsWith('gt-')) : demo === 'zacapa' ? allPOIs.filter(p=>p.id.startsWith('zacapa-')||p.id.startsWith('zx-')) : demo === 'rome' ? allPOIs.filter(p=>p.id.startsWith('rome-')||['colosseum','forum','pantheon','trevi','spanish-steps','navona','castel-sant-angelo','st-peters'].includes(p.id)) : allPOIs.filter(p=>p.id.startsWith(demo+'-')), [allPOIs,demo]);
  const es = language === 'es';
  const cityName = (id: Demo) => cityDetails(id)[es ? 'es' : 'en'];
  const destinationName = viewedPlace?.name ?? (demo === 'rome' ? (es ? 'Roma, Italia' : 'Rome, Italy') : city[es ? 'es' : 'en']);
  const lookupTarget=viewedPlace ?? (demo==='madrid'?city:null);
  const lookupKey=lookupTarget?`${lookupTarget.id}:${language}`:'';
  const [suggestions,setSuggestions]=useState<{key:string;pois:POI[];status:'loading'|'ready'|'error'}|null>(null);
  useEffect(()=>{
    if(!lookupTarget)return;
    const ctrl=new AbortController();
    const timeout=setTimeout(()=>ctrl.abort(),8500);
    setSuggestions({key:lookupKey,pois:[],status:'loading'});
    let active=true;
    void placesAround(lookupTarget,language,ctrl.signal).then(pois=>{
      if(active)setSuggestions({key:lookupKey,pois:highlightPlaces(pois,lookupTarget,es),status:'ready'});
    }).catch(()=>{if(active)setSuggestions({key:lookupKey,pois:[],status:'error'})}).finally(()=>clearTimeout(timeout));
    return()=>{active=false;clearTimeout(timeout);ctrl.abort()};
  },[lookupTarget,lookupKey,language,es]);
  const nearbyDiscovery=useNearbyAttractions(!viewedCity&&!viewedPlace&&!error?position:null,allPOIs,language);
  const initialPOIs=useMemo(()=>lookupTarget
    ? [...(viewedPlace?[asMarker(viewedPlace,es)]:[]),...(suggestions?.key===lookupKey?suggestions.pois:[])]
    : [...new Map([...curatedPOIs,...nearbyDiscovery.places.all].map(p=>[p.id,p])).values()],
    [lookupTarget,viewedPlace,es,suggestions,lookupKey,curatedPOIs,nearbyDiscovery.places.all]);

  const activePOIs=useLandmarkResearch(initialPOIs);
  const sheetPOI=selectedPOI?(activePOIs.find(p=>p.id===selectedPOI.id)??selectedPOI):null;
  const walkLang:Lang=es?'es':'en';
  const chosenLandmark=useMemo(()=>placeDirections&&sheetPOI?landmarkCard(sheetPOI,walkLang):null,[placeDirections,sheetPOI,walkLang]);
  const filteredPOIs = useMemo(() => activePOIs.filter(p => mapFilter.includes(categoryOf(p))), [activePOIs, mapFilter]);
  const selectedIndex = selectedPOI ? filteredPOIs.findIndex(p => p.id === selectedPOI.id) : -1;
  const previousPOI = selectedIndex > 0 ? filteredPOIs[selectedIndex - 1] : selectedIndex === 0 && filteredPOIs.length > 1 ? filteredPOIs[filteredPOIs.length - 1] : null;
  const nextPOI = selectedIndex >= 0 && filteredPOIs.length > 1 ? filteredPOIs[(selectedIndex + 1) % filteredPOIs.length] : null;

  const narrationPlaces=useMemo(()=>[...new Map([...allPOIs,...activePOIs].map(p=>[p.id,p])).values()],[allPOIs,activePOIs]);
  const nearbyBlocked = !!(showItinerary || placeWalk || selectedPOI || showTour || showExplore || showCamera || showChat || showPractical || showGpsSettings);
  const nearby = useNearbyNarration(narrationPlaces, error ? null : position, language, nearbyBlocked);
  const tourPOIs=lookupTarget?activePOIs:curatedPOIs;
  const tourStops = useMemo(() => buildTour(tourPOIs,tourMinutes), [tourPOIs,tourMinutes]);
  const routeKm=routeDistanceKm(activeTour.length?activeTour:tourStops);
  const routeWalk=walkingMinutes(routeKm);
  const info=viewedPlace?undefined:practicalInfo[demo as keyof typeof practicalInfo];

  const openTour = () => { stopNaturalNarration(); setSelectedPOI(null); setShowTour(true); };

  const startTour = () => {
    if (!tourStops.length) return;
    setShowTour(false);
    setActiveTour(tourStops);
    tourIndexRef.current = 0;
    setTourIndex(0);
    setSelectedPOI(tourStops[0]);
    setAudioMode(true);
    stopNaturalNarration();
    speakInstantNarration(narrationText(tourStops[0], language), () => undefined, language);
    setResumeData(null);
  };
  const advanceTour = () => {
    const current = tourIndexRef.current;
    if (current < 0 || !activeTour.length) return;
    const next = current + 1;
    if (next >= activeTour.length) { tourIndexRef.current = -1; setTourIndex(-1); setActiveTour([]); localStorage.removeItem('smarttravel-active-tour'); setSelectedPOI(null); return; }
    tourIndexRef.current = next;
    setTourIndex(next);
    setSelectedPOI(activeTour[next]);
    stopNaturalNarration();
    speakInstantNarration(narrationText(activeTour[next], language), () => undefined, language);
  };

  const resumeTour=()=>{if(!resumeData)return;setFocusLocation(false);setViewedPlace(null);const stops=resumeData.ids.map(id=>allPOIs.find(p=>p.id===id)).filter(Boolean) as POI[];if(!stops.length){localStorage.removeItem('smarttravel-active-tour');setResumeData(null);return}const index=Math.min(resumeData.index,stops.length-1);setViewedCity(resumeData.demo);setTourMinutes(resumeData.minutes);setActiveTour(stops);tourIndexRef.current=index;setTourIndex(index);setSelectedPOI(stops[index]);setResumeData(null);setDemoFocusKey(k=>k+1)};
  const dismissResume=()=>{localStorage.removeItem('smarttravel-active-tour');setResumeData(null)};
  const nextTourStop=tourIndex>=0?activeTour[Math.min(tourIndex+1,activeTour.length-1)]??null:null;
  const nextDistance=nextTourStop?(position?distanceKm(position,nextTourStop):(activeTour[tourIndex]?distanceKm(activeTour[tourIndex],nextTourStop):0)):0;
  const arrow=nextTourStop?(position?bearingArrow(position,nextTourStop):(activeTour[tourIndex]?bearingArrow(activeTour[tourIndex],nextTourStop):'→')):'→';

  const showNearby = !nearby.enabled && !nearby.failed && !viewedCity && !viewedPlace && nearbyPOI && !selectedPOI && dismissedNearbyId !== nearbyPOI.id;
  useEffect(()=>{if(!nearbyPOI||nearbyPOI.id===dismissedNearbyId)return;const id=nearbyPOI.id;const now=Date.now();if(now-(lastAlert.current[id]??0)<30*60*1000)return;lastAlert.current[id]=now;if(navigator.vibrate)navigator.vibrate(80)},[nearbyPOI?.id,dismissedNearbyId]);
  const switchLanguage = (nextLanguage:string) => {
    if (nextLanguage === language) return;
    setLanguage(nextLanguage);
  };
  useEffect(() => { document.documentElement.lang = language; }, [language]);

  useEffect(() => {
    if (nearby.enabled || showItinerary || placeWalk || !audioMode || viewedCity || viewedPlace || !nearbyPOI || autoNarratedId === nearbyPOI.id) return;
    setAutoNarratedId(nearbyPOI.id);
    speakInstantNarration(narrationText(nearbyPOI, language), () => undefined, language);
  }, [nearby.enabled, showItinerary, placeWalk, audioMode, nearbyPOI, autoNarratedId, language, viewedCity, viewedPlace]);

  const openDemo = (nextDemo: Demo | null, extra:SavedPlace|null=null) => {
    setFocusLocation(nextDemo === null && !extra);setViewedPlace(extra);
    nearby.stop(); stopNaturalNarration(); tourIndexRef.current = -1; setTourIndex(-1); setActiveTour([]); localStorage.removeItem('smarttravel-active-tour');
    setViewedCity(nextDemo); setMapFilter(mapCategories); setSelectedPOI(null); setShowChat(false); setShowTour(false); setShowExplore(false); setShowCamera(false); setDemoFocusKey(k => k + 1);
  };

  function chooseDestination(id:string){
    const builtin=destinations.find(place=>place.id===id);
    const extra=savedPlaces.find(place=>place.id===id);
    if(!builtin&&!extra)return;
    localStorage.setItem('smarttravel-explore-next',id);setPreferredCity(id);
    if(builtin)openDemo(builtin.id);else if(extra)openDemo(null,extra);
  }
  function addDestination(place:SavedPlace){
    const next=[place,...savedPlaces.filter(p=>p.id!==place.id)];
    if(next.length>100||!storePlaces(next))return false;
    setSavedPlaces(next);
    localStorage.setItem('smarttravel-explore-next',place.id);setPreferredCity(place.id);openDemo(null,place);
    return true;
  }

  return <main className={'app-shell '+(darkMode?'theme-dark':'')}>
    {showWelcome && <section className="welcome-card"><div className="welcome-icon">✦</div><h1>Smart AI Travel</h1><p>{language==='es'?'Tu guía para explorar a tu ritmo.':'Your guide for exploring at your own pace.'}</p><ul><li>{language==='es'?'Explora Roma, Ciudad de Guatemala y Zacapa.':'Explore Rome, Guatemala City, and Zacapa.'}</li><li>{language==='es'?'Toca un marcador para conocer su historia.':'Tap a marker to discover its story.'}</li><li>{language==='es'?'Pregunta al guía o inicia un tour de 30 minutos.':'Ask the guide or start a 30-minute tour.'}</li></ul><button onClick={()=>{localStorage.setItem('smarttravel-welcomed','1');setShowWelcome(false)}}>{language==='es'?'Comenzar a explorar':'Start exploring'}</button></section>}
    <TravelMap extraCenter={viewedPlace} focusLocation={focusLocation} position={position} onSelectPOI={setSelectedPOI} demo={demo} demoFocusKey={demoFocusKey} focusedPOI={selectedPOI} filteredPOIs={filteredPOIs} activeTour={activeTour} darkMode={darkMode} markerStyle={locationMarker} onMarkerCustomize={showMarkerSettings} es={es} />
    {resumeData&&<aside className="resume-banner"><span>{t(language,'resume',{name:t(language,'tourName',{city:destinationName}),n:resumeData.index+1})}</span><button onClick={resumeTour}>{t(language,'resumeAction')}</button><button onClick={dismissResume}>{t(language,'dismiss')}</button></aside>}
    <header className="top-bar" aria-label={t(language,'mapTools')}>
      <button className="icon-button solid-tool" aria-label={t(language,'cameraGuide')} onClick={()=>setShowCamera(true)}><TravelIcon name="camera"/></button>
      <AudioControls es={es} enabled={audioMode} onEnabled={value=>{setAudioMode(value);if(!value&&!nearby.enabled)stopNaturalNarration()}} voice={voice} onVoice={value=>{setVoice(value);if(value==='spanish')switchLanguage('es');else switchLanguage('en')}}/>
      <div className="location-pill location-pill--with-language">
        <div className="location-title"><span className="eyebrow">{es?'EXPLORANDO':'EXPLORING'}</span><strong title={destinationName}>{destinationName}</strong></div>
        <div className="header-language" role="group" aria-label={t(language,'guideLanguage')}>
          <button type="button" lang="en" aria-label="English" aria-pressed={!es} onClick={()=>switchLanguage('en')}>EN</button>
          <button type="button" lang="es" aria-label="Español" aria-pressed={es} onClick={()=>switchLanguage('es')}>ES</button>
        </div>
      </div>
    </header>
    <nav className="city-switcher" aria-label={es ? 'Destinos' : 'Destinations'}>
      <button className="city-chip city-chip--current" onClick={()=>openDemo(null)} disabled={!position} aria-current={currentCity !== null && demo === currentCity ? 'location' : undefined}>
        <TravelIcon name="pin"/><span><b>{currentCity ? cityName(currentCity) : (es ? 'Mi ubicación' : 'My location')}</b><small>{currentCity ? (es ? 'Ciudad actual' : 'Current city') : position ? (es ? 'Ver en el mapa' : 'Find me on the map') : (es ? 'Esperando GPS' : 'Waiting for GPS')}</small></span>
      </button>
      <button className="city-chip" onClick={()=>pinnedNext?openDemo(null,pinnedNext):openDemo(nextCity)} aria-current={(viewedPlace?.id??viewedCity)===(pinnedNext?.id??nextCity) ? 'location' : undefined}>
        <TravelIcon name="pin"/><span><b>{pinnedNext?.name??cityName(nextCity)}</b><small>{es?'Explorar después':'Explore next'}</small></span>
      </button>
      <button className="city-chip city-chip--more" aria-label={es?'Elegir próximo destino':'Choose next city'} aria-haspopup="dialog" aria-expanded={cityPickerOpen} onClick={()=>setCityPickerOpen(true)}><TravelIcon name="more"/></button>
    </nav>
    <DestinationPicker open={cityPickerOpen} onClose={()=>setCityPickerOpen(false)} language={language} current={currentCity} preferred={pinnedNext?.id??nextCity} saved={savedPlaces} guidePlaces={allPOIs} onChoose={chooseDestination} onAdd={addDestination}/>
    {lookupTarget&&suggestions?.key===lookupKey&&suggestions.status!=='ready'&&!selectedPOI&&!showItinerary&&<div className="destination-status" role="status">{suggestions.status==='loading'?(es?'Buscando lugares cercanos…':'Finding nearby places…'):(es?'El mapa está disponible. Los puntos cercanos no se pudieron cargar.':'Map available; nearby places couldn’t load.')}</div>}
    <MapCategories selected={mapFilter} onChange={setMapFilter} language={language}/>
    <dialog ref={markerDialog} className="location-marker-dialog" aria-labelledby="marker-style-title">
      <header><h2 id="marker-style-title">{es?'Icono de ubicación':'Location icon'}</h2><button className="app-close" aria-label={es?'Cerrar':'Close location icons'} onClick={()=>markerDialog.current?.close()}><TravelIcon name="close"/></button></header>
      {markerOptions.map((style,i)=><button type="button" key={style} aria-pressed={style===locationMarker} onClick={()=>setMarker(style)}><span aria-hidden="true">{['🔵','🚶‍♂️ 🎒','🚶‍♀️ 🎒'][i]}</span>{markerLabel(style,es)}</button>)}
    </dialog>
    {error && <div className="gps-note">{language==='es'?'Ubicación no disponible — los mapas de demostración siguen funcionando.':'Location unavailable — demo maps still work.'}</div>}
    <AnimatePresence>{showNearby && !showItinerary && <motion.section className="nearby-alert" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:18}}><button className="nearby-dismiss app-close" aria-label={es ? 'Cerrar aviso' : 'Dismiss nearby alert'} onClick={()=>setDismissedNearbyId(nearbyPOI.id)}><TravelIcon name="close"/></button><span className="nearby-icon">{nearbyPOI.emoji}</span><div className="nearby-copy"><small>{t(language,'nearby')}</small><strong>{language==='es'?(nearbyPOI.nameEs??nearbyPOI.name):nearbyPOI.name}</strong><p>{audioMode?(language==='es'?'El modo de audio narrará esta parada.':'Audio mode will narrate this stop.') : t(language,'hearStory')}</p></div><button className="nearby-open" onClick={()=>setSelectedPOI(nearbyPOI)}>{t(language,'open')}</button></motion.section>}</AnimatePresence>
    {!selectedPOI && !showChat && !showTour && !showExplore && !showCamera && !showItinerary && <section className="ai-dock">
      <div className="bottom-primary-actions">
        <button className="ask-me-button trip-home-button" onClick={()=>{setShowMoreMenu(false);stopNaturalNarration();setShowItinerary(true)}}><TravelIcon name="calendar"/><strong>{language==='es'?'Mi itinerario':'My Itinerary'}</strong></button>
        <button onClick={openTour}><TravelIcon name="clock"/> <strong>{tourMinutes} {t(language,'minutes')}</strong></button>
        <button aria-pressed={nearby.enabled} onClick={()=>{
          setShowMoreMenu(false);
          if (nearby.enabled) nearby.stop();
          else {
            setViewedCity(null);setViewedPlace(null);setFocusLocation(true);
            nearby.start();
          }
        }}><TravelIcon name="headphones"/> <strong>{es?'Cerca de mí':'Near Me'}</strong></button>
        <button ref={moreButton} className="more-button" aria-expanded={showMoreMenu} aria-controls="quick-more-menu" aria-label={es?'Más opciones':'More app options'} onClick={()=>{setShowMoreMenu(v=>!v)}}><TravelIcon name="more"/></button>
      </div>
      <div ref={moreMenu} id="quick-more-menu" className={`quick-more-menu ${showMoreMenu?'open':''}`}>
        <button onClick={()=>{setShowExplore(true);setShowMoreMenu(false)}}><TravelIcon name="pin"/> {es?'Explorar':'Explore'}</button>
        {info&&<button onClick={()=>{setShowPractical(true);setShowMoreMenu(false)}}><TravelIcon name="info"/> {t(language,'goodToKnow')}</button>}<button onClick={()=>{setShowGpsSettings(true);setShowMoreMenu(false)}}><TravelIcon name="pin"/> {language==='es'?'Alertas GPS':'GPS alerts'}</button><button onClick={()=>{setShowChat(true);setShowMoreMenu(false)}}><TravelIcon name="spark"/> {language==='es'?'Pregúntame':'Ask Me'}</button>
        <button onClick={()=>{setChatPrompt(language==='es'?'Cuéntame una historia sobre este lugar.':'Tell me a story about this place.');setShowChat(true);setShowMoreMenu(false)}}><TravelIcon name="book"/> {language==='es'?'Cuéntame una historia':'Tell me a story'}</button>
        <button onClick={()=>{setDarkMode(v=>!v);setShowMoreMenu(false)}}><TravelIcon name="moon"/> {t(language,'darkMode')}: {darkMode?t(language,'yes'):t(language,'no')}</button><button onClick={()=>{setKidMode(v=>!v);setShowMoreMenu(false)}}><TravelIcon name="child"/> {t(language,'kidMode')}: {kidMode?t(language,'yes'):t(language,'no')}</button><button onClick={()=>{setShowCamera(true);setShowMoreMenu(false)}}><TravelIcon name="camera"/> {t(language,'cameraAI')}</button>
      </div>
    </section>}
    {!nearbyBlocked && (nearby.enabled || nearby.failed) && <section className="nearby-player" aria-label={es ? 'Audio cercano' : 'Nearby audio'}>
      <div role="status">
        {nearby.photo && <img className="nearby-photo" src={nearby.photo} referrerPolicy="no-referrer" alt={nearby.current?.name ?? ''}/>}
        <small>{es ? 'Cerca de mí · 3 millas' : 'Near Me · 3 miles'}</small>
        <strong>{nearby.failed ? (es ? 'Pulsa Cerca de mí para volver a intentar' : 'Tap Near Me to retry audio')
          : error ? (es ? 'Activa la ubicación para continuar' : 'Allow location access to continue')
          : nearby.current ? (es ? nearby.current.nameEs ?? nearby.current.name : nearby.current.name)
          : position ? (es ? 'Buscando más historias mientras caminas' : 'Looking for more places as you walk')
          : (es ? 'Esperando tu ubicación…' : 'Waiting for your location…')}</strong>
      </div>
      <div className="nearby-player-actions">
        {nearby.current && <button type="button" disabled={speechState.loading || nearby.mediaState === 'loading'} aria-label={(nearby.mediaState === 'paused' || speechState.paused) ? (es ? 'Continuar narración' : 'Resume narration') : (es ? 'Pausar narración' : 'Pause narration')} onClick={()=>nearby.togglePlayback(speechState.paused)}><TravelIcon name={nearby.mediaState === 'paused' || speechState.paused ? 'play' : 'pause'}/></button>}
        {nearby.enabled && <button type="button" aria-label={es ? 'Cambiar velocidad de narración' : 'Change narration speed'} onClick={nearby.changeRate}>{nearby.rate}×</button>}
        <button type="button" aria-label={nearby.failed ? (es ? 'Cerrar aviso' : 'Dismiss audio message') : (es ? 'Detener narración' : 'Stop narration')} onClick={nearby.stop}><TravelIcon name={nearby.failed ? 'close' : 'stop'}/></button>
      </div>
    </section>}
    {!nearby.enabled && speechState.active && <button className="global-speech-control" aria-label={speechState.paused ? (language==='es'?'Continuar narración':'Resume narration') : (language==='es'?'Pausar narración':'Pause narration')} onClick={()=>speechState.paused?resumeNaturalNarration():pauseNaturalNarration()}><TravelIcon name={speechState.paused?'play':'pause'}/></button>}
    {tourIndex>=0&&nextTourStop&&!showTour&&<aside className="next-stop-strip"><b>{arrow}</b><div><small>{t(language,'nextStop')} · {nextDistance.toFixed(1)} km · {t(language,'routeInfo')}: {routeKm.toFixed(1)} km · {t(language,'walkTime',{n:routeWalk})}</small><strong>{language==='es'?(nextTourStop.nameEs??nextTourStop.name):nextTourStop.name}</strong></div><button onClick={()=>setSelectedPOI(nextTourStop)}>{t(language,'details')}</button></aside>}
    {showGpsSettings&&<section className="practical-panel itinerary-panel"><header><h2>{language==='es'?'Alertas GPS':'GPS alerts'}</h2><button className="app-close" aria-label={es ? 'Cerrar' : 'Close'} onClick={()=>setShowGpsSettings(false)}><TravelIcon name="close"/></button></header><div className="practical-body"><label><input type="checkbox" checked={gpsAlerts} onChange={e=>setGpsAlerts(e.target.checked)}/> {language==='es'?'Activar alertas cercanas':'Enable nearby attraction alerts'}</label><p>{language==='es'?'Distancia':'Alert distance'}</p><select value={gpsRadius} onChange={e=>setGpsRadius(Number(e.target.value))}>{[50,100,200,300].map(n=><option key={n} value={n}>{n} m</option>)}</select><p>{position?(language==='es'?'Precisión GPS: ':'GPS accuracy: ')+Math.round(position.accuracy)+' m':(language==='es'?'GPS no disponible':'GPS unavailable')}</p><p>{language==='es'?'Mantén la aplicación abierta. Las alertas requieren una precisión de 100 m o mejor.':'Keep the app open. Alerts require GPS accuracy of 100 m or better. Vibration depends on your device; Apple Watch proximity alerts are not supported.'}</p></div></section>}
    {showItinerary&&<PrivateItinerary onClose={()=>setShowItinerary(false)} position={position} locationError={error} language={language} narrationPlaces={narrationPlaces} markerStyle={locationMarker}/>}
    <div className={`app-signature ${(selectedPOI||showChat||showTour||showExplore||showCamera||showPractical)?'panel-open':''}`}><span>Smart AI Travel by Franklim Herwing</span><span>{import.meta.env.MODE==='itinerary-preview'?'v0.16.8 preview':'v0.16.8'}</span></div>
    <AnimatePresence>{showExplore && <ExplorePanel pois={nearbyDiscovery.center?nearbyDiscovery.places.all:activePOIs} nearby={nearbyDiscovery.center?{center:nearbyDiscovery.center,enabled:nearbyDiscovery.enabled,status:nearbyDiscovery.status,extraCount:nearbyDiscovery.places.extra.length,update:nearbyDiscovery.update,retry:nearbyDiscovery.retry}:undefined} savedIds={savedIds} hasGps={!!position&&!error&&!viewedCity&&!viewedPlace} exploringOtherPlace={!!(viewedCity||viewedPlace)} destinationName={destinationName} language={language} onClose={()=>setShowExplore(false)} onSelect={p=>{setSelectedPOI(p);setShowExplore(false)}} />}</AnimatePresence>
    <AnimatePresence>{showPractical&&info&&<motion.section className="practical-panel" initial={{y:'100%'}} animate={{y:0}} exit={{y:'100%'}}><header><div><small>{destinationName}</small><h2>{t(language,'goodToKnow')}</h2></div><button className="app-close" aria-label={es ? 'Cerrar' : 'Close'} onClick={()=>setShowPractical(false)}><TravelIcon name="close"/></button></header><div className="practical-body"><p><b>☎ {t(language,'emergency')}:</b> {info.emergency}</p><p><b>⚕ {t(language,'health')}:</b> {language==='es'?info.health.es:info.health.en}</p><p><b>☕ {t(language,'comfort')}:</b> {language==='es'?info.comfort.es:info.comfort.en}</p></div></motion.section>}</AnimatePresence>
    <AnimatePresence>{showCamera && <CameraGuide language={language} onClose={()=>setShowCamera(false)} />}</AnimatePresence>
    <AnimatePresence>{sheetPOI && !showChat && <POIBottomSheet poi={sheetPOI} onDirections={()=>setPlaceDirections(true)} position={position} nextPOI={tourIndex>=0 ? activeTour[tourIndex+1] ?? null : nextPOI} previousPOI={tourIndex>=0 ? activeTour[tourIndex-1] ?? null : previousPOI} destinationName={destinationName} saved={savedIds.includes(sheetPOI.id)} onToggleSaved={()=>setSavedIds(ids=>ids.includes(sheetPOI.id)?ids.filter(id=>id!==sheetPOI.id):[...ids,sheetPOI.id])} onAskAI={()=>setShowChat(true)} onNextPOI={()=>tourIndex >= 0 ? advanceTour() : nextPOI&&setSelectedPOI(nextPOI)} onPreviousPOI={()=>{if (tourIndex > 0) { const prior=tourIndex-1; tourIndexRef.current=prior; setTourIndex(prior); setSelectedPOI(activeTour[prior]); stopNaturalNarration(); speakInstantNarration(narrationText(activeTour[prior],language),()=>undefined,language); } else if (tourIndex < 0 && previousPOI) setSelectedPOI(previousPOI);}} onClose={()=>{stopNaturalNarration();setSelectedPOI(null)}} tourActive={tourIndex >= 0} language={language} kidMode={kidMode} />}</AnimatePresence>
    <WalkDirectionsPicker place={chosenLandmark?.place??null} lang={walkLang} onClose={()=>setPlaceDirections(false)} onWalk={()=>{
      if(!chosenLandmark||!sheetPOI)return;
      stopNaturalNarration();primeWalkAudio();setPlaceWalk({card:chosenLandmark,place:sheetPOI});setPlaceDirections(false);
    }}/>
    {placeWalk&&createPortal(<Suspense fallback={<div className="walk-loading" role="status">{es?'Cargando ruta…':'Loading walk…'}</div>}>
      <GuidedWalk card={placeWalk.card} storySources={placeWalk.place.sources} storyLicense={!!placeWalk.place.wikiResearch?.extract} storyLanguage={placeWalk.place.wikiResearch?.language??(walkLang==='es'&&placeWalk.place.longDescriptionEs?'es':'en')} next={null} position={position} denied={!!error} lang={walkLang} tripId="explore" landmarks={narrationPlaces} markerStyle={locationMarker} onEnd={()=>setPlaceWalk(null)} onNext={()=>{}} onArrive={()=>{}}/>
    </Suspense>,document.body)}
    <AnimatePresence>{showChat && <GuideChat language={language} initialPrompt={chatPrompt} kidMode={kidMode} context={{destination:destinationName,poiName:selectedPOI?.name,poiSummary:selectedPOI?.longDescription,latitude:position?.lat,longitude:position?.lng,language}} onClose={()=>{setShowChat(false);setChatPrompt('')}} />}</AnimatePresence>
    <AnimatePresence>{showTour && <TourOverview stops={tourStops} language={language} minutes={tourMinutes} onMinutes={setTourMinutes} elevation={info?.elevation} onClose={()=>setShowTour(false)} onStart={startTour} />}</AnimatePresence>
  </main>;
}
