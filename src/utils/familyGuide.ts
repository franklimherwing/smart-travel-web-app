import type {Lang} from './dayCards';
import type {POI} from '../types/poi';
export const tr=(lang:Lang,en:string,es:string,pt:string)=>({en,es,pt}[lang]);
export const phrases={
 en:['Welcome to {place}. I’m your guide.','Ready? Let’s begin.','Keep your phone handy; I’ll tell you where to look.','Let’s discover {place}.','Here is our next stop.','Take a moment to look around.','What details can you spot?','Notice the surroundings.','There is more to discover.','Let’s explore at an easy pace.','Pause and take in the view.','Imagine this place long ago.','Every stop has a story.','Look closely at the details.','Let’s see what we can find.','Our walk continues.','Now for a different perspective.','Take your time here.','See what catches your eye.','One more discovery awaits.'],
 es:['Bienvenido a {place}. Soy tu guía.','¿Listo? Empecemos.','Ten el móvil a mano; te diré dónde mirar.','Descubramos {place}.','Aquí está nuestra próxima parada.','Dedica un momento a mirar alrededor.','¿Qué detalles puedes ver?','Observa el entorno.','Hay más por descubrir.','Exploremos a un ritmo tranquilo.','Haz una pausa y disfruta de la vista.','Imagina este lugar hace mucho tiempo.','Cada parada tiene una historia.','Fíjate en los detalles.','Veamos qué podemos encontrar.','Continuamos el paseo.','Ahora, otra perspectiva.','Tómate tu tiempo aquí.','Mira qué llama tu atención.','Nos espera otro descubrimiento.'],
 pt:['Bem-vindo a {place}. Sou o seu guia.','Pronto? Vamos começar.','Tenha o telemóvel à mão; direi para onde olhar.','Vamos descobrir {place}.','Aqui está a nossa próxima paragem.','Observe os arredores por um momento.','Que pormenores consegue ver?','Repare no ambiente.','Há mais para descobrir.','Vamos explorar com calma.','Faça uma pausa e aprecie a vista.','Imagine este lugar há muito tempo.','Cada paragem tem uma história.','Observe os pormenores.','Vamos ver o que encontramos.','O passeio continua.','Agora, outra perspetiva.','Não tenha pressa aqui.','Veja o que chama a sua atenção.','Há mais uma descoberta à espera.']
};
export function opener(lang:Lang,used:Set<number>,place:string){const i=phrases[lang].findIndex((_,n)=>!used.has(n));if(i<0)return '';used.add(i);return phrases[lang][i].replace('{place}',place)}
export function safeFacts(p:POI,lang:Lang){if(!p.sources.length)return [];if(p.didYouKnow)return p.didYouKnow[lang].slice(0,5);if(p.lookFor||p.id.includes('-osm-'))return [];const values=lang==='es'?p.factsEs:lang==='pt'?p.factsPt:p.facts;return (values??[]).filter(f=>!/^\s*(look |mira |olhe |address:|opening hours:|website:|phone:|mapped |notice |explore |find |observe |busca |fíjate |repare )/i.test(f)).slice(0,5)}
export function storyLanguage(p:POI,lang:Lang):Lang{return p.story?.[lang]||(lang==='es'&&p.longDescriptionEs)||(lang==='pt'&&p.longDescriptionPt)?lang:p.wikiResearch?.language??'en'}
export function localPhraseSet(city:string){
 const key=city.toLowerCase();
 if(/venice|venezia|rome|roma|florence|firenze|pisa/.test(key))return {locale:'it-IT',phrases:['Un biglietto, per favore.','Il conto, per favore.','Mi può aiutare, per favore?']};
 if(/vienna|wien|munich|münchen|viena/.test(key))return {locale:'de-DE',phrases:['Eine Fahrkarte, bitte.','Die Rechnung, bitte.','Können Sie mir bitte helfen?']};
 if(/porto|lisbon|lisboa|algarve/.test(key))return {locale:'pt-PT',phrases:['Um bilhete, por favor.','A conta, por favor.','Pode ajudar-me, por favor?']};
 if(/barcelona|madrid|guatemala|zacapa/.test(key))return {locale:'es-ES',phrases:['Un billete, por favor.','La cuenta, por favor.','¿Me puede ayudar, por favor?']};
 if(/boston|london/.test(key))return {locale:'en-US',phrases:['One ticket, please.','The bill, please.','Could you help me, please?']};
 return null;
}
