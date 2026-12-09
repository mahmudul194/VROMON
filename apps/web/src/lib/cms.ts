'use client';

import { useEffect, useState } from 'react';
import { type CmsContent, DEFAULT_CMS_CONTENT } from '@vromon/shared';
import { apiFetch } from './api';

let cachedCms: CmsContent | null = null;
const listeners = new Set<(content: CmsContent) => void>();

export function setCachedCms(content: CmsContent) {
  cachedCms = content;
  listeners.forEach((cb) => cb(content));
}

export function useSiteCms(): CmsContent {
  const [content, setContent] = useState<CmsContent>(cachedCms || DEFAULT_CMS_CONTENT);

  useEffect(() => {
    listeners.add(setContent);
    let active = true;
    apiFetch<{ content: CmsContent }>('/cms')
      .then((res) => {
        if (!active || !res?.content) return;
        cachedCms = res.content;
        setContent(res.content);
      })
      .catch(() => {
        // Keep DEFAULT_CMS_CONTENT gracefully if offline
      });
    return () => {
      active = false;
      listeners.delete(setContent);
    };
  }, []);

  return content;
}
