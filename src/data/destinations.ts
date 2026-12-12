import { europeCities } from './europe-pois';
import { distanceKm } from '../utils/tour';
import type { UserPosition } from '../hooks/useGeolocation';

const places = [
  ['rome', 'Rome', 'Roma', '🏛️', 41.8986, 12.4769],
  ...europeCities,
  ['madrid', 'Madrid', 'Madrid', '🇪🇸', 40.4168, -3.7038],
  ['boston', 'Boston', 'Boston', '🇺🇸', 42.3601, -71.0547],
  ['guatemala', 'Guatemala City', 'Ciudad de Guatemala', '🇬🇹', 14.6418, -90.5137],
  ['zacapa', 'Zacapa', 'Zacapa', '🇬🇹', 14.985, -89.55],
] as const;

export type Destination = typeof places[number][0];
export const destinations = places.map(([id, en, es, icon, lat, lng]) => ({ id, en, es, icon, lat, lng, radius: id === 'algarve' ? 45 : 28 }));
export const cityDetails = (id: Destination) => destinations.find(city => city.id === id)!;

export function detectCity(position: UserPosition | null): Destination | null {
  if (!position || position.accuracy > 5000) return null;
  let nearest: Destination | null = null;
  let best = Infinity;
  for (const city of destinations) {
    const distance = distanceKm(city, position);
    if (distance <= city.radius && distance < best) {
      nearest = city.id;
      best = distance;
    }
  }
  return nearest;
}

export function exploreNext(current: Destination | null, preferred: string | null): Destination {
  const match = destinations.find(city => city.id === preferred && city.id !== current);
  if (match) return match.id;
  const i = destinations.findIndex(city => city.id === current);
  return current === null ? 'florence' : destinations[(i + 1) % destinations.length].id;
}
