import { normalizeSearchText } from '../domain/normalizeText';
import type {
  Episode,
  EpisodePlatformLinkRow,
  Platform,
  Season,
  Series,
  SeriesPlatformAvailabilityRow,
} from '../domain/types';

const SEED_TIMESTAMP = 1797984000000; // Fixed deterministic seed timestamp (2026-12-22)

export interface SeriesPosterStyle {
  bg: string;
  accent: string;
  textColor: string;
  monogram: string;
  subtitle: string;
}

export const SERIES_POSTER_STYLES: Record<string, SeriesPosterStyle> = {
  dark: {
    bg: '#0E2430',
    accent: '#FDE047',
    textColor: '#EDF8FF',
    monogram: 'DARK',
    subtitle: 'WINDEN',
  },
  'peaky-blinders': {
    bg: '#1E293B',
    accent: '#C9A227',
    textColor: '#EDF8FF',
    monogram: 'PB',
    subtitle: 'BIRMINGHAM',
  },
  'breaking-bad': {
    bg: '#143D2B',
    accent: '#7DD3A5',
    textColor: '#EDF8FF',
    monogram: 'Br Ba',
    subtitle: 'S1–S5',
  },
  'the-boys': {
    bg: '#1D2C4D',
    accent: '#FF8FA3',
    textColor: '#EDF8FF',
    monogram: 'BOYS',
    subtitle: 'PRIME',
  },
  'the-bear': {
    bg: '#163A5F',
    accent: '#94EBFF',
    textColor: '#EDF8FF',
    monogram: 'BEAR',
    subtitle: 'CHICAGO',
  },
  'the-last-of-us': {
    bg: '#233228',
    accent: '#7DD3A5',
    textColor: '#EDF8FF',
    monogram: 'TLOU',
    subtitle: 'MAX',
  },
  frieren: {
    bg: '#283655',
    accent: '#BDB2FF',
    textColor: '#EDF8FF',
    monogram: 'FR',
    subtitle: 'ANIME',
  },
  'el-viaje-de-chihiro': {
    bg: '#3B234A',
    accent: '#FDE047',
    textColor: '#EDF8FF',
    monogram: 'CHI',
    subtitle: 'PELÍCULA',
  },
  'spider-man-into-the-spider-verse': {
    bg: '#2B142C',
    accent: '#FF8FA3',
    textColor: '#EDF8FF',
    monogram: 'SPDR',
    subtitle: 'PELÍCULA',
  },
};

export const SEED_PLATFORMS: Platform[] = [
  {
    id: 'netflix',
    name: 'Netflix',
    tier: 'subscription',
    allowedHosts: ['www.netflix.com', 'netflix.com'],
    searchUrlTemplate: 'https://www.netflix.com/search?q={query}',
    sortOrder: 1,
  },
  {
    id: 'prime',
    name: 'Prime Video',
    tier: 'subscription',
    allowedHosts: ['www.primevideo.com', 'app.primevideo.com'],
    searchUrlTemplate: 'https://www.primevideo.com/search/ref=atv_nb_sr?phrase={query}',
    sortOrder: 2,
  },
  {
    id: 'disney',
    name: 'Disney+',
    tier: 'subscription',
    allowedHosts: ['www.disneyplus.com'],
    searchUrlTemplate: 'https://www.disneyplus.com/search?q={query}',
    sortOrder: 3,
  },
  {
    id: 'max',
    name: 'Max',
    tier: 'subscription',
    allowedHosts: ['play.max.com'],
    searchUrlTemplate: 'https://play.max.com/search/result?q={query}',
    sortOrder: 4,
  },
  {
    id: 'crunchyroll',
    name: 'Crunchyroll',
    tier: 'subscription',
    allowedHosts: ['www.crunchyroll.com'],
    searchUrlTemplate: 'https://www.crunchyroll.com/search?q={query}',
    sortOrder: 5,
  },
  {
    id: 'paramount',
    name: 'Paramount+',
    tier: 'subscription',
    allowedHosts: ['www.paramountplus.com', 'www.themoviedb.org'],
    searchUrlTemplate: 'https://www.paramountplus.com/cl/search/',
    sortOrder: 6,
  },
  {
    id: 'mercado_play',
    name: 'Mercado Play',
    tier: 'free',
    allowedHosts: ['play.mercadolibre.cl', 'play.mercadolibre.com', 'www.themoviedb.org'],
    searchUrlTemplate: 'https://play.mercadolibre.cl/',
    sortOrder: 7,
  },
  {
    id: 'pluto_tv',
    name: 'Pluto TV',
    tier: 'free',
    allowedHosts: ['pluto.tv', 'www.themoviedb.org'],
    searchUrlTemplate: 'https://pluto.tv/latam/search',
    sortOrder: 8,
  },
];

