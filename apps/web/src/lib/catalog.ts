'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from './api';

export interface CatalogMeta {
  divisions: string[];
  starting_cities: string[];
  tags: string[];
}

export const DEFAULT_DIVISIONS: string[] = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Khulna',
  'Rajshahi',
  'Rangpur',
  'Barishal',
  'Mymensingh',
];

export const DEFAULT_STARTING_CITIES: string[] = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
];

export const DEFAULT_CATALOG_TAGS: string[] = [
  'Beach',
  'Hills',
  'Tea Garden',
  'Heritage',
  'Forest',
  'Waterfalls',
  'Island',
  'Family',
  'Budget Friendly',
];

export const DEFAULT_CATALOG_META: CatalogMeta = {
  divisions: DEFAULT_DIVISIONS,
  starting_cities: DEFAULT_STARTING_CITIES,
  tags: DEFAULT_CATALOG_TAGS,
};

let cachedMeta: CatalogMeta | null = null;
let inflightMeta: Promise<CatalogMeta> | null = null;

export function setCachedCatalogMeta(next: Partial<CatalogMeta>): void {
  const base = cachedMeta ?? DEFAULT_CATALOG_META;
  cachedMeta = {
    divisions: next.divisions?.length ? next.divisions : base.divisions,
    starting_cities: next.starting_cities?.length ? next.starting_cities : base.starting_cities,
    tags: next.tags?.length ? next.tags : base.tags,
  };
}

export function useCatalogMeta(): { meta: CatalogMeta; loaded: boolean } {
  const [meta, setMeta] = useState<CatalogMeta>(() => cachedMeta ?? DEFAULT_CATALOG_META);
  const [loaded, setLoaded] = useState<boolean>(() => cachedMeta !== null);

  useEffect(() => {
    if (cachedMeta) {
      setMeta(cachedMeta);
      setLoaded(true);
      return;
    }

    let cancelled = false;
    if (!inflightMeta) {
      inflightMeta = apiFetch<CatalogMeta>('/destinations/meta')
        .then((res) => {
          const normalized: CatalogMeta = {
            divisions: res.divisions?.length ? res.divisions : DEFAULT_DIVISIONS,
            starting_cities: res.starting_cities?.length
              ? res.starting_cities
              : DEFAULT_STARTING_CITIES,
            tags: res.tags?.length ? res.tags : DEFAULT_CATALOG_TAGS,
          };
          cachedMeta = normalized;
          return normalized;
        })
        .catch(() => DEFAULT_CATALOG_META)
        .finally(() => {
          inflightMeta = null;
        });
    }

    inflightMeta.then((resolved) => {
      if (!cancelled) {
        setMeta(resolved);
        setLoaded(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { meta, loaded };
}

export interface CatalogDestinationItem {
  destination_id: number;
  name: string;
  name_bn?: string | null;
  division: string;
  district: string;
  description?: string;
  cost_level?: string;
  min_hours_needed?: number;
  hotel_cost_per_room_night: number;
  food_cost_per_person_day: number;
  local_fees_per_person: number;
  image_url?: string | null;
  tags?: string[];
  attractions?: any[];
  food_spots?: any[];
  stay_areas?: any[];
  transport_options?: any[];
  monthly_conditions?: any[];
}

let cachedDirectory: CatalogDestinationItem[] | null = null;
let inflightDirectory: Promise<CatalogDestinationItem[]> | null = null;

export function useDestinationDirectory(): {
  destinations: CatalogDestinationItem[];
  loading: boolean;
} {
  const [destinations, setDestinations] = useState<CatalogDestinationItem[]>(
    () => cachedDirectory ?? [],
  );
  const [loading, setLoading] = useState<boolean>(() => cachedDirectory === null);

  useEffect(() => {
    if (cachedDirectory) {
      setDestinations(cachedDirectory);
      setLoading(false);
      return;
    }

    let cancelled = false;
    if (!inflightDirectory) {
      inflightDirectory = apiFetch<CatalogDestinationItem[]>('/destinations')
        .then((res) => {
          const list = Array.isArray(res) ? res : [];
          cachedDirectory = list;
          return list;
        })
        .catch(() => [] as CatalogDestinationItem[])
        .finally(() => {
          inflightDirectory = null;
        });
    }

    inflightDirectory.then((resolved) => {
      if (!cancelled) {
        setDestinations(resolved);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { destinations, loading };
}
