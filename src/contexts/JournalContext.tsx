import React, { createContext, useContext, useReducer, useEffect, ReactNode, useCallback } from 'react';
import { JournalEntry, DEFAULT_TAGS } from '@/types/journal';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { supabase } from '@/integrations/supabase/client';

interface JournalState {
  entries: JournalEntry[];
  tags: string[];
  loading: boolean;
}

type JournalAction =
  | { type: 'SET_ENTRIES'; payload: JournalEntry[] }
  | { type: 'ADD_ENTRY'; payload: JournalEntry }
  | { type: 'UPDATE_ENTRY'; payload: JournalEntry }
  | { type: 'DELETE_ENTRY'; payload: string }
  | { type: 'SET_TAGS'; payload: string[] }
  | { type: 'ADD_TAG'; payload: string }
  | { type: 'REMOVE_TAG'; payload: string }
  | { type: 'SET_LOADING'; payload: boolean };

const initialState: JournalState = {
  entries: [],
  tags: DEFAULT_TAGS,
  loading: true,
};

function journalReducer(state: JournalState, action: JournalAction): JournalState {
  switch (action.type) {
    case 'SET_ENTRIES':
      return { ...state, entries: action.payload, loading: false };
    case 'ADD_ENTRY':
      return { ...state, entries: [action.payload, ...state.entries] };
    case 'UPDATE_ENTRY':
      return {
        ...state,
        entries: state.entries.map((e) => (e.id === action.payload.id ? action.payload : e)),
      };
    case 'DELETE_ENTRY':
      return { ...state, entries: state.entries.filter((e) => e.id !== action.payload) };
    case 'SET_TAGS':
      return { ...state, tags: action.payload };
    case 'ADD_TAG':
      if (state.tags.includes(action.payload)) return state;
      return { ...state, tags: [...state.tags, action.payload] };
    case 'REMOVE_TAG':
      return { ...state, tags: state.tags.filter((t) => t !== action.payload) };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    default:
      return state;
  }
}

interface JournalContextType {
  state: JournalState;
  addEntry: (entry: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateEntry: (entry: JournalEntry) => void;
  deleteEntry: (id: string) => void;
  addTag: (tag: string) => void;
  removeTag: (tag: string) => void;
  getEntryByDate: (date: string) => JournalEntry | undefined;
  getEntriesByTag: (tag: string) => JournalEntry[];
  searchEntries: (query: string) => JournalEntry[];
}

const JournalContext = createContext<JournalContextType | undefined>(undefined);

const STORAGE_KEY = 'habitflow_journal';
const TAGS_STORAGE_KEY = 'habitflow_journal_tags';

export function JournalProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(journalReducer, initialState);
  const { user } = useAuth();
  const { settings } = useSettings();

  // Convert DB entry to local format
  const dbToLocal = (dbEntry: any): JournalEntry => ({
    id: dbEntry.id,
    date: dbEntry.date,
    content: dbEntry.content,
    tags: dbEntry.tags || [],
    mood: dbEntry.mood,
    createdAt: dbEntry.created_at,
    updatedAt: dbEntry.updated_at,
  });

  // Convert local entry to DB format
  const localToDb = (entry: JournalEntry, userId: string) => ({
    id: entry.id,
    user_id: userId,
    date: entry.date,
    content: entry.content,
    tags: entry.tags,
    mood: entry.mood,
  });

  // Load data
  const loadData = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true });

    // Load tags from localStorage (always local)
    const storedTags = localStorage.getItem(TAGS_STORAGE_KEY);
    if (storedTags) {
      try {
        dispatch({ type: 'SET_TAGS', payload: JSON.parse(storedTags) });
      } catch {
        // Use default
      }
    }

    if (user && settings.cloudSyncEnabled) {
      // Load from cloud
      const { data, error } = await supabase
        .from('journal_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      if (!error && data) {
        const entries = data.map(dbToLocal);
        dispatch({ type: 'SET_ENTRIES', payload: entries });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      } else {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          dispatch({ type: 'SET_ENTRIES', payload: JSON.parse(stored) });
        } else {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      }
    } else {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        dispatch({ type: 'SET_ENTRIES', payload: JSON.parse(stored) });
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    }
  }, [user, settings.cloudSyncEnabled]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Save to localStorage
  useEffect(() => {
    if (!state.loading) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
    }
  }, [state.entries, state.loading]);

  useEffect(() => {
    localStorage.setItem(TAGS_STORAGE_KEY, JSON.stringify(state.tags));
  }, [state.tags]);

  const syncToCloud = async (entry: JournalEntry, action: 'upsert' | 'delete') => {
    if (!user || !settings.cloudSyncEnabled) return;

    if (action === 'upsert') {
      const { error } = await supabase
        .from('journal_entries')
        .upsert(localToDb(entry, user.id));
      if (error) {
        console.error('Failed to sync journal entry:', error);
      }
    } else {
      const { error } = await supabase
        .from('journal_entries')
        .delete()
        .eq('id', entry.id);
      if (error) {
        console.error('Failed to delete journal entry from cloud:', error);
      }
    }
  };

  const addEntry = (entryData: Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = new Date().toISOString();
    const entry: JournalEntry = {
      ...entryData,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    dispatch({ type: 'ADD_ENTRY', payload: entry });
    syncToCloud(entry, 'upsert');
  };

  const updateEntry = (entry: JournalEntry) => {
    const updated = { ...entry, updatedAt: new Date().toISOString() };
    dispatch({ type: 'UPDATE_ENTRY', payload: updated });
    syncToCloud(updated, 'upsert');
  };

  const deleteEntry = (id: string) => {
    const entry = state.entries.find(e => e.id === id);
    dispatch({ type: 'DELETE_ENTRY', payload: id });
    if (entry) {
      syncToCloud(entry, 'delete');
    }
  };

  const addTag = (tag: string) => {
    const formattedTag = tag.startsWith('#') ? tag : `#${tag}`;
    dispatch({ type: 'ADD_TAG', payload: formattedTag });
  };

  const removeTag = (tag: string) => {
    dispatch({ type: 'REMOVE_TAG', payload: tag });
  };

  const getEntryByDate = (date: string) => {
    return state.entries.find((e) => e.date === date);
  };

  const getEntriesByTag = (tag: string) => {
    return state.entries.filter((e) => e.tags.includes(tag));
  };

  const searchEntries = (query: string) => {
    const lowerQuery = query.toLowerCase();
    return state.entries.filter(
      (e) =>
        e.content.toLowerCase().includes(lowerQuery) ||
        e.tags.some((t) => t.toLowerCase().includes(lowerQuery))
    );
  };

  return (
    <JournalContext.Provider
      value={{
        state,
        addEntry,
        updateEntry,
        deleteEntry,
        addTag,
        removeTag,
        getEntryByDate,
        getEntriesByTag,
        searchEntries,
      }}
    >
      {children}
    </JournalContext.Provider>
  );
}

export function useJournal() {
  const context = useContext(JournalContext);
  if (!context) {
    throw new Error('useJournal must be used within a JournalProvider');
  }
  return context;
}
