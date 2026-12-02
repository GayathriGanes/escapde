// apps/admin/src/data/travel-data.ts

export interface MediaItem {
  id: string;
  filename: string;
  mimeType: string;
  filesize: number;
  width: number;
  height: number;
  url: string;
  alt: string;
  createdAt: string;
}

export interface DestinationItem {
  id: string;
  name: string;
  slug: string;
  type: 'domestic' | 'international';
  countryOrRegion: string;
  category: string;
  shortDescription: string;
  introduction: string;
  bestTime: string;
  recommendedDuration: string;
  featured: boolean;
  status: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  heroImageId: string;
  heroImageFilename: string;
  highlights: { id: string; text: string }[];
  attractions: { id: string; name: string; description: string }[];
  travelTips?: { id: string; text: string }[];
  packageCount?: number;
}

export interface ItineraryDay {
  id: string;
  day: number;
  title: string;
  location: string;
  description: string;
  accommodation: string | null;
  transfer: string | null;
  meals: string[];
  activities: { id: string; text: string }[];
  notes?: string | null;
}

export interface PackageItem {
  id: string;
  title: string;
  slug: string;
  identifier: string;
  travelType: 'domestic' | 'international';
  collection: 'romance' | 'family' | 'explore' | 'adventure' | 'luxe' | 'escape' | 'cultural';
  summary: string;
  days: number;
  nights: number;
  isEnquiryOnlyPrice: boolean;
  startingPrice: number;
  priceBasis: 'per-person' | 'per-couple' | 'per-group';
  accommodationCategory: 'smart' | 'comfort' | 'premium';
  featured: boolean;
  status: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  coverImageId: string;
  coverImageFilename: string;
  destinationId: string;
  destinationName: string;
  highlights: { id: string; text: string }[];
  inclusions: { id: string; text: string }[];
  exclusions: { id: string; text: string }[];
  importantNotes: { id: string; text: string }[];
  accommodation: { id: string; name: string; room: string; nights: number; category: string }[];
  itinerary: ItineraryDay[];
}

export interface EnquiryItem {
  id: string;
  type: 'general' | 'package' | 'custom-trip' | 'partnership';
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  subject?: string;
  message?: string;
  packageName?: string;
  packageIdentifier?: string;
  destination?: string;
  preferredDate?: string;
  adults?: number;
  children?: number;
  status: 'NEW' | 'ASSIGNED' | 'CONTACTED' | 'QUALIFIED' | 'QUOTATION_SENT' | 'FOLLOW_UP' | 'CONVERTED' | 'LOST';
  assignedTo: string;
  createdAt: string;
  isSample?: boolean;
}

export interface CustomerItem {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  totalEnquiries: number;
  totalQuotations: number;
  preferences: string[];
  internalNotes: string;
  createdAt: string;
  isSample?: boolean;
}

export interface QuotationItem {
  id: string;
  quotationNo: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  packageTitle: string;
  destination: string;
  validUntil: string;
  currency: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
  lineItems: { description: string; quantity: number; unitPrice: number; total: number }[];
  createdAt: string;
  isSample?: boolean;
}

export interface FollowUpItem {
  id: string;
  title: string;
  customerName: string;
  dueDate: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'PENDING' | 'COMPLETED' | 'OVERDUE';
  notes: string;
  assignedTo: string;
  enquiryId?: string;
  quotationNo?: string;
  isSample?: boolean;
}

export interface ActivityLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId?: string;
  description: string;
  performedBy: string;
  ipAddress: string;
  createdAt: string;
  isRealDbRecord?: boolean;
}

// ----------------------------------------------------------------------
// AUTHENTIC MEDIA ASSETS (8 records from PostgreSQL Database)
// ----------------------------------------------------------------------
export const INITIAL_MEDIA: MediaItem[] = [
  {
    id: "c8e99cef-bd19-4e2d-93b0-7d37aab2623e",
    filename: "dal-lake-boats.jpg",
    mimeType: "image/jpeg",
    filesize: 466280,
    width: 1800,
    height: 2943,
    url: "/api/media/file/dal-lake-boats.jpg",
    alt: "Traditional boats floating on Dal Lake in Kashmir",
    createdAt: "2026-11-17T08:23:54.766Z"
  },
  {
    id: "97669d65-4f40-41fa-9e59-b14a2a11b22e",
    filename: "alpine-peaks.jpg",
    mimeType: "image/jpeg",
    filesize: 578845,
    width: 1800,
    height: 1144,
    url: "/api/media/file/alpine-peaks.jpg",
    alt: "Snow-covered Alpine peaks beneath a blue sky",
    createdAt: "2026-11-17T08:23:54.766Z"
  },
  {
    id: "060788e8-ec7f-45b8-8f8e-ecce08068234",
    filename: "switzerland-train.jpg",
    mimeType: "image/jpeg",
    filesize: 708304,
    width: 1800,
    height: 1144,
    url: "/api/media/file/switzerland-train.jpg",
    alt: "Scenic train travelling through Swiss Alpine landscapes",
    createdAt: "2026-11-17T08:23:54.766Z"
  },
  {
    id: "2eeb4595-5db4-4632-a6e4-4d8b9487c5eb",
    filename: "tropical-river.jpg",
    mimeType: "image/jpeg",
    filesize: 1747806,
    width: 1800,
    height: 1144,
    url: "/api/media/file/tropical-river.jpg",
    alt: "A peaceful tropical river surrounded by lush greenery",
    createdAt: "2026-11-17T08:23:54.766Z"
  },
  {
    id: "c9c11b65-4bc6-4c45-b9d3-a12a8fb31270",
    filename: "thailand-island.jpg",
    mimeType: "image/jpeg",
    filesize: 630638,
    width: 1800,
    height: 1144,
    url: "/api/media/file/thailand-island.jpg",
    alt: "Traditional longtail boats resting on a tropical beach in Thailand",
    createdAt: "2026-11-17T08:23:54.766Z"
  },
  {
    id: "1c26b914-f06b-4835-a6a9-826042ae446e",
    filename: "dubai-skyline.jpg",
    mimeType: "image/jpeg",
    filesize: 396263,
    width: 1800,
    height: 1144,
    url: "/api/media/file/dubai-skyline.jpg",
    alt: "Modern skyline and waterfront in Dubai",
    createdAt: "2026-11-17T08:23:54.766Z"
  },
  {
    id: "35e35fb5-3fbc-4993-8ecb-5544766ec483",
    filename: "kashmir-lake.jpg",
    mimeType: "image/jpeg",
    filesize: 350543,
    width: 1800,
    height: 1144,
    url: "/api/media/file/kashmir-lake.jpg",
    alt: "Scenic lake with boats and mountain reflections in Kashmir",
    createdAt: "2026-11-17T08:23:54.766Z"
  },
  {
    id: "a34bf49a-3375-47d3-987d-815aa025a1b3",
    filename: "kerala-backwaters.jpg",
    mimeType: "image/jpeg",
    filesize: 779354,
    width: 1800,
    height: 1144,
    url: "/api/media/file/kerala-backwaters.jpg",
    alt: "Houseboat moving along peaceful palm-lined backwaters in Kerala",
    createdAt: "2026-11-17T08:23:54.766Z"
  }
];

