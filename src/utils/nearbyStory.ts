import { editorialWalk } from '../data/walkNarratives';
import type { POI } from '../types/poi';

const histories: Record<string, { en: string; es: string }> = {
  // History and architectural details: https://www.turismoroma.it/en/places/pantheon
  pantheon: {
    en: `Look up at the inscription above the columns. It names Marcus Agrippa, who built an earlier temple here in twenty-seven BC. The building you see today is mostly a reconstruction from the reign of Hadrian, more than a century later. The older name stayed on the front, even after the temple had been rebuilt.

    The porch looks like a familiar Roman temple. Behind it is something quite different: a vast round room under a concrete dome. The distance from the floor to the top of the dome is about the same as the width of the room. Imagine drawing a sphere inside it. The top of that sphere would touch the opening in the roof.

    The opening is called the oculus. As the sun moves, a circle of light travels across the walls and the recessed squares of the dome. Rain can enter through the same opening, and small drains in the floor carry it away.

    In the seventh century the temple became a Christian church. Its new use helped keep it standing across centuries in which many Roman buildings fell into ruin or lost their stone to other projects. The painter Raphael was later buried here. The next time you look at the facade, think of the different periods sharing this one building: Agrippa’s inscription, Hadrian’s dome, and the church that is still in use today.`,
    es: `Mira la inscripción sobre las columnas. Lleva el nombre de Marco Agripa, que construyó aquí un templo en el año veintisiete antes de Cristo. El edificio actual se reconstruyó más de un siglo después, durante el reinado de Adriano. El nombre de Agripa permaneció en la fachada.

    El pórtico parece el de un templo romano tradicional. Detrás se abre una gran sala circular bajo una cúpula de hormigón. La altura desde el suelo hasta lo alto de la cúpula es casi igual al ancho de la sala. Imagina una esfera dentro del edificio. Su parte superior tocaría la abertura del techo.

    Esa abertura se llama óculo. Con el paso del sol, un círculo de luz se mueve por las paredes y por los cuadrados hundidos de la cúpula. También puede entrar lluvia. El agua sale por pequeños desagües en el suelo.

    En el siglo séptimo, el templo se convirtió en una iglesia cristiana. Ese cambio de uso ayudó a conservarlo mientras muchos otros edificios romanos caían en ruinas o perdían sus piedras. Aquí también fue enterrado el pintor Rafael. Fíjate en cómo conviven tres épocas: la inscripción de Agripa, la cúpula de Adriano y una iglesia que sigue en uso.`,
  },
  // https://turismoroma.it/en/places/navona-square
  navona: {
    en: `The first clue to Piazza Navona’s history is its shape. Stand near one end and look down the long, narrow square. The buildings follow the outline of a stadium that the emperor Domitian opened in the year eighty-six. People gathered there to watch athletic competitions. Much of the original structure is now below the street. At the north end, you can still see part of it in the archaeological area near Piazza di Tor Sanguigna.

    The square took on a different character in the seventeenth century. Pope Innocent the Tenth’s family, the Pamphilj, had a palace on its western side. Bernini designed the Fountain of the Four Rivers in the middle. Its river figures represent the Danube, the Ganges, the Nile, and the Río de la Plata. Try looking through the openings in the rocky base. From one side the fountain seems solid; as you walk around, you can see how much open space lies beneath the obelisk.

    There is another piece of history that’s hard to imagine on a dry day. For generations the square was partly flooded on summer weekends. Residents came for relief from the heat, and the flooded square gave people another reason to gather where spectators had gathered in Roman times.`,
    es: `La primera pista sobre la historia de Piazza Navona está en su forma. Ponte cerca de un extremo y mira la plaza larga y estrecha. Los edificios siguen el contorno de un estadio que el emperador Domiciano inauguró en el año ochenta y seis. Allí se celebraban competiciones de atletismo. Gran parte de la estructura original está bajo la calle. Cerca del extremo norte se pueden ver restos del estadio en la zona arqueológica junto a Piazza di Tor Sanguigna.

    En el siglo diecisiete cambió el aspecto de la plaza. La familia del papa Inocencio Décimo, los Pamphilj, tenía un palacio en el lado occidental. Bernini diseñó en el centro la Fuente de los Cuatro Ríos. Sus figuras representan el Danubio, el Ganges, el Nilo y el Río de la Plata. Mira por los huecos de la base rocosa. Al rodear la fuente, se ve el espacio abierto que queda bajo el obelisco.

    Cuesta imaginar qué ocurría aquí en algunos fines de semana de verano. Durante generaciones se inundaba una parte de la plaza. Los vecinos venían a refrescarse y a pasar el rato en el mismo espacio donde se reunían los espectadores en tiempos de Roma.`,
  },
};

const normalize = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function nearbyStory(place: POI, language: string) {
  const es = language === 'es';
  const name = es ? place.nameEs ?? place.name : place.name;
  const featured = histories[place.id]?.[es ? 'es' : 'en'];
  const editorial = editorialWalk(place.name, es ? 'es' : 'en')?.arrivalStory;
  const research = place.wikiResearch;
  const history = featured || editorial ||
    ((research?.language === language ? research.extract : '') || (es ? place.longDescriptionEs ?? place.longDescription : place.longDescription));
  const short = es ? place.shortDescriptionEs ?? place.shortDescription : place.shortDescription;
  const facts = es ? place.factsEs ?? place.facts : place.facts;
  const body: string[] = [];
  for (const paragraph of [history, short, ...facts]) {
    const clean = paragraph.trim();
    const key = normalize(clean);
    if (!key || key === normalize(name) || body.some(previous => normalize(previous).includes(key))) continue;
    body.push(/[.!?…]$/.test(clean) ? clean : clean + '.');
  }
  // Places with only a label or a short directory description wait for researched content.
  if (body.join(' ').length < 130) return '';
  const intro = es ? `Cerca de ti está ${name}.` : `Near you is ${name}.`;
  return [intro, ...body].join(' ');
}

export function nearbySpeechChunks(story: string) {
  // Keep each utterance short for mobile speech engines, with no truncation.
  const chunks: string[] = [];
  let chunk = '';
  for (const word of story.trim().split(/\s+/)) {
    if (chunk && chunk.length + word.length + 1 > 145) {
      chunks.push(chunk);
      chunk = '';
    }
    chunk += (chunk ? ' ' : '') + word;
  }
  if (chunk) chunks.push(chunk);
  return chunks;
}
