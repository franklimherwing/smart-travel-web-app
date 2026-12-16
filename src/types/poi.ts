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
  category: POICategory;
  emoji: string;
  lat: number;
  lng: number;
  triggerRadius: number;
  shortDescription: string;
  longDescription: string;
  facts: string[];
  shortDescriptionEs?: string;
  longDescriptionEs?: string;
  factsEs?: string[];
  imageUrl?: string;
  sources: POISource[];
  wikiResearch?: WikiResearch;
  placeKind?: 'sight'|'food'|'coffee'|'gelato'|'market'|'park'|'toilet'|'water';
  openingHours?: string;
  website?: string;
  phone?: string;
  cuisine?: string;
  address?: string;
  price?: string;
  localTip?: string;
  localTipEs?: string;
  photoCredit?: {author:string;license:string;licenseUrl:string;source:string};
  qualityScore?: number;
}