// ----------------------------------------------------------------------
// AUTHENTIC DESTINATIONS (12 records from PostgreSQL Database)
// ----------------------------------------------------------------------
export const INITIAL_DESTINATIONS: DestinationItem[] = [
  {
    id: "2444623b-9b93-454b-b356-4522e51c7f31",
    name: "Switzerland",
    slug: "switzerland",
    type: "international",
    countryOrRegion: "Europe",
    category: "Europe",
    shortDescription: "Alpine railways, lakeside towns and precision-planned scenic journeys.",
    introduction: "A sample profile for rail-led exploration, mountain views and refined European stays.",
    bestTime: "Year-round (Summer for alpine trails, Winter for snow & rail)",
    recommendedDuration: "7–10 days",
    featured: true,
    status: "PUBLISHED",
    heroImageId: "060788e8-ec7f-45b8-8f8e-ecce08068234",
    heroImageFilename: "switzerland-train.jpg",
    highlights: [
      { id: "h1", text: "Scenic rail passes" },
      { id: "h2", text: "Alpine towns & lakes" },
      { id: "h3", text: "Mountain panoramas" }
    ],
    attractions: [
      { id: "a1", name: "Lucerne", description: "Lakeside stop for balanced itineraries" },
      { id: "a2", name: "Interlaken region", description: "Base for mountain excursions" }
    ],
    packageCount: 1
  },
  {
    id: "6afc0f45b57ef61296e17260",
    name: "Maldives",
    slug: "maldives",
    type: "international",
    countryOrRegion: "Indian Ocean",
    category: "Island Escapes",
    shortDescription: "Private island resorts, clear waters and seamless transfers.",
    introduction: "Curated overwater villas and resort pacing for special occasions.",
    bestTime: "November to April",
    recommendedDuration: "4–6 nights",
    featured: true,
    status: "PUBLISHED",
    heroImageId: "c9c11b65-4bc6-4c45-b9d3-a12a8fb31270",
    heroImageFilename: "thailand-island.jpg",
    highlights: [
      { id: "h1", text: "Overwater villas" },
      { id: "h2", text: "Speedboat / Seaplane transfers" },
      { id: "h3", text: "Marine wildlife" }
    ],
    attractions: [
      { id: "a1", name: "Male Atoll", description: "Quick speedboat access" },
      { id: "a2", name: "Baa Atoll", description: "UNESCO biosphere reserve" }
    ],
    packageCount: 0
  },
  {
    id: "d83c2605-77f6-49ea-b8a7-7fb4b2853296",
    name: "Bali",
    slug: "bali",
    type: "international",
    countryOrRegion: "Indonesia",
    category: "Asia",
    shortDescription: "Rice terraces, cliffside ocean stays and cultural pockets.",
    introduction: "Designed around boutique villas, scenic day drives and relaxed beachside time.",
    bestTime: "April to October",
    recommendedDuration: "5–8 days",
    featured: true,
    status: "PUBLISHED",
    heroImageId: "2eeb4595-5db4-4632-a6e4-4d8b9487c5eb",
    heroImageFilename: "tropical-river.jpg",
    highlights: [
      { id: "h1", text: "Private pool villas" },
      { id: "h2", text: "Ubud jungle scenery" },
      { id: "h3", text: "Uluwatu sunset cliffs" }
    ],
    attractions: [
      { id: "a1", name: "Ubud", description: "Art, dining and rainforest stays" },
      { id: "a2", name: "Seminyak / Canggu", description: "Beachfront dining & coastal energy" }
    ],
    packageCount: 1
  },
  {
    id: "49c95195-234b-4b13-92f7-f8409395f1fa",
    name: "Dubai",
    slug: "dubai",
    type: "international",
    countryOrRegion: "United Arab Emirates",
    category: "Middle East",
    shortDescription: "Modern architecture, luxury desert retreats and premier hospitality.",
    introduction: "Dynamic city pacing paired with peaceful desert camps and family-friendly attractions.",
    bestTime: "November to March",
    recommendedDuration: "4–6 days",
    featured: true,
    status: "PUBLISHED",
    heroImageId: "1c26b914-f06b-4835-a6a9-826042ae446e",
    heroImageFilename: "dubai-skyline.jpg",
    highlights: [
      { id: "h1", text: "Luxury desert safari" },
      { id: "h2", text: "Marina & Downtown skyline" },
      { id: "h3", text: "World-class shopping" }
    ],
    attractions: [
      { id: "a1", name: "Burj Khalifa", description: "Architectural observation" },
      { id: "a2", name: "Dubai Marina", description: "Waterfront promenade" }
    ],
    packageCount: 1
  },
  {
    id: "973166b2-bd78-4309-8472-ee1252d80dcf",
    name: "Thailand",
    slug: "thailand",
    type: "international",
    countryOrRegion: "Southeast Asia",
    category: "Asia",
    shortDescription: "Island hopping, lively street culture and relaxed coastal retreats.",
    introduction: "Balanced routes connecting Bangkok city energy with serene southern islands.",
    bestTime: "November to April",
    recommendedDuration: "6–9 days",
    featured: true,
    status: "PUBLISHED",
    heroImageId: "c9c11b65-4bc6-4c45-b9d3-a12a8fb31270",
    heroImageFilename: "thailand-island.jpg",
    highlights: [
      { id: "h1", text: "Phuket & Krabi islands" },
      { id: "h2", text: "Thai culinary experiences" },
      { id: "h3", text: "Longtail boat excursions" }
    ],
    attractions: [
      { id: "a1", name: "Phi Phi Islands", description: "Limestone cliff bays" },
      { id: "a2", name: "Phuket Old Town", description: "Sino-Portuguese heritage" }
    ],
    packageCount: 1
  },
  {
    id: "3e5ee055-65fc-4252-881b-8c8efd92bf22",
    name: "Singapore",
    slug: "singapore",
    type: "international",
    countryOrRegion: "Southeast Asia",
    category: "Asia",
    shortDescription: "Futuristic gardens, urban discovery and family-friendly city breaks.",
    introduction: "A polished stopover or standalone family escape with seamless transport.",
    bestTime: "Year-round",
    recommendedDuration: "3–5 days",
    featured: false,
    status: "PUBLISHED",
    heroImageId: "1c26b914-f06b-4835-a6a9-826042ae446e",
    heroImageFilename: "dubai-skyline.jpg",
    highlights: [
      { id: "h1", text: "Gardens by the Bay" },
      { id: "h2", text: "Sentosa Island" },
      { id: "h3", text: "Michelin hawker dining" }
    ],
    attractions: [
      { id: "a1", name: "Marina Bay Sands", description: "Iconic waterfront panorama" },
      { id: "a2", name: "Jewel Changi", description: "Indoor waterfall spectacle" }
    ],
    packageCount: 0
  },
  {
    id: "8c35ab19-3dbd-4299-a1b7-95191599a099",
    name: "Kashmir",
    slug: "kashmir",
    type: "domestic",
    countryOrRegion: "India",
    category: "India",
    shortDescription: "Valleys, shikara rides on Dal Lake and snow-framed mountain retreats.",
    introduction: "Classic scenic touring across Srinagar, Gulmarg meadows and Pahalgam valleys.",
    bestTime: "March to October (Snow: Dec–Feb)",
    recommendedDuration: "5–7 days",
    featured: true,
    status: "PUBLISHED",
    heroImageId: "35e35fb5-3fbc-4993-8ecb-5544766ec483",
    heroImageFilename: "kashmir-lake.jpg",
    highlights: [
      { id: "h1", text: "Shikara sunset rides" },
      { id: "h2", text: "Gulmarg Gondola" },
      { id: "h3", text: "Pahalgam pine valleys" }
    ],
    attractions: [
      { id: "a1", name: "Dal Lake", description: "Historic wooden houseboats" },
      { id: "a2", name: "Betaab Valley", description: "Pristine mountain meadows" }
    ],
    packageCount: 1
  },
  {
    id: "3e5e4125-1111-4444-9999-999999999991",
    name: "Kerala",
    slug: "kerala",
    type: "domestic",
    countryOrRegion: "India",
    category: "India",
    shortDescription: "Palm-lined backwaters, misty tea hills and tranquil coastal stays.",
    introduction: "Relaxed pacing combining Munnar tea plantations with private Alleppey houseboats.",
    bestTime: "September to March",
    recommendedDuration: "4–6 days",
    featured: true,
    status: "PUBLISHED",
    heroImageId: "a34bf49a-3375-47d3-987d-815aa025a1b3",
    heroImageFilename: "kerala-backwaters.jpg",
    highlights: [
      { id: "h1", text: "Private houseboat cruise" },
      { id: "h2", text: "Munnar tea estates" },
      { id: "h3", text: "Ayurvedic wellness" }
    ],
    attractions: [
      { id: "a1", name: "Vembanad Lake", description: "Alleppey backwater waterways" },
      { id: "a2", name: "Eravikulam National Park", description: "High altitude tea landscapes" }
    ],
    packageCount: 1
  },
  {
    id: "3e5e4125-1111-4444-9999-999999999992",
    name: "Goa",
    slug: "goa",
    type: "domestic",
    countryOrRegion: "India",
    category: "India",
    shortDescription: "Coastal ease, heritage Portuguese quarters and boutique beach resorts.",
    introduction: "Curated South Goa quiet escapes paired with vibrant North Goa dining and coastal walks.",
    bestTime: "October to April",
    recommendedDuration: "3–5 days",
    featured: false,
    status: "PUBLISHED",
    heroImageId: "c9c11b65-4bc6-4c45-b9d3-a12a8fb31270",
    heroImageFilename: "thailand-island.jpg",
    highlights: [
      { id: "h1", text: "South Goa private beaches" },
      { id: "h2", text: "Fontainhas Latin quarter" },
      { id: "h3", text: "Sunset coastal dining" }
    ],
    attractions: [
      { id: "a1", name: "Palolem Beach", description: "Crescent bay serenity" },
      { id: "a2", name: "Old Goa Churches", description: "UNESCO colonial heritage" }
    ],
    packageCount: 0
  },
  {
    id: "3e5e4125-1111-4444-9999-999999999993",
    name: "Rajasthan",
    slug: "rajasthan",
    type: "domestic",
    countryOrRegion: "India",
    category: "India",
    shortDescription: "Palaces, desert fortresses and royal heritage hospitality.",
    introduction: "Regal journeys connecting the pink palaces of Jaipur with the golden sands of Jaisalmer.",
    bestTime: "October to March",
    recommendedDuration: "6–9 days",
    featured: false,
    status: "PUBLISHED",
    heroImageId: "1c26b914-f06b-4835-a6a9-826042ae446e",
    heroImageFilename: "dubai-skyline.jpg",
    highlights: [
      { id: "h1", text: "Heritage palace stays" },
      { id: "h2", text: "Thar desert camping" },
      { id: "h3", text: "Udaipur lake palace views" }
    ],
    attractions: [
      { id: "a1", name: "Amber Fort", description: "Majestic hilltop fort" },
      { id: "a2", name: "Lake Pichola", description: "Udaipur sunset boat cruise" }
    ],
    packageCount: 0
  },
  {
    id: "3e5e4125-1111-4444-9999-999999999994",
    name: "Ooty",
    slug: "ooty",
    type: "domestic",
    countryOrRegion: "India",
    category: "India",
    shortDescription: "Nilgiri mountain railway, botanical gardens and tea hills.",
    introduction: "Crisp mountain air, colonial-era bungalows and winding toy train rides.",
    bestTime: "October to June",
    recommendedDuration: "3–4 days",
    featured: false,
    status: "PUBLISHED",
    heroImageId: "97669d65-4f40-41fa-9e59-b14a2a11b22e",
    heroImageFilename: "alpine-peaks.jpg",
    highlights: [
      { id: "h1", text: "UNESCO Toy Train" },
      { id: "h2", text: "Doddabetta Peak" },
      { id: "h3", text: "Emerald Lake views" }
    ],
    attractions: [
      { id: "a1", name: "Nilgiri Mountain Railway", description: "Steam railway ride" },
      { id: "a2", name: "Tea Factory", description: "Orthodox Nilgiri tea tasting" }
    ],
    packageCount: 0
  },
  {
    id: "3e5e4125-1111-4444-9999-999999999995",
    name: "Coorg",
    slug: "coorg",
    type: "domestic",
    countryOrRegion: "India",
    category: "India",
    shortDescription: "Coffee estates, misty morning trails and Western Ghats hospitality.",
    introduction: "Private estate plantations, stream walks and tranquil weekend breaks.",
    bestTime: "September to May",
    recommendedDuration: "3–4 days",
    featured: false,
    status: "PUBLISHED",
    heroImageId: "2eeb4595-5db4-4632-a6e4-4d8b9487c5eb",
    heroImageFilename: "tropical-river.jpg",
    highlights: [
      { id: "h1", text: "Coffee plantation bungalows" },
      { id: "h2", text: "Abbey Falls" },
      { id: "h3", text: "Dubare Elephant Camp" }
    ],
    attractions: [
      { id: "a1", name: "Madikeri Fort", description: "Historical hilltop fort" },
      { id: "a2", name: "Raja's Seat", description: "Sunset panoramic viewpoint" }
    ],
    packageCount: 0
  }
];

