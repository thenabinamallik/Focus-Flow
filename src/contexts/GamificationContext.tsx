import React, { createContext, useContext, useReducer, useEffect, ReactNode, useCallback } from 'react';
import { GamificationState, Achievement, ACHIEVEMENTS, calculateLevel, getRank } from '@/types/gamification';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { supabase } from '@/integrations/supabase/client';

type GamificationAction =
  | { type: 'SET_STATE'; payload: GamificationState }
  | { type: 'ADD_XP'; payload: { amount: number; source?: string } }
  | { type: 'COMPLETE_TASK' }
  | { type: 'UPDATE_STREAK'; payload: number }
  | { type: 'UNLOCK_ACHIEVEMENT'; payload: string }
  | { type: 'ADD_FOCUS_TIME'; payload: number }
  | { type: 'ADD_JOURNAL_ENTRY' };

const initialState: GamificationState = {
  xp: 0,
  level: 1,
  totalTasksCompleted: 0,
  currentStreak: 0,
  longestStreak: 0,
  lastCompletionDate: null,
  achievements: ACHIEVEMENTS,
  unlockedAchievements: [],
};

function gamificationReducer(state: GamificationState, action: GamificationAction): GamificationState {
  switch (action.type) {
    case 'SET_STATE':
      return { ...action.payload, achievements: ACHIEVEMENTS };
    case 'ADD_XP': {
      const newXp = state.xp + action.payload.amount;
      const newLevel = calculateLevel(newXp);
      return { ...state, xp: newXp, level: newLevel };
    }
    case 'COMPLETE_TASK': {
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      
      let newStreak = state.currentStreak;
      if (state.lastCompletionDate === yesterday) {
        newStreak = state.currentStreak + 1;
      } else if (state.lastCompletionDate !== today) {
        newStreak = 1;
      }
      
      const streakMultiplier = Math.min(1 + (newStreak * 0.05), 3);
      const xpGained = Math.round(10 * streakMultiplier);
      const newXp = state.xp + xpGained;
      
      return {
        ...state,
        xp: newXp,
        level: calculateLevel(newXp),
        totalTasksCompleted: state.totalTasksCompleted + 1,
        currentStreak: newStreak,
        longestStreak: Math.max(state.longestStreak, newStreak),
        lastCompletionDate: today,
      };
    }
    case 'UPDATE_STREAK':
      return {
        ...state,
        currentStreak: action.payload,
        longestStreak: Math.max(state.longestStreak, action.payload),
      };
    case 'UNLOCK_ACHIEVEMENT':
      if (state.unlockedAchievements.includes(action.payload)) {
        return state;
      }
      return {
        ...state,
        unlockedAchievements: [...state.unlockedAchievements, action.payload],
      };
    case 'ADD_FOCUS_TIME': {
      const xpGained = action.payload;
      const newXp = state.xp + xpGained;
      return { ...state, xp: newXp, level: calculateLevel(newXp) };
    }
    case 'ADD_JOURNAL_ENTRY': {
      const xpGained = 5;
      const newXp = state.xp + xpGained;
      return { ...state, xp: newXp, level: calculateLevel(newXp) };
    }
    default:
      return state;
  }
}

interface GamificationContextType {
  state: GamificationState;
  addXp: (amount: number, source?: string) => void;
  completeTask: () => void;
  updateStreak: (streak: number) => void;
  unlockAchievement: (achievementId: string) => void;
  addFocusTime: (minutes: number) => void;
  addJournalEntry: () => void;
  checkAchievements: () => void;
  getProgress: () => { xp: number; level: number; rank: string; xpForNextLevel: number; currentLevelXp: number };
}

const GamificationContext = createContext<GamificationContextType | undefined>(undefined);

const STORAGE_KEY = 'habitflow_gamification';

