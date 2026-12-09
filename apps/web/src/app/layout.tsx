import type { Metadata } from 'next';
import React, { Suspense } from 'react';
import { Inter } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { OfflineBanner } from '@/components/OfflineBanner';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import { AuthStatusBanners } from '@/components/AuthStatusBanners';
import { PageTransition, TopRouteProgress } from '@/components/MotionPrimitives';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'VROMON — Smart Trip Feasibility & Risk-Aware Travel Recommender',
  description:
    'Discover verified destinations across all 64 districts of Bangladesh with transparent cost math, seasonal weather checks, and grounded AI day-by-day plans.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-screen flex flex-col bg-[#E5F0E0] text-[16px] md:text-[18px] font-normal text-[#1F2A1F]">
        <AuthProvider>
          <Suspense fallback={null}>
            <TopRouteProgress />
          </Suspense>
          <Navbar />
          <OfflineBanner />
          <AnnouncementBanner />
          <main className="flex-1">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <AuthStatusBanners />
        </AuthProvider>
      </body>
    </html>
  );
}
