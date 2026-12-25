import { useCallback, useEffect, useState } from 'react';
import type { FollowUpStatus, LeadCrmMap } from '../types/lead';

const STORAGE_KEY = 'tomteradar_ostlandet_crm_v1';

function readInitialCrm(): LeadCrmMap {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return parsed as LeadCrmMap;
    }
  } catch {
    // Ignorer ugyldig eller sperret localStorage
  }
  return {};
}

export function useLocalCrm() {
  const [crmMap, setCrmMap] = useState<LeadCrmMap>(readInitialCrm);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(crmMap));
    } catch {
      // Ignorer lagringsfeil (f.eks. privatmodus)
    }
  }, [crmMap]);

  const toggleSaved = useCallback((leadId: string): boolean => {
    let nextSaved = false;
    setCrmMap((prev) => {
      const existing = prev[leadId] ?? {};
      nextSaved = !existing.saved;
      return {
        ...prev,
        [leadId]: {
          ...existing,
          saved: nextSaved,
          updatedAt: new Date().toISOString(),
        },
      };
    });
    return nextSaved;
  }, []);

  const setFollowUp = useCallback((leadId: string, followUp: FollowUpStatus) => {
    setCrmMap((prev) => ({
      ...prev,
      [leadId]: {
        ...(prev[leadId] ?? {}),
        followUp,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const setNote = useCallback((leadId: string, note: string) => {
    setCrmMap((prev) => ({
      ...prev,
      [leadId]: {
        ...(prev[leadId] ?? {}),
        note,
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const savedCount = Object.values(crmMap).filter((entry) => entry?.saved).length;

  return { crmMap, toggleSaved, setFollowUp, setNote, savedCount };
}
