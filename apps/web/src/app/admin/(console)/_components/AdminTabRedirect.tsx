'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';
import type { AdminTab } from './AdminContext';

/**
 * Redirects legacy nested /admin/<section> paths onto canonical /admin?tab=<section>
 * URL-query navigation while keeping bookmarks and browser back/forward intact.
 */
export function AdminTabRedirect({ tab }: { tab: AdminTab }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/admin?tab=${tab}`);
  }, [router, tab]);

  return <VromonCompassLoader size="page" label="Switching Admin Console view..." />;
}
