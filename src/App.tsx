/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect } from 'react';
import { ContentProvider, useWebsiteContent } from './context/ContentContext.tsx';
import { useSpaNavigation } from './lib/router.ts';
import { SiteHeader } from './components/SiteHeader.tsx';
import { SiteFooter } from './components/SiteFooter.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ProductOpportunitiesPage } from './pages/ProductOpportunitiesPage.tsx';
import { OpportunityDetailPage } from './pages/OpportunityDetailPage.tsx';
import { PastExperiencesPage } from './pages/PastExperiencesPage.tsx';
import { AboutUsPage } from './pages/AboutUsPage.tsx';

function WebsiteShell() {
  const { pathname, navigate, goBack } = useSpaNavigation();
  const { data, loading, error, refreshNow } = useWebsiteContent();

  useEffect(() => {
    const clean = pathname.replace(/\/+$/, '') || '/';
    if (clean === '/') {
      document.title = 'AIESEC in Jalandhar — Where Punjab Meets the World';
    } else if (clean === '/igv') {
      document.title = 'iGV — Global Volunteer | AIESEC in Jalandhar';
    } else if (clean === '/igta') {
      document.title = 'iGTa — Global Talent Academia | AIESEC in Jalandhar';
    } else if (clean === '/igte') {
      document.title = 'iGTe — Global Talent Experience | AIESEC in Jalandhar';
    } else if (clean === '/past-experiences') {
      document.title = 'Stories Beyond Borders | AIESEC in Jalandhar';
    } else if (clean === '/about') {
      document.title = 'About Us | AIESEC in Jalandhar';
    } else if (clean.startsWith('/opportunities/')) {
      document.title = 'Opportunity Details | AIESEC in Jalandhar';
    }
  }, [pathname]);

  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const hasDarkHero =
    Boolean(data) &&
    (cleanPath === '/' ||
      cleanPath === '/igv' ||
      cleanPath === '/igta' ||
      cleanPath === '/igte');

  const renderPage = () => {
    if (loading && !data) {
      return (
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-24 space-y-8">
          <div className="h-10 w-64 bg-stone-200/80 rounded animate-pulse" />
          <div className="h-72 w-full bg-stone-200/70 rounded-lg animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="h-56 bg-stone-200/70 rounded-lg animate-pulse" />
            <div className="h-56 bg-stone-200/70 rounded-lg animate-pulse" />
            <div className="h-56 bg-stone-200/70 rounded-lg animate-pulse" />
          </div>
        </div>
      );
    }

    if (error && !data) {
      return (
        <div className="max-w-2xl mx-auto px-5 sm:px-8 py-24 text-center space-y-4">
          <h1 className="font-serif text-3xl font-semibold text-[#0B1F3A]">
            Unable to Load Website Content
          </h1>
          <p className="text-sm text-stone-600">{error}</p>
          <button
            type="button"
            onClick={() => void refreshNow()}
            className="px-5 py-2.5 text-sm font-semibold bg-[#037EF3] text-white rounded-md hover:bg-[#0266C8] transition-colors"
          >
            Try Again
          </button>
        </div>
      );
    }

    if (!data) return null;

    if (cleanPath === '/') {
      return <HomePage data={data} onNavigate={navigate} />;
    }
    if (cleanPath === '/igv') {
      return <ProductOpportunitiesPage key="iGV" product="iGV" data={data} onNavigate={navigate} />;
    }
    if (cleanPath === '/igta') {
      return <ProductOpportunitiesPage key="iGTa" product="iGTa" data={data} onNavigate={navigate} />;
    }
    if (cleanPath === '/igte') {
      return <ProductOpportunitiesPage key="iGTe" product="iGTe" data={data} onNavigate={navigate} />;
    }
    if (cleanPath.startsWith('/opportunities/')) {
      const id = cleanPath.slice('/opportunities/'.length);
      return (
        <OpportunityDetailPage
          opportunityId={id}
          data={data}
          onNavigate={navigate}
          onBack={goBack}
        />
      );
    }
    if (cleanPath === '/past-experiences') {
      return <PastExperiencesPage data={data} onNavigate={navigate} />;
    }
    if (cleanPath === '/about') {
      return <AboutUsPage data={data} onNavigate={navigate} />;
    }

    return <HomePage data={data} onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#18181B]">
      <SiteHeader currentPath={cleanPath} onNavigate={navigate} overHero={hasDarkHero} />
      <main className="flex-1">{renderPage()}</main>
      <SiteFooter onNavigate={navigate} sync={data?.sync} />
    </div>
  );
}

export default function App() {
  return (
    <ContentProvider>
      <WebsiteShell />
    </ContentProvider>
  );
}