// ----------------------------------------------------------------------
// AUTHENTIC TRAVEL PACKAGES (6 records from PostgreSQL Database)
// ----------------------------------------------------------------------
export const INITIAL_PACKAGES: PackageItem[] = [
  {
    id: "765a1e3b-5c68-40ff-86af-4fba17f69062",
    title: "Switzerland Alpine Explorer",
    slug: "switzerland-alpine-explorer",
    identifier: "ESC-CH-076",
    travelType: "international",
    collection: "explore",
    summary: "A rail-led sample itinerary through lakeside cities and high Alpine scenery with room to breathe.",
    days: 7,
    nights: 6,
    isEnquiryOnlyPrice: false,
    startingPrice: 189000,
    priceBasis: "per-person",
    accommodationCategory: "comfort",
    featured: true,
    status: "PUBLISHED",
    coverImageId: "060788e8-ec7f-45b8-8f8e-ecce08068234",
    coverImageFilename: "switzerland-train.jpg",
    destinationId: "2444623b-9b93-454b-b356-4522e51c7f31",
    destinationName: "Switzerland",
    highlights: [
      { id: "h1", text: "Scenic rail journeys" },
      { id: "h2", text: "Lakeside city stays" },
      { id: "h3", text: "Alpine excursion" }
    ],
    inclusions: [
      { id: "i1", text: "Six nights accommodation" },
      { id: "i2", text: "Daily breakfast" },
      { id: "i3", text: "Sample rail pass and listed reservations" }
    ],
    exclusions: [
      { id: "e1", text: "International flights and visa" },
      { id: "e2", text: "Meals not listed" },
      { id: "e3", text: "Travel insurance" }
    ],
    importantNotes: [
      { id: "n1", text: "Rail and mountain schedules vary by season." },
      { id: "n2", text: "Indicative sample price subject to exchange rates and availability." }
    ],
    accommodation: [
      { id: "ac1", name: "Lucerne sample hotel", room: "Double or twin room", nights: 2, category: "3–4 star comfort" },
      { id: "ac2", name: "Interlaken sample hotel", room: "Double or twin room", nights: 3, category: "3–4 star comfort" },
      { id: "ac3", name: "Zurich sample hotel", room: "Double or twin room", nights: 1, category: "3–4 star comfort" }
    ],
    itinerary: [
      {
        id: "it1",
        day: 1,
        title: "Welcome to Switzerland",
        location: "Zurich to Lucerne",
        description: "Arrive and continue by rail to your lakeside base.",
        accommodation: "Comfort hotel in Lucerne",
        transfer: "Swiss rail journey",
        meals: [],
        activities: [
          { id: "act1", text: "Airport rail connection" },
          { id: "act2", text: "Hotel check-in" }
        ]
      },
      {
        id: "it2",
        day: 2,
        title: "Lake and old town",
        location: "Lucerne",
        description: "A balanced sample day of historic streets, waterfront time and an optional lake cruise.",
        accommodation: "Comfort hotel in Lucerne",
        transfer: null,
        meals: ["Breakfast"],
        activities: [
          { id: "act3", text: "Self-guided old town route" },
          { id: "act4", text: "Optional lake cruise" }
        ]
      },
      {
        id: "it3",
        day: 3,
        title: "Across the scenic heartland",
        location: "Lucerne to Interlaken",
        description: "Travel by scenic rail through mountain and lake country.",
        accommodation: "Comfort hotel in Interlaken",
        transfer: "Reserved scenic rail sector",
        meals: ["Breakfast"],
        activities: [
          { id: "act5", text: "Panoramic rail journey" },
          { id: "act6", text: "Interlaken orientation" }
        ]
      },
      {
        id: "it4",
        day: 4,
        title: "An Alpine viewpoint",
        location: "Jungfrau region",
        description: "A sample mountain excursion selected around season, conditions and your interests.",
        accommodation: "Comfort hotel in Interlaken",
        transfer: "Rail and mountain transport",
        meals: ["Breakfast"],
        activities: [
          { id: "act7", text: "Mountain railway" },
          { id: "act8", text: "Viewpoint time" }
        ]
      },
      {
        id: "it5",
        day: 5,
        title: "Village landscapes",
        location: "Bernese Oberland",
        description: "Explore a valley or village route at a flexible pace.",
        accommodation: "Comfort hotel in Interlaken",
        transfer: null,
        meals: ["Breakfast"],
        activities: [
          { id: "act9", text: "Regional rail journey" },
          { id: "act10", text: "Village walk" }
        ]
      },
      {
        id: "it6",
        day: 6,
        title: "To Zurich",
        location: "Zurich",
        description: "Continue by rail and enjoy a final afternoon in the city.",
        accommodation: "Comfort hotel in Zurich",
        transfer: "Swiss rail journey",
        meals: ["Breakfast"],
        activities: [
          { id: "act11", text: "Intercity rail" },
          { id: "act12", text: "City leisure time" }
        ]
      },
      {
        id: "it7",
        day: 7,
        title: "Departure",
        location: "Zurich",
        description: "Breakfast and rail connection to the airport.",
        accommodation: null,
        transfer: "Airport rail connection",
        meals: ["Breakfast"],
        activities: [
          { id: "act13", text: "Hotel check-out" },
          { id: "act14", text: "Airport rail" }
        ]
      }
    ]
  },
  {
    id: "463b2089-df80-4d5c-9c98-1df003185340",
    title: "Bali Romantic Escape",
    slug: "bali-romantic-escape",
    identifier: "ESC-BAL-054",
    travelType: "international",
    collection: "romance",
    summary: "A private pool villa escape split between Ubud's green valleys and southern ocean cliffs.",
    days: 5,
    nights: 4,
    isEnquiryOnlyPrice: false,
    startingPrice: 74900,
    priceBasis: "per-person",
    accommodationCategory: "premium",
    featured: true,
    status: "PUBLISHED",
    coverImageId: "2eeb4595-5db4-4632-a6e4-4d8b9487c5eb",
    coverImageFilename: "tropical-river.jpg",
    destinationId: "d83c2605-77f6-49ea-b8a7-7fb4b2853296",
    destinationName: "Bali",
    highlights: [
      { id: "h1", text: "Private pool villa stays" },
      { id: "h2", text: "Candlelight dinner experience" },
      { id: "h3", text: "Chauffeured scenic drives" }
    ],
    inclusions: [
      { id: "i1", text: "4 nights in 4-star luxury villas" },
      { id: "i2", text: "Daily floating breakfast" },
      { id: "i3", text: "Private airport and inter-resort transfers" }
    ],
    exclusions: [
      { id: "e1", text: "International airfares" },
      { id: "e2", text: "Visa on arrival fees" },
      { id: "e3", text: "Personal expenses" }
    ],
    importantNotes: [
      { id: "n1", text: "Valid passport with min 6 months validity required." }
    ],
    accommodation: [
      { id: "ac1", name: "Ubud Valley Sanctuary", room: "Pool Villa", nights: 2, category: "Premium" },
      { id: "ac2", name: "Seminyak Beach Resort", room: "Ocean Suite", nights: 2, category: "Premium" }
    ],
    itinerary: [
      {
        id: "it1",
        day: 1,
        title: "Arrival in Paradise",
        location: "Denpasar to Ubud",
        description: "Chauffeured pickup from Ngurah Rai airport to rainforest pool villa.",
        accommodation: "Ubud Valley Sanctuary",
        transfer: "Private AC car",
        meals: ["Welcome drink"],
        activities: [{ id: "act1", text: "Check-in and evening relaxation" }]
      },
      {
        id: "it2",
        day: 2,
        title: "Ubud Heritage and Waterfalls",
        location: "Ubud",
        description: "Visit Tegalalang rice terraces and a secluded jungle waterfall.",
        accommodation: "Ubud Valley Sanctuary",
        transfer: "Private AC car",
        meals: ["Floating breakfast"],
        activities: [{ id: "act2", text: "Tegalalang terrace walk" }, { id: "act3", text: "Tibumana waterfall" }]
      },
      {
        id: "it3",
        day: 3,
        title: "South Coast Transfer",
        location: "Ubud to Seminyak",
        description: "Scenic transfer via coffee plantation to southern beach resort.",
        accommodation: "Seminyak Beach Resort",
        transfer: "Private AC car",
        meals: ["Breakfast"],
        activities: [{ id: "act4", text: "Coffee tasting" }, { id: "act5", text: "Seminyak beach sunset" }]
      },
      {
        id: "it4",
        day: 4,
        title: "Uluwatu Sunset & Clifftop Views",
        location: "Uluwatu",
        description: "Afternoon drive to dramatic Uluwatu clifftop temple.",
        accommodation: "Seminyak Beach Resort",
        transfer: "Private AC car",
        meals: ["Breakfast"],
        activities: [{ id: "act6", text: "Uluwatu Temple visit" }, { id: "act7", text: "Sunset coastal dinner" }]
      },
      {
        id: "it5",
        day: 5,
        title: "Farewell Bali",
        location: "Seminyak to Denpasar",
        description: "Final morning coffee and transfer to airport.",
        accommodation: null,
        transfer: "Private AC car",
        meals: ["Breakfast"],
        activities: [{ id: "act8", text: "Airport drop-off" }]
      }
    ]
  },
  {
    id: "90b8fcf3-3b10-4f9c-9df6-2e8bf53d2d71",
    title: "Thailand Island Discovery",
    slug: "thailand-island-discovery",
    identifier: "ESC-THA-065",
    travelType: "international",
    collection: "adventure",
    summary: "Longtail boats, emerald bays and tropical island hopping between Phuket and Krabi.",
    days: 6,
    nights: 5,
    isEnquiryOnlyPrice: false,
    startingPrice: 58900,
    priceBasis: "per-person",
    accommodationCategory: "comfort",
    featured: true,
    status: "PUBLISHED",
    coverImageId: "c9c11b65-4bc6-4c45-b9d3-a12a8fb31270",
    coverImageFilename: "thailand-island.jpg",
    destinationId: "973166b2-bd78-4309-8472-ee1252d80dcf",
    destinationName: "Thailand",
    highlights: [
      { id: "h1", text: "Speedboat excursion to Phi Phi" },
      { id: "h2", text: "Railay Beach limestone cliffs" },
      { id: "h3", text: "Old Town culinary night market" }
    ],
    inclusions: [
      { id: "i1", text: "5 nights twin share 4-star hotel accommodation" },
      { id: "i2", text: "Daily breakfast and island tour lunches" },
      { id: "i3", text: "Ferry transfers between Phuket and Krabi" }
    ],
    exclusions: [
      { id: "e1", text: "International flights" },
      { id: "e2", text: "National Park entrance cash fees" }
    ],
    importantNotes: [
      { id: "n1", text: "Tour schedule subject to maritime weather safety." }
    ],
    accommodation: [
      { id: "ac1", name: "Phuket Beach Resort", room: "Deluxe Pool View", nights: 3, category: "Comfort" },
      { id: "ac2", name: "Krabi Cliffside Retreat", room: "Superior Garden View", nights: 2, category: "Comfort" }
    ],
    itinerary: [
      { id: "it1", day: 1, title: "Sawasdee Phuket", location: "Phuket", description: "Airport reception and beach hotel check-in.", accommodation: "Phuket Beach Resort", transfer: "AC Minivan", meals: [], activities: [{ id: "act1", text: "Patong beach sunset" }] },
      { id: "it2", day: 2, title: "Phi Phi Islands Tour", location: "Phi Phi", description: "Speedboat tour to Maya Bay and snorkeling stops.", accommodation: "Phuket Beach Resort", transfer: "Speedboat", meals: ["Breakfast", "Lunch"], activities: [{ id: "act2", text: "Maya Bay" }, { id: "act3", text: "Snorkeling" }] },
      { id: "it3", day: 3, title: "Phuket Old Town", location: "Phuket", description: "Explore Sino-Portuguese shophouses and temples.", accommodation: "Phuket Beach Resort", transfer: "AC Minivan", meals: ["Breakfast"], activities: [{ id: "act4", text: "Heritage walk" }] },
      { id: "it4", day: 4, title: "Ferry to Krabi", location: "Krabi", description: "Scenic sea crossing to Ao Nang bay.", accommodation: "Krabi Cliffside Retreat", transfer: "Ferry", meals: ["Breakfast"], activities: [{ id: "act5", text: "Ao Nang sunset" }] },
      { id: "it5", day: 5, title: "Four Islands Cruise", location: "Krabi", description: "Longtail boat cruise to Phra Nang cave beach.", accommodation: "Krabi Cliffside Retreat", transfer: "Longtail boat", meals: ["Breakfast", "Lunch"], activities: [{ id: "act6", text: "Island hopping" }] },
      { id: "it6", day: 6, title: "Departure", location: "Krabi Airport", description: "Transfer to airport for onward flight.", accommodation: null, transfer: "AC Minivan", meals: ["Breakfast"], activities: [{ id: "act7", text: "Departure flight" }] }
    ]
  },
  {
    id: "8c31fe95-3ab1-4221-a1b7-95191599a088",
    title: "Dubai City & Luxury Experience",
    slug: "dubai-city-luxury-experience",
    identifier: "ESC-DXB-054",
    travelType: "international",
    collection: "luxe",
    summary: "Iconic towers, luxury marina cruising and high-dune sunset desert safaris.",
    days: 5,
    nights: 4,
    isEnquiryOnlyPrice: false,
    startingPrice: 82900,
    priceBasis: "per-person",
    accommodationCategory: "premium",
    featured: true,
    status: "PUBLISHED",
    coverImageId: "1c26b914-f06b-4835-a6a9-826042ae446e",
    coverImageFilename: "dubai-skyline.jpg",
    destinationId: "49c95195-234b-4b13-92f7-f8409395f1fa",
    destinationName: "Dubai",
    highlights: [
      { id: "h1", text: "Burj Khalifa 124th floor view" },
      { id: "h2", text: "Private 4x4 desert safari with BBQ" },
      { id: "h3", text: "Dubai Marina luxury dinner cruise" }
    ],
    inclusions: [
      { id: "i1", text: "4 nights 5-star hotel in Downtown or Marina" },
      { id: "i2", text: "Daily buffet breakfast" },
      { id: "i3", text: "All guided city tours & entrance passes" }
    ],
    exclusions: [
      { id: "e1", text: "Tourism Dirham fee paid at hotel" },
      { id: "e2", text: "Personal shopping" }
    ],
    importantNotes: [
      { id: "n1", text: "UAE tourist visa included if requested." }
    ],
    accommodation: [
      { id: "ac1", name: "Grand Marina Millennium", room: "Deluxe City View", nights: 4, category: "5-Star Premium" }
    ],
    itinerary: [
      { id: "it1", day: 1, title: "Welcome to Dubai", location: "Dubai", description: "Private airport pickup and hotel check-in.", accommodation: "Grand Marina Millennium", transfer: "Luxury Sedan", meals: [], activities: [{ id: "act1", text: "Marina walk" }] },
      { id: "it2", day: 2, title: "Modern Dubai & Burj Khalifa", location: "Downtown Dubai", description: "Visit Dubai Mall and observation deck.", accommodation: "Grand Marina Millennium", transfer: "Private Sedan", meals: ["Breakfast"], activities: [{ id: "act2", text: "Burj Khalifa" }, { id: "act3", text: "Fountain show" }] },
      { id: "it3", day: 3, title: "Heritage & Desert Safari", location: "Red Dunes", description: "Afternoon 4x4 dune bashing and bedouin camp dinner.", accommodation: "Grand Marina Millennium", transfer: "4x4 Land Cruiser", meals: ["Breakfast", "BBQ Dinner"], activities: [{ id: "act4", text: "Dune bashing" }, { id: "act5", text: "Camp show" }] },
      { id: "it4", day: 4, title: "Old Dubai & Marina Cruise", location: "Creek & Marina", description: "Gold souk exploration and evening yacht cruise.", accommodation: "Grand Marina Millennium", transfer: "Private Sedan", meals: ["Breakfast", "Cruise Dinner"], activities: [{ id: "act6", text: "Abra boat" }, { id: "act7", text: "Yacht dinner" }] },
      { id: "it5", day: 5, title: "Departure", location: "DXB Airport", description: "Transfer to airport.", accommodation: null, transfer: "Luxury Sedan", meals: ["Breakfast"], activities: [{ id: "act8", text: "Airport drop" }] }
    ]
  },
  {
    id: "8c35ab19-3dbd-4299-a1b7-95191599a098",
    title: "Kashmir Scenic Retreat",
    slug: "kashmir-scenic-retreat",
    identifier: "ESC-KAS-065",
    travelType: "domestic",
    collection: "explore",
    summary: "Living on a heritage wooden houseboat, Gondola snow rides and green pine valleys.",
    days: 6,
    nights: 5,
    isEnquiryOnlyPrice: false,
    startingPrice: 38900,
    priceBasis: "per-person",
    accommodationCategory: "comfort",
    featured: true,
    status: "PUBLISHED",
    coverImageId: "35e35fb5-3fbc-4993-8ecb-5544766ec483",
    coverImageFilename: "kashmir-lake.jpg",
    destinationId: "8c35ab19-3dbd-4299-a1b7-95191599a099",
    destinationName: "Kashmir",
    highlights: [
      { id: "h1", text: "Heritage Houseboat on Dal Lake" },
      { id: "h2", text: "Gulmarg Gondola Phase 1 & 2" },
      { id: "h3", text: "Aru & Betaab Valley in Pahalgam" }
    ],
    inclusions: [
      { id: "i1", text: "1 night luxury houseboat + 4 nights mountain hotels" },
      { id: "i2", text: "Daily breakfast and dinner (MAP plan)" },
      { id: "i3", text: "Private dedicated Innova or Crysta vehicle" }
    ],
    exclusions: [
      { id: "e1", text: "Gondola ticket surcharge" },
      { id: "e2", text: "Pony rides in Pahalgam" }
    ],
    importantNotes: [
      { id: "n1", text: "Pre-booking Gulmarg Gondola slots is strictly recommended." }
    ],
    accommodation: [
      { id: "ac1", name: "Wangnoo Heritage Houseboat", room: "Cedar Suite", nights: 1, category: "Heritage" },
      { id: "ac2", name: "Gulmarg Alpine Resort", room: "Mountain View", nights: 2, category: "Comfort" },
      { id: "ac3", name: "Pahalgam Pine Valley", room: "Valley Suite", nights: 2, category: "Comfort" }
    ],
    itinerary: [
      { id: "it1", day: 1, title: "Srinagar & Shikara Sunset", location: "Dal Lake", description: "Shikara transfer to your cedar houseboat.", accommodation: "Wangnoo Heritage Houseboat", transfer: "Private Innova", meals: ["Dinner"], activities: [{ id: "act1", text: "Shikara sunset cruise" }] },
      { id: "it2", day: 2, title: "To Gulmarg Meadow of Flowers", location: "Gulmarg", description: "Scenic drive into pine mountains.", accommodation: "Gulmarg Alpine Resort", transfer: "Private Innova", meals: ["Breakfast", "Dinner"], activities: [{ id: "act2", text: "Meadow walk" }] },
      { id: "it3", day: 3, title: "Gulmarg Gondola Summit", location: "Apharwat Peak", description: "Ascend to 13,000 ft on the world's second-highest cable car.", accommodation: "Gulmarg Alpine Resort", transfer: "Private Innova", meals: ["Breakfast", "Dinner"], activities: [{ id: "act3", text: "Gondola Phase 1 & 2" }] },
      { id: "it4", day: 4, title: "Pahalgam Valley of Shepherds", location: "Pahalgam", description: "Drive along saffron fields to Lidder river valley.", accommodation: "Pahalgam Pine Valley", transfer: "Private Innova", meals: ["Breakfast", "Dinner"], activities: [{ id: "act4", text: "Lidder river walk" }] },
      { id: "it5", day: 5, title: "Betaab & Aru Valley", location: "Pahalgam", description: "Local union taxi excursion into pristine mountain valleys.", accommodation: "Pahalgam Pine Valley", transfer: "Local Taxi", meals: ["Breakfast", "Dinner"], activities: [{ id: "act5", text: "Betaab Valley" }] },
      { id: "it6", day: 6, title: "Departure", location: "Srinagar Airport", description: "Transfer to airport for return flight.", accommodation: null, transfer: "Private Innova", meals: ["Breakfast"], activities: [{ id: "act6", text: "Airport drop" }] }
    ]
  },
  {
    id: "3e5e4125-1111-4444-9999-999999999990",
    title: "Kerala Backwater Escape",
    slug: "kerala-backwater-escape",
    identifier: "ESC-KER-043",
    travelType: "domestic",
    collection: "escape",
    summary: "Private cruise through palm-fringed lagoons and misty Munnar tea hills.",
    days: 4,
    nights: 3,
    isEnquiryOnlyPrice: false,
    startingPrice: 24900,
    priceBasis: "per-person",
    accommodationCategory: "comfort",
    featured: true,
    status: "PUBLISHED",
    coverImageId: "a34bf49a-3375-47d3-987d-815aa025a1b3",
    coverImageFilename: "kerala-backwaters.jpg",
    destinationId: "3e5e4125-1111-4444-9999-999999999991",
    destinationName: "Kerala",
    highlights: [
      { id: "h1", text: "Private AC Deluxe Houseboat in Alleppey" },
      { id: "h2", text: "Munnar Tea Estate walking tour" },
      { id: "h3", text: "Traditional Kerala Karimeen lunch" }
    ],
    inclusions: [
      { id: "i1", text: "2 nights Munnar hill resort + 1 night Alleppey houseboat" },
      { id: "i2", text: "All meals on houseboat (Authentic Kerala cuisine)" },
      { id: "i3", text: "Dedicated AC vehicle from Kochi airport" }
    ],
    exclusions: [
      { id: "e1", text: "Airfare / Train tickets to Kochi" },
      { id: "e2", text: "Ayurvedic massage charges" }
    ],
    importantNotes: [
      { id: "n1", text: "Houseboat AC functions between 9:00 PM and 6:00 AM." }
    ],
    accommodation: [
      { id: "ac1", name: "Munnar Tea Valley Resort", room: "Valley View", nights: 2, category: "Comfort" },
      { id: "ac2", name: "Alleppey Lake Cruise Houseboat", room: "Private Bedroom", nights: 1, category: "Deluxe Boat" }
    ],
    itinerary: [
      { id: "it1", day: 1, title: "Kochi to Munnar Hills", location: "Munnar", description: "Scenic drive past Cheeyappara waterfalls.", accommodation: "Munnar Tea Valley Resort", transfer: "AC Sedan", meals: [], activities: [{ id: "act1", text: "Waterfall stop" }] },
      { id: "it2", day: 2, title: "Tea Plantations & Eravikulam", location: "Munnar", description: "Visit high-altitude national park and tea museum.", accommodation: "Munnar Tea Valley Resort", transfer: "AC Sedan", meals: ["Breakfast"], activities: [{ id: "act2", text: "Tea Museum" }] },
      { id: "it3", day: 3, title: "Board Alleppey Houseboat", location: "Alleppey", description: "Check in to private houseboat by 12 noon.", accommodation: "Alleppey Lake Cruise Houseboat", transfer: "AC Sedan", meals: ["Breakfast", "Lunch", "Dinner"], activities: [{ id: "act3", text: "Backwater cruise" }] },
      { id: "it4", day: 4, title: "Departure from Kochi", location: "Kochi Airport", description: "Morning cruise and transfer to Kochi airport.", accommodation: null, transfer: "AC Sedan", meals: ["Breakfast"], activities: [{ id: "act4", text: "Airport drop" }] }
    ]
  }
];

