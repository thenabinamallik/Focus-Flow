export interface TimerSession {
  id: string;
  startTime: string;
  endTime: string;
  duration: number; // in minutes
  habitId?: string; // optional link to habit
  type: 'focus' | 'break';
  completed: boolean;
  notes?: string;
}

export interface TimerSettings {
  defaultWorkDuration: number; // minutes
  defaultBreakDuration: number; // minutes
  autoStartBreak: boolean;
  soundEnabled: boolean;
  soundVolume: number;
}

export const DEFAULT_TIMER_SETTINGS: TimerSettings = {
  defaultWorkDuration: 25,
  defaultBreakDuration: 5,
  autoStartBreak: true,
  soundEnabled: true,
  soundVolume: 0.5,
};
