import type { WikiResearch } from '../utils/wikiLandmarkResearch';

export type POICategory = 'history' | 'architecture' | 'art' | 'religion' | 'landmark' | 'nature' | 'food' | 'culture';

export interface POISource {
  label: string;
  url: string;
}

export interface POI {
  id: string;
  name: string;
  nameEs?: string;
  namePt?: string;
  category: POICategory;
  emoji: string;
  lat: number;
  lng: number;
  triggerRadius: number;
  shortDescription: string;
  longDescription: string;
  facts: string[];
  didYouKnow?: {en:string[];es:string[];pt:string[]};
  shortDescriptionEs?: string;
  longDescriptionEs?: string;
  factsEs?: string[];
  shortDescriptionPt?: string;
  longDescriptionPt?: string;
  factsPt?: string[];
  imageUrl?: string;
  sources: POISource[];
  wikiResearch?: WikiResearch;
  placeKind?: 'sight'|'food'|'coffee'|'gelato'|'market'|'park'|'toilet'|'water'|'bench';
  openingHours?: string;
  website?: string;
  phone?: string;
  cuisine?: string;
  address?: string;
  price?: string;
  priceVerification?: {url:string;checked:string};
  hoursVerification?: {url:string;checked:string};
  localTip?: string;
  localTipEs?: string;
  photoCredit?: {author:string;license:string;licenseUrl:string;source:string};
  qualityScore?: number;
  lookFor?: string[];
  symbolsExplained?: string[];
  guideDirection?: {en:string;es:string;pt:string};
  youWillSee?: string[];
  story?: {en:string;es:string;pt:string};
  hours?: string;
  photo?: string;
  verifiedDate?: string;
}
