export type Place = {name:string;address:string;coordinates:{latitude:number;longitude:number}|null};
export type Stop = {
  id:string; place:Place; time:{display:string;timezone:string;localDateTime:string|null;kind:string};
  statusLabel:string; details:string; suggestedCheckInMode:'manual'|'proximity-or-manual';
};
export type Food = { id:string; place:Place; mealLabel:string; orderSuggestion:string; menuUrl:string };
export type Day = {date:string;title:string;timeZone:string;overnight:string;note:string;schedule:Stop[];food:Food[]};
export type Trip = { schemaVersion:1;tripId:string;title:string;revision:string;days:Day[] };
type Obj=Record<string,unknown>;
const obj=(x:unknown):x is Obj=>!!x&&typeof x==='object'&&!Array.isArray(x);
const str=(x:unknown,n=2000):x is string=>typeof x==='string'&&x.length>0&&x.length<=n;
const date=(x:unknown):x is string=>str(x,10)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
function zone(z:unknown):z is string {
  if(!str(z,100))return false;
  try {new Intl.DateTimeFormat('en',{timeZone:z});return true} catch{return false}
}
const https=(u:unknown):u is string=>{if(!str(u))return false;try{return new URL(u).protocol==='https:'}catch{return false}};
function place(x:unknown):x is Place {
  return obj(x)&&str(x.name,300)&&str(x.address,500)&&(x.coordinates===null||(obj(x.coordinates)&&typeof x.coordinates.latitude==='number'&&typeof x.coordinates.longitude==='number'&&Math.abs(x.coordinates.latitude)<=90&&Math.abs(x.coordinates.longitude)<=180));
}
function stop(x:unknown):x is Stop {
  return obj(x)&&str(x.id,200)&&place(x.place)&&obj(x.time)&&str(x.time.display,120)&&zone(x.time.timezone)&&
    (x.time.localDateTime===null||(str(x.time.localDateTime,40)&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/.test(x.time.localDateTime)&&Number.isFinite(Date.parse(x.time.localDateTime))))&&
    str(x.time.kind,60)&&str(x.statusLabel,100)&&str(x.details)&&(x.suggestedCheckInMode==='manual'||x.suggestedCheckInMode==='proximity-or-manual');
}
function food(x:unknown):x is Food {
  return obj(x)&&str(x.id,200)&&place(x.place)&&str(x.mealLabel,120)&&str(x.orderSuggestion)&&https(x.menuUrl);
}
function day(x:unknown):x is Day {
  return obj(x)&&date(x.date)&&str(x.title,250)&&zone(x.timeZone)&&str(x.overnight,300)&&str(x.note)&&
    Array.isArray(x.schedule)&&x.schedule.length<=100&&x.schedule.every(stop)&&Array.isArray(x.food)&&x.food.length<=100&&x.food.every(food);
}
export function parseTrip(raw:string):Trip {
  if(raw.length>1_000_000)throw Error('Choose a Smart Travel JSON file smaller than 1 MB.');
  const result:unknown=JSON.parse(raw);
  if(!obj(result)||result.schemaVersion!==1||!str(result.tripId,120)||!str(result.title,250)||!str(result.revision,120)||
    !Array.isArray(result.days)||!result.days.length||result.days.length>100||!result.days.every(day))
    throw Error('This file does not match the Smart Travel itinerary format.');
  const days=result.days.slice().sort((a,b)=>a.date.localeCompare(b.date));
  const ids=days.flatMap(d=>[...d.schedule,...d.food].map(e=>e.id));
  if(new Set(days.map(d=>d.date)).size!==days.length||new Set(ids).size!==ids.length)throw Error('The itinerary contains duplicate dates or stops.');
  return {schemaVersion:1,tripId:result.tripId,title:result.title,revision:result.revision,days};
}
export function localDay(at:number,timeZone:string) {
  const values=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(at).map(p=>[p.type,p.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
export function defaultDay(days:Day[],now:number):Day {
  return days.find(d=>localDay(now,d.timeZone)===d.date)??days.find(d=>d.date>localDay(now,d.timeZone))??days[days.length-1]!;
}
const isAlternative=(s:Stop)=>/option|if skipping|fallback/.test(s.statusLabel.toLowerCase());
export function nextStop(day:Day,now:number,done:Record<string,unknown>) {
  const entries=day.schedule.filter(s=>!done[s.id]&&!isAlternative(s)).map(s=>({s,t:Date.parse(s.time.localDateTime??'')}));
  const timed=entries.filter(x=>Number.isFinite(x.t)).sort((a,b)=>a.t-b.t);
  const recent=[...timed].reverse().find(x=>x.t<=now&&now-x.t<=20*60_000);
  return recent?.s??timed.find(x=>x.t>now)?.s??entries.find(x=>!Number.isFinite(x.t))?.s??null;
}
export function maps(place:Place,walk=false) {
  const coordinates=place.coordinates;
  const destination=coordinates?`${coordinates.latitude},${coordinates.longitude}`:`${place.name}, ${place.address}`;
  if(walk)return `https://maps.apple.com/?daddr=${encodeURIComponent(destination)}&dirflg=w`;
  return coordinates?`https://maps.apple.com/?ll=${encodeURIComponent(destination)}&q=${encodeURIComponent(place.name)}`:`https://maps.apple.com/?q=${encodeURIComponent(destination)}`;
}
export function distanceMeters(a:{lat:number;lng:number},b:NonNullable<Place['coordinates']>){
  const r=Math.PI/180;
  const q=Math.sin((b.latitude-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.latitude*r)*Math.sin((b.longitude-a.lng)*r/2)**2;
  return 12_742_000*Math.asin(Math.min(1,Math.sqrt(q)));
}
export function icsForStop(tripId:string,stop:Stop,lead:number) {
  const time=Date.parse(stop.time.localDateTime??'');
  if(!Number.isFinite(time)||!Number.isInteger(lead)||lead<1||lead>1440)throw Error('A timed stop and a valid lead time are required.');
  const stamp=(n:number)=>new Date(n).toISOString().replace(/[-:]|\.\d{3}/g,'');
  const esc=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Smart AI Travel//Private Itinerary//EN','BEGIN:VEVENT',
    'UID:'+encodeURIComponent(tripId+'-'+stop.id)+'@smarttravel','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(time),
    'DURATION:PT15M','SUMMARY:'+esc(stop.place.name),'LOCATION:'+esc(stop.place.address),
    'DESCRIPTION:'+esc(stop.details+'\nGO NOW (walking): '+maps(stop.place,true)),
    'URL:'+maps(stop.place,true),'BEGIN:VALARM','TRIGGER:-PT'+lead+'M','ACTION:DISPLAY','DESCRIPTION:'+esc('Leave for '+stop.place.name),
    'END:VALARM','END:VEVENT','END:VCALENDAR'];
  const fold=(line:string)=>{let o='',size=0;for(const c of line){const bytes=new TextEncoder().encode(c).length;if(size+bytes>75){o+='\r\n ';size=1}o+=c;size+=bytes}return o};
  return lines.map(fold).join('\r\n')+'\r\n';
}
