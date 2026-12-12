import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { WebsiteContentPayload } from '../types/cms.ts';

interface ContentContextValue {
  data: WebsiteContentPayload | null;
  loading: boolean;
  error: string | null;
  refreshNow: () => Promise<void>;
  isRefreshing: boolean;
}

const ContentContext = createContext<ContentContextValue | undefined>(undefined);

const CLIENT_POLL_MS = 20_000;

export const ContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<WebsiteContentPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchContent = useCallback(async (isInitial = false) => {
    try {
      const res = await fetch('/api/content', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Unable to load website content (${res.status})`);
      }
      const payload = (await res.json()) as WebsiteContentPayload;
      setData(payload);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load website content';
      if (isInitial) {
        setError(message);
      }
    } finally {
      if (isInitial) {
        setLoading(false);
      }
    }
  }, []);

  const refreshNow = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await fetchContent(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Refresh failed';
      setError(message);
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchContent]);

  useEffect(() => {
    void fetchContent(true);
    let lastFocusFetch = Date.now();

    const interval = window.setInterval(() => {
      lastFocusFetch = Date.now();
      void fetchContent(false);
    }, CLIENT_POLL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFocusFetch > 6_000) {
        lastFocusFetch = Date.now();
        void fetchContent(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchContent]);

  return (
    <ContentContext.Provider value={{ data, loading, error, refreshNow, isRefreshing }}>
      {children}
    </ContentContext.Provider>
  );
};

export function useWebsiteContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error('useWebsiteContent must be used inside ContentProvider');
  }
  return ctx;
}
