import {recordedGuide} from './data/guideAudio';
import {formatDistance,useUnits,setUnits} from './utils/units';
import {unlockSound} from './utils/sound';
import {TourPassport,readStamps,saveStamp} from './components/TourPassport';
import {tr,safeFacts,storyLanguage} from './utils/familyGuide';
import { TabBar, MobileSheet, RadiusPlaceRow, MenuRow, type Tab } from './components/SimpleUI';
import { OfflineStatus } from './components/OfflineStatus';
import { createPortal } from 'react-dom';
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
import { MainTourSheet } from './components/tour/MainTourSheet';
import type { WalkRoute } from './utils/walkingRoute';
import { insideRadius, type RoutedPlan } from './utils/mainScreen';
import { useWalkingMetrics } from './hooks/useWalkingMetrics';
import { DestinationPicker } from './components/DestinationPicker';
import { AudioControls } from './components/AudioControls';
import { TravelIcon } from './components/TravelIcon';
import { asMarker, readPlaces, storePlaces, type SavedPlace } from './utils/placeDiscovery';
import { CameraGuide } from './components/camera/CameraGuide';
import { useGeolocation } from './hooks/useGeolocation';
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
import { type PlaceCategory } from './data/categories';
import { mapCategories } from './components/map/MapCategories';
import { markerLabel, markerOptions, type MarkerStyle } from './components/map/LocationMarker';
import { buildTour,bearingArrow,distanceKm,routeDistanceKm,walkingMinutes } from './utils/tour';
import { practicalInfo } from './data/practical-info';
import { t } from './i18n';
import { withVeniceGuides } from './data/veniceGuides';
import { venicePack, venicePackInfo } from './data/generated/venice';
import { mergePlaces, nearestPlaces, type MapFilter } from './data/mapFirst';

function MapFilters({value,change,es}:{value:MapFilter;change:(f:MapFilter)=>void;es:boolean}){const labels:Record<MapFilter,string>=es?{all:'Todo',sights:'Sitios',food:'Comida',coffee:'Café'}:{all:'All',sights:'Sights',food:'Food',coffee:'Coffee'};return <div className="simple-filter-row map-filters" aria-label={es?'Filtros':'Map filters'}>{(['all','sights','food','coffee'] as const).map(f=><button key={f} aria-pressed={value===f} onClick={()=>change(f)}>{labels[f]}</button>)}</div>}
const GuidedWalk=lazy(()=>import('./components/walk/GuidedWalk').then(m=>({default:m.GuidedWalk})));

function landmarkCard(poi:POI,language:Lang,kids=false):DayCard{
  const es=language==='es';
  const name=language==='pt'?poi.namePt??poi.name:es?poi.nameEs??poi.name:poi.name;
  const source=poi.wikiResearch;
  const fullStory=poi.story?.[language]??(language==='pt'?poi.longDescriptionPt:es?poi.longDescriptionEs:undefined)??source?.extract??poi.longDescription;
  const note=language==='pt'?(poi.shortDescriptionPt??poi.shortDescription):es?(poi.shortDescriptionEs??poi.shortDescription):poi.shortDescription;
  const facts=safeFacts(poi,language);
  const mission={en:'Explorer mission: find a detail described in this guide. Can you tell someone what you noticed?',es:'Misión: encuentra un detalle de esta guía. ¿Puedes contarle a alguien lo que viste?',pt:'Missão: encontre um detalhe deste guia. Você consegue contar a alguém o que viu?'}[language];
  const bounded=fullStory.split(/\s+/).slice(0,kids?150:300).join(' ');const story=kids?bounded+' '+mission:bounded;
  return {id:poi.id,place:{name,address:name,coordinates:{latitude:poi.lat,longitude:poi.lng}},time:'',scheduled:null,meal:'',kind:'sight',booked:false,price:null,
    text:{arrivalStory:story,journeyFacts:[note],facts:kids?facts.slice(0,1):facts,audio:language==='en'&&!kids?{arrival:recordedGuide(story)}:undefined},
    photo:poi.imageUrl??null,note,oldIds:[]};
}

type ResumeData={demo:Demo;ids:string[];index:number;minutes:number};

function narrationText(poi: POI, language:string) {
  if (language === 'es') { const name=poi.nameEs ?? poi.name; const short=poi.shortDescriptionEs ?? poi.shortDescription; const long=poi.longDescriptionEs ?? poi.longDescription; const facts=poi.factsEs ?? poi.facts; return `Bienvenido a ${name}. ${short} ${long} Datos interesantes: ${facts.join('. ')}. Disfruta explorando este lugar.`; }
  return `Welcome to ${poi.name}! ${poi.shortDescription} Here's what makes this place special. ${poi.longDescription} A few quick things to notice: ${poi.facts.join('. ')}. Enjoy exploring!`;
}