function makeSeries(
  data: Omit<Series, 'normalizedTitle' | 'source' | 'updatedAt'>
): Series {
  return {
    ...data,
    normalizedTitle: normalizeSearchText(data.title),
    source: 'seed',
    updatedAt: SEED_TIMESTAMP,
  };
}

export const SEED_SERIES: Series[] = [
  makeSeries({
    id: 'dark',
    title: 'Dark',
    genres: 'Ciencia Ficción • Thriller',
    totalSeasons: 3,
    synopsisShort:
      'La desaparición de dos niños en el pueblo alemán de Winden destapa los oscuros secretos y la conexión oculta entre cuatro familias a través de distintas generaciones.',
    avgEpisodeMin: 55,
    posterUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/504/1262352.jpg',
    mediaType: 'series',
  }),
  makeSeries({
    id: 'peaky-blinders',
    title: 'Peaky Blinders',
    genres: 'Drama • Thriller',
    totalSeasons: 6,
    synopsisShort:
      'En la Birmingham de posguerra, Thomas Shelby lidera una ambiciosa banda criminal decidida a escalar en poder e influencia pese a la policía y sus rivales.',
    avgEpisodeMin: 58,
    posterUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/48/122213.jpg',
    mediaType: 'series',
  }),
  makeSeries({
    id: 'breaking-bad',
    title: 'Breaking Bad',
    genres: 'Drama • Crimen',
    totalSeasons: 5,
    synopsisShort:
      'Tras ser diagnosticado con una enfermedad terminal, un profesor de química se asocia con un exalumno para asegurar el futuro económico de su familia.',
    avgEpisodeMin: 48,
    posterUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/501/1253519.jpg',
    mediaType: 'series',
  }),
  makeSeries({
    id: 'the-boys',
    title: 'The Boys',
    genres: 'Acción • Ciencia Ficción',
    totalSeasons: 4,
    synopsisShort:
      'Un grupo de vigilantes decide enfrentar a superhéroes corruptos que abusan de su fama y poderes bajo el respaldo de una poderosa corporación.',
    avgEpisodeMin: 60,
    posterUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/619/1547768.jpg',
    mediaType: 'series',
  }),
  makeSeries({
    id: 'the-bear',
    title: 'The Bear',
    genres: 'Drama • Comedia',
    totalSeasons: 3,
    synopsisShort:
      'Un joven chef de alta cocina regresa a Chicago para hacerse cargo de la caótica sandwichería familiar mientras lidia con deudas y un equipo difícil.',
    avgEpisodeMin: 34,
    posterUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/629/1574642.jpg',
    mediaType: 'series',
  }),
  makeSeries({
    id: 'the-last-of-us',
    title: 'The Last of Us',
    genres: 'Drama • Ciencia Ficción',
    totalSeasons: 2,
    synopsisShort:
      'Veinte años después de que un hongo devastara la civilización, un sobreviviente endurecido debe escoltar a una joven clave a través de un país en ruinas.',
    avgEpisodeMin: 55,
    posterUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/563/1409008.jpg',
    mediaType: 'series',
  }),
  makeSeries({
    id: 'frieren',
    title: 'Frieren: Más allá del final del viaje',
    genres: 'Fantasía • Aventura',
    totalSeasons: 1,
    synopsisShort:
      'Tras derrotar al Rey Demonio, la elfa maga Frieren emprende un nuevo viaje tranquilo para comprender mejor la vida humana y el paso del tiempo.',
    avgEpisodeMin: 24,
    posterUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/479/1198409.jpg',
    mediaType: 'anime',
  }),
  makeSeries({
    id: 'el-viaje-de-chihiro',
    title: 'El viaje de Chihiro',
    genres: 'Animación • Fantasía',
    totalSeasons: 0,
    synopsisShort:
      'Durante una mudanza, Chihiro queda atrapada en un mundo mágico de espíritus y debe trabajar en una casa de baños para rescatar a sus padres.',
    avgEpisodeMin: 125,
    posterUrl: 'https://image.tmdb.org/t/p/w342/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg',
    mediaType: 'movie',
  }),
  makeSeries({
    id: 'spider-man-into-the-spider-verse',
    title: 'Spider-Man: Un nuevo universo',
    genres: 'Animación • Acción',
    totalSeasons: 0,
    synopsisShort:
      'El joven Miles Morales adquiere poderes arácnidos y debe unirse a héroes de otras dimensiones para detener una amenaza que puede colapsar la realidad.',
    avgEpisodeMin: 117,
    posterUrl: 'https://image.tmdb.org/t/p/w342/iiZZdoQBEYBv6id8su7ImL0oCbD.jpg',
    mediaType: 'movie',
  }),
];