// ----------------------------------------------------------------------
// SAMPLE ENQUIRIES (Realistic operational records for UI prototype)
// ----------------------------------------------------------------------
export const INITIAL_ENQUIRIES: EnquiryItem[] = [
  {
    id: "enq-001",
    type: "package",
    name: "Arun & Priya Sharma",
    email: "arun.sharma91@gmail.com",
    phone: "+91 98401 23456",
    whatsapp: "+91 98401 23456",
    subject: "Honeymoon enquiry for Switzerland",
    message: "Looking for a 7-day scenic rail trip in Switzerland for our anniversary in May. Prefer 4-star comfort hotels.",
    packageName: "Switzerland Alpine Explorer",
    packageIdentifier: "ESC-CH-076",
    destination: "Switzerland",
    preferredDate: "2026-05-15",
    adults: 2,
    children: 0,
    status: "QUOTATION_SENT",
    assignedTo: "Super Admin",
    createdAt: "2026-11-20T14:30:00Z",
    isSample: true
  },
  {
    id: "enq-002",
    type: "package",
    name: "Dr. Vikramaditya Reddy",
    email: "dr.vikram.reddy@apollo.org",
    phone: "+91 99880 11223",
    whatsapp: "+91 99880 11223",
    subject: "Family vacation to Dubai with teens",
    message: "Need a premium 5-day package for 2 adults and 2 children including Burj Khalifa and desert safari.",
    packageName: "Dubai City & Luxury Experience",
    packageIdentifier: "ESC-DXB-054",
    destination: "Dubai",
    preferredDate: "2026-12-24",
    adults: 2,
    children: 2,
    status: "QUALIFIED",
    assignedTo: "Super Admin",
    createdAt: "2026-11-21T09:15:00Z",
    isSample: true
  },
  {
    id: "enq-003",
    type: "custom-trip",
    name: "Siddharth & Sneha Mehta",
    email: "sneha.mehta@designstudio.in",
    phone: "+91 98200 44556",
    whatsapp: "+91 98200 44556",
    subject: "Bali private pool villa getaway",
    message: "Interested in the Bali Romantic Escape but want to add 2 extra nights in Nusa Penida.",
    packageName: "Bali Romantic Escape",
    packageIdentifier: "ESC-BAL-054",
    destination: "Bali",
    preferredDate: "2026-04-10",
    adults: 2,
    children: 0,
    status: "CONTACTED",
    assignedTo: "Super Admin",
    createdAt: "2026-11-21T11:45:00Z",
    isSample: true
  },
  {
    id: "enq-004",
    type: "package",
    name: "Karthik Rajendran",
    email: "karthik.r@techcorp.com",
    phone: "+91 94432 87654",
    whatsapp: "+91 94432 87654",
    subject: "Kashmir scenic retreat booking enquiry",
    message: "Checking availability for Srinagar houseboat and Gulmarg gondola for early June.",
    packageName: "Kashmir Scenic Retreat",
    packageIdentifier: "ESC-KAS-065",
    destination: "Kashmir",
    preferredDate: "2026-06-05",
    adults: 4,
    children: 1,
    status: "NEW",
    assignedTo: "Super Admin",
    createdAt: "2026-11-21T18:20:00Z",
    isSample: true
  },
  {
    id: "enq-005",
    type: "general",
    name: "Ananya Deshmukh",
    email: "ananya.d@freelance.io",
    phone: "+91 97112 33445",
    whatsapp: "+91 97112 33445",
    subject: "Custom luxury Europe rail vacation",
    message: "Planning a multi-country train trip covering Switzerland, Austria and Italy for 14 days in Autumn.",
    destination: "Switzerland",
    preferredDate: "2026-09-10",
    adults: 2,
    children: 0,
    status: "FOLLOW_UP",
    assignedTo: "Super Admin",
    createdAt: "2026-11-19T10:00:00Z",
    isSample: true
  }
];

