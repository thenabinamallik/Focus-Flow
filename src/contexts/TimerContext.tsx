import React, { createContext, useContext, useReducer, useEffect, useRef, useCallback, ReactNode } from 'react';
import { TimerSession, TimerSettings, DEFAULT_TIMER_SETTINGS } from '@/types/timer';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { supabase } from '@/integrations/supabase/client';

interface TimerState {
  isRunning: boolean;
  isPaused: boolean;
  timeRemaining: number;
  currentDuration: number;
  currentType: 'focus' | 'break';
  sessions: TimerSession[];
  settings: TimerSettings;
  linkedHabitId: string | null;
}

type TimerAction =
  | { type: 'SET_STATE'; payload: Partial<TimerState> }
  | { type: 'START_TIMER'; payload: { duration: number; type: 'focus' | 'break'; habitId?: string } }
  | { type: 'PAUSE_TIMER' }
  | { type: 'RESUME_TIMER' }
  | { type: 'STOP_TIMER' }
  | { type: 'TICK' }
  | { type: 'COMPLETE_SESSION' }
  | { type: 'ADD_SESSION'; payload: TimerSession }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<TimerSettings> }
  | { type: 'SET_LINKED_HABIT'; payload: string | null };

const initialState: TimerState = {
  isRunning: false,
  isPaused: false,
  timeRemaining: DEFAULT_TIMER_SETTINGS.defaultWorkDuration * 60,
  currentDuration: DEFAULT_TIMER_SETTINGS.defaultWorkDuration,
  currentType: 'focus',
  sessions: [],
  settings: DEFAULT_TIMER_SETTINGS,
  linkedHabitId: null,
};

function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case 'SET_STATE':
      return { ...state, ...action.payload };
    case 'START_TIMER':
      return {
        ...state,
        isRunning: true,
        isPaused: false,
        timeRemaining: action.payload.duration * 60,
        currentDuration: action.payload.duration,
        currentType: action.payload.type,
        linkedHabitId: action.payload.habitId || null,
      };
    case 'PAUSE_TIMER':
      return { ...state, isPaused: true };
    case 'RESUME_TIMER':
      return { ...state, isPaused: false };
    case 'STOP_TIMER':
      return {
        ...state,
        isRunning: false,
        isPaused: false,
        timeRemaining: state.settings.defaultWorkDuration * 60,
        linkedHabitId: null,
      };
    case 'TICK':
      return {
        ...state,
        timeRemaining: Math.max(0, state.timeRemaining - 1),
      };
    case 'COMPLETE_SESSION':
      return {
        ...state,
        isRunning: false,
        isPaused: false,
      };
    case 'ADD_SESSION':
      return {
        ...state,
        sessions: [...state.sessions, action.payload],
      };
    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.payload },
      };
    case 'SET_LINKED_HABIT':
      return { ...state, linkedHabitId: action.payload };
    default:
      return state;
  }
}

interface TimerContextType {
  state: TimerState;
  startTimer: (duration: number, type: 'focus' | 'break', habitId?: string) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => void;
  updateSettings: (settings: Partial<TimerSettings>) => void;
  setLinkedHabit: (habitId: string | null) => void;
  getTotalFocusTime: () => number;
  getTodayFocusTime: () => number;
  getSessionsByHabit: (habitId: string) => TimerSession[];
  formatTime: (seconds: number) => string;
}

const TimerContext = createContext<TimerContextType | undefined>(undefined);

const STORAGE_KEY = 'habitflow_timer_sessions';
const SETTINGS_KEY = 'habitflow_timer_settings';

