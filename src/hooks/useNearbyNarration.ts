import { useLandmarkPhoto } from './useLandmarkPhoto';
import { useCallback, useEffect, useRef, useState } from 'react';
import { pauseNaturalNarration, resumeNaturalNarration, speakInstantNarration } from '../services/naturalTTS';
import type { POI } from '../types/poi';
import { KM_PER_MILE } from '../utils/nearbyAttractions';
import { nearbySpeechChunks, nearbyStory } from '../utils/nearbyStory';
import { distanceKm } from '../utils/tour';
import type { UserPosition } from './useGeolocation';

const speeds = [0.75, 1, 1.25, 1.5];
const speedKey = 'smarttravel-nearby-speech-rate';

type NearbyStory = { place: POI; text: string; language: string };

function closestUnheard(places: POI[], position: UserPosition, heard: Set<string>, language: string) {
  let closest: NearbyStory | undefined;
  let limit = 3 * KM_PER_MILE;
  for (const place of places) {
    if (heard.has(place.id)) continue;
    const distance = distanceKm(position, place);
    if (distance > limit || (closest && distance === limit)) continue;
    const story = nearbyStory(place, language);
    if (!story) continue;
    closest = { place, text: story, language };
    limit = distance;
  }
  return closest;
}

function prepare(story: NearbyStory) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 30_000);
  const recording = fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: story.text, language: story.language, voice: localStorage.getItem('smarttravel-voice') || 'natural' }),
    signal: controller.signal,
  }).then(response => response.ok && response.headers.get('Content-Type')?.startsWith('audio/')
    ? response.blob() : null).catch(() => null).finally(() => window.clearTimeout(timeout));
  return { story, controller, recording };
}