// ----------------------------------------------------------------------
// SAMPLE CUSTOMERS (Representative directory for UI prototype)
// ----------------------------------------------------------------------
export const INITIAL_CUSTOMERS: CustomerItem[] = [
  {
    id: "cust-001",
    name: "Arun & Priya Sharma",
    email: "arun.sharma91@gmail.com",
    phone: "+91 98401 23456",
    city: "Chennai",
    country: "India",
    totalEnquiries: 2,
    totalQuotations: 1,
    preferences: ["Luxury rail", "Scenic mountain views", "Vegetarian dining"],
    internalNotes: "Honeymoon couple. Highly responsive on WhatsApp. Prefers 4-star boutique hotels over large chains.",
    createdAt: "2026-11-20T14:30:00Z",
    isSample: true
  },
  {
    id: "cust-002",
    name: "Dr. Vikramaditya Reddy",
    email: "dr.vikram.reddy@apollo.org",
    phone: "+91 99880 11223",
    city: "Hyderabad",
    country: "India",
    totalEnquiries: 1,
    totalQuotations: 1,
    preferences: ["5-star properties", "Family interconnecting rooms", "Direct flights"],
    internalNotes: "Senior cardiologist. Traveling with two teenage boys. Wants private chauffeur throughout.",
    createdAt: "2026-11-21T09:15:00Z",
    isSample: true
  },
  {
    id: "cust-003",
    name: "Siddharth & Sneha Mehta",
    email: "sneha.mehta@designstudio.in",
    phone: "+91 98200 44556",
    city: "Mumbai",
    country: "India",
    totalEnquiries: 1,
    totalQuotations: 0,
    preferences: ["Private pool villas", "Design aesthetic", "Photography spots"],
    internalNotes: "Interior designers. Very specific about villa aesthetics and privacy.",
    createdAt: "2026-11-21T11:45:00Z",
    isSample: true
  },
  {
    id: "cust-004",
    name: "Karthik Rajendran",
    email: "karthik.r@techcorp.com",
    phone: "+91 94432 87654",
    city: "Coimbatore",
    country: "India",
    totalEnquiries: 1,
    totalQuotations: 0,
    preferences: ["Heritage properties", "Family group travel"],
    internalNotes: "Local client from Coimbatore. Prefers in-person consultation or direct phone call.",
    createdAt: "2026-11-21T18:20:00Z",
    isSample: true
  }
];

