'use client';

/**
 * Client store backed by PostGIS via /api/survey.
 * Simulate writes a real variation + change event into the database.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  ChangeEvent,
  SurveyFeatureCollection,
  Variation,
} from '@/types/survey';

interface SurveyState {
  features: SurveyFeatureCollection;
  variations: Variation[];
  changeEvents: ChangeEvent[];
  selectedVariationId: string | null;
  autoSimulate: boolean;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  simulateUpdate: () => Promise<void>;
  selectVariation: (id: string | null) => void;
  setAutoSimulate: (on: boolean) => void;
  displayFeatures: SurveyFeatureCollection;
  viewingHistoric: boolean;
}

const emptyFc: SurveyFeatureCollection = {
  type: 'FeatureCollection',
  features: [],
};

const SurveyContext = createContext<SurveyState | null>(null);

type SurveyPayload = {
  features: SurveyFeatureCollection;
  variations: Variation[];
  changeEvents: ChangeEvent[];
};

export function SurveyProvider({ children }: { children: ReactNode }) {
  const [features, setFeatures] = useState<SurveyFeatureCollection>(emptyFc);
  const [variations, setVariations] = useState<Variation[]>([]);
  const [changeEvents, setChangeEvents] = useState<ChangeEvent[]>([]);
  const [selectedVariationId, setSelectedVariationId] = useState<string | null>(
    null,
  );
  const [autoSimulate, setAutoSimulate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const applyPayload = useCallback((data: SurveyPayload) => {
    setFeatures(data.features);
    setVariations(data.variations);
    setChangeEvents(data.changeEvents);
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    const res = await fetch('/api/survey', { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) {
      setError(data.detail || data.error || 'Failed to load survey');
      return;
    }
    applyPayload(data as SurveyPayload);
  }, [applyPayload]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await refresh();
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  const simulateUpdate = useCallback(async () => {
    setError(null);
    const res = await fetch('/api/survey/simulate', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      setError(data.detail || data.error || 'Simulate failed');
      return;
    }
    applyPayload(data as SurveyPayload);
    setSelectedVariationId(null);
  }, [applyPayload]);

  useEffect(() => {
    if (!autoSimulate) return;
    const id = window.setInterval(() => {
      void simulateUpdate();
    }, 5000);
    return () => window.clearInterval(id);
  }, [autoSimulate, simulateUpdate]);

  const viewingHistoric = selectedVariationId !== null;

  const displayFeatures = useMemo(() => {
    if (!selectedVariationId) return features;
    const found = variations.find((v) => v.id === selectedVariationId);
    return found ? found.features : features;
  }, [features, selectedVariationId, variations]);

  const value: SurveyState = {
    features,
    variations,
    changeEvents,
    selectedVariationId,
    autoSimulate,
    loading,
    error,
    refresh,
    simulateUpdate,
    selectVariation: setSelectedVariationId,
    setAutoSimulate,
    displayFeatures,
    viewingHistoric,
  };

  return (
    <SurveyContext.Provider value={value}>{children}</SurveyContext.Provider>
  );
}

export function useSurvey() {
  const ctx = useContext(SurveyContext);
  if (!ctx) throw new Error('useSurvey must be used inside SurveyProvider');
  return ctx;
}
