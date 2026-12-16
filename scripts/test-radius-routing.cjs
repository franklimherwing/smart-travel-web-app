const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
(async()=>{
const {rolldown}=await import('rolldown');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'smarttravel-route-test-'));
const bundle=await rolldown({input:{mainScreen:'src/utils/mainScreen.ts',walkingRoute:'src/utils/walkingRoute.ts',tour:'src/utils/tour.ts',veniceGuides:'src/data/veniceGuides.ts'}});
await bundle.write({dir,format:'cjs',entryFileNames:'[name].cjs',chunkFileNames:'[name]-[hash].cjs'});
const {RADIUS_METRES,insideRadius,makeRoutedPlan}=require(path.join(dir,'mainScreen.cjs'));
const {parseWalk,localRoute}=require(path.join(dir,'walkingRoute.cjs'));
const {distanceKm}=require(path.join(dir,'tour.cjs'));
const {withVeniceGuides}=require(path.join(dir,'veniceGuides.cjs'));
const old={id:'venice-osm-way-206333242',name:'Marciana National Library',lat:45.4334786,lng:12.339234,openingHours:'Mo-Fr 08:00-19:00',sources:[]};
const enriched=withVeniceGuides([old]);assert.equal(enriched.filter(p=>p.name.includes('Marciana')&&p.name.includes('Library')).length,1);const library=enriched.find(p=>p.id===old.id);assert.equal(library.openingHours,old.openingHours);assert.equal(library.lat,old.lat);assert(library.story.en&&library.story.es&&library.story.pt);console.log('PASS Marciana alias deduplication retains OSM ID, coordinates, hours and three-language story');
const data=new Map();global.localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};Object.defineProperty(global,'navigator',{value:{onLine:true},configurable:true});
const start={lat:45.44,lng:12.33};const point=(north,id)=>({id,name:id,category:'history',lat:start.lat+north/6371000*180/Math.PI,lng:start.lng,placeKind:'sight'});
assert.equal(RADIUS_METRES,4828.032);
assert.deepEqual(insideRadius([point(4827,'inside'),point(4830,'outside')],start).map(p=>p.id),['inside']);
const a=point(200,'a'),b=point(400,'b'),c=point(600,'c');let calls=0;
global.fetch=async url=>{calls++;assert(url.includes('/routed-foot/'));const [x,y]=url.match(/driving\/([^?]+)/)[1].split(';').map(p=>p.split(',').map(Number));return{ok:true,json:async()=>({code:'Ok',routes:[{distance:750,duration:540,geometry:{coordinates:[x,[x[0]+.001,y[1]],y]},legs:[{steps:[{distance:375,maneuver:{type:'depart'}},{distance:375,maneuver:{type:'turn',modifier:'left'},name:'Fixture path'}]}]}]})}};
const p=await makeRoutedPlan([a,b,c],start,30,new AbortController().signal);assert.equal(p.stops.length,2);assert.equal(p.minutes,28);assert.equal(p.km,1.5);assert(p.stops.every(r=>r.route.path.length===3&&r.route.turns[0].modifier==='left'));assert(localRoute('explore:a',{latitude:start.lat,longitude:start.lng},{latitude:a.lat,longitude:a.lng}));assert.throws(()=>parseWalk({code:'NoRoute'}));console.log('PASS exact 3-mile radius, excludes out-of-range points, foot route fixture, route distance/time plus visits, real route cache, invalid route rejection');console.log('NOTE: mocked route service; not a live-routing test. Calls:',calls);})().catch(e=>{console.error(e);process.exit(1)});
