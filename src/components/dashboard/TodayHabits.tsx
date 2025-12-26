import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useHabits } from '@/contexts/HabitContext';
import { useGamification } from '@/contexts/GamificationContext';
import { CheckCircle, Circle, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function TodayHabits() {
  const { state, incrementHabit, getTodayProgress } = useHabits();
  const { completeTask } = useGamification();

  const today = new Date().toISOString().split('T')[0];
  const dailyHabits = state.habits.filter((h) => h.frequency === 'daily');
  const { completed, total } = getTodayProgress();

  const handleComplete = (habitId: string) => {
    const habit = state.habits.find((h) => h.id === habitId);
    if (habit && habit.currentQuantity < habit.targetQuantity) {
      incrementHabit(habitId);
      if (habit.currentQuantity + 1 >= habit.targetQuantity) {
        completeTask();
      }
    }
  };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Today's Habits</CardTitle>
          <span className="text-sm text-muted-foreground">
            {completed}/{total} completed
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {dailyHabits.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground mb-4">No daily habits yet</p>
            <Link to="/tasks">
              <Button variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Habit
              </Button>
            </Link>
          </div>
        ) : (
          dailyHabits.map((habit) => {
            const isCompleted = habit.completedDates.includes(today);
            const progress = (habit.currentQuantity / habit.targetQuantity) * 100;

            return (
              <div
                key={habit.id}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-lg transition-colors',
                  isCompleted ? 'bg-success/10' : 'bg-muted/50'
                )}
              >
                <button
                  onClick={() => handleComplete(habit.id)}
                  disabled={isCompleted}
                  className="flex-shrink-0"
                >
                  {isCompleted ? (
                    <CheckCircle className="h-6 w-6 text-success" />
                  ) : (
                    <Circle className="h-6 w-6 text-muted-foreground hover:text-foreground transition-colors" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className={cn('font-medium truncate', isCompleted && 'line-through text-muted-foreground')}>
                      {habit.title}
                    </span>
                    <span className="text-sm text-muted-foreground ml-2">
                      {habit.currentQuantity}/{habit.targetQuantity}
                      {habit.unit && ` ${habit.unit}`}
                    </span>
                  </div>
                  <Progress value={progress} className="h-1.5" />
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
