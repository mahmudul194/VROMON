'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';

interface DestinationMapProps {
  latitude: number;
  longitude: number;
  name: string;
  district: string;
}

const GOOGLE_MAPS_API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
let mapsScriptPromise: Promise<any> | null = null;

function loadGoogleMaps(apiKey: string): Promise<any> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window unavailable'));
  }
  const win = window as any;
  if (win.google?.maps) {
    return Promise.resolve(win.google);
  }
  if (mapsScriptPromise) {
    return mapsScriptPromise;
  }

  mapsScriptPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById('vromon-google-maps-sdk') as HTMLScriptElement | null;
    if (existing) {
      if (win.google?.maps) {
        resolve(win.google);
        return;
      }
      existing.addEventListener('load', () => resolve(win.google));
      existing.addEventListener('error', () => {
        mapsScriptPromise = null;
        reject(new Error('Failed to load Google Maps SDK'));
      });
      return;
    }

    const prevAuthFailure = win.gm_authFailure;
    win.gm_authFailure = () => {
      mapsScriptPromise = null;
      if (typeof prevAuthFailure === 'function') prevAuthFailure();
      win.dispatchEvent(new CustomEvent('vromon:gmaps-auth-error'));
    };

    const script = document.createElement('script');
    script.id = 'vromon-google-maps-sdk';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (win.google?.maps) {
        resolve(win.google);
      } else {
        mapsScriptPromise = null;
        reject(new Error('Google Maps initialized without maps namespace'));
      }
    };
    script.onerror = () => {
      mapsScriptPromise = null;
      reject(new Error('Failed to load Google Maps script'));
    };
    document.head.appendChild(script);
  });

  return mapsScriptPromise;
}

function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function DestinationMap({ latitude, longitude, name, district }: DestinationMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>(
    GOOGLE_MAPS_API_KEY ? 'loading' : 'fallback',
  );

  const externalMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${latitude},${longitude}`,
  )}`;

  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) {
      setStatus('fallback');
      return;
    }

    let isMounted = true;
    let marker: any = null;
    let infoWindow: any = null;

    const handleAuthError = () => {
      if (isMounted) setStatus('fallback');
    };
    window.addEventListener('vromon:gmaps-auth-error', handleAuthError);

    setStatus('loading');

    loadGoogleMaps(GOOGLE_MAPS_API_KEY)
      .then((google) => {
        if (!isMounted || !mapContainerRef.current) return;

        const position = { lat: Number(latitude), lng: Number(longitude) };
        const map = new google.maps.Map(mapContainerRef.current, {
          center: position,
          zoom: 11,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          zoomControl: true,
          gestureHandling: 'cooperative',
        });

        const pinSvg = `
          <svg xmlns="http://www.w3.org/2000/svg" width="34" height="44" viewBox="0 0 34 44">
            <path d="M17 1C8.7 1 2 7.7 2 16c0 11.2 15 26 15 26s15-14.8 15-26C32 7.7 25.3 1 17 1z" fill="#2f6b2f" stroke="#ffffff" stroke-width="2.5"/>
            <circle cx="17" cy="16" r="6" fill="#ffcb3d"/>
          </svg>
        `.trim();

        marker = new google.maps.Marker({
          position,
          map,
          title: `${name} (${district} District)`,
          icon: {
            url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(pinSvg)}`,
            scaledSize: new google.maps.Size(34, 44),
            anchor: new google.maps.Point(17, 44),
          },
        });

        infoWindow = new google.maps.InfoWindow({
          content: `<div style="font-family:Inter,system-ui,sans-serif;padding:2px 4px;line-height:1.4;"><strong style="color:#1f2a1f;font-size:13px;">${escapeHtml(
            name,
          )}</strong><div style="color:#557945;font-size:12px;font-weight:600;">${escapeHtml(
            district,
          )} District</div></div>`,
        });

        infoWindow.open({ anchor: marker, map });
        marker.addListener('click', () => {
          infoWindow.open({ anchor: marker, map });
        });

        mapInstanceRef.current = map;
        setStatus('ready');
      })
      .catch(() => {
        if (isMounted) setStatus('fallback');
      });

    return () => {
      isMounted = false;
      window.removeEventListener('vromon:gmaps-auth-error', handleAuthError);
      if (infoWindow) infoWindow.close();
      if (marker) marker.setMap(null);
      mapInstanceRef.current = null;
    };
  }, [latitude, longitude, name, district]);

  return (
    <div className="relative h-72 w-full overflow-hidden rounded-3xl border border-[#D5E6CF] bg-[#EAF7E6]">
      {status === 'fallback' ? (
        GOOGLE_MAPS_API_KEY ? (
          <iframe
            title={`${name} Google Map`}
            src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
              GOOGLE_MAPS_API_KEY,
            )}&q=${encodeURIComponent(`${latitude},${longitude}`)}&zoom=11`}
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#2F6B2F] shadow-sm">
              <MapPin className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[15px] font-bold text-[#1F2A1F]">{name}</p>
              <p className="text-[13px] font-medium text-[#557945]">
                {district} District ({Number(latitude).toFixed(4)}, {Number(longitude).toFixed(4)})
              </p>
            </div>
            <a
              href={externalMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6B2F] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#145219]"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        )
      ) : (
        <>
          <div ref={mapContainerRef} className="h-full w-full" />
          {status === 'loading' && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#EAF7E6]/90">
              <VromonCompassLoader size="inline" label="Loading Google Maps..." />
            </div>
          )}
        </>
      )}

      {status === 'ready' && (
        <a
          href={externalMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-[#D5E6CF] bg-white/95 px-3.5 py-1.5 text-[12px] font-bold text-[#1F2A1F] shadow-sm transition hover:bg-[#EAF7E6] hover:text-[#2F6B2F]"
        >
          <MapPin className="h-3.5 w-3.5 text-[#2F6B2F]" />
          <span>Open in Google Maps</span>
          <ExternalLink className="h-3 w-3 text-[#557945]" />
        </a>
      )}
    </div>
  );
}
