import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useHabits } from '@/contexts/HabitContext';
import { HabitFrequency, HabitIcon, HabitPriority } from '@/types/habit';
import { 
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

const icons: { value: HabitIcon; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'target', icon: Target },
  { value: 'activity', icon: Activity },
  { value: 'book', icon: Book },
  { value: 'coffee', icon: Coffee },
  { value: 'dumbbell', icon: Dumbbell },
  { value: 'heart', icon: Heart },
  { value: 'moon', icon: Moon },
  { value: 'sun', icon: Sun },
  { value: 'zap', icon: Zap },
  { value: 'droplet', icon: Droplet },
  { value: 'brain', icon: Brain },
  { value: 'music', icon: Music },
  { value: 'pencil', icon: Pencil },
  { value: 'smile', icon: Smile },
  { value: 'star', icon: Star },
];

interface AddHabitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultFrequency?: HabitFrequency;
}

export function AddHabitDialog({ open, onOpenChange, defaultFrequency = 'daily' }: AddHabitDialogProps) {
  const { addHabit } = useHabits();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState<HabitIcon>('target');
  const [frequency, setFrequency] = useState<HabitFrequency>(defaultFrequency);
  const [targetQuantity, setTargetQuantity] = useState(1);
  const [unit, setUnit] = useState('');
  const [priority, setPriority] = useState<HabitPriority>('medium');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderTime, setReminderTime] = useState('09:00');

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setIcon('target');
    setFrequency(defaultFrequency);
    setTargetQuantity(1);
    setUnit('');
    setPriority('medium');
    setReminderEnabled(false);
    setReminderTime('09:00');
  };

  const handleSubmit = () => {
    if (!title.trim()) return;

    addHabit({
      title: title.trim(),
      description: description.trim() || undefined,
      icon,
      frequency,
      targetQuantity,
      currentQuantity: 0,
      unit: unit.trim() || undefined,
      priority,
      reminderEnabled,
      reminderTime: reminderEnabled ? reminderTime : undefined,
    });

    resetForm();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Habit</DialogTitle>
          <DialogDescription>
            Create a new habit to track. Set a target and stay consistent.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              placeholder="e.g., Drink water, Exercise, Read..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Optional description..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="resize-none"
              rows={2}
            />
          </div>

          {/* Icon Selection */}
          <div className="space-y-2">
            <Label>Icon</Label>
            <div className="flex flex-wrap gap-2">
              {icons.map(({ value, icon: IconComponent }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setIcon(value)}
                  className={cn(
                    'h-10 w-10 rounded-lg flex items-center justify-center transition-colors',
                    icon === value
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted hover:bg-accent'
                  )}
                >
                  <IconComponent className="h-5 w-5" />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Frequency */}
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select value={frequency} onValueChange={(v) => setFrequency(v as HabitFrequency)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority */}
            <div className="space-y-2">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as HabitPriority)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Target Quantity */}
            <div className="space-y-2">
              <Label htmlFor="target">Target Quantity</Label>
              <Input
                id="target"
                type="number"
                min={1}
                value={targetQuantity}
                onChange={(e) => setTargetQuantity(Math.max(1, parseInt(e.target.value)))}
              />
            </div>

            {/* Unit */}
            <div className="space-y-2">
              <Label htmlFor="unit">Unit (optional)</Label>
              <Input
                id="unit"
                placeholder="e.g., glasses, pages, mins"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!title.trim()}>
            Add Habit
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
