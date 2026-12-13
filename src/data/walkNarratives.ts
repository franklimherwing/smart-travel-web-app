import type { CardText, Lang } from '../utils/dayCards';

// Editorial script based on the Parco archeologico del Colosseo: the
// amphitheatre overview, underground levels, and lost ambulatories.
const colosseum:Record<Lang,CardText>={
 en:{
  seeItems:['The stacked arches of the outer wall','The arena and its seating levels','The underground structure, where visible'],
  journeyFacts:[
   'As you approach, watch how the Colosseum comes into view in sections. From close up you see individual arches first. From farther back, the curve connects them into a single building. That change in perspective is part of what makes the approach so memorable.',
   'The arena sits in a valley that once held an artificial lake in Nero’s palace grounds. The Flavian emperors turned this space into a public amphitheatre. The valley helps explain why the structure can seem to grow taller as you walk down toward it.',
  ],
  arrivalStory:`You’re at the Colosseum. Before looking for the entrance, find a safe place to stop for a few seconds. Look at one arch straight in front of you. Then let your eyes follow the repeated openings around the curve. What looks like decoration from a distance is also part of a building made to hold and move crowds.

The monument’s original name comes from the Flavian dynasty. Vespasian began it, and his son Titus opened it in the year eighty. The site had been a lake on the grounds of Nero’s palace. Putting a public gathering place here changed who could use this part of central Rome. But access did not mean equality. Inside, where you could sit told other people something about your position in Roman society. The seating was not simply a set of seats facing a show. It put Rome’s social order on display, too.

The arena was only the visible half of the operation. Under its floor, crews organized performers, animals and equipment out of sight. At first, parts of the underground complex were made of wood. The emperor Domitian later replaced them with masonry. Platforms and trapdoors could make an animal or a piece of scenery appear on the arena floor from below. Seen from the seats, the effect might have seemed sudden. Beneath the floor, it took people, machinery and careful timing.

Look for the contrast between the outside wall and the inner rings that are now exposed. The Colosseum did not simply go from being a Roman arena to being a ruin. After the spectacles ended, people found other uses for the space. Parts became homes and workshops, and stone was taken away for other buildings. What you can see today is the result of that long history, not a single moment of destruction.

If you go inside, try this: choose one opening and follow it with your eyes toward the center. Picture the sound of people entering from different directions, then imagine someone below the floor preparing for the next event. These are two different views of the same building: the public show and all the work that made it possible.`,
  facts:['Titus inaugurated the amphitheatre in 80 CE.','The underground rooms were later rebuilt in masonry under Domitian.','The building served new purposes in the Middle Ages.'],
  dontMiss:'From a safe stopping point, trace the curve of the surviving outer wall and compare it with the lower exposed inner rings.'
 },
 es:{
  seeItems:['Los arcos superpuestos del muro exterior','La arena y sus niveles de gradas','La estructura subterránea, donde sea visible'],
  journeyFacts:[
   'Al acercarte, mira cómo aparece el Coliseo por partes. De cerca ves primero los arcos. Desde más lejos, la curva los une en un solo edificio. Ese cambio de perspectiva hace que la llegada sea especial.',
   'La arena está en un valle donde antes había un lago artificial del palacio de Nerón. Los emperadores flavios convirtieron ese espacio en un anfiteatro público. Por eso el edificio parece ganar altura conforme bajas hacia él.',
  ],
  arrivalStory:`Ya estás en el Coliseo. Antes de buscar la entrada, encuentra un lugar seguro para detenerte. Mira uno de los arcos que tienes enfrente. Luego sigue con la vista la sucesión de arcos alrededor del edificio. Lo que parece un adorno también formaba parte de una estructura pensada para recibir y mover grandes multitudes.

El nombre original del monumento viene de la dinastía Flavia. Vespasiano inició la construcción y su hijo Tito lo inauguró en el año ochenta. En este lugar había un lago en los terrenos del palacio de Nerón. Crear aquí un espacio para el público cambió quién podía reunirse en esta parte de Roma. Pero entrar no significaba que todos fueran iguales. La ubicación de un asiento reflejaba el lugar de su ocupante en la sociedad romana. El Coliseo mostraba tanto el espectáculo como el orden social de la ciudad.

La arena era solo la parte visible. Debajo del suelo, trabajadores preparaban personas, animales y objetos sin que el público los viera. Al principio, parte de ese espacio bajo tierra era de madera. Más tarde, el emperador Domiciano lo reconstruyó con muros de piedra. Había plataformas y trampillas por las que podían aparecer animales o elementos de la escena. Desde las gradas, parecía que surgían de la nada. Debajo de la arena, aquello requería personal, máquinas y coordinación.

Observa el contraste entre el muro exterior y los anillos interiores que hoy quedan al descubierto. El Coliseo no pasó directamente de ser un anfiteatro romano a convertirse en una ruina. Tras el final de los espectáculos, se le dieron otros usos. Algunas partes sirvieron como viviendas o talleres y se extrajo piedra para otras construcciones. Lo que vemos hoy es el resultado de muchos siglos, no de un solo accidente.

Si entras, elige una abertura y sigue su dirección hacia el centro. Imagina primero el ruido del público al llegar. Ahora piensa en alguien debajo del suelo, preparando lo que viene después. Son dos maneras de mirar el mismo lugar: el espectáculo y el trabajo que lo hacía posible.`,
  facts:['Tito inauguró el anfiteatro en el año 80.','Domiciano reconstruyó en piedra los espacios subterráneos.','El edificio tuvo nuevos usos en la Edad Media.'],
  dontMiss:'Desde un punto seguro, sigue la curva del muro exterior con la vista y compárala con los anillos interiores que quedaron expuestos.'
 },
 pt:{
  seeItems:['Os arcos sobrepostos da parede externa','A arena e os níveis de arquibancadas','A estrutura subterrânea, onde estiver visível'],
  journeyFacts:[
   'Ao se aproximar, repare como o Coliseu aparece em partes. De perto, você vê primeiro cada arco. De mais longe, a curva junta todos em um só edifício. Essa mudança de perspectiva torna a chegada tão marcante.',
   'A arena fica em um vale onde havia um lago artificial nos terrenos do palácio de Nero. Os imperadores flávios transformaram o lugar em um anfiteatro público. Observe como o prédio parece crescer quando você desce em direção a ele.',
  ],
  arrivalStory:`Você chegou ao Coliseu. Antes de procurar a entrada, encontre um lugar seguro para parar por alguns segundos. Olhe para um arco à sua frente. Depois, acompanhe com os olhos a sequência de aberturas ao longo da curva. O que de longe parece decoração também fazia parte de um edifício construído para receber e distribuir multidões.

O nome original do monumento vem da dinastia Flávia. Vespasiano começou a obra, e seu filho Tito inaugurou o anfiteatro no ano oitenta. Ali havia um lago nos terrenos do palácio de Nero. Construir um espaço público nesse ponto mudou quem podia ocupar essa parte de Roma. Mas entrar não significava ser tratado da mesma maneira. O lugar onde cada pessoa se sentava dizia muito sobre sua posição na sociedade romana. A arquitetura mostrava tanto o espetáculo quanto a hierarquia da cidade.

A arena era apenas a parte visível. Embaixo do piso, equipes preparavam pessoas, animais e equipamentos longe dos olhos do público. Parte da estrutura subterrânea era de madeira no começo. Mais tarde, o imperador Domiciano a reconstruiu em alvenaria. Plataformas e alçapões permitiam que animais ou peças de cenário aparecessem na arena de baixo para cima. Para quem assistia, tudo podia parecer repentino. Para quem trabalhava no subsolo, era preciso sincronizar pessoas e máquinas.

Observe a diferença entre a parede externa e os anéis internos que hoje estão expostos. O Coliseu não passou diretamente de arena romana a ruína. Depois que os espetáculos acabaram, ele teve outras funções. Algumas partes foram usadas como moradias e oficinas. Pedras foram retiradas para outras construções. O que vemos hoje é o resultado de uma história longa, não de um único episódio de destruição.

Se você entrar, escolha uma abertura e acompanhe sua direção até o centro. Imagine o barulho de pessoas chegando de vários lados. Depois, pense em alguém preparando o próximo evento abaixo do piso. São duas visões do mesmo lugar: o espetáculo que o público via e o trabalho que fazia tudo acontecer.`,
  facts:['Tito inaugurou o anfiteatro no ano 80.','Domiciano reconstruiu a estrutura subterrânea em alvenaria.','O edifício teve outros usos na Idade Média.'],
  dontMiss:'De um ponto seguro, acompanhe a curva da parede externa com os olhos e compare com os anéis internos expostos.'
 }
};
export function editorialWalk(name:string,language:Lang):CardText|null{
  if(!/^(colosseum|colosseo|coliseo|coliseu)(\b|\s)/i.test(name.trim()))return null;
  const prefix='/city-packs/rome/colosseum-'+language;
  return {...colosseum[language],audio:{arrival:prefix+'-arrival.mp3',journey:[prefix+'-walk-1.mp3',prefix+'-walk-2.mp3']}};
}
