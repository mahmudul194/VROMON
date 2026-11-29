'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { VromonCompassLoader } from '@/components/VromonCompassLoader';

function CallbackInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshUser } = useAuth();

  useEffect(() => {
    const token = params.get('token');
    if (token) {
      localStorage.setItem('vromon_token', token);
      refreshUser().then(() => router.replace('/plan'));
    } else {
      router.replace('/login?error=missing_token');
    }
  }, [params, refreshUser, router]);

  return (
    <VromonCompassLoader
      size="page"
      label="Completing Google Sign In..."
      sublabel="Syncing your VROMON traveler profile"
    />
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={<VromonCompassLoader size="page" label="Signing in..." />}>
      <CallbackInner />
    </Suspense>
  );
}
