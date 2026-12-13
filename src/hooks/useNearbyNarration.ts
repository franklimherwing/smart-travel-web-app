import { useCallback, useEffect, useRef, useState } from 'react';
import { getNarrationProgress, resumeNaturalNarration, speakInstantNarration } from '../services/naturalTTS';
import type { POI } from '../types/poi';
import { KM_PER_MILE } from '../utils/nearbyAttractions';
import { nearbySpeechChunks, nearbyStory } from '../utils/nearbyStory';
import { distanceKm } from '../utils/tour';
import type { UserPosition } from './useGeolocation';

const speeds = [0.75, 1, 1.25, 1.5];
const speedKey = 'smarttravel-nearby-speech-rate';

type NearbyStory = { place: POI; chunks: string[]; language: string; index: number };

function closestUnheard(places: POI[], position: UserPosition, heard: Set<string>, language: string) {
  let closest: NearbyStory | undefined;
  let limit = 3 * KM_PER_MILE;
  for (const place of places) {
    if (heard.has(place.id)) continue;
    const distance = distanceKm(position, place);
    if (distance > limit || (closest && distance === limit)) continue;
    const story = nearbyStory(place, language);
    if (!story) continue;
    closest = { place, chunks: nearbySpeechChunks(story), language, index: 0 };
    limit = distance;
  }
  return closest;
}

export function useNearbyNarration(
  places: POI[], position: UserPosition | null, language: string, blocked: boolean,
) {
  const [enabled, setEnabled] = useState(false);
  const started = useRef(false);
  const cancel = useRef<(() => void) | undefined>(undefined);
  const heard = useRef(new Set<string>());
  const [current, setCurrent] = useState<POI | null>(null);
  const [failed, setFailed] = useState(false);
  const [rate, setRate] = useState(() => {
    const saved = Number(localStorage.getItem(speedKey));
    return speeds.includes(saved) ? saved : 1;
  });
  const playbackRate = useRef(rate);
  const selectedRate = useRef(rate);
  const playback = useRef<NearbyStory | null>(null);

  const stop = useCallback(() => {
    started.current = false;
    cancel.current?.();
    cancel.current = undefined;
    playback.current = null;
    setCurrent(null);
    setEnabled(false);
    setFailed(false);
  }, []);

  const speak = useCallback(function playChunk(next: NearbyStory, speed: number, progress = 0) {
    playback.current = next;
    playbackRate.current = speed;
    setCurrent(next.place);
    cancel.current = speakInstantNarration(next.chunks[next.index], () => {
      if (!started.current || playback.current !== next) return;
      const index = next.index + 1;
      if (index < next.chunks.length) {
        playChunk({ ...next, index }, selectedRate.current);
        return;
      }
      heard.current.add(next.place.id);
      playback.current = null;
      setCurrent(null);
    }, next.language, progress, () => {
      stop();
      setFailed(true);
    }, speed);
  }, [stop]);

  const advance = useCallback(() => {
    if (!started.current || playback.current || !position || blocked) return;
    const next = closestUnheard(places, position, heard.current, language);
    if (next) speak(next, selectedRate.current);
  }, [blocked, language, places, position, speak]);

  useEffect(() => {
    if (blocked && enabled) stop();
    else if (enabled && !current) advance();
  }, [advance, blocked, current, enabled, stop]);

  useEffect(() => () => cancel.current?.(), []);

  function start() {
    heard.current.clear();
    started.current = true;
    setFailed(false);
    setEnabled(true);
    // Start in the tap handler when GPS is ready so mobile browsers receive a user gesture.
    if (position) {
      advance();
    } else {
      const waiting = language === 'es' ? 'Buscando tu ubicación.' : 'Finding your location.';
      cancel.current = speakInstantNarration(waiting, () => undefined, language, 0, undefined, rate);
    }
  }

  function changeRate(paused: boolean) {
    const next = speeds[(speeds.indexOf(rate) + 1) % speeds.length];
    selectedRate.current = next;
    localStorage.setItem(speedKey, String(next));
    setRate(next);
    if (!paused && playback.current) speak(playback.current, next, getNarrationProgress());
  }

  function resumeAtRate() {
    if (playback.current && playbackRate.current !== rate) speak(playback.current, rate, getNarrationProgress());
    else resumeNaturalNarration();
  }

  return { enabled, current, failed, rate, start, stop, changeRate, resumeAtRate };
}