export default function App() {
  const { position, error, retry } = useGeolocation();
  const allPOIs = useMemo(() => withSpanishPOIs(withVeniceGuides(mergePlaces([...europePOIs, ...romePOIs, ...romeExploreResearch, ...romeExpansionPOIs, ...bostonPOIs, ...guatemalaCityPOIs, ...guatemalaExpansionPOIs, ...zacapaPOIs, ...zacapaExtraPOIs, ...zacapaExpansionPOIs],venicePack))), []);
  const [gpsAlerts,setGpsAlerts]=useState(()=>localStorage.getItem('smarttravel-gps-alerts')!=='off');
  const [gpsRadius,setGpsRadius]=useState(()=>{const n=Number(localStorage.getItem('smarttravel-gps-radius'));return [50,100,200,300].includes(n)?n:100});
  const [showGpsSettings,setShowGpsSettings]=useState(false);
  const lastAlert=useRef<Record<string,number>>({});
  const nearbyPOI = useNearbyPOI(gpsAlerts?position:null, allPOIs,gpsRadius);
  useEffect(()=>{localStorage.setItem('smarttravel-gps-alerts',gpsAlerts?'on':'off');localStorage.setItem('smarttravel-gps-radius',String(gpsRadius))},[gpsAlerts,gpsRadius]);
  const [selectedPOI, setSelectedPOI] = useState<POI | null>(null);
  const [tab,setTab]=useState<Tab>('map');
  const [completed,setCompleted]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('smarttravel-explore-completed')||'[]')}catch{return []}});
  useEffect(()=>{localStorage.setItem('smarttravel-explore-completed',JSON.stringify(completed))},[completed]);

  const [mapMode,setMapMode]=useState<MapFilter>('all');
  const [morePage,setMorePage]=useState<'menu'|'language'|'settings'|'about'|'offline'|'units'>('menu');
  const [itineraryLanguage,setItineraryLanguage]=useState<string|null>(null);
  const [placeWalk,setPlaceWalk]=useState<{card:DayCard;place:POI;route?:WalkRoute}|null>(null);
  const [walkMinimized,setWalkMinimized]=useState(false);
  const [walkArrived,setWalkArrived]=useState(false);
  const plannedRoutes=useRef(new Map<string,WalkRoute>());
  const currentCity = useMemo(() => detectCity(position), [position]);
  const [viewedCity, setViewedCity] = useState<Demo | null>(null);
  const demo = viewedCity ?? currentCity ?? 'venice';
  const [preferredCity, setPreferredCity] = useState(() => localStorage.getItem('smarttravel-explore-next'));
  const [savedPlaces,setSavedPlaces]=useState(readPlaces);
  const [viewedPlace,setViewedPlace]=useState<SavedPlace|null>(null);
  const pinnedNext=savedPlaces.find(place=>place.id===preferredCity);
  const nextCity = exploreNext(currentCity, preferredCity);
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [focusLocation, setFocusLocation] = useState(false);
  const [demoFocusKey, setDemoFocusKey] = useState(0);
  const pendingLocationFocus=useRef(false);
  useEffect(()=>{if(position&&pendingLocationFocus.current){pendingLocationFocus.current=false;setViewedCity(null);setViewedPlace(null);setFocusLocation(true);setDemoFocusKey(k=>k+1)}},[position]);
  const recenterOnMe=()=>{
    if(position){pendingLocationFocus.current=false;setViewedCity(null);setViewedPlace(null);setFocusLocation(true)}
    else{pendingLocationFocus.current=true;retry()}
    setDemoFocusKey(k=>k+1);
  };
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
  // Map first — no welcome overlay obscures the initial map.
  const [mapFilter, setMapFilter] = useState<PlaceCategory[]>(mapCategories);
  const [locationMarker,setLocationMarker]=useState<MarkerStyle>(()=>{const v=localStorage.getItem('smarttravel-location-marker');return v==='male'||v==='female'?v:'dot'});
  const markerDialog=useRef<HTMLDialogElement>(null);
  const showMarkerSettings=useCallback(()=>{if(!markerDialog.current?.open)markerDialog.current?.showModal()},[]);
  const setMarker=(style:MarkerStyle)=>{setLocationMarker(style);localStorage.setItem('smarttravel-location-marker',style);markerDialog.current?.close()};

  const [tourMinutes,setTourMinutes]=useState(30);
  const [showPractical,setShowPractical]=useState(false);
  const [darkMode,setDarkMode]=useState(false);
  const [kidMode,setKidMode]=useState(()=>localStorage.getItem('smarttravel-kid-mode')==='1');
  const [passport,setPassport]=useState(readStamps);
  const [recap,setRecap]=useState<{stops:POI[];routes:WalkRoute[];visited:string[]}|null>(null);
  const [showPassport,setShowPassport]=useState(false);
  const phraseHistory=useRef(new Set<number>());
  const sessionVisits=useRef(new Set<string>());
  function toggleKids(){
    if(!kidMode){setKidMode(true);return}
    const pin=localStorage.getItem('smarttravel-parent-pin');
    if(pin){if(window.prompt(tr(walkLang,'Parent PIN','PIN parental','PIN parental'))!==pin)return;}
    else if(!window.confirm(tr(walkLang,'Parent settings: turn off Kids Mode?','Ajustes parentales: ¿desactivar el modo infantil?','Definições parentais: desativar modo infantil?')))return;
    setKidMode(false);
  }
  function configurePin(){
    const old=localStorage.getItem('smarttravel-parent-pin');
    if(old&&window.prompt(tr(walkLang,'Current parent PIN','PIN parental actual','PIN parental atual'))!==old)return;
    const value=window.prompt(tr(walkLang,'Set a 4-digit parent PIN (empty to remove)','PIN parental de 4 dígitos (vacío para eliminar)','PIN parental de 4 dígitos (vazio para remover)'));
    if(value===null)return;
    if(value==='')localStorage.removeItem('smarttravel-parent-pin');
    else if(/^\d{4}$/.test(value))localStorage.setItem('smarttravel-parent-pin',value);
    else window.alert(tr(walkLang,'Use exactly four digits.','Usa cuatro dígitos.','Use quatro dígitos.'));
  }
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
  const lookupTarget=viewedPlace;
  const cityOrigin=viewedPlace??city;
  const distanceOrigin=position&&!viewedCity&&!viewedPlace?position:cityOrigin;
  const activePOIs=useMemo(()=>insideRadius(viewedPlace?[asMarker(viewedPlace,es),...allPOIs]:curatedPOIs,distanceOrigin),[viewedPlace,es,allPOIs,curatedPOIs,distanceOrigin.lat,distanceOrigin.lng]);
  const sheetPOI=selectedPOI?(activePOIs.find(p=>p.id===selectedPOI.id)??selectedPOI):null;
  const walkLang:Lang=language==='pt'?'pt':es?'es':'en';
  const walkingCard=useMemo(()=>placeWalk?landmarkCard(placeWalk.place,walkLang,kidMode):null,[placeWalk?.place,walkLang,kidMode]);

  const filteredPOIs = useMemo(() => nearestPlaces(activePOIs,distanceOrigin,mapMode), [activePOIs,distanceOrigin,mapMode]);
  const {metrics,failed:metricsFailed}=useWalkingMetrics(filteredPOIs,distanceOrigin,tab==='nearby'&&!selectedPOI);
  const sortedNearby=useMemo(()=>[...filteredPOIs].sort((a,b)=>(metrics[a.id]?.meters??distanceKm(distanceOrigin,a)*1000)-(metrics[b.id]?.meters??distanceKm(distanceOrigin,b)*1000)),[filteredPOIs,metrics,distanceOrigin]);
  const selectedIndex = selectedPOI ? filteredPOIs.findIndex(p => p.id === selectedPOI.id) : -1;
  const previousPOI = selectedIndex > 0 ? filteredPOIs[selectedIndex - 1] : selectedIndex === 0 && filteredPOIs.length > 1 ? filteredPOIs[filteredPOIs.length - 1] : null;
  const nextPOI = selectedIndex >= 0 && filteredPOIs.length > 1 ? filteredPOIs[(selectedIndex + 1) % filteredPOIs.length] : null;

  const narrationPlaces=useMemo(()=>[...new Map([...allPOIs,...activePOIs].map(p=>[p.id,p])).values()],[allPOIs,activePOIs]);
  const nearbyBlocked = !!(showItinerary || placeWalk || selectedPOI || showTour || showCamera || showChat || showPractical || showGpsSettings);
  const nearby = useNearbyNarration(narrationPlaces, error ? null : position, language, nearbyBlocked);
  const tourPOIs=lookupTarget?activePOIs:curatedPOIs.filter(p=>demo==="venice"?["venice-rialto","venice-marks","venice-ghetto"].includes(p.id):!p.id.includes("-osm-"));
  
  const tourStops = useMemo(() => buildTour(tourPOIs,tourMinutes), [tourPOIs,tourMinutes]);

  
  const info=viewedPlace?undefined:practicalInfo[demo as keyof typeof practicalInfo];

  const openTour = () => { if(placeWalk){reopenWalk();return;} stopNaturalNarration(); setSelectedPOI(null); setTab('map'); setShowTour(true); };
  const openCamera = () => { stopNaturalNarration(); setSelectedPOI(null); setShowCamera(true); };
  const startRoutedTour = (plan:RoutedPlan,minutes:number) => {
    const stops=plan.stops.map(s=>s.place);
    if(!stops.length)return;
    phraseHistory.current.clear();sessionVisits.current.clear();plannedRoutes.current=new Map(plan.stops.map(s=>[s.place.id,s.route]));
    setShowTour(false);setActiveTour(stops);setTourMinutes(minutes);tourIndexRef.current=0;setTourIndex(0);
    setResumeData(null);setSelectedPOI(null);setTab('map');startWalk(stops[0],plan.stops[0].route);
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
    pendingLocationFocus.current=false;setFocusLocation(nextDemo === null && !extra);setViewedPlace(extra);
    nearby.stop(); stopNaturalNarration(); tourIndexRef.current = -1; setTourIndex(-1); setActiveTour([]); localStorage.removeItem('smarttravel-active-tour');
    setTourMinutes(30);setViewedCity(nextDemo); setMapFilter(mapCategories); setSelectedPOI(null); setShowChat(false); setShowTour(false);  setShowCamera(false); setDemoFocusKey(k => k + 1);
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
  const orderedCardPlaces=[...new Map([...displayStops,...(tab==='today'?nearestPlaces(activePOIs,distanceOrigin):filteredPOIs)].map(p=>[p.id,p])).values()];
  const cardIndex=orderedCardPlaces.findIndex(p=>p.id===selectedPOI?.id);
  const stackNext=cardIndex>=0?orderedCardPlaces[cardIndex+1]??null:nextPOI;
  const stackPrevious=cardIndex>=0?orderedCardPlaces[cardIndex-1]??null:previousPOI;
  const nextStop=displayStops.find(p=>!completed.includes(p.id));
  const country:Partial<Record<Demo,[string,string]>>={rome:['Italy','Italia'],florence:['Italy','Italia'],venice:['Italy','Italia'],vienna:['Austria','Austria'],munich:['Germany','Alemania'],barcelona:['Spain','España'],madrid:['Spain','España'],porto:['Portugal','Portugal'],algarve:['Portugal','Portugal'],lisbon:['Portugal','Portugal'],boston:['USA','EE. UU.'],guatemala:['Guatemala','Guatemala'],zacapa:['Guatemala','Guatemala']};
  const headerCity=currentCity??(!position?demo:null);const headerCityName=headerCity?(destinations.find(d=>d.id===headerCity)?.[es?'es':'en']??headerCity):tr(walkLang,'Current location','Ubicación actual','Localização atual');const headerName=headerCity&&country[headerCity]?headerCityName+', '+country[headerCity]![es?1:0]:headerCityName;
  const unit=useUnits(walkLang);
  useEffect(()=>{if(currentCity&&!viewedCity&&!viewedPlace)setDemoFocusKey(k=>k+1)},[currentCity]);
  useEffect(()=>{const first=()=>unlockSound();window.addEventListener('pointerdown',first,{once:true});return()=>window.removeEventListener('pointerdown',first)},[]);
  const title=tab==='today'?(tr(walkLang,'My itinerary','Mi itinerario','O meu itinerário')):(es?destinationName.split(',')[0]+' hoy':destinationName.split(',')[0]+' today');
  const summary=`${displayStops.filter(p=>completed.includes(p.id)).length}/${displayStops.length} ${es?'paradas completadas':'stops completed'}`;
  const reopenWalk=()=>{setSelectedPOI(null);setTab('map');setWalkMinimized(false);};
  const startWalk=(poi:POI|undefined,route?:WalkRoute,advance=false)=>{
    if(!poi)return;
    if(placeWalk&&!advance){reopenWalk();return;}
    if(!advance&&!route){phraseHistory.current.clear();sessionVisits.current.clear();plannedRoutes.current.clear();}stopNaturalNarration();primeWalkAudio(walkLang,true);setSelectedPOI(null);setWalkMinimized(false);setWalkArrived(false);setPlaceWalk({card:landmarkCard(poi,walkLang,kidMode),place:poi,route});
  };
  const endWalk=()=>{setPlaceWalk(null);setWalkMinimized(false);setWalkArrived(false);setSelectedPOI(null);setTab('map');tourIndexRef.current=-1;setTourIndex(-1);setResumeData(null);localStorage.removeItem('smarttravel-active-tour');};
  const openRecap=()=>{setRecap({stops:activeTour.length?activeTour:placeWalk?[placeWalk.place]:[],routes:[...plannedRoutes.current.values()],visited:[...sessionVisits.current]});endWalk()};
  const changeTab=(next:Tab)=>{if(selectedPOI)stopNaturalNarration();setSelectedPOI(null);setShowChat(false);setShowTour(false);setShowCamera(false);setShowPractical(false);setShowGpsSettings(false);setShowItinerary(false);setTab(next);setMapMode('all');if(next==='map')setDemoFocusKey(k=>k+1);if(next==='more')setMorePage('menu')};
  const openItinerary=(lang?:string)=>{setItineraryLanguage(lang??null);stopNaturalNarration();setShowItinerary(true)};
  const toggleNearby=()=>{if(nearby.enabled)nearby.stop();else{setViewedCity(null);setViewedPlace(null);setFocusLocation(true);nearby.start()}};
  useEffect(()=>{document.body.classList.toggle('simple-dark',darkMode);return()=>document.body.classList.remove('simple-dark')},[darkMode]);
  const mainPanel=!!(selectedPOI||showChat||showTour||showCamera||showPractical||showGpsSettings||showItinerary||showPassport||recap||(placeWalk&&!walkMinimized));
  return <main className={'app-shell simple-shell map-first-shell radius-shell tab-'+tab+(darkMode?' theme-dark':'')}>
    <TravelMap extraCenter={viewedPlace} focusLocation={focusLocation} position={position} onSelectPOI={p=>{if(placeWalk){reopenWalk();return;}setSelectedPOI(p);setTab('map')}} demo={demo} demoFocusKey={demoFocusKey} focusedPOI={selectedPOI} filteredPOIs={activePOIs} activeTour={displayStops} nextStop={nextStop} completed={completed} es={es} locationError={error} cityLabel={destinationName.split(',')[0]} onRetry={recenterOnMe} followGps={!viewedCity&&!viewedPlace} showControls={!mainPanel&&tab==='map'} onRecenter={recenterOnMe} kidMode={kidMode} onToggleKids={toggleKids} lang={walkLang}/>
    <header className="simple-top radius-header"><div className="radius-brand"><h1>Smart Travel AI</h1><p>by Franklim D Herwing · v0.24.0</p></div><div className="simple-toggle simple-language" role="group" aria-label={t(language,'guideLanguage')}><button lang="en" aria-label="English" aria-pressed={language==='en'} onClick={()=>switchLanguage('en')}>EN</button><button lang="es" aria-label="Español" aria-pressed={es} onClick={()=>switchLanguage('es')}>ES</button></div></header>
    <button className="radius-city-pill" onClick={()=>setCityPickerOpen(true)} aria-label={tr(walkLang,'Change city','Cambiar ciudad','Mudar cidade')}>{headerName.split(',')[0]}{headerName.includes(',')&&<>, <span>{headerName.split(',').slice(1).join(',').trim()}</span></>}</button>
    <TabBar tab={tab} es={es} lang={walkLang} onChange={changeTab}/>
    <DestinationPicker open={cityPickerOpen} onClose={()=>setCityPickerOpen(false)} language={language} current={currentCity} preferred={pinnedNext?.id??nextCity} saved={savedPlaces} guidePlaces={allPOIs} onChoose={id=>{chooseDestination(id);setTab('map')}} onAdd={addDestination}/>
    <dialog ref={markerDialog} className="location-marker-dialog" aria-labelledby="marker-style-title"><header><h2 id="marker-style-title">{es?'Icono de ubicación':'Location icon'}</h2><button className="app-close" aria-label={tr(walkLang,'Close','Cerrar','Fechar')} onClick={()=>markerDialog.current?.close()}><TravelIcon name="close"/></button></header>{markerOptions.map((style)=><button type="button" key={style} aria-pressed={style===locationMarker} onClick={()=>setMarker(style)}>{markerLabel(style,es)}</button>)}</dialog>
    {kidMode&&!mainPanel&&tab==='map'&&<button className="kids-mode-badge" onClick={toggleKids}>★ {tr(walkLang,"Kids Mode ON","Modo infantil","Modo infantil")}</button>}
    {!mainPanel&&tab==='map'&&<button className="radius-tour-button" onClick={openTour}>Tour</button>}

    {!mainPanel&&tab==='today'&&<MobileSheet title={tr(walkLang,'My itinerary','Mi itinerario','O meu itinerário')} es={es} onClose={()=>changeTab('map')}>
    <p className="simple-summary">{summary}</p>
    {displayStops.map((p,i)=><RadiusPlaceRow lang={walkLang} key={p.id} place={p} index={i} es={es} origin={i?displayStops[i-1]:distanceOrigin} complete={completed.includes(p.id)} withFacts onSelect={()=>setSelectedPOI(p)} onGo={()=>startWalk(p)}/>)}
    {!nextStop&&displayStops.length>0&&<p role="status">{es?'Recorrido completado':'Done'} · <button className="simple-secondary" onClick={()=>changeTab('nearby')}>{tr(walkLang,'Near Me','Cerca de mí','Perto de mim')}</button></p>}
    <button className="simple-text-action" onClick={()=>openItinerary()}>{es?'Itinerario guardado':'Saved itinerary'}<TravelIcon name="chevron"/></button>
    <button className="simple-text-action" onClick={openTour}>{es?'Crear tour':'Build a tour'}<TravelIcon name="chevron"/></button>
    {resumeData&&<div className="simple-inline"><button onClick={resumeTour}>{t(language,'resumeAction')}</button><button onClick={dismissResume}>{t(language,'dismiss')}</button></div>}
    </MobileSheet>}
    {!mainPanel&&tab==='nearby'&&<MobileSheet title={tr(walkLang,'Near Me','Cerca de mí','Perto de mim')} es={es} onClose={()=>changeTab('map')}>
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

      <MapFilters value={mapMode} change={setMapMode} es={es}/><p className="simple-note">{tr(walkLang,'Within ','Dentro de ','Dentro de ')+formatDistance(4828.032,walkLang)+tr(walkLang,' · ~ = estimated distance',' · ~ = distancia estimada',' · ~ = distância estimada')}{metricsFailed?(es?' · Algunas rutas no disponibles':' · Some routes unavailable'):''}</p>
      <div className="radius-list">{sortedNearby.map(p=><RadiusPlaceRow lang={walkLang} key={p.id} place={p} es={es} origin={distanceOrigin} metric={metrics[p.id]} onSelect={()=>setSelectedPOI(p)} onGo={()=>startWalk(p)}/>)}</div>{!filteredPOIs.length&&<p>{es?'No hay lugares en esta categoría.':'No places in this category.'}</p>}
    </MobileSheet>}
    {!mainPanel&&tab==='more'&&<MobileSheet title={morePage==='menu'?(tr(walkLang,'More','Más','Mais')):morePage==='language'?(tr(walkLang,'Language','Idioma','Idioma')):morePage==='settings'?(tr(walkLang,'Settings','Configuración','Definições')):morePage==='units'?tr(walkLang,'Units','Unidades','Unidades'):morePage==='offline'?(tr(walkLang,'Offline city pack','Paquete sin conexión','Pacote offline')):(tr(walkLang,'About / version','Acerca de / versión','Sobre / versão'))} es={es} onClose={()=>changeTab('map')}>
      {morePage!=='menu'&&<button className="simple-secondary" onClick={()=>setMorePage('menu')} aria-label={tr(walkLang,'Back','Volver','Voltar')}><TravelIcon name="left"/>{tr(walkLang,'Back','Volver','Voltar')}</button>}
      {morePage==='menu'&&<div className="simple-menu">
        <MenuRow icon="pin" label={tr(walkLang,'Change city','Cambiar ciudad','Mudar cidade')} detail={destinationName.split(',')[0]} onClick={()=>setCityPickerOpen(true)}/>
        <MenuRow icon="settings" label={tr(walkLang,"Units","Unidades","Unidades")} detail={unit==="mi"?tr(walkLang,"Miles","Millas","Milhas"):tr(walkLang,"Kilometers","Kilómetros","Quilómetros")} onClick={()=>setMorePage("units")}/><MenuRow icon="language" label={tr(walkLang,'Language','Idioma','Idioma')} detail={language.toUpperCase()} onClick={()=>setMorePage('language')}/>
        <MenuRow icon="camera" label={tr(walkLang,'AI Camera','Cámara IA','Câmara IA')} onClick={openCamera}/>
        <MenuRow icon="speaker" label={es?'Audio':'Audio'} detail={audioMode?(tr(walkLang,'On','Activado','Ativado')):(tr(walkLang,'Off','Desactivado','Desativado'))} onClick={()=>{setAudioMode(v=>!v);if(audioMode){nearby.stop();stopNaturalNarration()}}}/>
        <MenuRow icon="child" label={t(language,'kidMode')} detail={kidMode?t(language,'yes'):t(language,'no')} onClick={toggleKids}/>
        <MenuRow icon="book" label={tr(walkLang,"Tour passport","Pasaporte de viaje","Passaporte de viagem")} detail={String(passport.length)} onClick={()=>setShowPassport(true)}/><MenuRow icon="download" label={tr(walkLang,'Offline city pack','Paquete sin conexión','Pacote offline')} onClick={()=>setMorePage('offline')}/>
        <MenuRow icon="info" label={tr(walkLang,'About / version','Acerca de / versión','Sobre / versão')} onClick={()=>setMorePage('about')}/>
        <MenuRow icon="settings" label={tr(walkLang,'Settings','Configuración','Definições')} onClick={()=>setMorePage('settings')}/>
        <MenuRow icon="calendar" label={tr(walkLang,'My itinerary','Mi itinerario','O meu itinerário')} onClick={()=>openItinerary()}/>
        <MenuRow icon="spark" label={es?'Pregúntame':'Ask Me'} onClick={()=>setShowChat(true)}/>
        <MenuRow icon="book" label={es?'Cuéntame una historia':'Tell me a story'} onClick={()=>{setChatPrompt(es?'Cuéntame una historia sobre este lugar.':'Tell me a story about this place.');setShowChat(true)}}/>
        {info&&<MenuRow icon="info" label={t(language,'goodToKnow')} onClick={()=>setShowPractical(true)}/>}
      </div>}
      {morePage==='units'&&<div className="simple-menu">{(['mi','km'] as const).map(v=><button key={v} className="simple-secondary" aria-pressed={unit===v} onClick={()=>setUnits(walkLang,v)}>{v==='mi'?tr(walkLang,'Miles','Millas','Milhas'):tr(walkLang,'Kilometers','Kilómetros','Quilómetros')}{unit===v?' ✓':''}</button>)}</div>}
      {morePage==='language'&&<div className="simple-menu"><MenuRow icon="language" label="English" detail={language==='en'?'✓':undefined} onClick={()=>switchLanguage('en')}/><MenuRow icon="language" label="Español" detail={es?'✓':undefined} onClick={()=>switchLanguage('es')}/><MenuRow icon="language" label="Português" detail={language==='pt'?'✓':undefined} onClick={()=>switchLanguage('pt')}/></div>}
      {morePage==='offline'&&<><OfflineStatus language={language}/><button className="simple-secondary" onClick={()=>openItinerary()}>{tr(walkLang,'Download itinerary routes','Descargar rutas del itinerario','Descarregar rotas do itinerário')}</button></>}
      {morePage==='about'&&<div className="simple-about"><h3>Smart Travel AI</h3><p>by Franklim D Herwing</p><p className="simple-note">v0.24.0</p><p className="simple-note">{es?'Paquete Venecia':'Venice pack'}: {venicePackInfo.count} {es?'lugares adicionales':'additional places'} · {venicePackInfo.photos} {es?'fotos':'photos'}</p><p className="simple-note">{venicePackInfo.generatedAt??(es?'Solo guía incluida':'Bundled guide only')}</p><a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors · ODbL</a><p><a href="https://creativecommons.org/licenses/by-sa/4.0/">Wikipedia · CC BY-SA 4.0</a></p><p>{es?'Las rutas se calculan con OpenStreetMap.':'Pedestrian routes use OpenStreetMap data.'}</p></div>}
      {morePage==='settings'&&<div className="simple-menu">
        <MenuRow icon="pin" label={tr(walkLang,'My location','Mi ubicación','A minha localização')} onClick={()=>{openDemo(null);setTab('map')}}/>
        <MenuRow icon="pin" label={es?'Alertas GPS':'GPS alerts'} onClick={()=>setShowGpsSettings(true)}/>
        <MenuRow icon="pin" label={es?'Icono de ubicación':'Location icon'} onClick={showMarkerSettings}/>
        <MenuRow icon="moon" label={t(language,'darkMode')} detail={darkMode?t(language,'yes'):t(language,'no')} onClick={()=>setDarkMode(v=>!v)}/>
        <MenuRow icon="child" label={t(language,'kidMode')} detail={kidMode?t(language,'yes'):t(language,'no')} onClick={toggleKids}/>
        <MenuRow icon="settings" label={tr(walkLang,"Parent PIN","PIN parental","PIN parental")} onClick={configurePin}/><div className="simple-audio-setting"><span>{es?'Audio y voz':'Audio and voice'}</span><AudioControls es={es} enabled={audioMode} onEnabled={value=>{setAudioMode(value);if(!value&&!nearby.enabled)stopNaturalNarration()}} voice={voice} onVoice={value=>{setVoice(value);switchLanguage(value==='spanish'?'es':'en')}}/></div>
      </div>}
    </MobileSheet>}

    {showGpsSettings&&<section className="practical-panel itinerary-panel"><header><h2>{language==='es'?'Alertas GPS':'GPS alerts'}</h2><button className="app-close" aria-label={es ? 'Cerrar' : 'Close'} onClick={()=>setShowGpsSettings(false)}><TravelIcon name="close"/></button></header><div className="practical-body"><label><input type="checkbox" checked={gpsAlerts} onChange={e=>setGpsAlerts(e.target.checked)}/> {language==='es'?'Activar alertas cercanas':'Enable nearby attraction alerts'}</label><p>{language==='es'?'Distancia':'Alert distance'}</p><select value={gpsRadius} onChange={e=>setGpsRadius(Number(e.target.value))}>{[50,100,200,300].map(n=><option key={n} value={n}>{formatDistance(n,walkLang)}</option>)}</select><p>{position?(language==='es'?'Precisión GPS: ':'GPS accuracy: ')+formatDistance(position.accuracy,walkLang):(language==='es'?'GPS no disponible':'GPS unavailable')}</p><p>{language==='es'?'Mantén la aplicación abierta. Las alertas requieren una precisión de 100 m o mejor.':'Keep the app open. Alerts require GPS accuracy of '+formatDistance(100,walkLang)+' or better. Vibration depends on your device; Apple Watch proximity alerts are not supported.'}</p></div></section>}
    {showItinerary&&<PrivateItinerary onClose={()=>setShowItinerary(false)} position={position} locationError={error} language={itineraryLanguage??language} narrationPlaces={narrationPlaces} markerStyle={locationMarker}/>}
    <AnimatePresence>{showPractical&&info&&<motion.section className="practical-panel" initial={{y:'100%'}} animate={{y:0}} exit={{y:'100%'}}><header><div><small>{destinationName}</small><h2>{t(language,'goodToKnow')}</h2></div><button className="app-close" aria-label={es ? 'Cerrar' : 'Close'} onClick={()=>setShowPractical(false)}><TravelIcon name="close"/></button></header><div className="practical-body"><p><b>☎ {t(language,'emergency')}:</b> {info.emergency}</p><p><b>⚕ {t(language,'health')}:</b> {language==='es'?info.health.es:info.health.en}</p><p><b>☕ {t(language,'comfort')}:</b> {language==='es'?info.comfort.es:info.comfort.en}</p></div></motion.section>}</AnimatePresence>
    <AnimatePresence>{showCamera && <CameraGuide language={language} destination={destinationName} onClose={()=>setShowCamera(false)} />}</AnimatePresence>
    <AnimatePresence>{sheetPOI && !showChat && <POIBottomSheet poi={sheetPOI} onDirections={()=>startWalk(sheetPOI)} position={position} origin={distanceOrigin} nextPOI={tourIndex>=0 ? activeTour[tourIndex+1] ?? null : stackNext} previousPOI={tourIndex>=0 ? activeTour[tourIndex-1] ?? null : stackPrevious} destinationName={destinationName} saved={savedIds.includes(sheetPOI.id)} onToggleSaved={()=>setSavedIds(ids=>ids.includes(sheetPOI.id)?ids.filter(id=>id!==sheetPOI.id):[...ids,sheetPOI.id])} onAskAI={()=>setShowChat(true)} onCamera={openCamera} onNextPOI={()=>tourIndex >= 0 ? advanceTour() : stackNext&&setSelectedPOI(stackNext)} onPreviousPOI={()=>{if (tourIndex > 0) { const prior=tourIndex-1; tourIndexRef.current=prior; setTourIndex(prior); setSelectedPOI(activeTour[prior]); stopNaturalNarration(); speakInstantNarration(narrationText(activeTour[prior],language),()=>undefined,language); } else if (tourIndex < 0 && stackPrevious) setSelectedPOI(stackPrevious);}} onClose={()=>{stopNaturalNarration();setSelectedPOI(null)}} tourActive={tourIndex >= 0} language={language} kidMode={kidMode} />}</AnimatePresence>
    {placeWalk&&createPortal(<Suspense fallback={<div className="walk-loading" role="status">{es?'Cargando ruta…':'Loading walk…'}</div>}>
      <GuidedWalk key={placeWalk.card.id} card={walkingCard??placeWalk.card} initialRoute={placeWalk.route} minimized={walkMinimized} showMinimized={!mainPanel&&tab==='map'} onExpand={reopenWalk} onRetryLocation={retry} stops={(displayStops.some(p=>p.id===placeWalk.place.id)?displayStops:[placeWalk.place,...displayStops]).map(p=>landmarkCard(p,walkLang,kidMode))} onMinimize={()=>{setSelectedPOI(null);setTab('map');setWalkMinimized(true)}} storySources={placeWalk.place.sources} storyLicense={!placeWalk.place.story?.[walkLang]&&!!placeWalk.place.wikiResearch?.extract} storyLanguage={storyLanguage(placeWalk.place,walkLang)} city={destinationName} phraseHistory={phraseHistory.current} onToggleKids={toggleKids} onRecap={openRecap} onRoute={r=>plannedRoutes.current.set(placeWalk.place.id,r)} next={displayStops.slice(displayStops.findIndex(p=>p.id===placeWalk.place.id)+1).find(p=>!completed.includes(p.id))?landmarkCard(displayStops.slice(displayStops.findIndex(p=>p.id===placeWalk.place.id)+1).find(p=>!completed.includes(p.id))!,walkLang):null} position={position} denied={!!error} lang={walkLang} tripId="explore" landmarks={narrationPlaces} markerStyle={kidMode?'explorer':'dot'} onEnd={sessionVisits.current.size?openRecap:endWalk} onNext={card=>{const index=displayStops.findIndex(p=>p.id===card.id);if(index>=0){if(activeTour.length){tourIndexRef.current=index;setTourIndex(index)}startWalk(displayStops[index],!position&&walkArrived&&index===displayStops.findIndex(p=>p.id===placeWalk.place.id)+1?plannedRoutes.current.get(card.id):undefined,true)}}} onArrive={(id)=>{setWalkArrived(true);sessionVisits.current.add(id);setPassport(saveStamp(placeWalk.place));setCompleted(ids=>ids.includes(id)?ids:[...ids,id]);navigator.vibrate?.(200)}}/>
    </Suspense>,document.body)}
    <AnimatePresence>{showChat && <GuideChat language={language} initialPrompt={chatPrompt} kidMode={kidMode} context={{destination:destinationName,poiName:selectedPOI?.name,poiSummary:selectedPOI?.longDescription,latitude:position?.lat,longitude:position?.lng,language}} onClose={()=>{setShowChat(false);setChatPrompt('')}} />}</AnimatePresence>
    {(recap||showPassport)&&<TourPassport lang={walkLang} stops={recap?.stops??[]} routes={recap?.routes??[]} visited={recap?.visited??[]} passport={passport} onClose={()=>{setRecap(null);setShowPassport(false)}}/>}
    {showTour && <MainTourSheet places={activePOIs} origin={distanceOrigin} cityOrigin={cityOrigin} es={es} lang={walkLang} onClose={()=>setShowTour(false)} onStart={startRoutedTour}/>}
  </main>;
}
