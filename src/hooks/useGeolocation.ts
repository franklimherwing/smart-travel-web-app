import { useEffect, useState } from 'react';

export interface UserPosition {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: number;
  heading?: number|null;
}

export function useGeolocation() {
  const [position, setPosition] = useState<UserPosition | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [attempt,setAttempt]=useState(0);
  useEffect(() => {
    setError(null);
    if (!('geolocation' in navigator)) {
      setError('Location is not supported on this device.');
      return;
    }

    const id = navigator.geolocation.watchPosition(
      ({ coords, timestamp }) => {
        setPosition({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy, heading:coords.heading, timestamp });
        setError(null);
      },
      err => setError(err.message),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );

    return () => navigator.geolocation.clearWatch(id);
  }, [attempt]);

  return { position, error, retry:()=>setAttempt(v=>v+1) };
}