// ----------------------------------------------------------------------
// SAMPLE QUOTATIONS (Representative quote documents for UI prototype)
// ----------------------------------------------------------------------
export const INITIAL_QUOTATIONS: QuotationItem[] = [
  {
    id: "quot-001",
    quotationNo: "ESC-Q-2026-001",
    customerName: "Arun & Priya Sharma",
    customerEmail: "arun.sharma91@gmail.com",
    customerPhone: "+91 98401 23456",
    packageTitle: "Switzerland Alpine Explorer",
    destination: "Switzerland",
    validUntil: "2026-12-15T23:59:59Z",
    currency: "INR",
    subtotal: 378000,
    taxAmount: 18900,
    discountAmount: 10000,
    totalAmount: 386900,
    status: "SENT",
    lineItems: [
      { description: "Switzerland Alpine Explorer (2 Adults @ ₹1,89,000)", quantity: 2, unitPrice: 189000, total: 378000 },
      { description: "Swiss Travel Pass 1st Class Upgrade (Special Promo)", quantity: 2, unitPrice: 0, total: 0 },
      { description: "GST & Tourism Service Fee (5%)", quantity: 1, unitPrice: 18900, total: 18900 },
      { description: "Anniversary Special Courtesy Discount", quantity: 1, unitPrice: -10000, total: -10000 }
    ],
    createdAt: "2026-11-21T12:00:00Z",
    isSample: true
  },
  {
    id: "quot-002",
    quotationNo: "ESC-Q-2026-002",
    customerName: "Dr. Vikramaditya Reddy",
    customerEmail: "dr.vikram.reddy@apollo.org",
    customerPhone: "+91 99880 11223",
    packageTitle: "Dubai City & Luxury Experience",
    destination: "Dubai",
    validUntil: "2026-12-05T23:59:59Z",
    currency: "INR",
    subtotal: 331600,
    taxAmount: 16580,
    discountAmount: 0,
    totalAmount: 348180,
    status: "DRAFT",
    lineItems: [
      { description: "Dubai City & Luxury Experience (4 Guests @ ₹82,900)", quantity: 4, unitPrice: 82900, total: 331600 },
      { description: "Private 4x4 Desert Safari Upgrade", quantity: 1, unitPrice: 0, total: 0 },
      { description: "GST (5%)", quantity: 1, unitPrice: 16580, total: 16580 }
    ],
    createdAt: "2026-11-21T16:30:00Z",
    isSample: true
  }
];