export const SEED_AVAILABILITY: SeriesPlatformAvailabilityRow[] = [
  {
    seriesId: 'dark',
    platformId: 'netflix',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: 'https://www.netflix.com/title/80100172',
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'peaky-blinders',
    platformId: 'netflix',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: 'https://www.netflix.com/title/80002479',
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'breaking-bad',
    platformId: 'netflix',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: 'https://www.netflix.com/title/70143836',
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'the-boys',
    platformId: 'prime',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: null,
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'the-bear',
    platformId: 'disney',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: null,
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'the-last-of-us',
    platformId: 'max',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: null,
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'frieren',
    platformId: 'crunchyroll',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: null,
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'frieren',
    platformId: 'netflix',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: null,
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'el-viaje-de-chihiro',
    platformId: 'netflix',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: 'https://www.netflix.com/title/60023642',
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'spider-man-into-the-spider-verse',
    platformId: 'netflix',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: null,
    verifiedAt: SEED_TIMESTAMP,
  },
  {
    seriesId: 'spider-man-into-the-spider-verse',
    platformId: 'prime',
    region: 'CL',
    isAvailable: true,
    seriesDeepUrl: null,
    verifiedAt: SEED_TIMESTAMP,
  },
];

type EpTuple = [title: string, durationMin: number, synopsis: string];

function buildSeasonAndEpisodes(
  seriesId: string,
  seasonNumber: number,
  episodes: EpTuple[]
): { season: Season; episodes: Episode[] } {
  const seasonId = `${seriesId}-s${seasonNumber}`;
  return {
    season: {
      id: seasonId,
      seriesId,
      seasonNumber,
      title: `Temporada ${seasonNumber}`,
    },
    episodes: episodes.map(([title, durationMin, synopsis], idx) => ({
      id: `${seasonId}-e${idx + 1}`,
      seasonId,
      episodeNumber: idx + 1,
      title,
      durationMin,
      synopsis,
    })),
  };
}

function buildGenericSeason(
  seriesId: string,
  seasonNumber: number,
  durations: number[],
  titles: string[],
  summaryPrefix: string
): { season: Season; episodes: Episode[] } {
  const tuples: EpTuple[] = durations.map((dur, idx) => [
    titles[idx] ?? `Episodio ${idx + 1}`,
    dur,
    `${summaryPrefix} — Temporada ${seasonNumber}, capítulo ${idx + 1}.`,
  ]);
  return buildSeasonAndEpisodes(seriesId, seasonNumber, tuples);
}

