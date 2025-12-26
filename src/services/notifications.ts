import { Habit } from '@/types/habit';

class NotificationService {
  private scheduledNotifications: Map<string, NodeJS.Timeout> = new Map();

  async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  isSupported(): boolean {
    return 'Notification' in window;
  }

  getPermissionStatus(): NotificationPermission | 'unsupported' {
    if (!this.isSupported()) return 'unsupported';
    return Notification.permission;
  }

  showNotification(title: string, options?: NotificationOptions): void {
    if (Notification.permission !== 'granted') return;

    new Notification(title, {
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      ...options,
    });
  }

  scheduleHabitReminder(habit: Habit): void {
    if (!habit.reminderEnabled || !habit.reminderTime) return;
    if (Notification.permission !== 'granted') return;

    // Clear existing notification for this habit
    this.cancelHabitReminder(habit.id);

    const [hours, minutes] = habit.reminderTime.split(':').map(Number);
    const now = new Date();
    const scheduledTime = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hours,
      minutes,
      0
    );

    // If the time has passed today, schedule for tomorrow
    if (scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1);
    }

    const delay = scheduledTime.getTime() - now.getTime();

    const timeoutId = setTimeout(() => {
      this.showNotification(`Time for: ${habit.title}`, {
        body: `Don't forget to complete your habit! ${habit.icon}`,
        tag: `habit-${habit.id}`,
        requireInteraction: true,
      });

      // Reschedule for next occurrence
      this.scheduleHabitReminder(habit);
    }, delay);

    this.scheduledNotifications.set(habit.id, timeoutId);
  }

  cancelHabitReminder(habitId: string): void {
    const timeoutId = this.scheduledNotifications.get(habitId);
    if (timeoutId) {
      clearTimeout(timeoutId);
      this.scheduledNotifications.delete(habitId);
    }
  }

  cancelAllReminders(): void {
    this.scheduledNotifications.forEach((timeoutId) => {
      clearTimeout(timeoutId);
    });
    this.scheduledNotifications.clear();
  }

  scheduleAllReminders(habits: Habit[]): void {
    habits.forEach((habit) => {
      if (habit.reminderEnabled && habit.reminderTime) {
        this.scheduleHabitReminder(habit);
      }
    });
  }
}

export const notificationService = new NotificationService();