// ----------------------------------------------------------------------
// SAMPLE FOLLOW-UPS (Representative reminder tasks for UI prototype)
// ----------------------------------------------------------------------
export const INITIAL_FOLLOW_UPS: FollowUpItem[] = [
  {
    id: "fu-001",
    title: "Call Arun Sharma regarding Swiss Rail Pass confirmation",
    customerName: "Arun & Priya Sharma",
    dueDate: "2026-11-23T11:00:00Z",
    priority: "HIGH",
    status: "PENDING",
    notes: "Follow up on quotation ESC-Q-2026-001 sent yesterday. Confirm if they wish to include Jungfraujoch extension.",
    assignedTo: "Super Admin",
    enquiryId: "enq-001",
    quotationNo: "ESC-Q-2026-001",
    isSample: true
  },
  {
    id: "fu-002",
    title: "Send final quotation for Dubai 4-guest holiday",
    customerName: "Dr. Vikramaditya Reddy",
    dueDate: "2026-11-22T16:00:00Z",
    priority: "HIGH",
    status: "PENDING",
    notes: "Review draft quote ESC-Q-2026-002, attach Burj Khalifa Prime Time slot confirmation and send via email/WhatsApp.",
    assignedTo: "Super Admin",
    enquiryId: "enq-002",
    quotationNo: "ESC-Q-2026-002",
    isSample: true
  },
  {
    id: "fu-003",
    title: "Contact Karthik Rajendran for Kashmir Group requirements",
    customerName: "Karthik Rajendran",
    dueDate: "2026-11-24T10:30:00Z",
    priority: "MEDIUM",
    status: "PENDING",
    notes: "Inquire about child age and whether senior citizens require lower level houseboat rooms.",
    assignedTo: "Super Admin",
    enquiryId: "enq-004",
    isSample: true
  },
  {
    id: "fu-004",
    title: "Follow up with Ananya Deshmukh regarding Autumn Europe route",
    customerName: "Ananya Deshmukh",
    dueDate: "2026-11-20T17:00:00Z",
    priority: "LOW",
    status: "OVERDUE",
    notes: "Sent introductory travel brochure. Awaiting her preferred dates in September.",
    assignedTo: "Super Admin",
    enquiryId: "enq-005",
    isSample: true
  }
];

