import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useHabits } from '@/contexts/HabitContext';
import { useGamification } from '@/contexts/GamificationContext';
import { Habit, HabitIcon } from '@/types/habit';
import { 
  MoreVertical, 
  Plus, 
  Minus, 
  Trash2, 
  SkipForward,
  Activity,
  Book,
  Coffee,
  Dumbbell,
  Heart,
  Moon,
  Sun,
  Target,
  Zap,
  Droplet,
  Brain,
  Music,
  Pencil,
  Smile,
  Star,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const iconMap: Record<HabitIcon, React.ComponentType<{ className?: string }>> = {
  activity: Activity,
  book: Book,
  coffee: Coffee,
  dumbbell: Dumbbell,
  heart: Heart,
  moon: Moon,
  sun: Sun,
  target: Target,
  zap: Zap,
  droplet: Droplet,
  brain: Brain,
  music: Music,
  pencil: Pencil,
  smile: Smile,
  star: Star,
};

const priorityColors = {
  low: 'bg-muted text-muted-foreground',
  medium: 'bg-warning/10 text-warning',
  high: 'bg-destructive/10 text-destructive',
};

interface HabitCardProps {
  habit: Habit;
}

export function HabitCard({ habit }: HabitCardProps) {
  const { incrementHabit, deleteHabit, skipHabit, updateHabit } = useHabits();
  const { completeTask } = useGamification();
  const [isSkipDialogOpen, setIsSkipDialogOpen] = useState(false);
  const [skipReason, setSkipReason] = useState('');

  const today = new Date().toISOString().split('T')[0];
  const isCompleted = habit.completedDates.includes(today);
  const isSkipped = habit.skippedDates.some((s) => s.date === today);
  const progress = (habit.currentQuantity / habit.targetQuantity) * 100;

  const Icon = iconMap[habit.icon] || Target;

  const handleIncrement = () => {
    if (habit.currentQuantity < habit.targetQuantity) {
      incrementHabit(habit.id);
      if (habit.currentQuantity + 1 >= habit.targetQuantity) {
        completeTask();
      }
    }
  };

  const handleDecrement = () => {
    if (habit.currentQuantity > 0) {
      updateHabit({
        ...habit,
        currentQuantity: habit.currentQuantity - 1,
        completedDates: habit.completedDates.filter((d) => d !== today),
      });
    }
  };

  const handleSkip = () => {
    if (skipReason.trim()) {
      skipHabit(habit.id, skipReason);
      setSkipReason('');
      setIsSkipDialogOpen(false);
    }
  };

  return (
    <>
      <Card className={cn(
        'border-border/50 transition-all',
        isCompleted && 'bg-success/5 border-success/20',
        isSkipped && 'opacity-50'
      )}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-3">
              <div className={cn(
                'h-10 w-10 rounded-lg flex items-center justify-center',
                isCompleted ? 'bg-success/10' : 'bg-muted'
              )}>
                <Icon className={cn('h-5 w-5', isCompleted ? 'text-success' : 'text-muted-foreground')} />
              </div>
              <div>
                <h3 className={cn('font-medium', isCompleted && 'line-through text-muted-foreground')}>
                  {habit.title}
                </h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant="secondary" className={cn('text-xs', priorityColors[habit.priority])}>
                    {habit.priority}
                  </Badge>
                  {habit.streakCount > 0 && (
                    <span className="text-xs text-warning">🔥 {habit.streakCount}</span>
                  )}
                </div>
              </div>
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setIsSkipDialogOpen(true)}>
                  <SkipForward className="h-4 w-4 mr-2" />
                  Skip Today
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={() => deleteHabit(habit.id)}
                  className="text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Progress */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span>
                {habit.currentQuantity}/{habit.targetQuantity}
                {habit.unit && ` ${habit.unit}`}
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {/* Increment/Decrement */}
          {!isCompleted && !isSkipped && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <Button 
                variant="outline" 
                size="icon"
                onClick={handleDecrement}
                disabled={habit.currentQuantity === 0}
              >
                <Minus className="h-4 w-4" />
              </Button>
              <Button 
                variant="default"
                size="icon"
                onClick={handleIncrement}
                disabled={habit.currentQuantity >= habit.targetQuantity}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          )}

          {isSkipped && (
            <p className="text-sm text-muted-foreground text-center mt-4">
              Skipped: {habit.skippedDates.find((s) => s.date === today)?.reason}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Skip Dialog */}
      <Dialog open={isSkipDialogOpen} onOpenChange={setIsSkipDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Skip "{habit.title}"</DialogTitle>
            <DialogDescription>
              Why are you skipping this habit today?
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Reason</Label>
              <Input
                placeholder="e.g., Not feeling well, traveling..."
                value={skipReason}
                onChange={(e) => setSkipReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSkipDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSkip} disabled={!skipReason.trim()}>
              Skip Habit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