export function TimerProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(timerReducer, initialState);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<string | null>(null);
  const { user } = useAuth();
  const { settings: appSettings } = useSettings();

  // Convert DB session to local format
  const dbToLocal = (dbSession: any): TimerSession => ({
    id: dbSession.id,
    startTime: dbSession.start_time,
    endTime: dbSession.end_time,
    duration: dbSession.duration,
    habitId: dbSession.habit_id,
    type: dbSession.type as 'focus' | 'break',
    completed: true,
  });

  // Convert local session to DB format
  const localToDb = (session: TimerSession, userId: string) => ({
    id: session.id,
    user_id: userId,
    habit_id: session.habitId || null,
    start_time: session.startTime,
    end_time: session.endTime,
    duration: session.duration,
    type: session.type,
  });

  // Load data
  const loadData = useCallback(async () => {
    // Load settings from localStorage (always local)
    const storedSettings = localStorage.getItem(SETTINGS_KEY);
    if (storedSettings) {
      try {
        dispatch({ type: 'SET_STATE', payload: { settings: JSON.parse(storedSettings) } });
      } catch {
        // Use default
      }
    }

    if (user && appSettings.cloudSyncEnabled) {
      const { data, error } = await supabase
        .from('timer_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('start_time', { ascending: false });

      if (!error && data) {
        const sessions = data.map(dbToLocal);
        dispatch({ type: 'SET_STATE', payload: { sessions } });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
      } else {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          dispatch({ type: 'SET_STATE', payload: { sessions: JSON.parse(stored) } });
        }
      }
    } else {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        dispatch({ type: 'SET_STATE', payload: { sessions: JSON.parse(stored) } });
      }
    }
  }, [user, appSettings.cloudSyncEnabled]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Save to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.sessions));
  }, [state.sessions]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  }, [state.settings]);

  // Timer tick logic
  useEffect(() => {
    if (state.isRunning && !state.isPaused) {
      intervalRef.current = setInterval(() => {
        dispatch({ type: 'TICK' });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [state.isRunning, state.isPaused]);

  // Handle session completion
  useEffect(() => {
    if (state.isRunning && state.timeRemaining === 0) {
      completeSession();
    }
  }, [state.timeRemaining, state.isRunning]);

  const playSound = useCallback(() => {
    if (state.settings.soundEnabled) {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      gainNode.gain.value = state.settings.soundVolume;
      
      oscillator.start();
      setTimeout(() => {
        oscillator.stop();
        audioContext.close();
      }, 500);
    }
  }, [state.settings.soundEnabled, state.settings.soundVolume]);

  const syncSessionToCloud = async (session: TimerSession) => {
    if (!user || !appSettings.cloudSyncEnabled) return;

    const { error } = await supabase
      .from('timer_sessions')
      .insert(localToDb(session, user.id));
    if (error) {
      console.error('Failed to sync timer session:', error);
    }
  };

  const completeSession = useCallback(() => {
    playSound();
    
    const session: TimerSession = {
      id: crypto.randomUUID(),
      startTime: startTimeRef.current || new Date().toISOString(),
      endTime: new Date().toISOString(),
      duration: state.currentDuration,
      habitId: state.linkedHabitId || undefined,
      type: state.currentType,
      completed: true,
    };

    dispatch({ type: 'ADD_SESSION', payload: session });
    dispatch({ type: 'COMPLETE_SESSION' });
    startTimeRef.current = null;

    // Sync to cloud
    if (user && appSettings.cloudSyncEnabled) {
      syncSessionToCloud(session);
    }

    // Show notification
    if (Notification.permission === 'granted') {
      new Notification('Timer Complete!', {
        body: `Your ${state.currentDuration} minute ${state.currentType} session is complete.`,
        icon: '/favicon.ico',
      });
    }
  }, [state.currentDuration, state.currentType, state.linkedHabitId, playSound, user, appSettings.cloudSyncEnabled]);

  const startTimer = (duration: number, type: 'focus' | 'break', habitId?: string) => {
    startTimeRef.current = new Date().toISOString();
    dispatch({ type: 'START_TIMER', payload: { duration, type, habitId } });
  };

  const pauseTimer = () => {
    dispatch({ type: 'PAUSE_TIMER' });
  };

  const resumeTimer = () => {
    dispatch({ type: 'RESUME_TIMER' });
  };

  const stopTimer = () => {
    startTimeRef.current = null;
    dispatch({ type: 'STOP_TIMER' });
  };

  const updateSettings = (settings: Partial<TimerSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: settings });
  };

  const setLinkedHabit = (habitId: string | null) => {
    dispatch({ type: 'SET_LINKED_HABIT', payload: habitId });
  };

  const getTotalFocusTime = () => {
    return state.sessions
      .filter((s) => s.type === 'focus' && s.completed)
      .reduce((acc, s) => acc + s.duration, 0);
  };

  const getTodayFocusTime = () => {
    const today = new Date().toISOString().split('T')[0];
    return state.sessions
      .filter((s) => s.type === 'focus' && s.completed && s.startTime.startsWith(today))
      .reduce((acc, s) => acc + s.duration, 0);
  };

  const getSessionsByHabit = (habitId: string) => {
    return state.sessions.filter((s) => s.habitId === habitId);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <TimerContext.Provider
      value={{
        state,
        startTimer,
        pauseTimer,
        resumeTimer,
        stopTimer,
        updateSettings,
        setLinkedHabit,
        getTotalFocusTime,
        getTodayFocusTime,
        getSessionsByHabit,
        formatTime,
      }}
    >
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const context = useContext(TimerContext);
  if (!context) {
    throw new Error('useTimer must be used within a TimerProvider');
  }
  return context;
}
