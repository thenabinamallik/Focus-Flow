import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useHabits } from '@/contexts/HabitContext';
import { HabitCard } from '@/components/tasks/HabitCard';
import { AddHabitDialog } from '@/components/tasks/AddHabitDialog';
import { HabitFrequency } from '@/types/habit';

export default function Tasks() {
  const { state, getHabitsByFrequency } = useHabits();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<HabitFrequency>('daily');

  const dailyHabits = getHabitsByFrequency('daily');
  const weeklyHabits = getHabitsByFrequency('weekly');
  const monthlyHabits = getHabitsByFrequency('monthly');

  const getHabitsForTab = (tab: HabitFrequency) => {
    switch (tab) {
      case 'daily': return dailyHabits;
      case 'weekly': return weeklyHabits;
      case 'monthly': return monthlyHabits;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Habits</h1>
          <p className="text-muted-foreground mt-1">Manage your daily, weekly, and monthly habits</p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Habit
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as HabitFrequency)}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="daily">
            Daily ({dailyHabits.length})
          </TabsTrigger>
          <TabsTrigger value="weekly">
            Weekly ({weeklyHabits.length})
          </TabsTrigger>
          <TabsTrigger value="monthly">
            Monthly ({monthlyHabits.length})
          </TabsTrigger>
        </TabsList>

        {(['daily', 'weekly', 'monthly'] as const).map((frequency) => (
          <TabsContent key={frequency} value={frequency} className="mt-6">
            {getHabitsForTab(frequency).length === 0 ? (
              <div className="text-center py-12 border border-dashed border-border rounded-lg">
                <p className="text-muted-foreground">No {frequency} habits yet</p>
                <Button 
                  variant="link" 
                  className="mt-2"
                  onClick={() => setIsAddDialogOpen(true)}
                >
                  Add your first {frequency} habit
                </Button>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {getHabitsForTab(frequency).map((habit) => (
                  <HabitCard key={habit.id} habit={habit} />
                ))}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <AddHabitDialog 
        open={isAddDialogOpen} 
        onOpenChange={setIsAddDialogOpen}
        defaultFrequency={activeTab}
      />
    </div>
  );
}
