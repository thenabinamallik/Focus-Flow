export interface GamificationState {
  xp: number;
  level: number;
  totalTasksCompleted: number;
  currentStreak: number;
  longestStreak: number;
  lastCompletionDate: string | null;
  achievements: Achievement[];
  unlockedAchievements: string[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  requirement: number;
  type: 'streak' | 'tasks' | 'xp' | 'focus' | 'journal';
  unlockedAt?: string;
}

export const ACHIEVEMENTS: Achievement[] = [
  // Streak achievements
  { id: 'streak_7', name: 'Week Warrior', description: 'Maintain a 7-day streak', icon: '🔥', requirement: 7, type: 'streak' },
  { id: 'streak_30', name: 'Monthly Master', description: 'Maintain a 30-day streak', icon: '⚡', requirement: 30, type: 'streak' },
  { id: 'streak_100', name: 'Century Champion', description: 'Maintain a 100-day streak', icon: '💎', requirement: 100, type: 'streak' },
  { id: 'streak_365', name: 'Year Legend', description: 'Maintain a 365-day streak', icon: '👑', requirement: 365, type: 'streak' },
  
  // Task achievements
  { id: 'tasks_10', name: 'Getting Started', description: 'Complete 10 tasks', icon: '🌱', requirement: 10, type: 'tasks' },
  { id: 'tasks_50', name: 'Building Momentum', description: 'Complete 50 tasks', icon: '🚀', requirement: 50, type: 'tasks' },
  { id: 'tasks_100', name: 'Habit Hero', description: 'Complete 100 tasks', icon: '🏆', requirement: 100, type: 'tasks' },
  { id: 'tasks_500', name: 'Unstoppable', description: 'Complete 500 tasks', icon: '⭐', requirement: 500, type: 'tasks' },
  
  // XP achievements
  { id: 'xp_100', name: 'First Steps', description: 'Earn 100 XP', icon: '✨', requirement: 100, type: 'xp' },
  { id: 'xp_1000', name: 'Rising Star', description: 'Earn 1,000 XP', icon: '🌟', requirement: 1000, type: 'xp' },
  { id: 'xp_10000', name: 'XP Master', description: 'Earn 10,000 XP', icon: '💫', requirement: 10000, type: 'xp' },
  
  // Focus achievements
  { id: 'focus_60', name: 'Deep Focus', description: 'Complete 1 hour of focus time', icon: '🎯', requirement: 60, type: 'focus' },
  { id: 'focus_600', name: 'Flow State', description: 'Complete 10 hours of focus time', icon: '🧘', requirement: 600, type: 'focus' },
  { id: 'focus_6000', name: 'Zen Master', description: 'Complete 100 hours of focus time', icon: '🏔️', requirement: 6000, type: 'focus' },
  
  // Journal achievements
  { id: 'journal_7', name: 'Thoughtful', description: 'Write 7 journal entries', icon: '📝', requirement: 7, type: 'journal' },
  { id: 'journal_30', name: 'Reflective', description: 'Write 30 journal entries', icon: '📖', requirement: 30, type: 'journal' },
  { id: 'journal_100', name: 'Chronicler', description: 'Write 100 journal entries', icon: '📚', requirement: 100, type: 'journal' },
];

export const RANKS = [
  { level: 1, name: 'Beginner', minXp: 0 },
  { level: 10, name: 'Apprentice', minXp: 500 },
  { level: 25, name: 'Achiever', minXp: 2500 },
  { level: 50, name: 'Pro', minXp: 10000 },
  { level: 75, name: 'Master', minXp: 25000 },
  { level: 100, name: 'Legend', minXp: 50000 },
];

export function calculateLevel(xp: number): number {
  // Each level requires progressively more XP
  // Level 1: 0 XP, Level 2: 50 XP, Level 3: 150 XP, etc.
  let level = 1;
  let requiredXp = 0;
  while (requiredXp <= xp && level <= 100) {
    level++;
    requiredXp += level * 50;
  }
  return Math.min(level - 1, 100);
}

export function getXpForNextLevel(currentLevel: number): number {
  return (currentLevel + 1) * 50;
}

export function getCurrentLevelXp(xp: number, level: number): number {
  let totalXpForLevel = 0;
  for (let i = 1; i <= level; i++) {
    totalXpForLevel += i * 50;
  }
  return xp - totalXpForLevel + level * 50;
}

export function getRank(level: number): string {
  const rank = [...RANKS].reverse().find(r => level >= r.level);
  return rank?.name || 'Beginner';
}
