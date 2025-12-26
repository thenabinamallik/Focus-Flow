import React, { createContext, useContext, useReducer, useEffect, ReactNode, useCallback } from 'react';
import { Habit, HabitFrequency } from '@/types/habit';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { supabase } from '@/integrations/supabase/client';
import { notificationService } from '@/services/notifications';
import { toast } from 'sonner';

interface HabitState {
  habits: Habit[];
  loading: boolean;
}

type HabitAction =
  | { type: 'SET_HABITS'; payload: Habit[] }
  | { type: 'ADD_HABIT'; payload: Habit }
  | { type: 'UPDATE_HABIT'; payload: Habit }
  | { type: 'DELETE_HABIT'; payload: string }
  | { type: 'INCREMENT_HABIT'; payload: { id: string; amount: number } }
  | { type: 'COMPLETE_HABIT'; payload: { id: string; date: string } }
  | { type: 'SKIP_HABIT'; payload: { id: string; date: string; reason: string } }
  | { type: 'RESET_DAILY_HABITS' }
  | { type: 'SET_LOADING'; payload: boolean };

const initialState: HabitState = {
  habits: [],
  loading: true,
};

function habitReducer(state: HabitState, action: HabitAction): HabitState {
  switch (action.type) {
    case 'SET_HABITS':
      return { ...state, habits: action.payload, loading: false };
    case 'ADD_HABIT':
      return { ...state, habits: [...state.habits, action.payload] };
    case 'UPDATE_HABIT':
      return {
        ...state,
        habits: state.habits.map((h) => (h.id === action.payload.id ? action.payload : h)),
      };
    case 'DELETE_HABIT':
      return { ...state, habits: state.habits.filter((h) => h.id !== action.payload) };
    case 'INCREMENT_HABIT':
      return {
        ...state,
        habits: state.habits.map((h) => {
          if (h.id === action.payload.id) {
            const newQuantity = Math.min(h.currentQuantity + action.payload.amount, h.targetQuantity);
            const today = new Date().toISOString().split('T')[0];
            const isComplete = newQuantity >= h.targetQuantity;
            const alreadyCompleted = h.completedDates.includes(today);
            
            return {
              ...h,
              currentQuantity: newQuantity,
              completedDates: isComplete && !alreadyCompleted 
                ? [...h.completedDates, today] 
                : h.completedDates,
              streakCount: isComplete && !alreadyCompleted ? h.streakCount + 1 : h.streakCount,
              longestStreak: isComplete && !alreadyCompleted 
                ? Math.max(h.longestStreak, h.streakCount + 1) 
                : h.longestStreak,
            };
          }
          return h;
        }),
      };
    case 'COMPLETE_HABIT':
      return {
        ...state,
        habits: state.habits.map((h) => {
          if (h.id === action.payload.id && !h.completedDates.includes(action.payload.date)) {
            return {
              ...h,
              currentQuantity: h.targetQuantity,
              completedDates: [...h.completedDates, action.payload.date],
              streakCount: h.streakCount + 1,
              longestStreak: Math.max(h.longestStreak, h.streakCount + 1),
            };
          }
          return h;
        }),
      };
    case 'SKIP_HABIT':
      return {
        ...state,
        habits: state.habits.map((h) => {
          if (h.id === action.payload.id) {
            return {
              ...h,
              skippedDates: [...h.skippedDates, { date: action.payload.date, reason: action.payload.reason }],
            };
          }
          return h;
        }),
      };
    case 'RESET_DAILY_HABITS':
      return {
        ...state,
        habits: state.habits.map((h) => {
          if (h.frequency === 'daily') {
            return { ...h, currentQuantity: 0 };
          }
          return h;
        }),
      };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    default:
      return state;
  }
}

