import { editorialWalk } from '../data/walkNarratives';
import { distanceMeters, type Day, type Food, type Place, type Stop } from './privateTrip';

export type Lang='en'|'es'|'pt';
export type Price={amount:number;currency:string;isFree:boolean;max?:number};
export type CardText={seeItems?:string[];journeyFacts?:string[];arrivalStory?:string;facts?:string[];dontMiss?:string;audio?:{journey?:string[];arrival?:string}};
export type CardFields=CardText&{
  category?:'sight'|'food'|'coffee'|'gelato'; mealSlot?:string; ticketRequired?:boolean; ticketBooked?:boolean; price?:Price;
  translations?:Partial<Record<Lang,CardText>>; photo?:string;
};
type Extra=Stop|Food;
export type DayCard={
 id:string;place:Place; time:string; scheduled:Stop|null; meal:string; booked:boolean; kind:'sight'|'food'|'coffee'|'gelato';
 price:Price|null;text:CardText;photo:string|null;note:string;oldIds:string[];
};

const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const strings=(x:unknown,max=12,maxLength=12000):string[]=>Array.isArray(x)?x.filter((s):s is string=>typeof s==='string'&&s.trim().length>0).slice(0,max).map(s=>s.slice(0,maxLength)):[];
const string=(x:unknown,max=12000)=>typeof x==='string'?x.slice(0,max):'';
const ownPhoto=(x:unknown)=>{
  if(typeof x!=='string')return null;
  try {const url=new URL(x,'https://smarttravel.invalid');return url.protocol==='https:'&&x.length<1000&&(!x.startsWith('//'))?x:null}catch{return null}
};
const track=(x:unknown)=>typeof x==='string'&&/^\/city-packs\/[a-z0-9/_-]+\.mp3$/i.test(x)?x:undefined;
function copyText(x:CardText|undefined):CardText{
  return {seeItems:strings(x?.seeItems,3,200),journeyFacts:strings(x?.journeyFacts),arrivalStory:string(x?.arrivalStory),facts:strings(x?.facts),dontMiss:string(x?.dontMiss),audio:{journey:strings(x?.audio?.journey).map(t=>track(t)??''),arrival:track(x?.audio?.arrival)}}
}
function selectText(x:CardFields,lang:Lang):CardText{
  const fallback=copyText(x), local=copyText(x.translations?.[lang]);
  return {seeItems:local.seeItems?.length?local.seeItems:fallback.seeItems,journeyFacts:local.journeyFacts?.length?local.journeyFacts:fallback.journeyFacts,
    arrivalStory:local.arrivalStory||fallback.arrivalStory,facts:local.facts?.length?local.facts:fallback.facts,dontMiss:local.dontMiss||fallback.dontMiss,
    audio:lang==='en'?{arrival:local.audio?.arrival??fallback.audio?.arrival,journey:local.audio?.journey?.length?local.audio.journey:fallback.audio?.journey}:local.audio};
}
function priceOf(p:Price|undefined):Price|null{
  if(!p||typeof p.isFree!=='boolean'||typeof p.currency!=='string'||!(/^[A-Z]{3}$/.test(p.currency))||!Number.isFinite(p.amount)||p.amount<0||p.amount>1e7)return null;
  return {amount:p.isFree?0:p.amount,currency:p.currency,isFree:p.isFree,max:!p.isFree&&p.max!==undefined&&Number.isFinite(p.max)&&p.max>=p.amount&&p.max<=1e7?p.max:undefined};
}
function publicFree(place:Place):boolean{
  return ['piazza navona','trevi fountain','spanish steps','piazzale michelangelo','piazza san marco','praca do comercio'].includes(normalize(place.name));
}
function mealLabel(value:string){if(/breakfast/i.test(value))return 'breakfast';if(/lunch/i.test(value))return 'lunch';if(/dinner/i.test(value))return 'dinner';if(/snack|bite|coffee/i.test(value))return 'snack';return '';}

