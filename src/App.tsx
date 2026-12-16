import { TabBar, Toggle, TodaySheet, PlaceRow, MenuRow, type Tab } from './components/SimpleUI';
import { OfflineStatus } from './components/OfflineStatus';
import { createPortal } from 'react-dom';
import { useLandmarkResearch } from './hooks/useLandmarkResearch';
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
import { mapCategories } from './components/map/MapCategories';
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
  const [tab,setTab]=useState<Tab>('today');
  const [view,setView]=useState<'list'|'map'>('list');
  const [morePage,setMorePage]=useState<'menu'|'language'|'settings'|'about'|'offline'>('menu');
  const [itineraryLanguage,setItineraryLanguage]=useState<string|null>(null);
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

  const [showCamera, setShowCamera] = useState(false);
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

  const filteredPOIs = useMemo(() => activePOIs.filter(p => mapFilter.includes(categoryOf(p))), [activePOIs, mapFilter]);
  const selectedIndex = selectedPOI ? filteredPOIs.findIndex(p => p.id === selectedPOI.id) : -1;
  const previousPOI = selectedIndex > 0 ? filteredPOIs[selectedIndex - 1] : selectedIndex === 0 && filteredPOIs.length > 1 ? filteredPOIs[filteredPOIs.length - 1] : null;
  const nextPOI = selectedIndex >= 0 && filteredPOIs.length > 1 ? filteredPOIs[(selectedIndex + 1) % filteredPOIs.length] : null;

  const narrationPlaces=useMemo(()=>[...new Map([...allPOIs,...activePOIs].map(p=>[p.id,p])).values()],[allPOIs,activePOIs]);
  const nearbyBlocked = !!(showItinerary || placeWalk || selectedPOI || showTour || showCamera || showChat || showPractical || showGpsSettings);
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
    setViewedCity(nextDemo); setMapFilter(mapCategories); setSelectedPOI(null); setShowChat(false); setShowTour(false);  setShowCamera(false); setDemoFocusKey(k => k + 1);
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

  const displayStops=activeTour.length?activeTour:tourStops;
  const orderedCardPlaces=tab==='nearby'?(position?[...filteredPOIs].sort((a,b)=>distanceKm(position,a)-distanceKm(position,b)):filteredPOIs):displayStops;
  const cardIndex=orderedCardPlaces.findIndex(p=>p.id===selectedPOI?.id);
  const stackNext=cardIndex>=0?orderedCardPlaces[cardIndex+1]??null:nextPOI;
  const stackPrevious=cardIndex>=0?orderedCardPlaces[cardIndex-1]??null:previousPOI;
  const nextStop=tourIndex>=0?displayStops[tourIndex]??displayStops[0]:displayStops[0];
  const mapView=tab==='map'||(tab==='today'&&view==='map');
  const country:Partial<Record<Demo,[string,string]>>={florence:['Italy','Italia'],venice:['Italy','Italia'],vienna:['Austria','Austria'],munich:['Germany','Alemania'],barcelona:['Spain','España'],madrid:['Spain','España'],porto:['Portugal','Portugal'],algarve:['Portugal','Portugal'],lisbon:['Portugal','Portugal'],boston:['USA','EE. UU.'],guatemala:['Guatemala','Guatemala'],zacapa:['Guatemala','Guatemala']};
  const headerName=!viewedPlace&&country[demo]?destinationName+', '+country[demo]![es?1:0]:destinationName;
  const title=es?destinationName.split(',')[0]+' hoy':destinationName.split(',')[0]+' today';
  const summary=`${displayStops.length} ${es?'paradas':'stops'} · ${routeKm.toFixed(1)} km · ${es?'aprox.':'about'} ${tourMinutes} min`;
  const startWalk=(poi:POI|undefined)=>{
    if(!poi)return;
    stopNaturalNarration();primeWalkAudio();setPlaceWalk({card:landmarkCard(poi,walkLang),place:poi});
  };
  const changeTab=(next:Tab)=>{if(selectedPOI)stopNaturalNarration();setSelectedPOI(null);setShowChat(false);setShowTour(false);setShowCamera(false);setShowPractical(false);setShowGpsSettings(false);setShowItinerary(false);setTab(next);if(next==='more')setMorePage('menu')};
  const openItinerary=(lang?:string)=>{setItineraryLanguage(lang??null);stopNaturalNarration();setShowItinerary(true)};
  const toggleNearby=()=>{if(nearby.enabled)nearby.stop();else{setViewedCity(null);setViewedPlace(null);setFocusLocation(true);nearby.start()}};
  useEffect(()=>{document.body.classList.toggle('simple-dark',darkMode);return()=>document.body.classList.remove('simple-dark')},[darkMode]);
  const mainPanel=!!(selectedPOI||showChat||showTour||showCamera||showPractical||showGpsSettings||showItinerary||placeWalk);
  return <main className={'app-shell simple-shell '+(darkMode?'theme-dark':'')}>
    <TravelMap extraCenter={viewedPlace} focusLocation={focusLocation} position={position} onSelectPOI={setSelectedPOI} demo={demo} demoFocusKey={demoFocusKey} focusedPOI={selectedPOI} filteredPOIs={selectedPOI&&!displayStops.some(p=>p.id===selectedPOI.id)?[selectedPOI]:displayStops} activeTour={displayStops} darkMode={darkMode} markerStyle={locationMarker} onMarkerCustomize={showMarkerSettings} es={es}/>
    <header className="simple-top"><h1 title={headerName}>{headerName}</h1><div className="simple-toggle simple-language" role="group" aria-label={t(language,'guideLanguage')}><button lang="en" aria-label="English" aria-pressed={!es} onClick={()=>switchLanguage('en')}>EN</button><button lang="es" aria-label="Español" aria-pressed={es} onClick={()=>switchLanguage('es')}>ES</button></div></header>
    <TabBar tab={tab} es={es} onChange={changeTab}/>
    <DestinationPicker open={cityPickerOpen} onClose={()=>setCityPickerOpen(false)} language={language} current={currentCity} preferred={pinnedNext?.id??nextCity} saved={savedPlaces} guidePlaces={allPOIs} onChoose={id=>{chooseDestination(id);setTab('today')}} onAdd={addDestination}/>
    <dialog ref={markerDialog} className="location-marker-dialog" aria-labelledby="marker-style-title"><header><h2 id="marker-style-title">{es?'Icono de ubicación':'Location icon'}</h2><button className="app-close" aria-label={es?'Cerrar':'Close'} onClick={()=>markerDialog.current?.close()}><TravelIcon name="close"/></button></header>{markerOptions.map((style)=><button type="button" key={style} aria-pressed={style===locationMarker} onClick={()=>setMarker(style)}>{markerLabel(style,es)}</button>)}</dialog>
    {!mainPanel&&tab==='today'&&!mapView&&<section className="simple-page simple-today">
      <div className="simple-heading"><h2>{title}</h2><Toggle value={view} es={es} onChange={setView}/></div>
      <p className="simple-summary">{summary}</p>
      {resumeData&&<div className="simple-inline"><span>{t(language,'resume',{name:t(language,'tourName',{city:destinationName}),n:resumeData.index+1})}</span><button onClick={resumeTour}>{t(language,'resumeAction')}</button><button onClick={dismissResume}>{t(language,'dismiss')}</button></div>}
      {displayStops.length? <div className="simple-list">{displayStops.map((p,i)=><PlaceRow key={p.id} place={p} index={i} completed={tourIndex>=0&&i<tourIndex} es={es} origin={i?displayStops[i-1]:position} onClick={()=>setSelectedPOI(p)}/>)}</div>:<p>{es?'No hay paradas disponibles.':'No stops available.'}</p>}
      {(nearby.enabled||nearby.failed)&&<div className="simple-inline"><span>{nearby.current?(es?nearby.current.nameEs??nearby.current.name:nearby.current.name):(es?'Audio cercano':'Nearby audio')}</span><button onClick={()=>changeTab('nearby')}>{es?'Controles de audio':'Audio controls'}</button><button onClick={nearby.stop}>{es?'Detener':'Stop'}</button></div>}
      {!nearby.enabled&&speechState.active&&<button className="simple-secondary" onClick={()=>speechState.paused?resumeNaturalNarration():pauseNaturalNarration()}>{speechState.paused?(es?'Continuar audio':'Resume audio'):(es?'Pausar audio':'Pause audio')}</button>}
      <button className="simple-text-action" onClick={()=>openItinerary()}>{es?'Mi itinerario':'My itinerary'} <TravelIcon name="chevron"/></button>
      <button className="simple-text-action" onClick={openTour}>{es?'Configurar recorrido':'Customize tour'} <TravelIcon name="chevron"/></button>
      {error&&<p className="simple-note">{es?'Ubicación no disponible.':'Location unavailable.'}</p>}
      {showNearby&&<div className="simple-inline"><button onClick={()=>setSelectedPOI(nearbyPOI)}>{es?'Cerca: ':'Nearby: '}{es?nearbyPOI.nameEs??nearbyPOI.name:nearbyPOI.name}</button><button onClick={()=>setDismissedNearbyId(nearbyPOI.id)} aria-label={es?'Cerrar':'Dismiss'}><TravelIcon name="close"/></button></div>}
      <div className="simple-bottom-action"><button className="simple-primary" disabled={!nextStop} onClick={()=>startWalk(nextStop)}>{es?'IR':'GO'}</button></div>
    </section>}
    {!mainPanel&&mapView&&<><div className="simple-map-toggle"><Toggle value="map" es={es} onChange={v=>{setView(v);setTab('today')}}/></div><TodaySheet title={title} summary={summary} stops={displayStops} es={es} origin={position} onGo={()=>startWalk(nextStop)} onSelect={setSelectedPOI}/></>}
    {!mainPanel&&tab==='nearby'&&<section className="simple-page simple-nearby"><div className="simple-heading"><h2>{es?'Cerca de mí':'Near Me'}</h2></div>
      <button className={nearby.enabled?'simple-secondary':'simple-primary'} onClick={toggleNearby}>{nearby.enabled?(es?'Detener audio':'Stop audio'):(es?'Iniciar audio cercano':'Listen nearby')}</button>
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

      <ExplorePanel embedded pois={nearbyDiscovery.center?nearbyDiscovery.places.all:activePOIs} nearby={nearbyDiscovery.center?{center:nearbyDiscovery.center,enabled:nearbyDiscovery.enabled,status:nearbyDiscovery.status,extraCount:nearbyDiscovery.places.extra.length,update:nearbyDiscovery.update,retry:nearbyDiscovery.retry}:undefined} position={position} savedIds={savedIds} hasGps={!!position&&!error&&!viewedCity&&!viewedPlace} exploringOtherPlace={!!(viewedCity||viewedPlace)} destinationName={destinationName} language={language} onClose={()=>changeTab('map')} onSelect={setSelectedPOI}/>
    </section>}
    {!mainPanel&&tab==='more'&&<section className="simple-page simple-more"><div className="simple-heading">{morePage!=='menu'&&<button className="simple-secondary" onClick={()=>setMorePage('menu')} aria-label={es?'Volver':'Back'}><TravelIcon name="left"/></button>}<h2>{morePage==='menu'?(es?'Más':'More'):morePage==='language'?(es?'Idioma':'Language'):morePage==='settings'?(es?'Configuración':'Settings'):morePage==='offline'?(es?'Descargas sin conexión':'Offline downloads'):(es?'Acerca de':'About')}</h2></div>
      {morePage==='menu'&&<div className="simple-menu">
        <MenuRow icon="pin" label={es?'Cambiar ciudad':'Change city'} detail={destinationName.split(',')[0]} onClick={()=>setCityPickerOpen(true)}/>
        <MenuRow icon="language" label={es?'Idioma':'Language'} detail={es?'ES':'EN'} onClick={()=>setMorePage('language')}/>
        <MenuRow icon="camera" label={es?'Cámara / Escanear':'Camera / Scan'} onClick={()=>setShowCamera(true)}/>
        <MenuRow icon="download" label={es?'Descargas sin conexión':'Offline downloads'} onClick={()=>setMorePage('offline')}/>
        <MenuRow icon="info" label={es?'Acerca de':'About'} onClick={()=>setMorePage('about')}/>
        <MenuRow icon="settings" label={es?'Configuración':'Settings'} onClick={()=>setMorePage('settings')}/>
        <MenuRow icon="calendar" label={es?'Mi itinerario':'My itinerary'} onClick={()=>openItinerary()}/>
        <MenuRow icon="spark" label={es?'Pregúntame':'Ask Me'} onClick={()=>setShowChat(true)}/>
        <MenuRow icon="book" label={es?'Cuéntame una historia':'Tell me a story'} onClick={()=>{setChatPrompt(es?'Cuéntame una historia sobre este lugar.':'Tell me a story about this place.');setShowChat(true)}}/>
        {info&&<MenuRow icon="info" label={t(language,'goodToKnow')} onClick={()=>setShowPractical(true)}/>}
      </div>}
      {morePage==='language'&&<div className="simple-menu"><MenuRow icon="language" label="English" detail={!es?'✓':undefined} onClick={()=>switchLanguage('en')}/><MenuRow icon="language" label="Español" detail={es?'✓':undefined} onClick={()=>switchLanguage('es')}/><MenuRow icon="language" label="Português" detail={es?'Itinerario':'Itinerary'} onClick={()=>openItinerary('pt')}/></div>}
      {morePage==='offline'&&<><OfflineStatus language={language}/><button className="simple-secondary" onClick={()=>openItinerary()}>{es?'Descargar rutas del itinerario':'Download itinerary routes'}</button></>}
      {morePage==='about'&&<div className="simple-about"><h3>Smart Travel AI</h3><p>Franklim Herwing</p><p className="simple-note">v0.17.0</p></div>}
      {morePage==='settings'&&<div className="simple-menu">
        <MenuRow icon="pin" label={es?'Mi ubicación':'My location'} onClick={()=>{openDemo(null);setTab('map')}}/>
        <MenuRow icon="pin" label={es?'Alertas GPS':'GPS alerts'} onClick={()=>setShowGpsSettings(true)}/>
        <MenuRow icon="pin" label={es?'Icono de ubicación':'Location icon'} onClick={showMarkerSettings}/>
        <MenuRow icon="moon" label={t(language,'darkMode')} detail={darkMode?t(language,'yes'):t(language,'no')} onClick={()=>setDarkMode(v=>!v)}/>
        <MenuRow icon="child" label={t(language,'kidMode')} detail={kidMode?t(language,'yes'):t(language,'no')} onClick={()=>setKidMode(v=>!v)}/>
        <div className="simple-audio-setting"><span>{es?'Audio y voz':'Audio and voice'}</span><AudioControls es={es} enabled={audioMode} onEnabled={value=>{setAudioMode(value);if(!value&&!nearby.enabled)stopNaturalNarration()}} voice={voice} onVoice={value=>{setVoice(value);switchLanguage(value==='spanish'?'es':'en')}}/></div>
      </div>}
    </section>}
    {showWelcome&&<section className="welcome-card"><h1>Smart Travel AI</h1><p>{es?'Tu guía para explorar a tu ritmo.':'Your guide for exploring at your own pace.'}</p><button className="simple-primary" onClick={()=>{localStorage.setItem('smarttravel-welcomed','1');setShowWelcome(false)}}>{es?'Comenzar a explorar':'Start exploring'}</button></section>}
    {showGpsSettings&&<section className="practical-panel itinerary-panel"><header><h2>{language==='es'?'Alertas GPS':'GPS alerts'}</h2><button className="app-close" aria-label={es ? 'Cerrar' : 'Close'} onClick={()=>setShowGpsSettings(false)}><TravelIcon name="close"/></button></header><div className="practical-body"><label><input type="checkbox" checked={gpsAlerts} onChange={e=>setGpsAlerts(e.target.checked)}/> {language==='es'?'Activar alertas cercanas':'Enable nearby attraction alerts'}</label><p>{language==='es'?'Distancia':'Alert distance'}</p><select value={gpsRadius} onChange={e=>setGpsRadius(Number(e.target.value))}>{[50,100,200,300].map(n=><option key={n} value={n}>{n} m</option>)}</select><p>{position?(language==='es'?'Precisión GPS: ':'GPS accuracy: ')+Math.round(position.accuracy)+' m':(language==='es'?'GPS no disponible':'GPS unavailable')}</p><p>{language==='es'?'Mantén la aplicación abierta. Las alertas requieren una precisión de 100 m o mejor.':'Keep the app open. Alerts require GPS accuracy of 100 m or better. Vibration depends on your device; Apple Watch proximity alerts are not supported.'}</p></div></section>}
    {showItinerary&&<PrivateItinerary onClose={()=>setShowItinerary(false)} position={position} locationError={error} language={itineraryLanguage??language} narrationPlaces={narrationPlaces} markerStyle={locationMarker}/>}
    <AnimatePresence>{showPractical&&info&&<motion.section className="practical-panel" initial={{y:'100%'}} animate={{y:0}} exit={{y:'100%'}}><header><div><small>{destinationName}</small><h2>{t(language,'goodToKnow')}</h2></div><button className="app-close" aria-label={es ? 'Cerrar' : 'Close'} onClick={()=>setShowPractical(false)}><TravelIcon name="close"/></button></header><div className="practical-body"><p><b>☎ {t(language,'emergency')}:</b> {info.emergency}</p><p><b>⚕ {t(language,'health')}:</b> {language==='es'?info.health.es:info.health.en}</p><p><b>☕ {t(language,'comfort')}:</b> {language==='es'?info.comfort.es:info.comfort.en}</p></div></motion.section>}</AnimatePresence>
    <AnimatePresence>{showCamera && <CameraGuide language={language} onClose={()=>setShowCamera(false)} />}</AnimatePresence>
    <AnimatePresence>{sheetPOI && !showChat && <POIBottomSheet poi={sheetPOI} onDirections={()=>startWalk(sheetPOI)} position={position} nextPOI={tourIndex>=0 ? activeTour[tourIndex+1] ?? null : stackNext} previousPOI={tourIndex>=0 ? activeTour[tourIndex-1] ?? null : stackPrevious} destinationName={destinationName} saved={savedIds.includes(sheetPOI.id)} onToggleSaved={()=>setSavedIds(ids=>ids.includes(sheetPOI.id)?ids.filter(id=>id!==sheetPOI.id):[...ids,sheetPOI.id])} onAskAI={()=>setShowChat(true)} onNextPOI={()=>tourIndex >= 0 ? advanceTour() : stackNext&&setSelectedPOI(stackNext)} onPreviousPOI={()=>{if (tourIndex > 0) { const prior=tourIndex-1; tourIndexRef.current=prior; setTourIndex(prior); setSelectedPOI(activeTour[prior]); stopNaturalNarration(); speakInstantNarration(narrationText(activeTour[prior],language),()=>undefined,language); } else if (tourIndex < 0 && stackPrevious) setSelectedPOI(stackPrevious);}} onClose={()=>{stopNaturalNarration();setSelectedPOI(null)}} tourActive={tourIndex >= 0} language={language} kidMode={kidMode} />}</AnimatePresence>
    {placeWalk&&createPortal(<Suspense fallback={<div className="walk-loading" role="status">{es?'Cargando ruta…':'Loading walk…'}</div>}>
      <GuidedWalk card={placeWalk.card} storySources={placeWalk.place.sources} storyLicense={!!placeWalk.place.wikiResearch?.extract} storyLanguage={placeWalk.place.wikiResearch?.language??(walkLang==='es'&&placeWalk.place.longDescriptionEs?'es':'en')} next={null} position={position} denied={!!error} lang={walkLang} tripId="explore" landmarks={narrationPlaces} markerStyle={locationMarker} onEnd={()=>setPlaceWalk(null)} onNext={()=>{}} onArrive={()=>{navigator.vibrate?.(200)}}/>
    </Suspense>,document.body)}
    <AnimatePresence>{showChat && <GuideChat language={language} initialPrompt={chatPrompt} kidMode={kidMode} context={{destination:destinationName,poiName:selectedPOI?.name,poiSummary:selectedPOI?.longDescription,latitude:position?.lat,longitude:position?.lng,language}} onClose={()=>{setShowChat(false);setChatPrompt('')}} />}</AnimatePresence>
    <AnimatePresence>{showTour && <TourOverview stops={tourStops} language={language} minutes={tourMinutes} onMinutes={setTourMinutes} elevation={info?.elevation} onClose={()=>setShowTour(false)} onStart={startTour} />}</AnimatePresence>
  </main>;
}