const SEASON_BUNDLES: Array<{ season: Season; episodes: Episode[] }> = [
  // ==================== DARK (3 temporadas: 10 + 8 + 8 = 26 caps) ====================
  buildSeasonAndEpisodes('dark', 1, [
    ['Secretos', 45, 'El suicidio de un padre y la desaparición de dos niños en el bosque desatan el caos en Winden en 2019.'],
    ['Mentiras', 50, 'La policía halla un cadáver misterioso en el bosque mientras el pequeño Mikkel descubre que viajó a 1986.'],
    ['Pasado y presente', 70, 'En 1986, Mikkel se cruza con las versiones jóvenes de sus padres en medio de apagones y otra desaparición.'],
    ['Vidas dobles', 40, 'Charlotte investiga aves muertas y sospecha de su esposo, mientras Jonas encuentra un mapa oculto de las cuevas.'],
    ['Verdades', 45, 'Hannah lleva su obsesión con Ulrich demasiado lejos y un extraño entrega un paquete inquietante a Jonas.'],
    ['Sic Mundus Creatus Est', 51, 'Ulrich descubre vínculos perturbadores en el pasado mientras Jonas entra en las cuevas buscando a Mikkel.'],
    ['Encrucijada', 52, 'Ulrich confronta a Helge en 1986 mientras Charlotte halla un búnker oculto bajo la propiedad Doppler.'],
    ['Lo que se siembra se cosecha', 50, 'En 1953 se encuentran dos cuerpos inexplicables y Ulrich toma una decisión desesperada en el pasado.'],
    ['Todo es ahora', 55, 'Verdades largamente ocultas salen a la luz en tres épocas distintas antes de que se active el vórtice.'],
    ['Alfa y Omega', 57, 'Peter y Tronte reciben una visita inesperada mientras Jonas queda atrapado frente a una grieta temporal.'],
  ]),
  buildSeasonAndEpisodes('dark', 2, [
    ['Principios y finales', 53, 'Meses después del apocalipsis cercano, Claudia y Jonas intentan comprender el ciclo en 2053.'],
    ['Materia oscura', 54, 'Clausen llega a Winden para investigar las desapariciones y un viejo secreto emerge en la central.'],
    ['Fantasmas', 56, 'Helge y Egon buscan respuestas en 1954 mientras la joven Claudia se cruza con su versión futura.'],
    ['Los viajeros', 58, 'Jonas se encuentra con Adam, líder de Sic Mundus, quien le revela un plan para romper el ciclo.'],
    ['Perdidos y encontrados', 55, 'En 1987, Claudia descubre la existencia de la partícula de Dios y su impacto en la familia Tiedemann.'],
    ['Un ciclo sin fin', 54, 'Jonas vuelve al día antes del suicidio de su padre con la esperanza de cambiar el origen de todo.'],
    ['El diablo blanco', 57, 'Martha enfrenta una revelación devastadora mientras Charlotte sospecha del verdadero origen de Elisabeth.'],
    ['Finales y principios', 59, 'El día del apocalipsis en Winden converge todas las líneas temporales hacia un desenlace irreversible.'],
  ]),
  buildSeasonAndEpisodes('dark', 3, [
    ['Déjà-vu', 61, 'Jonas despierta en un Winden alterno donde jamás nació y descubre una segunda versión de Martha.'],
    ['Los sobrevivientes', 59, 'Martha viaja a distintos años para advertir del desastre mientras Bartosz y Claudia luchan por sobrevivir.'],
    ['Adán y Eva', 57, 'Eva revela el origen del mundo espejo y la conexión que mantiene en pie ambos nudos temporales.'],
    ['El origen', 63, 'Se destapan los orígenes de varios árboles genealógicos y el verdadero papel de un misterioso trío.'],
    ['Vida y muerte', 63, 'Las alianzas se fracturan en 2020 y Eva prepara el movimiento decisivo entre ambos mundos.'],
    ['Luz y sombra', 59, 'Adam y Eva ejecutan simultáneamente sus planes para acelerar o detener la repetición eterna.'],
    ['Entre el tiempo', 69, 'A lo largo de décadas, Claudia reúne las piezas faltantes para hallar una salida fuera del nudo.'],
    ['El paraíso', 73, 'Jonas y Martha emprenden un último viaje hacia el mundo de origen para intentar detener la tragedia.'],
  ]),

  // ==================== PEAKY BLINDERS (6 temporadas x 6 caps = 36 caps) ====================
  buildSeasonAndEpisodes('peaky-blinders', 1, [
    ['Episodio 1', 58, 'Un robo de armas pone a Thomas Shelby en la mira del inspector Campbell, recién llegado desde Belfast.'],
    ['Episodio 2', 56, 'Thomas desafía al jefe gitano Billy Kimber mientras los enfrentamientos en Birmingham escalan.'],
    ['Episodio 3', 55, 'La familia prepara su jugada en las carreras de Cheltenham sin saber que un informante ronda el pub.'],
    ['Episodio 4', 59, 'Una peligrosa tregua con la familia Lee se pone a prueba cuando Thomas busca asegurar el territorio.'],
    ['Episodio 5', 56, 'El pasado de Grace complica los planes de Thomas mientras el inspector Campbell cierra el cerco.'],
    ['Episodio 6', 58, 'Los Peaky Blinders se juegan el todo por el todo en el día del derbi de Epsom.'],
  ]),
  buildGenericSeason('peaky-blinders', 2, [59, 57, 56, 58, 56, 59], ['Episodio 1', 'Episodio 2', 'Episodio 3', 'Episodio 4', 'Episodio 5', 'Episodio 6'], 'Los Shelby extienden su imperio hacia Londres enfrentando a bandas rivales'),
  buildGenericSeason('peaky-blinders', 3, [58, 57, 58, 59, 56, 58], ['Episodio 1', 'Episodio 2', 'Episodio 3', 'Episodio 4', 'Episodio 5', 'Episodio 6'], 'Thomas se ve envuelto en una peligrosa conspiración internacional en los años 20'),
  buildGenericSeason('peaky-blinders', 4, [57, 58, 59, 56, 59, 58], ['La soga', 'Fieras', 'Mirlo', 'Peligrosa', 'El duelo', 'La compañía'], 'La vendetta de Luca Changretta obliga a la familia Shelby a reunirse en Small Heath'),
  buildGenericSeason('peaky-blinders', 5, [59, 59, 58, 58, 59, 64], ['Viernes negro', 'Gatos negros', 'Estrategia', 'El bucle', 'El choque', 'Sr. Jones'], 'Con la crisis de 1929, Thomas entra en el parlamento y enfrenta una nueva amenaza política'),
  buildGenericSeason('peaky-blinders', 6, [58, 56, 56, 59, 58, 81], ['Día negro', 'Camisa negra', 'Oro', 'Zafiro', 'El camino al infierno', 'Lock and Key'], 'El cierre definitivo de la saga Shelby entre intrigas políticas y cuentas pendientes'),

  // ==================== BREAKING BAD (5 temporadas: 7+13+13+13+16 = 62 caps) ====================
  buildSeasonAndEpisodes('breaking-bad', 1, [
    ['Piloto', 58, 'Walter White recibe un diagnóstico devastador y da un giro radical a su vida junto a Jesse Pinkman.'],
    ['El gato está en la bolsa', 48, 'Tras su primer negocio fallido, Walt y Jesse deben improvisar cómo resolver las consecuencias en el desierto.'],
    ['...Y la bolsa en el río', 48, 'Walt enfrenta un difícil dilema moral en el sótano mientras Skyler empieza a sospechar que algo oculta.'],
    ['El hombre del cáncer', 47, 'Walter comparte finalmente su diagnóstico con su familia y Jesse regresa a casa buscando apoyo.'],
    ['Materia gris', 48, 'Una reunión con viejos socios reabre el orgullo de Walt mientras decide si aceptar ayuda económica.'],
    ['Un loco puñado de nada', 48, 'Las consecuencias del trato con Tuco llevan a Walter a mostrar una faceta mucho más fría.'],
    ['Un acuerdo no violento', 47, 'Con nuevas exigencias de producción, Walt y Jesse preparan un audaz robo nocturno de metilamina.'],
  ]),
  buildGenericSeason('breaking-bad', 2, [47, 48, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 48], ['Seven Thirty-Seven', 'Grilled', 'Bit by a Dead Bee', 'Down', 'Breakage', 'Peekaboo', 'Negro y Azul', 'Better Call Saul', '4 Days Out', 'Over', 'Mandala', 'Phoenix', 'ABQ'], 'La doble vida de Walt se vuelve más riesgosa mientras la DEA intensifica su búsqueda'),
  buildGenericSeason('breaking-bad', 3, [47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47], ['No Más', 'Caballo sin Nombre', 'I.F.T.', 'Green Light', 'Más', 'Sunset', 'One Minute', 'I See You', 'Kafkaesque', 'Fly', 'Abiquiu', 'Half Measures', 'Full Measure'], 'Gustavo Fring entra en escena poniendo a prueba la lealtad entre Walt y Jesse'),
  buildGenericSeason('breaking-bad', 4, [47, 47, 47, 46, 47, 47, 47, 47, 47, 47, 47, 47, 51], ['Box Cutter', 'Thirty-Eight Snub', 'Open House', 'Bullet Points', 'Shotgun', 'Cornered', 'Problem Dog', 'Hermanos', 'Bug', 'Salud', 'Crawl Space', 'End Times', 'Face Off'], 'La tensión con Gus Fring escala hasta una partida estratégica de vida o muerte'),
  buildGenericSeason('breaking-bad', 5, [43, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 47, 53, 55], ['Live Free or Die', 'Madrigal', 'Hazard Pay', 'Fifty-One', 'Dead Freight', 'Buyout', 'Say My Name', 'Gliding Over All', 'Blood Money', 'Buried', 'Confessions', 'Rabid Dog', 'To’hajiilee', 'Ozymandias', 'Granite State', 'Felina'], 'La temporada final lleva el imperio de Heisenberg a su clímax definitivo'),

  // ==================== THE BOYS (4 temporadas x 8 caps = 32 caps) ====================
  buildSeasonAndEpisodes('the-boys', 1, [
    ['El nombre del juego', 61, 'Una tragedia causada por un superhéroe impulsa a Hughie a aceptar la ayuda del enigmático Billy Butcher.'],
    ['Cherry', 59, 'El equipo consigue un nuevo miembro para investigar el pasado oscuro detrás de Los Siete.'],
    ['Consigue un poco', 55, 'Butcher y su grupo siguen el rastro del misterioso Compuesto V durante una carrera mediática.'],
    ['La hembra de la especie', 56, 'Mientras siguen la pista en un subterráneo oculto, una crisis aérea pone a prueba a Homelander.'],
    ['Bueno para el alma', 60, 'En un evento multitudinario, Hughie se acerca a Starlight mientras Butcher sigue otra pista clave.'],
    ['Los inocentes', 60, 'La investigación expone cómo Vought encubre daños colaterales mediante relaciones públicas.'],
    ['Sociedad de autopreservación', 57, 'Los Siete descubren la identidad de los vigilantes y el equipo debe huir para sobrevivir.'],
    ['Me encontraste', 66, 'Un enfrentamiento explosivo revela la verdad detrás del pasado de Butcher y Homelander.'],
  ]),
  buildGenericSeason('the-boys', 2, [60, 59, 57, 63, 60, 65, 54, 67], ['The Big Ride', 'Proper Preparation', 'Over the Hill', 'Nothing Like It', 'We Gotta Go Now', 'The Bloody Doors Off', 'Butcher, Baker', 'What I Know'], 'Con Stormfront dentro de Los Siete, la guerra mediática y secreta se intensifica'),
  buildGenericSeason('the-boys', 3, [61, 59, 58, 60, 60, 61, 61, 60], ['Payback', 'The Only Man', 'Barbary Coast', 'Glorious Five Year Plan', 'The Last Time', 'Herogasm', 'Here Comes a Candle', 'The Instant White-Hot Wild'], 'El regreso de Soldier Boy desata una búsqueda peligrosa que divide a los propios Boys'),
  buildGenericSeason('the-boys', 4, [61, 62, 60, 61, 63, 60, 60, 68], ['Department of Dirty Tricks', 'Life Among the Septics', 'We’ll Keep the Red Flag', 'Wisdom of the Ages', 'Beware the Jabberwock', 'Dirty Business', 'The Insider', 'Assassination Run'], 'Las tensiones políticas y corporativas acercan el país al punto de quiebre'),

  // ==================== THE BEAR (3 temporadas: 8+10+10 = 28 caps) ====================
  buildSeasonAndEpisodes('the-bear', 1, [
    ['Sistema', 28, 'Carmy intenta imponer orden y disciplina en el local familiar chocando con Richie.'],
    ['Manos', 31, 'Una inspección sanitaria sorpresiva obliga a todo el equipo a resolver fallas antes del almuerzo.'],
    ['Brigada', 33, 'Carmy introduce la brigada francesa para mejorar el ritmo bajo máxima presión.'],
    ['Perros', 20, 'Un catering infantil desata el caos mientras en la cocina nacen nuevos lazos.'],
    ['Sheridan', 29, 'Los problemas eléctricos amenazan el servicio y ponen a prueba la calma de todos.'],
    ['Ceres', 30, 'Richie intenta adaptarse a un barrio que cambia más rápido que el restaurante.'],
    ['Reseña', 21, 'Una frenética mañana en tiempo real lleva las emociones de la cocina al límite.'],
    ['Braciole', 47, 'Tras un revés duro, Carmy y el equipo encuentran una inesperada oportunidad para empezar de nuevo.'],
  ]),
  buildGenericSeason('the-bear', 2, [31, 31, 32, 30, 32, 66, 35, 33, 35, 42], ['Beef', 'Pasta', 'Sundae', 'Honeydew', 'Pop', 'Fishes', 'Forks', 'Bolognese', 'Omelette', 'The Bear'], 'El equipo remodela el local en contrarreloj para abrir un restaurante de alto nivel'),
  buildGenericSeason('the-bear', 3, [37, 30, 33, 30, 30, 31, 33, 35, 30, 44], ['Tomorrow', 'Next', 'Doors', 'Violet', 'Children', 'Napkins', 'Legacy', 'Ice Chips', 'Apologies', 'Forever'], 'La búsqueda de la excelencia culinaria tensiona los vínculos y la salud del equipo'),

  // ==================== THE LAST OF US (2 temporadas: 9+7 = 16 caps) ====================
  buildSeasonAndEpisodes('the-last-of-us', 1, [
    ['Cuando estés perdido en la oscuridad', 81, 'Veinte años tras el brote, Joel y Tess aceptan un encargo riesgoso junto a la joven Ellie.'],
    ['Infectados', 53, 'Al cruzar una zona inundada de Boston, descubren lo frágil que es su ventaja frente al hongo.'],
    ['Mucho, mucho tiempo', 76, 'En las afueras de la ciudad, la historia de Bill y Frank revela un inesperado refugio.'],
    ['Por favor, toma mi mano', 46, 'Joel y Ellie caen en una emboscada al atravesar Kansas City en camioneta.'],
    ['Resistir y sobrevivir', 59, 'Una alianza desesperada con dos hermanos busca una salida antes de caer la noche.'],
    ['Parentesco', 59, 'El viaje hacia Wyoming reencuentra a Joel con su hermano Tommy y antiguas heridas.'],
    ['Lo que dejamos atrás', 56, 'Mientras Joel lucha por sobrevivir, Ellie recuerda un giro decisivo de su pasado.'],
    ['Cuando más nos necesitan', 51, 'En pleno invierno, Ellie se cruza con un grupo aparentemente solidario en busca de provisiones.'],
    ['Busca la luz', 43, 'Al llegar finalmente a su destino, Joel enfrenta la decisión más difícil de su vida.'],
  ]),
  buildGenericSeason('the-last-of-us', 2, [59, 57, 56, 54, 48, 52, 55], ['Future Days', 'Through the Valley', 'The Path', 'Day One', 'Feel Her Love', 'The Price', 'Convergence'], 'Cinco años después en Jackson, nuevas amenazas rompen la frágil paz entre Joel y Ellie'),

  // ==================== FRIEREN (1 temporada x 28 caps = 28 caps) ====================
  buildSeasonAndEpisodes('frieren', 1, [
    ['El fin de la aventura', 24, 'Tras diez años de batalla, los héroes celebran su victoria, pero el tiempo pasa distinto para Frieren.'],
    ['No tenía que ser magia...', 24, 'Frieren cumple una promesa antigua guiando a Fern mientras busca una flor especial del recuerdo.'],
    ['Magia asesina', 24, 'El viaje lleva a Frieren y Fern a un pueblo donde un poderoso sello mágico amenaza con romperse.'],
    ['La tierra donde descansan las almas', 25, 'Buscando los apuntes de su antiguo maestro, Frieren traza un nuevo destino rumbo al norte.'],
    ['Fantasmas de los muertos', 24, 'Un pueblo atormentado por espejismos obliga a enfrentar los recuerdos del pasado.'],
    ['El héroe del pueblo', 24, 'Stark debe reunir valor para proteger a una aldea intimidada por un dragón temible.'],
    ['Como en un cuento de hadas', 24, 'En una ciudad de paz, el grupo investiga a demonios enviados con aparentes intenciones diplomáticas.'],
    ['Frieren la asesina', 24, 'La verdadera naturaleza de los emisarios obliga a Frieren a intervenir sin titubeos.'],
    ['Aura la guillotina', 24, 'Mientras Fern y Stark combaten en la ciudad, Frieren se mide en un duelo mágico decisivo.'],
    ['Una maga poderosa', 24, 'Un recuerdo de su entrenamiento junto a Flamme explica el método silencioso de Frieren.'],
    ['Invierno en las tierras del norte', 24, 'El grupo se refugia de la nieve junto a un viejo héroe que comparte una última historia.'],
    ['Un héroe de verdad', 24, 'En una aldea aislada descubren la leyenda de la espada del héroe y la convicción de Himmel.'],
    ['Aversión por los propios', 24, 'Sein, un sacerdote talentoso pero indeciso, se cruza en el camino del grupo.'],
    ['Privilegio de la juventud', 24, 'Los desacuerdos entre Fern y Stark obligan a Frieren a mirar mejor a sus compañeros.'],
    ['Olor a problemas', 24, 'Una maldición misteriosa en una aldea requiere toda la habilidad curativa de Sein.'],
    ['Amigos longevos', 24, 'Una visita a un viejo aliado enano revela nuevas huellas del grupo de héroes.'],
    ['Cuídense', 24, 'El grupo afronta una despedida serena antes de cruzar la meseta rumbo a la ciudad mágica.'],
    ['Examen de mago de primera clase', 24, 'Frieren y Fern se inscriben en el exigente examen necesario para continuar hacia el norte.'],
    ['Planes bien pensados', 24, 'Equipos temporales deben cooperar en una prueba de supervivencia llena de rivales astutos.'],
    ['Matanza necesaria', 24, 'Las tensiones entre equipos escalan cuando queda poco tiempo para capturar el objetivo.'],
    ['El mundo de la magia', 24, 'Una prueba ingeniosa pone en jaque las estrategias de los magos más experimentados.'],
    ['Futuros enemigos', 24, 'Durante el descanso entre exámenes, los aspirantes miden sus filosofías mágicas.'],
    ['Conquistando el laberinto', 24, 'La segunda fase desafía a los candidatos con una mazmorra repleta de réplicas letales.'],
    ['Réplicas perfectas', 24, 'Para avanzar deberán unir fuerzas frente a copias exactas de sus propios poderes.'],
    ['Una debilidad fatal', 24, 'Frieren y Fern planifican una táctica precisa para derrotar la réplica más temida.'],
    ['Las alturas de la magia', 24, 'La batalla en la cámara más profunda lleva la magia de Fern a un nuevo nivel.'],
    ['Una era de humanos', 24, 'Serie evalúa personalmente a los sobrevivientes en una entrevista cargada de tensión.'],
    ['Sería vergonzoso cuando volvamos a vernos', 25, 'Cerrada la prueba en Äußerst, el grupo retoma su sereno camino hacia Aureole.'],
  ]),

  // ==================== PELÍCULAS CURADAS (2 películas) ====================
  {
    season: {
      id: 'el-viaje-de-chihiro-s0',
      seriesId: 'el-viaje-de-chihiro',
      seasonNumber: 0,
      title: 'Película',
    },
    episodes: [
      {
        id: 'el-viaje-de-chihiro-s0-e1',
        seasonId: 'el-viaje-de-chihiro-s0',
        episodeNumber: 1,
        title: 'El viaje de Chihiro',
        durationMin: 125,
        synopsis:
          'Durante una mudanza, Chihiro queda atrapada en un mundo mágico de espíritus y debe trabajar en una casa de baños para rescatar a sus padres.',
      },
    ],
  },
  {
    season: {
      id: 'spider-man-into-the-spider-verse-s0',
      seriesId: 'spider-man-into-the-spider-verse',
      seasonNumber: 0,
      title: 'Película',
    },
    episodes: [
      {
        id: 'spider-man-into-the-spider-verse-s0-e1',
        seasonId: 'spider-man-into-the-spider-verse-s0',
        episodeNumber: 1,
        title: 'Spider-Man: Un nuevo universo',
        durationMin: 117,
        synopsis:
          'El joven Miles Morales adquiere poderes arácnidos y debe unirse a héroes de otras dimensiones para detener una amenaza que puede colapsar la realidad.',
      },
    ],
  },
];

