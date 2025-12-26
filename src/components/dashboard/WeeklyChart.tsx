import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useHabits } from '@/contexts/HabitContext';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { format, subDays, eachDayOfInterval } from 'date-fns';

export function WeeklyChart() {
  const { state } = useHabits();

  const chartData = useMemo(() => {
    const today = new Date();
    const startDate = subDays(today, 6);
    const days = eachDayOfInterval({ start: startDate, end: today });

    return days.map((day) => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const dailyHabits = state.habits.filter((h) => h.frequency === 'daily');
      const completed = dailyHabits.filter((h) =>
        h.completedDates.includes(dateStr)
      ).length;

      return {
        day: format(day, 'EEE'),
        completed,
        total: dailyHabits.length,
      };
    });
  }, [state.habits]);

  const totalCompleted = chartData.reduce((acc, d) => acc + d.completed, 0);
  const totalPossible = chartData.reduce((acc, d) => acc + d.total, 0);
  const weeklyPercentage = totalPossible > 0 
    ? Math.round((totalCompleted / totalPossible) * 100) 
    : 0;

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Weekly Overview
          </CardTitle>
          <span className="text-sm text-muted-foreground">
            {weeklyPercentage}% completion
          </span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis 
                dataKey="day" 
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              />
              <YAxis 
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
                labelStyle={{ color: 'hsl(var(--foreground))' }}
                formatter={(value: number) => [`${value} habits`, 'Completed']}
              />
              <Bar 
                dataKey="completed" 
                fill="hsl(var(--success))" 
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