// ----------------------------------------------------------------------
// ACTIVITY LOGS (Initial Real Database Record + Sample Stream)
// ----------------------------------------------------------------------
export const INITIAL_ACTIVITY_LOGS: ActivityLogItem[] = [
  {
    id: "27469ab2-fd14-4a5f-8df9-9d18609774b4",
    action: "SUPER_ADMIN_PROVISIONED",
    entityType: "User",
    entityId: "e7bbcd61-a705-45f0-be3c-79bfacbc87ad",
    description: "Initial Super Admin account provisioned (bookingbyescapde@gmail.com)",
    performedBy: "Super Admin",
    ipAddress: "127.0.0.1",
    createdAt: "2026-11-21T16:36:25.533Z",
    isRealDbRecord: true
  },
  {
    id: "act-sample-001",
    action: "DATABASE_MIGRATION_DEPLOYED",
    entityType: "System",
    description: "Prisma migration 20261121162343_init deployed to PostgreSQL 16 escapde_travels (13 tables, 12 enums)",
    performedBy: "System",
    ipAddress: "127.0.0.1",
    createdAt: "2026-11-21T16:29:50Z",
    isRealDbRecord: true
  },
  {
    id: "act-sample-002",
    action: "CONTENT_SEEDED",
    entityType: "Database",
    description: "Seeded 12 Destinations, 6 Travel Packages, 8 Media Assets, and Website Settings with 100% fidelity",
    performedBy: "System",
    ipAddress: "127.0.0.1",
    createdAt: "2026-11-21T16:33:00Z",
    isRealDbRecord: true
  },
  {
    id: "act-sample-003",
    action: "QUOTATION_GENERATED",
    entityType: "Quotation",
    entityId: "ESC-Q-2026-001",
    description: "Generated Switzerland Alpine Explorer quote (₹3,86,900) for Arun & Priya Sharma",
    performedBy: "Super Admin",
    ipAddress: "127.0.0.1",
    createdAt: "2026-11-21T12:00:00Z",
    isRealDbRecord: false
  },
  {
    id: "act-sample-004",
    action: "ENQUIRY_RECEIVED",
    entityType: "Enquiry",
    entityId: "enq-004",
    description: "New website enquiry received from Karthik Rajendran for Kashmir Scenic Retreat",
    performedBy: "Website Visitor",
    ipAddress: "106.51.24.12",
    createdAt: "2026-11-21T18:20:00Z",
    isRealDbRecord: false
  }
];

// ----------------------------------------------------------------------
// WEBSITE SETTINGS (Verified from Database / site-settings.json)
// ----------------------------------------------------------------------
export const INITIAL_WEBSITE_SETTINGS = {
  brandName: "Escapde Travels",
  tagline: "Where Every Journeys Perfectly Mapped",
  phone: "+91 93427 31932",
  email: "bookingbyescapde@gmail.com",
  instagram: "@escapde.planners",
  address: "1836, Thadagam Road, Kovilmedu, Coimbatore, India.",
  whatsapp: "+91 93427 31932",
  businessHours: "Monday – Saturday: 9:30 AM – 7:30 PM (IST)",
  defaultSeoTitle: "Escapde Travels | Handcrafted Journeys & Bespoke Itineraries",
  defaultSeoDescription: "Discover domestic and international destinations planned with care. Handcrafted travel packages, scenic rail journeys, and private retreats by Escapde Travels."
};
