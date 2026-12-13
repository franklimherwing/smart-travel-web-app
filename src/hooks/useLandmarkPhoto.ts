import { useEffect, useState } from 'react';
import type { POI } from '../types/poi';
import { distanceKm } from '../utils/tour';

const titles: Record<string, string> = {
  pantheon: 'Pantheon, Rome', trevi: 'Trevi Fountain', navona: 'Piazza Navona',
  forum: 'Roman Forum', 'st-peters': "St. Peter's Basilica",
  'florence-duomo': 'Florence Cathedral', 'florence-market': 'Mercato Centrale (Florence)',
};

export function useLandmarkPhoto(place: POI | null) {
  const [photo, setPhoto] = useState<{id: string; url: string} | null>(null);
  useEffect(() => {
    if (!place) return;
    const controller = new AbortController();
    const page = place.id.match(/^extra:wiki:(en|es):(\d+)$/);
    const query = new URLSearchParams({
      action: 'query', format: 'json', formatversion: '2', origin: '*', redirects: '1',
      prop: 'pageimages|coordinates', piprop: 'thumbnail', pithumbsize: '640',
      ...(page ? { pageids: page[2] } : { titles: titles[place.id] ?? place.name }),
    });
    async function load(target: POI) {
      let url = target.imageUrl;
      if (!url) {
        const response = await fetch(`https://${page?.[1] ?? 'en'}.wikipedia.org/w/api.php?${query}`,
          { signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
        if (!response.ok) return;
        const article = (await response.json()).query?.pages?.[0];
        const point = article?.coordinates?.[0];
        if (!page && (!point || distanceKm(target, {lat: point.lat, lng: point.lon}) > 0.35)) return;
        url = article?.thumbnail?.source;
      }
      if (!url?.startsWith('https://')) return;
      const image = new Image();
      image.referrerPolicy = 'no-referrer';
      image.src = url;
      await image.decode();
      if (!controller.signal.aborted) setPhoto({id: target.id, url});
    }
    void load(place).catch(() => { /* Keep audio available offline. */ });
    return () => controller.abort();
  }, [place]);
  return photo?.id === place?.id ? photo?.url : undefined;
}