export const SEED_SEASONS: Season[] = SEASON_BUNDLES.map((b) => b.season);
export const SEED_EPISODES: Episode[] = SEASON_BUNDLES.flatMap((b) => b.episodes);

export const SEED_EPISODE_LINKS: EpisodePlatformLinkRow[] = [
  // Verified L1 direct episode deep links for Dark T1 Cap. 1–4 (Netflix)
  {
    episodeId: 'dark-s1-e1',
    platformId: 'netflix',
    episodeDeepUrl: 'https://www.netflix.com/watch/80114790',
    isVerified: true,
  },
  {
    episodeId: 'dark-s1-e2',
    platformId: 'netflix',
    episodeDeepUrl: 'https://www.netflix.com/watch/80114791',
    isVerified: true,
  },
  {
    episodeId: 'dark-s1-e3',
    platformId: 'netflix',
    episodeDeepUrl: 'https://www.netflix.com/watch/80114792',
    isVerified: true,
  },
  {
    episodeId: 'dark-s1-e4',
    platformId: 'netflix',
    episodeDeepUrl: 'https://www.netflix.com/watch/80114793',
    isVerified: true,
  },
];

export const SEED_RECOMMENDATIONS: Array<{
  id: string;
  seriesId: string;
  recommendedBy: string;
  note: string | null;
  createdAt: number;
}> = [
  {
    id: 'rec-1',
    seriesId: 'dark',
    recommendedBy: 'Fran',
    note: 'Buenísima para ver concentrado en el bus',
    createdAt: SEED_TIMESTAMP - 1000 * 60 * 60 * 24,
  },
  {
    id: 'rec-2',
    seriesId: 'peaky-blinders',
    recommendedBy: 'Fabiola',
    note: null,
    createdAt: SEED_TIMESTAMP - 1000 * 60 * 60 * 48,
  },
  {
    id: 'rec-3',
    seriesId: 'breaking-bad',
    recommendedBy: 'Camilo',
    note: 'Clásico imperdible',
    createdAt: SEED_TIMESTAMP - 1000 * 60 * 60 * 72,
  },
  {
    id: 'rec-4',
    seriesId: 'frieren',
    recommendedBy: 'Sofía',
    note: 'Capítulos cortos de 24 min, ideal para viajes rápidos',
    createdAt: SEED_TIMESTAMP - 1000 * 60 * 60 * 96,
  },
];