export function useNearbyNarration(
  places: POI[], position: UserPosition | null, language: string, blocked: boolean,
) {
  const [enabled, setEnabled] = useState(false);
  const started = useRef(false);
  const cancel = useRef<(() => void) | undefined>(undefined);
  const heard = useRef(new Set<string>());
  const [current, setCurrent] = useState<POI | null>(null);
  const photo = useLandmarkPhoto(current);
  const queued = useRef<ReturnType<typeof prepare> | null>(null);
  const latest = useRef({ places, position, language, blocked });
  const continueTour = useRef<() => void>(() => {});
  useEffect(() => {
    latest.current = { places, position: position ?? latest.current.position, language, blocked };
  }, [places, position, language, blocked]);
  const [failed, setFailed] = useState(false);
  const [rate, setRate] = useState(() => {
    const saved = Number(localStorage.getItem(speedKey));
    return speeds.includes(saved) ? saved : 1;
  });
  const player = useRef<HTMLAudioElement | null>(null);
  const objectUrl = useRef<string | null>(null);
  const request = useRef<AbortController | null>(null);
  const [mediaState, setMediaState] = useState<'idle' | 'loading' | 'playing' | 'paused'>('idle');
  const [visible, setVisible] = useState(!document.hidden);
  const selectedRate = useRef(rate);
  const playback = useRef<NearbyStory | null>(null);

  const clearMedia = useCallback(() => {
    request.current?.abort();
    request.current = null;
    const audio = player.current;
    if (audio) {
      audio.onended = audio.onerror = audio.onplay = audio.onpause = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  }, []);

  const stop = useCallback(() => {
    started.current = false;
    queued.current?.controller.abort();
    queued.current = null;
    clearMedia();
    setMediaState('idle');
    cancel.current?.();
    cancel.current = undefined;
    playback.current = null;
    setCurrent(null);
    setEnabled(false);
    setFailed(false);
  }, [clearMedia]);

  const queueNext = useCallback(() => {
    const { places, position, language, blocked } = latest.current;
    const active = playback.current;
    if (!active || !position || blocked || !started.current) return;
    const skip = new Set(heard.current);
    skip.add(active.place.id);
    const next = closestUnheard(places, position, skip, language);
    if (queued.current?.story.place.id === next?.place.id && queued.current?.story.language === language) return;
    queued.current?.controller.abort();
    queued.current = next ? prepare(next) : null;
  }, []);

  const speak = useCallback(async (next: NearbyStory) => {
    playback.current = next;
    setCurrent(next.place);
    setMediaState('loading');
    const audio = player.current!;
    const pending = queued.current;
    queued.current = null;
    const match = pending?.story.place.id === next.place.id && pending.story.text === next.text;
    if (!match) pending?.controller.abort();
    const track = match ? pending : prepare(next);
    request.current = track.controller;
    const isCurrent = () => started.current && playback.current === next;
    const complete = () => {
      if (!isCurrent()) return;
      audio.onended = audio.onerror = audio.onplay = audio.onpause = null;
      heard.current.add(next.place.id);
      playback.current = null;
      setCurrent(null);
      continueTour.current();
      if (!playback.current) {
        clearMedia();
        setMediaState('idle');
      }
    };
    const fallback = () => {
      if (!isCurrent()) return;
      clearMedia();
      setMediaState('idle');
      const chunks = nearbySpeechChunks(next.text);
      function playChunk(index: number) {
        if (!isCurrent()) return;
        if (index >= chunks.length) { complete(); return; }
        cancel.current = speakInstantNarration(chunks[index], () => playChunk(index + 1), next.language, 0, () => {
          stop();
          setFailed(true);
        }, selectedRate.current);
      }
      playChunk(0);
    };
    try {
      const recording = await track.recording;
      if (!isCurrent()) return;
      if (!recording?.size) { fallback(); return; }
      const previousUrl = objectUrl.current;
      objectUrl.current = URL.createObjectURL(recording);
      audio.src = objectUrl.current;
      if (previousUrl) URL.revokeObjectURL(previousUrl);
      audio.playbackRate = selectedRate.current;
      audio.onended = complete;
      audio.onerror = fallback;
      audio.onplay = () => {
        if (!isCurrent()) return;
        setMediaState('playing');
        queueNext();
      };
      audio.onpause = () => setMediaState('paused');
      await audio.play().catch(() => { if (isCurrent() && objectUrl.current) setMediaState('paused'); });
    } catch {
      fallback();
    }
  }, [clearMedia, stop, queueNext]);

  const advance = useCallback(() => {
    const { places, position, language, blocked } = latest.current;
    if (!started.current || playback.current || !position || blocked) return;
    const next = closestUnheard(places, position, heard.current, language);
    if (next) void speak(next);
  }, [speak]);

  useEffect(() => { continueTour.current = advance; }, [advance]);

  useEffect(() => {
    if (!enabled || mediaState !== 'playing') return;
    const timer = window.setTimeout(queueNext, 1200);
    return () => window.clearTimeout(timer);
  }, [enabled, mediaState, position, language, places, queueNext]);

  useEffect(() => {
    if (blocked && enabled) stop();
    else if (enabled && !current) advance();
  }, [advance, blocked, current, enabled, stop, visible, position, places, language]);

  useEffect(() => () => {
    started.current = false;
    queued.current?.controller.abort();
    queued.current = null;
    clearMedia();
    cancel.current?.();
  }, [clearMedia]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let lock: WakeLockSentinel | undefined;
    let requesting = false;
    async function onVisibility() {
      const foreground = !document.hidden;
      setVisible(foreground);
      if (!foreground || requesting || (lock && !lock.released)) return;
      requesting = true;
      try {
        const next = await navigator.wakeLock?.request('screen');
        if (active && !document.hidden) lock = next;
        else await next?.release();
      } catch {
        // Safari or Low Power Mode may decline the wake lock.
      } finally {
        requesting = false;
      }
    }
    void onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
      void lock?.release().catch(() => {});
    };
  }, [enabled]);

  useEffect(() => {
    const media = navigator.mediaSession;
    if (!media || !current || mediaState === 'idle') return;
    media.metadata = new MediaMetadata({ title: language === 'es' ? current.nameEs ?? current.name : current.name, artist: 'Smart Travel AI', artwork: photo ? [{src: photo}] : [] });
    media.playbackState = mediaState === 'playing' ? 'playing' : mediaState === 'paused' ? 'paused' : 'none';
    media.setActionHandler('play', () => { void player.current?.play().catch(() => {}); });
    media.setActionHandler('pause', () => player.current?.pause());
    return () => {
      media.setActionHandler('play', null);
      media.setActionHandler('pause', null);
      media.metadata = null;
      media.playbackState = 'none';
    };
  }, [current, language, mediaState, photo]);

  function start() {
    latest.current = { places, position, language, blocked };
    heard.current.clear();
    started.current = true;
    setFailed(false);
    setEnabled(true);
    // Reuse the same media element after priming it in the iPhone tap handler.
    const audio = player.current ?? new Audio();
    player.current = audio;
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'playback';
    audio.src = '/city-packs/prime.mp3';
    void audio.play().catch(() => {});
    advance();
  }

  function changeRate() {
    const next = speeds[(speeds.indexOf(rate) + 1) % speeds.length];
    selectedRate.current = next;
    localStorage.setItem(speedKey, String(next));
    setRate(next);
    if (objectUrl.current && player.current) player.current.playbackRate = next;
  }

  function togglePlayback(paused: boolean) {
    if (objectUrl.current && player.current) {
      if (player.current.paused) void player.current.play().catch(() => setMediaState('paused'));
      else player.current.pause();
    } else if (paused) resumeNaturalNarration();
    else pauseNaturalNarration();
  }

  return { enabled, current, photo, failed, rate, mediaState, start, stop, changeRate, togglePlayback };
}
