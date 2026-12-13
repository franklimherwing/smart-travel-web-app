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
  const [speechState, setSpeechState] = useState({active:false,paused:false});
  const [language, setLanguage] = useState('en');
  const [voice, setVoice] = useState(() => localStorage.getItem('smarttravel-voice') || 'natural');
  const [autoNarratedId, setAutoNarratedId] = useState<string | null>(null);
  const [showItinerary,setShowItinerary]=useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [showExplore, setShowExplore] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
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
  const tourPOIs=lookupTarget?activePOIs:curatedPOIs;
  const tourStops = useMemo(() => buildTour(tourPOIs,tourMinutes), [tourPOIs,tourMinutes]);
  const routeKm=routeDistanceKm(activeTour.length?activeTour:tourStops);
  const routeWalk=walkingMinutes(routeKm);
  const info=viewedPlace?undefined:practicalInfo[demo as keyof typeof practicalInfo];

  const openTour = () => { stopNaturalNarration(); setSele…4824 tokens truncated…inutes={tourMinutes} onMinutes={setTourMinutes} elevation={info?.elevation} onClose={()=>setShowTour(false)} onStart={startTour} />}</AnimatePresence>
  </main>;
}