export function makeCards(day:Day,lang:Lang):DayCard[]{
  const targets=new Set<string>(),fold=new Map<string,Stop>();
  for(const s of day.schedule){
    if(!/^arrival target$/i.test(s.statusLabel))continue;
    const match=day.schedule.find(p=>p.id!==s.id&&p.place.address===s.place.address&&p.place.name===s.place.name&&/booked ticket/i.test(p.statusLabel));
    if(match){targets.add(s.id);fold.set(match.id,s)}
  }
  const joined=new Set<string>();
  const entries:{card:DayCard;order:number;index:number}[]=[];
  function make(source:Extra,stop:Stop|null,food?:Food):DayCard {
    const x=source as Extra&CardFields;
    const extra=(food??{}) as CardFields;
    const timed=(x as Stop).time;
    const meal=mealLabel(string(x.mealSlot)||string(extra.mealSlot)||food?.mealLabel||'');
    const hint=(x.place.name+' '+(food?.orderSuggestion??''));
    const kind=x.category??extra.category??(/gelato|gelateria/i.test(hint)?'gelato':/coffee|caff[eè]|espresso/i.test(hint)&&food?'coffee':food||/food stop/i.test(stop?.statusLabel??'')?'food':'sight');
    const fallback=(food?.orderSuggestion??stop?.details??'').trim();
    const text=selectText({...extra,...x},lang), editorial=editorialWalk(x.place.name,lang);
    if(editorial){
      text.seeItems=text.seeItems?.length?text.seeItems:editorial.seeItems;
      text.journeyFacts=text.journeyFacts?.length?text.journeyFacts:editorial.journeyFacts;
      text.arrivalStory=text.arrivalStory||editorial.arrivalStory;
      text.facts=text.facts?.length?text.facts:editorial.facts;
      text.dontMiss=text.dontMiss||editorial.dontMiss;
      text.audio={arrival:(!x.arrivalStory&&!x.translations?.[lang]?.arrivalStory)?text.audio?.arrival??editorial.audio?.arrival:text.audio?.arrival,
        journey:(!x.journeyFacts?.length&&!x.translations?.[lang]?.journeyFacts?.length&&!text.audio?.journey?.length)?editorial.audio?.journey:text.audio?.journey};

    }
    if(!text.seeItems?.length)text.seeItems=fallback.split(/\s*;\s*|(?<=[.!?])\s+/).filter(Boolean).slice(0,3).map(s=>s.length>150?s.slice(0,147).trimEnd()+'…':s);
    const arrival=stop?fold.get(stop.id):null;
    const note=[arrival?`${arrival.time.display} · ${arrival.details}`:'',fallback].filter(Boolean).join('\n');
    return {id:x.id,place:x.place,time:timed?.localDateTime?new Intl.DateTimeFormat(lang,{timeZone:timed.timezone,hour:'numeric',minute:'2-digit'}).format(new Date(timed.localDateTime)):timed?.display??'',scheduled:stop,meal,
      booked:typeof x.ticketBooked==='boolean'?x.ticketBooked:/^(your booked ticket|ticket|family ticket)$/i.test(stop?.statusLabel??''),
      kind,price:priceOf(x.price??extra.price)??(kind==='sight'&&publicFree(x.place)?{amount:0,currency:'EUR',isFree:true}:null),text,photo:ownPhoto(x.photo??extra.photo??(editorial?'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1200&q=80':undefined)),note,oldIds:arrival?[arrival.id]:[]};
  }
  for(const [index,s] of day.schedule.entries()){
    if(targets.has(s.id))continue;
    const f=day.food.find(f=>normalize(f.place.name)===normalize(s.place.name));
    if(f)joined.add(f.id);
    // Keep imported schedule order, including timed windows and alternatives.
    entries.push({card:make(s,s,f),order:index,index});
  }
  for(const [index,f] of day.food.entries()){
    if(joined.has(f.id))continue;
    const card=make(f,null,f), rank={breakfast:9,lunch:12.5,snack:15.5,dinner:19}[card.meal];
    const before=rank===undefined?-1:day.schedule.findIndex(s=>{
      const stamp=s.time.localDateTime;if(!stamp)return false;
      const match=stamp.match(/T(\d\d):(\d\d)/);return !!match&&(+match[1]+(+match[2]/60))>=rank;
    });
    entries.push({card,order:before<0?day.schedule.length+.5:before-.5,index});
  }
  return entries.sort((a,b)=>a.order-b.order||a.index-b.index).map(x=>x.card);
}
export function displayPrice(p:Price,lang:Lang){
  const n=(v:number)=>new Intl.NumberFormat(lang,{maximumFractionDigits:2}).format(v);
  const symbol=new Intl.NumberFormat(lang,{style:'currency',currency:p.currency,currencyDisplay:'narrowSymbol'}).formatToParts(0).find(x=>x.type==='currency')?.value??p.currency;
  return symbol+n(p.amount)+(p.max!==undefined&&p.max!==p.amount?'–'+n(p.max):'');
}
export function priceTotals(cards:DayCard[],lang:Lang){
  const sums=new Map<string,{low:number;high:number}>();let missing=0;
  for(const c of cards){
    if(!c.price){missing++;continue}
    const p=c.price, s=sums.get(p.currency)??{low:0,high:0};
    sums.set(p.currency,{low:s.low+p.amount,high:s.high+(p.max??p.amount)});
  }
  return {value:[...sums].map(([currency,s])=>displayPrice({currency,amount:s.low,max:s.high,isFree:false},lang)).join(' + '),missing};
}
export function walkMetrics(start:{lat:number;lng:number}|null,place:Place,lang:Lang){
  if(!start||!place.coordinates)return '';
  const meters=distanceMeters(start,place.coordinates), minutes=Math.max(1,Math.round(meters/80));
  const dist=meters<1000?`${Math.round(meters)} m`:`${(meters/1000).toLocaleString(lang,{minimumFractionDigits:1,maximumFractionDigits:1})} km`;
  return `${dist} · ${minutes} min ${{en:'walk',es:'a pie',pt:'a pé'}[lang]}`;
}
