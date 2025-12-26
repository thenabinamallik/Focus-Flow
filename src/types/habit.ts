export type HabitFrequency = 'daily' | 'weekly' | 'monthly';

export type HabitIcon = 
  | 'activity' | 'book' | 'coffee' | 'dumbbell' | 'heart' 
  | 'moon' | 'sun' | 'target' | 'zap' | 'droplet' 
  | 'brain' | 'music' | 'pencil' | 'smile' | 'star';

export type HabitPriority = 'low' | 'medium' | 'high';

export interface Habit {
  id: string;
  title: string;
  description?: string;
  icon: HabitIcon;
  frequency: HabitFrequency;
  targetQuantity: number;
  currentQuantity: number;
  unit?: string;
  timePreference?: string;
  priority: HabitPriority;
  createdAt: string;
  completedDates: string[]; // ISO date strings
  skippedDates: { date: string; reason: string }[];
  streakCount: number;
  longestStreak: number;
  reminderTime?: string;
  reminderEnabled: boolean;
}

export interface HabitCompletion {
  habitId: string;
  date: string;
  quantity: number;
  notes?: string;
}

export interface DailyStats {
  date: string;
  completedCount: number;
  totalCount: number;
  xpEarned: number;
}
