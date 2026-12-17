import type { POI } from '../types/poi';
export const europeCities = [["florence","Florence","Florencia","🇮🇹",43.7731,11.256],["venice","Venice","Venecia","🇮🇹",45.434,12.338],["vienna","Vienna","Viena","🇦🇹",48.2085,16.373],["munich","Munich","Múnich","🇩🇪",48.1374,11.5755],["barcelona","Barcelona","Barcelona","🇪🇸",41.385,2.176],["porto","Porto","Oporto","🇵🇹",41.145,-8.612],["algarve","Algarve","Algarve","🇵🇹",37.09,-8.25],["lisbon","Lisbon","Lisboa","🇵🇹",38.713,-9.14]] as const;
export const europePOIs: POI[] = [
  {
    "id": "florence-duomo",
    "name": "Florence Duomo",
    "nameEs": "Catedral de Florencia",
    "lat": 43.7731,
    "lng": 11.256,
    "category": "architecture",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "Brunelleschi completed the cathedral dome in 1436.",
    "longDescription": "Brunelleschi completed the cathedral dome in 1436. Look for the counterclockwise clock inside.",
    "facts": [
      "Look for the counterclockwise clock inside."
    ],
    "shortDescriptionEs": "Brunelleschi terminó la cúpula en 1436.",
    "longDescriptionEs": "Brunelleschi terminó la cúpula en 1436. Busca el reloj que gira en sentido antihorario.",
    "factsEs": [
      "Busca el reloj que gira en sentido antihorario."
    ],
    "sources": []
  },
  {
    "id": "florence-market",
    "name": "Mercato Centrale",
    "nameEs": "Mercado Central",
    "lat": 43.7764,
    "lng": 11.253,
    "category": "food",
    "emoji": "🍴",
    "triggerRadius": 90,
    "shortDescription": "The iron-and-glass market opened in 1874.",
    "longDescription": "The iron-and-glass market opened in 1874. Try a traditional lampredotto sandwich.",
    "facts": [
      "Try a traditional lampredotto sandwich."
    ],
    "shortDescriptionEs": "El mercado de hierro y vidrio abrió en 1874.",
    "longDescriptionEs": "El mercado de hierro y vidrio abrió en 1874. Prueba un bocadillo tradicional de lampredotto.",
    "factsEs": [
      "Prueba un bocadillo tradicional de lampredotto."
    ],
    "sources": []
  },
  {
    "id": "florence-bridge",
    "name": "Ponte Vecchio",
    "nameEs": "Puente Viejo",
    "lat": 43.768,
    "lng": 11.2531,
    "category": "history",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "Rebuilt in 1345, the bridge became home to goldsmiths.",
    "longDescription": "Rebuilt in 1345, the bridge became home to goldsmiths. View it from Ponte Santa Trinita.",
    "facts": [
      "View it from Ponte Santa Trinita."
    ],
    "shortDescriptionEs": "Reconstruido en 1345, el puente se convirtió en hogar de orfebres.",
    "longDescriptionEs": "Reconstruido en 1345, el puente se convirtió en hogar de orfebres. Contémplalo desde el puente Santa Trinita.",
    "factsEs": [
      "Contémplalo desde el puente Santa Trinita."
    ],
    "sources": []
  },
  {
    "id": "venice-rialto",
    "name": "Rialto Bridge",
    "nameEs": "Puente de Rialto",
    "lat": 45.438,
    "lng": 12.3359,
    "category": "history",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "The stone bridge was completed in 1591.",
    "longDescription": "The stone bridge was completed in 1591. Explore the nearby fish market in the morning.",
    "facts": [
      "Explore the nearby fish market in the morning."
    ],
    "shortDescriptionEs": "El puente de piedra se terminó en 1591.",
    "longDescriptionEs": "El puente de piedra se terminó en 1591. Explora el mercado de pescado cercano por la mañana.",
    "factsEs": [
      "Explora el mercado de pescado cercano por la mañana."
    ],
    "sources": []
  },
  {
    "id": "venice-marks",
    "name": "St. Mark's Square",
    "nameEs": "Plaza de San Marcos",
    "lat": 45.434,
    "lng": 12.3385,
    "category": "landmark",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "The square was the political and religious heart of the Venetian Republic.",
    "longDescription": "The square was the political and religious heart of the Venetian Republic. Look for the clock tower and its bronze figures.",
    "facts": [
      "Look for the clock tower and its bronze figures."
    ],
    "shortDescriptionEs": "La plaza fue el centro político y religioso de la República de Venecia.",
    "longDescriptionEs": "La plaza fue el centro político y religioso de la República de Venecia. Busca la torre del reloj y sus figuras de bronce.",
    "factsEs": [
      "Busca la torre del reloj y sus figuras de bronce."
    ],
    "sources": []
  },
  {
    "id": "venice-ghetto",
    "name": "Jewish Ghetto",
    "nameEs": "Barrio judío",
    "lat": 45.445,
    "lng": 12.326,
    "category": "history",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "In 1516 Venice restricted Jewish residents to this area.",
    "longDescription": "In 1516 Venice restricted Jewish residents to this area. Notice the unusually tall historic buildings.",
    "facts": [
      "Notice the unusually tall historic buildings."
    ],
    "shortDescriptionEs": "En 1516 Venecia obligó a los residentes judíos a vivir en esta zona.",
    "longDescriptionEs": "En 1516 Venecia obligó a los residentes judíos a vivir en esta zona. Observa los edificios históricos de altura inusual.",
    "factsEs": [
      "Observa los edificios históricos de altura inusual."
    ],
    "sources": []
  },
  {
  "id": "vienna-stephen",
    "name": "St. Stephen's Cathedral",
    "nameEs": "Catedral de San Esteban",
    "lat": 48.2085,
    "lng": 16.373,
    "category": "religion",
    "emoji": "⛪",
    "triggerRadius": 90,
    "shortDescription": "The Gothic south tower was completed in 1433.",
    "longDescription": "Look up at the Gothic cathedral's roof. Its glazed tiles form an imperial double-headed eagle and the city's coat of arms. Construction began in the twelfth century; the south tower rises 136 metres above the city. Inside, the building has served generations of Viennese worshippers. The great Pummerin bell is housed in the shorter north tower.",
    "facts": [
      "Construction began in the 12th century.",
      "The south tower rises 136 metres.",
      "There are 343 steps to the south tower's viewing chamber.",
      "The Pummerin bell hangs in the 68-metre north tower.",
      "The roof tiles depict a double-headed eagle and Vienna's coat of arms."
    ],
    "shortDescriptionEs": "La torre sur gótica se terminó en 1433.",
    "longDescriptionEs": "Mira el tejado de la catedral gótica. Sus tejas esmaltadas forman un águila imperial bicéfala y el escudo de la ciudad. La construcción comenzó en el siglo XII; la torre sur se eleva 136 metros. En el interior, generaciones de vieneses han acudido a rezar. La gran campana Pummerin está en la torre norte.",
    "factsEs": [
      "La construcción comenzó en el siglo XII.",
      "La torre sur mide 136 metros.",
      "Hay 343 escalones hasta el mirador de la torre sur.",
      "La campana Pummerin cuelga en la torre norte de 68 metros.",
      "Las tejas representan un águila bicéfala y el escudo de Viena."
    ],
    "sources": [
      {
        "label": "Vienna Tourist Board — St. Stephen's Cathedral",
        "url": "https://www.wien.info/en/see-do/sights-from-a-to-z/st-stephens-cathedral-359690"
      }
    ],
    "namePt": "Catedral de Santo Estêvão",
    "longDescriptionPt": "Olhe para o telhado da catedral gótica. As telhas vidradas formam uma águia imperial de duas cabeças e o brasão da cidade. A construção começou no século XII; a torre sul eleva-se a 136 metros. No interior, gerações de vienenses vieram rezar. O grande sino Pummerin encontra-se na torre norte.",
    "shortDescriptionPt": "A torre sul gótica tem 136 metros.",
    "factsPt": [
      "A construção começou no século XII.",
      "A torre sul tem 136 metros.",
      "Há 343 degraus até à sala panorâmica da torre sul.",
      "O sino Pummerin está na torre norte de 68 metros.",
      "As telhas representam uma águia bicéfala e o brasão de Viena."
    ]
  },
  {
    "id": "vienna-hofburg",
    "name": "Hofburg Palace",
    "nameEs": "Palacio Hofburg",
    "lat": 48.2065,
    "lng": 16.3653,
    "category": "history",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "The Habsburg rulers expanded this palace over centuries.",
    "longDescription": "The Habsburg rulers expanded this palace over centuries. Explore the Schweizerhof courtyard.",
    "facts": [
      "Explore the Schweizerhof courtyard."
    ],
    "shortDescriptionEs": "Los Habsburgo ampliaron este palacio durante siglos.",
    "longDescriptionEs": "Los Habsburgo ampliaron este palacio durante siglos. Explora el patio Schweizerhof.",
    "factsEs": [
      "Explora el patio Schweizerhof."
    ],
    "sources": []
  },
  {
    "id": "vienna-schonbrunn",
    "name": "Schönbrunn Palace",
    "nameEs": "Palacio Schönbrunn",
    "lat": 48.1845,
    "lng": 16.3122,
    "category": "architecture",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "Maria Theresa transformed the Habsburg summer residence in the eighteenth century.",
    "longDescription": "Maria Theresa transformed the Habsburg summer residence in the eighteenth century. Walk toward the Gloriette for the view.",
    "facts": [
      "Walk toward the Gloriette for the view."
    ],
    "shortDescriptionEs": "María Teresa transformó la residencia de verano de los Habsburgo en el siglo XVIII.",
    "longDescriptionEs": "María Teresa transformó la residencia de verano de los Habsburgo en el siglo XVIII. Camina hacia la Gloriette para disfrutar de la vista.",
    "factsEs": [
      "Camina hacia la Gloriette para disfrutar de la vista."
    ],
    "sources": []
  },
  {
    "id": "munich-marienplatz",
    "name": "Marienplatz",
    "nameEs": "Marienplatz",
    "lat": 48.1374,
    "lng": 11.5755,
    "category": "history",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "Munich's central square dates to the city's foundation in 1158.",
    "longDescription": "Munich's central square dates to the city's foundation in 1158. Watch the town hall Glockenspiel; confirm show times.",
    "facts": [
      "Watch the town hall Glockenspiel; confirm show times."
    ],
    "shortDescriptionEs": "La plaza central de Múnich se remonta a la fundación de la ciudad en 1158.",
    "longDescriptionEs": "La plaza central de Múnich se remonta a la fundación de la ciudad en 1158. Mira el carillón del ayuntamiento; confirma los horarios.",
    "factsEs": [
      "Mira el carillón del ayuntamiento; confirma los horarios."
    ],
    "sources": []
  },
  {
    "id": "munich-market",
    "name": "Viktualienmarkt",
    "nameEs": "Mercado Viktualienmarkt",
    "lat": 48.1351,
    "lng": 11.576,
    "category": "food",
    "emoji": "🍴",
    "triggerRadius": 90,
    "shortDescription": "This food market has operated since 1807.",
    "longDescription": "This food market has operated since 1807. Try a pretzel and traditional Bavarian specialties.",
    "facts": [
      "Try a pretzel and traditional Bavarian specialties."
    ],
    "shortDescriptionEs": "Este mercado de alimentos funciona desde 1807.",
    "longDescriptionEs": "Este mercado de alimentos funciona desde 1807. Prueba un pretzel y especialidades bávaras.",
    "factsEs": [
      "Prueba un pretzel y especialidades bávaras."
    ],
    "sources": []
  },
  {
    "id": "munich-frauenkirche",
    "name": "Frauenkirche",
    "nameEs": "Catedral de Nuestra Señora",
    "lat": 48.1386,
    "lng": 11.5736,
    "category": "religion",
    "emoji": "⛪",
    "triggerRadius": 90,
    "shortDescription": "The twin-towered cathedral was built in the late fifteenth century.",
    "longDescription": "The twin-towered cathedral was built in the late fifteenth century. Look for the legendary Devil's Footprint.",
    "facts": [
      "Look for the legendary Devil's Footprint."
    ],
    "shortDescriptionEs": "La catedral de dos torres se construyó a finales del siglo XV.",
    "longDescriptionEs": "La catedral de dos torres se construyó a finales del siglo XV. Busca la legendaria huella del diablo.",
    "factsEs": [
      "Busca la legendaria huella del diablo."
    ],
    "sources": []
  },
  {
    "id": "barcelona-sagrada",
    "name": "Sagrada Família",
    "nameEs": "Sagrada Familia",
    "lat": 41.4036,
    "lng": 2.1744,
    "category": "architecture",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "Gaudí took over the church project in 1883.",
    "longDescription": "Gaudí took over the church project in 1883. Compare the Nativity and Passion facades.",
    "facts": [
      "Compare the Nativity and Passion facades."
    ],
    "shortDescriptionEs": "Gaudí asumió el proyecto de la iglesia en 1883.",
    "longDescriptionEs": "Gaudí asumió el proyecto de la iglesia en 1883. Compara las fachadas del Nacimiento y de la Pasión.",
    "factsEs": [
      "Compara las fachadas del Nacimiento y de la Pasión."
    ],
    "sources": []
  },
  {
    "id": "barcelona-cathedral",
    "name": "Barcelona Cathedral",
    "nameEs": "Catedral de Barcelona",
    "lat": 41.3839,
    "lng": 2.1762,
    "category": "religion",
    "emoji": "⛪",
    "triggerRadius": 90,
    "shortDescription": "The Gothic cathedral was built over several centuries.",
    "longDescription": "The Gothic cathedral was built over several centuries. Look for the thirteen white geese in the cloister.",
    "facts": [
      "Look for the thirteen white geese in the cloister."
    ],
    "shortDescriptionEs": "La catedral gótica se construyó durante varios siglos.",
    "longDescriptionEs": "La catedral gótica se construyó durante varios siglos. Busca los trece gansos blancos del claustro.",
    "factsEs": [
      "Busca los trece gansos blancos del claustro."
    ],
    "sources": []
  },
  {
    "id": "barcelona-batllo",
    "name": "Casa Batlló",
    "nameEs": "Casa Batlló",
    "lat": 41.3917,
    "lng": 2.165,
    "category": "architecture",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "Gaudí remodeled this house between 1904 and 1906.",
    "longDescription": "Gaudí remodeled this house between 1904 and 1906. View the dragon-like roof from across the street.",
    "facts": [
      "View the dragon-like roof from across the street."
    ],
    "shortDescriptionEs": "Gaudí remodeló esta casa entre 1904 y 1906.",
    "longDescriptionEs": "Gaudí remodeló esta casa entre 1904 y 1906. Observa el tejado con forma de dragón desde la acera opuesta.",
    "factsEs": [
      "Observa el tejado con forma de dragón desde la acera opuesta."
    ],
    "sources": []
  },
  {
    "id": "porto-bento",
    "name": "São Bento Station",
    "nameEs": "Estación de São Bento",
    "lat": 41.1456,
    "lng": -8.6109,
    "category": "art",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "The station opened in 1916 and features Jorge Colaço's tile panels.",
    "longDescription": "The station opened in 1916 and features Jorge Colaço's tile panels. Read the scenes of Portuguese history in the entrance hall.",
    "facts": [
      "Read the scenes of Portuguese history in the entrance hall."
    ],
    "shortDescriptionEs": "La estación abrió en 1916 y cuenta con azulejos de Jorge Colaço.",
    "longDescriptionEs": "La estación abrió en 1916 y cuenta con azulejos de Jorge Colaço. Observa las escenas de la historia portuguesa en el vestíbulo.",
    "factsEs": [
      "Observa las escenas de la historia portuguesa en el vestíbulo."
    ],
    "sources": []
  },
  {
    "id": "porto-bridge",
    "name": "Dom Luís I Bridge",
    "nameEs": "Puente Don Luis I",
    "lat": 41.1401,
    "lng": -8.6094,
    "category": "architecture",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "The iron arch bridge was completed in 1886.",
    "longDescription": "The iron arch bridge was completed in 1886. Walk across the upper deck for the river view.",
    "facts": [
      "Walk across the upper deck for the river view."
    ],
    "shortDescriptionEs": "El puente de arco de hierro se terminó en 1886.",
    "longDescriptionEs": "El puente de arco de hierro se terminó en 1886. Cruza el tablero superior para disfrutar de la vista del río.",
    "factsEs": [
      "Cruza el tablero superior para disfrutar de la vista del río."
    ],
    "sources": []
  },
  {
    "id": "porto-bolhao",
    "name": "Mercado do Bolhão",
    "nameEs": "Mercado de Bolhão",
    "lat": 41.1498,
    "lng": -8.6075,
    "category": "food",
    "emoji": "🍴",
    "triggerRadius": 90,
    "shortDescription": "The historic market opened in 1914 and reopened after renovation in 2022.",
    "longDescription": "The historic market opened in 1914 and reopened after renovation in 2022. Explore the traditional food stalls.",
    "facts": [
      "Explore the traditional food stalls."
    ],
    "shortDescriptionEs": "El mercado histórico abrió en 1914 y reabrió tras su renovación en 2022.",
    "longDescriptionEs": "El mercado histórico abrió en 1914 y reabrió tras su renovación en 2022. Explora los puestos de comida tradicional.",
    "factsEs": [
      "Explora los puestos de comida tradicional."
    ],
    "sources": []
  },
  {
    "id": "algarve-marina",
    "name": "Vilamoura Marina",
    "nameEs": "Marina de Vilamoura",
    "lat": 37.0768,
    "lng": -8.1195,
    "category": "landmark",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "Vilamoura developed as a planned resort in the twentieth century.",
    "longDescription": "Vilamoura developed as a planned resort in the twentieth century. Look for the nearby Roman ruins of Cerro da Vila.",
    "facts": [
      "Look for the nearby Roman ruins of Cerro da Vila."
    ],
    "shortDescriptionEs": "Vilamoura se desarrolló como destino turístico planificado en el siglo XX.",
    "longDescriptionEs": "Vilamoura se desarrolló como destino turístico planificado en el siglo XX. Busca las ruinas romanas cercanas de Cerro da Vila.",
    "factsEs": [
      "Busca las ruinas romanas cercanas de Cerro da Vila."
    ],
    "sources": []
  },
  {
    "id": "algarve-falesia",
    "name": "Praia da Falésia",
    "nameEs": "Playa de Falésia",
    "lat": 37.085,
    "lng": -8.17,
    "category": "nature",
    "emoji": "🌿",
    "triggerRadius": 90,
    "shortDescription": "Wind and sea shaped the colorful coastal cliffs.",
    "longDescription": "Wind and sea shaped the colorful coastal cliffs. Enjoy the views from safe paths away from cliff edges.",
    "facts": [
      "Enjoy the views from safe paths away from cliff edges."
    ],
    "shortDescriptionEs": "El viento y el mar moldearon los acantilados de colores.",
    "longDescriptionEs": "El viento y el mar moldearon los acantilados de colores. Disfruta de las vistas desde senderos seguros lejos del borde.",
    "factsEs": [
      "Disfruta de las vistas desde senderos seguros lejos del borde."
    ],
    "sources": []
  },
  {
    "id": "algarve-piedade",
    "name": "Ponta da Piedade",
    "nameEs": "Ponta da Piedade",
    "lat": 37.0805,
    "lng": -8.6695,
    "category": "nature",
    "emoji": "🌿",
    "triggerRadius": 90,
    "shortDescription": "The Lagos headland features natural limestone arches and sea stacks.",
    "longDescription": "The Lagos headland features natural limestone arches and sea stacks. Use the boardwalk viewpoints and check sea conditions before boat trips.",
    "facts": [
      "Use the boardwalk viewpoints and check sea conditions before boat trips."
    ],
    "shortDescriptionEs": "El promontorio de Lagos tiene arcos naturales de piedra caliza.",
    "longDescriptionEs": "El promontorio de Lagos tiene arcos naturales de piedra caliza. Usa los miradores de las pasarelas y consulta el estado del mar antes de navegar.",
    "factsEs": [
      "Usa los miradores de las pasarelas y consulta el estado del mar antes de navegar."
    ],
    "sources": []
  },
  {
    "id": "lisbon-comercio",
    "name": "Praça do Comércio",
    "nameEs": "Plaza del Comercio",
    "lat": 38.7078,
    "lng": -9.1364,
    "category": "history",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "The square was rebuilt after the earthquake of 1755.",
    "longDescription": "The square was rebuilt after the earthquake of 1755. Walk down to the Cais das Colunas river steps.",
    "facts": [
      "Walk down to the Cais das Colunas river steps."
    ],
    "shortDescriptionEs": "La plaza se reconstruyó después del terremoto de 1755.",
    "longDescriptionEs": "La plaza se reconstruyó después del terremoto de 1755. Camina hasta las escaleras de Cais das Colunas junto al río.",
    "factsEs": [
      "Camina hasta las escaleras de Cais das Colunas junto al río."
    ],
    "sources": []
  },
  {
    "id": "lisbon-belem",
    "name": "Belém Tower",
    "nameEs": "Torre de Belém",
    "lat": 38.6916,
    "lng": -9.216,
    "category": "history",
    "emoji": "🏛️",
    "triggerRadius": 90,
    "shortDescription": "Built in the early sixteenth century to defend Lisbon's harbor.",
    "longDescription": "Built in the early sixteenth century to defend Lisbon's harbor. Look for the carved stone rhinoceros.",
    "facts": [
      "Look for the carved stone rhinoceros."
    ],
    "shortDescriptionEs": "Construida a principios del siglo XVI para defender el puerto de Lisboa.",
    "longDescriptionEs": "Construida a principios del siglo XVI para defender el puerto de Lisboa. Busca el rinoceronte tallado en piedra.",
    "factsEs": [
      "Busca el rinoceronte tallado en piedra."
    ],
    "sources": []
  },
  {
    "id": "lisbon-jeronimos",
    "name": "Jerónimos Monastery",
    "nameEs": "Monasterio de los Jerónimos",
    "lat": 38.697,
    "lng": -9.2065,
    "category": "religion",
    "emoji": "⛪",
    "triggerRadius": 90,
    "shortDescription": "Manuel I began the monastery in 1501.",
    "longDescription": "Manuel I began the monastery in 1501. Study the intricate Manueline carvings; check opening days.",
    "facts": [
      "Study the intricate Manueline carvings; check opening days."
    ],
    "shortDescriptionEs": "Manuel I inició el monasterio en 1501.",
    "longDescriptionEs": "Manuel I inició el monasterio en 1501. Observa las tallas manuelinas y confirma los días de apertura.",
    "factsEs": [
      "Observa las tallas manuelinas y confirma los días de apertura."
    ],
    "sources": []
  }
];
