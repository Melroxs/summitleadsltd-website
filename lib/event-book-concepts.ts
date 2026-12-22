export type EventBookConceptId = "editorial-estate" | "modern-atelier" | "grand-celebration";

export type EventBookConcept = {
  id: EventBookConceptId;
  title: string;
  direction: string;
  label: string;
  venue: string;
  location: string;
  date: string;
  welcome: string;
  hero: string;
  storyImage: string;
  story: string[];
  palette: {
    background: string;
    surface: string;
    text: string;
    muted: string;
    accent: string;
    accentSoft: string;
  };
};

const photo = (id: string, width = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export const EVENT_BOOK_CONCEPTS: EventBookConcept[] = [
  {
    id: "editorial-estate",
    title: "The Editorial Estate",
    direction: "Timeless European luxury",
    label: "A celebration of love · 12 December 2026",
    venue: "Château de la Lune",
    location: "Provence, France",
    date: "12 December 2026",
    welcome: "A day made richer by the people who were there.",
    hero: photo("photo-1519741497674-611481863552", 2200),
    storyImage: photo("photo-1511285560929-80b456fea0bc", 1200),
    story: [
      "They met by accident on a rainy Thursday in London. Amelia had taken the last table by the window; James asked if the empty chair was spoken for. It wasn’t.",
      "Three years, two countries and one well-kept secret later, a walk through the gardens at home became the beginning of forever.",
      "On a December afternoon in Provence, the people they love gathered beneath old stone and olive trees. This is the story of the day—and every small moment that made it theirs.",
    ],
    palette: { background: "#f3efe5", surface: "#fbf9f3", text: "#312f27", muted: "#777365", accent: "#85815f", accentSoft: "#d9d2bd" },
  },
  {
    id: "modern-atelier",
    title: "The Modern Atelier",
    direction: "Contemporary architectural luxury",
    label: "Amelia + James · 12.12.26",
    venue: "Villa Asteria",
    location: "Amalfi Coast, Italy",
    date: "12 December 2026",
    welcome: "One weekend. Our favourite people. The beginning of everything.",
    hero: photo("photo-1511285560929-80b456fea0bc", 2200),
    storyImage: photo("photo-1606800052052-a08af7148866", 1200),
    story: [
      "They met between departures at Heathrow—two cancelled flights and a conversation that outlasted the queue. James was heading north; Amelia was meant to be in Copenhagen.",
      "A year later, on the steps of a small gallery in Lisbon, a question came with no grand gesture and every certainty. She said yes before the rain stopped.",
      "The coast became their meeting point. On 12 December, the villa held their families, the sea held the horizon, and the afternoon belonged entirely to them.",
    ],
    palette: { background: "#e9e4da", surface: "#f4f1eb", text: "#29251f", muted: "#786f63", accent: "#8a6b4b", accentSoft: "#cfc1ab" },
  },
  {
    id: "grand-celebration",
    title: "The Grand Ballroom",
    direction: "An evening in full bloom",
    label: "Black tie · Saturday, 12 December 2026",
    venue: "The Grand Ballroom at Belvedere Palace",
    location: "Vienna, Austria",
    date: "12 December 2026",
    welcome: "For one extraordinary evening, all our worlds became one.",
    hero: photo("photo-1519225421980-715cb0215aed", 2200),
    storyImage: photo("photo-1464366400600-7168b8af9bc3", 1200),
    story: [
      "Amelia and James first met at a winter concert in Vienna. Neither had planned to stay for the after-party; neither left before the last song.",
      "On the same date, two years later, James returned to the concert hall with a ring in his coat pocket. The orchestra played the piece they had heard that first night.",
      "They returned to Vienna for one unforgettable evening among family, old friends and new beginnings. Every photograph holds a little more of it than words can say.",
    ],
    palette: { background: "#151113", surface: "#211a1d", text: "#f3ede4", muted: "#b8aaa2", accent: "#c6a16e", accentSoft: "#81505b" },
  },
];

const conceptById = new Map(EVENT_BOOK_CONCEPTS.map((concept) => [concept.id, concept]));

export function getEventBookConceptById(value: unknown): EventBookConcept | undefined {
  return typeof value === "string" ? conceptById.get(value as EventBookConceptId) : undefined;
}

export function getEventBookConceptFromTheme(value: unknown): EventBookConcept | undefined {
  if (!value || typeof value !== "object") return undefined;
  return getEventBookConceptById((value as { id?: unknown }).id);
}

export type ConceptAlbumPreview = {
  title: string;
  contributor: string;
  description: string;
  photoCount: number;
  videoCount: number;
  cover: string;
  alt: string;
};

const albumDetails = [
  ["Official Wedding Photography", "Amelia & James", "The day, through the lens of Elena Moreau.", 148, 6],
  ["October Family", "The October family", "Every generation, every corner of the dance floor.", 64, 3],
  ["The Bridal Party", "Maya, Sophie & the party", "Getting-ready notes, happy tears and a very good playlist.", 47, 4],
  ["Getting Ready", "Family & close friends", "The small rituals before the first look.", 32, 2],
  ["Ceremony Moments", "Amelia & James", "Vows, flowers and one very long aisle.", 55, 1],
  ["Reception & Dancing", "All of us", "When the candles burned low and the music got louder.", 86, 8],
  ["Friends & Family", "The people they love", "A gathering of the worlds that brought them here.", 71, 5],
  ["Behind the Scenes", "The happy accidents", "The moments happening just outside the frame.", 29, 4],
] as const;

const albumPhotos = [
  "photo-1519741497674-611481863552",
  "photo-1511285560929-80b456fea0bc",
  "photo-1519225421980-715cb0215aed",
  "photo-1464366400600-7168b8af9bc3",
  "photo-1532712938310-34cb3982ef74",
  "photo-1507504031003-b417219a0fde",
  "photo-1591604466107-ec97de577aff",
  "photo-1523438885200-e635ba2c371e",
];

export function getConceptAlbumPreviews(concept: EventBookConcept): ConceptAlbumPreview[] {
  return albumDetails.map(([title, contributor, description, photoCount, videoCount], index) => ({
    title,
    contributor,
    description,
    photoCount,
    videoCount,
    cover: index === 0 ? concept.hero : photo(albumPhotos[(index + (concept.id === "modern-atelier" ? 1 : concept.id === "grand-celebration" ? 2 : 0)) % albumPhotos.length], 900),
    alt: `${title} — illustrative wedding album preview`,
  }));
}