interface HabitContextType {
  state: HabitState;
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'completedDates' | 'skippedDates' | 'streakCount' | 'longestStreak'>) => void;
  updateHabit: (habit: Habit) => void;
  deleteHabit: (id: string) => void;
  incrementHabit: (id: string, amount?: number) => void;
  completeHabit: (id: string) => void;
  skipHabit: (id: string, reason: string) => void;
  getHabitsByFrequency: (frequency: HabitFrequency) => Habit[];
  getTodayProgress: () => { completed: number; total: number; percentage: number };
}

const HabitContext = createContext<HabitContextType | undefined>(undefined);

const STORAGE_KEY = 'habitflow_habits';

export function HabitProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(habitReducer, initialState);
  const { user } = useAuth();
  const { settings } = useSettings();

  // Convert DB habit to local habit format
  const dbToLocal = (dbHabit: any): Habit => ({
    id: dbHabit.id,
    title: dbHabit.title,
    icon: dbHabit.icon,
    frequency: dbHabit.frequency as HabitFrequency,
    targetQuantity: dbHabit.target_quantity,
    currentQuantity: dbHabit.current_quantity,
    reminderEnabled: dbHabit.reminder_enabled,
    reminderTime: dbHabit.reminder_time,
    priority: dbHabit.priority,
    createdAt: dbHabit.created_at,
    completedDates: dbHabit.completed_dates || [],
    skippedDates: (dbHabit.skipped_dates || []).map((s: any) => 
      typeof s === 'string' ? { date: s, reason: '' } : s
    ),
    streakCount: dbHabit.streak,
    longestStreak: dbHabit.best_streak,
  });

  // Convert local habit to DB format
  const localToDb = (habit: Habit, userId: string) => ({
    id: habit.id,
    user_id: userId,
    title: habit.title,
    icon: habit.icon,
    frequency: habit.frequency,
    target_quantity: habit.targetQuantity,
    current_quantity: habit.currentQuantity,
    streak: habit.streakCount,
    best_streak: habit.longestStreak,
    reminder_enabled: habit.reminderEnabled,
    reminder_time: habit.reminderTime,
    priority: habit.priority,
    completed_dates: habit.completedDates,
    skipped_dates: habit.skippedDates,
  });

  // Load data
  const loadData = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true });

    if (user && settings.cloudSyncEnabled) {
      // Load from cloud
      const { data, error } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        const habits = data.map(dbToLocal);
        dispatch({ type: 'SET_HABITS', payload: habits });
        // Also save to localStorage as backup
        localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
      } else {
        // Fallback to localStorage
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          dispatch({ type: 'SET_HABITS', payload: JSON.parse(stored) });
        } else {
          dispatch({ type: 'SET_LOADING', payload: false });
        }
      }
    } else {
      // Load from localStorage
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        dispatch({ type: 'SET_HABITS', payload: JSON.parse(stored) });
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    }
  }, [user, settings.cloudSyncEnabled]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Schedule notifications
  useEffect(() => {
    if (settings.notificationsEnabled) {
      notificationService.scheduleAllReminders(state.habits);
    } else {
      notificationService.cancelAllReminders();
    }
  }, [state.habits, settings.notificationsEnabled]);

  // Save to localStorage and optionally sync to cloud
  const saveHabits = useCallback(async (habits: Habit[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
  }, []);

  useEffect(() => {
    if (!state.loading) {
      saveHabits(state.habits);
    }
  }, [state.habits, state.loading, saveHabits]);

  // Check for daily reset
  useEffect(() => {
    const lastReset = localStorage.getItem('habitflow_last_reset');
    const today = new Date().toISOString().split('T')[0];
    
    if (lastReset !== today) {
      dispatch({ type: 'RESET_DAILY_HABITS' });
      localStorage.setItem('habitflow_last_reset', today);
    }
  }, []);

  const syncToCloud = async (habit: Habit, action: 'upsert' | 'delete') => {
    if (!user || !settings.cloudSyncEnabled) return;

    if (action === 'upsert') {
      const { error } = await supabase
        .from('habits')
        .upsert(localToDb(habit, user.id));
      if (error) {
        console.error('Failed to sync habit:', error);
      }
    } else {
      const { error } = await supabase
        .from('habits')
        .delete()
        .eq('id', habit.id);
      if (error) {
        console.error('Failed to delete habit from cloud:', error);
      }
    }
  };

  const addHabit = (habitData: Omit<Habit, 'id' | 'createdAt' | 'completedDates' | 'skippedDates' | 'streakCount' | 'longestStreak'>) => {
    const habit: Habit = {
      ...habitData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      completedDates: [],
      skippedDates: [],
      streakCount: 0,
      longestStreak: 0,
    };
    dispatch({ type: 'ADD_HABIT', payload: habit });
    syncToCloud(habit, 'upsert');
    
    if (habit.reminderEnabled && habit.reminderTime) {
      notificationService.scheduleHabitReminder(habit);
    }
  };

  const updateHabit = (habit: Habit) => {
    dispatch({ type: 'UPDATE_HABIT', payload: habit });
    syncToCloud(habit, 'upsert');
    
    if (habit.reminderEnabled && habit.reminderTime) {
      notificationService.scheduleHabitReminder(habit);
    } else {
      notificationService.cancelHabitReminder(habit.id);
    }
  };

  const deleteHabit = (id: string) => {
    const habit = state.habits.find(h => h.id === id);
    dispatch({ type: 'DELETE_HABIT', payload: id });
    if (habit) {
      syncToCloud(habit, 'delete');
      notificationService.cancelHabitReminder(id);
    }
  };

  const incrementHabit = (id: string, amount = 1) => {
    dispatch({ type: 'INCREMENT_HABIT', payload: { id, amount } });
    const habit = state.habits.find(h => h.id === id);
    if (habit) {
      const updated = {
        ...habit,
        currentQuantity: Math.min(habit.currentQuantity + amount, habit.targetQuantity),
      };
      syncToCloud(updated, 'upsert');
    }
  };

  const completeHabit = (id: string) => {
    const today = new Date().toISOString().split('T')[0];
    dispatch({ type: 'COMPLETE_HABIT', payload: { id, date: today } });
    const habit = state.habits.find(h => h.id === id);
    if (habit) {
      const updated = {
        ...habit,
        currentQuantity: habit.targetQuantity,
        completedDates: [...habit.completedDates, today],
        streakCount: habit.streakCount + 1,
        longestStreak: Math.max(habit.longestStreak, habit.streakCount + 1),
      };
      syncToCloud(updated, 'upsert');
    }
  };

  const skipHabit = (id: string, reason: string) => {
    const today = new Date().toISOString().split('T')[0];
    dispatch({ type: 'SKIP_HABIT', payload: { id, date: today, reason } });
    const habit = state.habits.find(h => h.id === id);
    if (habit) {
      const updated = {
        ...habit,
        skippedDates: [...habit.skippedDates, { date: today, reason }],
      };
      syncToCloud(updated, 'upsert');
    }
  };

  const getHabitsByFrequency = (frequency: HabitFrequency) => {
    return state.habits.filter((h) => h.frequency === frequency);
  };

  const getTodayProgress = () => {
    const today = new Date().toISOString().split('T')[0];
    const dailyHabits = state.habits.filter((h) => h.frequency === 'daily');
    const completed = dailyHabits.filter((h) => h.completedDates.includes(today)).length;
    const total = dailyHabits.length;
    return {
      completed,
      total,
      percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  };

  return (
    <HabitContext.Provider
      value={{
        state,
        addHabit,
        updateHabit,
        deleteHabit,
        incrementHabit,
        completeHabit,
        skipHabit,
        getHabitsByFrequency,
        getTodayProgress,
      }}
    >
      {children}
    </HabitContext.Provider>
  );
}

export function useHabits() {
  const context = useContext(HabitContext);
  if (!context) {
    throw new Error('useHabits must be used within a HabitProvider');
  }
  return context;
}