export function GamificationProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gamificationReducer, initialState);
  const { user } = useAuth();
  const { settings } = useSettings();

  // Convert local state to DB format
  const localToDb = (state: GamificationState, userId: string) => ({
    user_id: userId,
    total_xp: state.xp,
    current_streak: state.currentStreak,
    longest_streak: state.longestStreak,
    last_activity_date: state.lastCompletionDate,
    unlocked_achievements: state.unlockedAchievements,
  });

  // Load data
  const loadData = useCallback(async () => {
    if (user && settings.cloudSyncEnabled) {
      const { data, error } = await supabase
        .from('gamification')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data) {
        const cloudState: GamificationState = {
          xp: data.total_xp,
          level: calculateLevel(data.total_xp),
          totalTasksCompleted: 0, // Will be calculated from habits
          currentStreak: data.current_streak,
          longestStreak: data.longest_streak,
          lastCompletionDate: data.last_activity_date,
          achievements: ACHIEVEMENTS,
          unlockedAchievements: data.unlocked_achievements || [],
        };
        dispatch({ type: 'SET_STATE', payload: cloudState });
        // Save to localStorage as backup
        const { achievements, ...stateToSave } = cloudState;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
      } else {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          dispatch({ type: 'SET_STATE', payload: JSON.parse(stored) });
        }
      }
    } else {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        dispatch({ type: 'SET_STATE', payload: JSON.parse(stored) });
      }
    }
  }, [user, settings.cloudSyncEnabled]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Save to localStorage and optionally sync to cloud
  useEffect(() => {
    const { achievements, ...stateToSave } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
  }, [state]);

  const syncToCloud = useCallback(async () => {
    if (!user || !settings.cloudSyncEnabled) return;

    const { error } = await supabase
      .from('gamification')
      .upsert(localToDb(state, user.id));
    if (error) {
      console.error('Failed to sync gamification:', error);
    }
  }, [user, settings.cloudSyncEnabled, state]);

  // Sync to cloud when state changes
  useEffect(() => {
    if (user && settings.cloudSyncEnabled) {
      syncToCloud();
    }
  }, [state.xp, state.currentStreak, state.unlockedAchievements, syncToCloud]);

  const getTotalFocusTime = (): number => {
    const sessions = localStorage.getItem('habitflow_timer_sessions');
    if (sessions) {
      const parsed = JSON.parse(sessions);
      return parsed.reduce((acc: number, s: { duration: number; completed: boolean }) => 
        acc + (s.completed ? s.duration : 0), 0);
    }
    return 0;
  };

  const getJournalEntriesCount = (): number => {
    const entries = localStorage.getItem('habitflow_journal');
    if (entries) {
      return JSON.parse(entries).length;
    }
    return 0;
  };

  const checkAchievements = () => {
    const focusTime = getTotalFocusTime();
    const journalCount = getJournalEntriesCount();

    ACHIEVEMENTS.forEach((achievement) => {
      if (state.unlockedAchievements.includes(achievement.id)) return;

      let unlocked = false;
      switch (achievement.type) {
        case 'streak':
          unlocked = state.longestStreak >= achievement.requirement;
          break;
        case 'tasks':
          unlocked = state.totalTasksCompleted >= achievement.requirement;
          break;
        case 'xp':
          unlocked = state.xp >= achievement.requirement;
          break;
        case 'focus':
          unlocked = focusTime >= achievement.requirement;
          break;
        case 'journal':
          unlocked = journalCount >= achievement.requirement;
          break;
      }

      if (unlocked) {
        dispatch({ type: 'UNLOCK_ACHIEVEMENT', payload: achievement.id });
      }
    });
  };

  useEffect(() => {
    checkAchievements();
  }, [state.xp, state.totalTasksCompleted, state.longestStreak]);

  const addXp = (amount: number, source?: string) => {
    dispatch({ type: 'ADD_XP', payload: { amount, source } });
  };

  const completeTask = () => {
    dispatch({ type: 'COMPLETE_TASK' });
  };

  const updateStreak = (streak: number) => {
    dispatch({ type: 'UPDATE_STREAK', payload: streak });
  };

  const unlockAchievement = (achievementId: string) => {
    dispatch({ type: 'UNLOCK_ACHIEVEMENT', payload: achievementId });
  };

  const addFocusTime = (minutes: number) => {
    dispatch({ type: 'ADD_FOCUS_TIME', payload: minutes });
  };

  const addJournalEntry = () => {
    dispatch({ type: 'ADD_JOURNAL_ENTRY' });
  };

  const getProgress = () => {
    const level = state.level;
    const rank = getRank(level);
    const xpForNextLevel = (level + 1) * 50;
    
    let totalXpForCurrentLevel = 0;
    for (let i = 1; i <= level; i++) {
      totalXpForCurrentLevel += i * 50;
    }
    const currentLevelXp = state.xp - totalXpForCurrentLevel + level * 50;

    return {
      xp: state.xp,
      level,
      rank,
      xpForNextLevel,
      currentLevelXp: Math.max(0, currentLevelXp),
    };
  };

  return (
    <GamificationContext.Provider
      value={{
        state,
        addXp,
        completeTask,
        updateStreak,
        unlockAchievement,
        addFocusTime,
        addJournalEntry,
        checkAchievements,
        getProgress,
      }}
    >
      {children}
    </GamificationContext.Provider>
  );
}

export function useGamification() {
  const context = useContext(GamificationContext);
  if (!context) {
    throw new Error('useGamification must be used within a GamificationProvider');
  }
  return context;
}
