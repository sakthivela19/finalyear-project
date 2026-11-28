import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const SavedSchemesContext = createContext(null);

const STORAGE_KEY = 'sevasetu_saved_schemes_cache';

export const SavedSchemesProvider = ({ children }) => {
  const { isAuthenticated, token } = useAuth();
  const [savedSchemes, setSavedSchemes] = useState(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(false);

  // Derive Set of IDs for O(1) lookups
  const savedIds = new Set(
    savedSchemes.map((s) => (typeof s === 'string' ? s : s?._id || s?.id)).filter(Boolean)
  );

  // Sync with backend whenever user is authenticated
  const fetchSavedSchemes = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      setLoading(true);
      const res = await api.get('/schemes/saved/me');
      if (res.data.success) {
        const schemes = res.data.savedSchemes || [];
        setSavedSchemes(schemes);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(schemes));
        } catch (e) {
          console.warn('Failed to cache saved schemes:', e);
        }
      }
    } catch (err) {
      console.warn('Could not fetch saved schemes from server:', err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchSavedSchemes();
    } else {
      // Keep local cached copy for guests or clear on logout
    }
  }, [isAuthenticated, token, fetchSavedSchemes]);

  // Check if a scheme is currently saved
  const isSaved = useCallback(
    (schemeId) => {
      if (!schemeId) return false;
      return savedIds.has(schemeId.toString());
    },
    [savedIds]
  );

  // Toggle save/unsave
  const toggleSave = useCallback(
    async (scheme) => {
      if (!scheme) return { success: false, isSaved: false };
      const schemeId = (scheme._id || scheme.id || scheme).toString();
      const currentlySaved = savedIds.has(schemeId);
      const nextSavedState = !currentlySaved;

      // Optimistic update
      let updatedList;
      if (nextSavedState) {
        // Add
        const schemeObj = typeof scheme === 'object' ? scheme : { _id: schemeId };
        updatedList = [schemeObj, ...savedSchemes.filter((s) => (s._id || s.id || s) !== schemeId)];
      } else {
        // Remove
        updatedList = savedSchemes.filter((s) => (s._id || s.id || s) !== schemeId);
      }

      setSavedSchemes(updatedList);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
      } catch (e) {
        console.warn('LocalStorage save error:', e);
      }

      // Backend sync if logged in
      if (isAuthenticated) {
        try {
          const res = await api.post(`/schemes/${schemeId}/save`);
          if (res.data.success && res.data.isSaved !== nextSavedState) {
            // Re-sync if server state diverged
            fetchSavedSchemes();
          }
        } catch (err) {
          console.error('Backend save sync error:', err);
        }
      }

      return { success: true, isSaved: nextSavedState };
    },
    [savedIds, savedSchemes, isAuthenticated, fetchSavedSchemes]
  );

  // Remove specific scheme from saved
  const removeSaved = useCallback(
    async (schemeId) => {
      return toggleSave(schemeId);
    },
    [toggleSave]
  );

  return (
    <SavedSchemesContext.Provider
      value={{
        savedSchemes,
        savedCount: savedSchemes.length,
        isSaved,
        toggleSave,
        removeSaved,
        loading,
        refreshSavedSchemes: fetchSavedSchemes,
      }}
    >
      {children}
    </SavedSchemesContext.Provider>
  );
};

export const useSavedSchemes = () => {
  const context = useContext(SavedSchemesContext);
  if (!context) {
    throw new Error('useSavedSchemes must be used within a SavedSchemesProvider');
  }
  return context;
};
