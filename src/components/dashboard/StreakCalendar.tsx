import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useHabits } from '@/contexts/HabitContext';
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  eachDayOfInterval,
  format,
  subDays,
} from 'date-fns';

export function StreakCalendar() {
  const { state } = useHabits();

  const calendarData = useMemo(() => {
    const today = new Date();
    const startDate = subDays(today, 364);
    const days = eachDayOfInterval({ start: startDate, end: today });

    return days.map((day) => {
      const dateStr = format(day, 'yyyy-MM-dd');

      const totalHabits = state.habits.filter(
        (h) => h.frequency === 'daily'
      ).length;

      const completedCount = state.habits.filter((h) =>
        h.completedDates.includes(dateStr)
      ).length;

      const percentage =
        totalHabits > 0 ? completedCount / totalHabits : 0;

      return {
        date: day,
        dateStr,
        percentage,
        completedCount,
      };
    });
  }, [state.habits]);

  const getIntensityClass = (percentage: number) => {
    if (percentage === 0) return 'bg-muted';
    if (percentage < 0.25) return 'bg-success/20';
    if (percentage < 0.5) return 'bg-success/40';
    if (percentage < 0.75) return 'bg-success/60';
    if (percentage < 1) return 'bg-success/80';
    return 'bg-success';
  };

  // Group into weeks (7 days per column)
  const weeks: typeof calendarData[] = [];
  for (let i = 0; i < calendarData.length; i += 7) {
    weeks.push(calendarData.slice(i, i + 7));
  }

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-5">
        <CardTitle className="text-lg flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Activity Calendar
        </CardTitle>
      </CardHeader>

      <CardContent>
        {/* Scroll container */}
        <div className="overflow-x-auto no-scrollbar touch-pan-x">
          <div className="flex gap-1 sm:gap-1.5 min-w-max pb-2">
            {weeks.map((week, weekIdx) => (
              <div key={weekIdx} className="flex flex-col gap-1">
                {week.map((day) => (
                  <div
                    key={day.dateStr}
                    className={cn(
                      'rounded-sm transition-colors',
                      'w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5',
                      getIntensityClass(day.percentage)
                    )}
                    title={`${format(day.date, 'MMM d, yyyy')}: ${day.completedCount} habits`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 mt-4 text-xs text-muted-foreground">
          <span>Less</span>
          <div className="flex gap-1">
            {[0, 0.25, 0.5, 0.75, 1].map((p) => (
              <div
                key={p}
                className={cn(
                  'rounded-sm',
                  'w-2.5 h-2.5 sm:w-3 sm:h-3',
                  getIntensityClass(p)
                )}
              />
            ))}
          </div>
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  );
}
