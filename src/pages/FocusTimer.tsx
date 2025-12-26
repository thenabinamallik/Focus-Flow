import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTimer } from '@/contexts/TimerContext';
import { useHabits } from '@/contexts/HabitContext';
import { useGamification } from '@/contexts/GamificationContext';
import { Play, Pause, Square, RotateCcw, Clock, Target, History } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';

export default function FocusTimer() {
  const { 
    state, 
    startTimer, 
    pauseTimer, 
    resumeTimer, 
    stopTimer, 
    formatTime,
    getSessionsByHabit,
    getTotalFocusTime,
  } = useTimer();
  const { state: habitState } = useHabits();
  const { addFocusTime } = useGamification();

  const [customDuration, setCustomDuration] = useState(state.settings.defaultWorkDuration);
  const [selectedHabitId, setSelectedHabitId] = useState<string>('general');
  const [timerType, setTimerType] = useState<'focus' | 'break'>('focus');

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Add XP when session completes
  useEffect(() => {
    if (!state.isRunning && state.sessions.length > 0) {
      const lastSession = state.sessions[state.sessions.length - 1];
      if (lastSession.completed && lastSession.type === 'focus') {
        addFocusTime(lastSession.duration);
      }
    }
  }, [state.sessions.length]);

  const handleStart = () => {
    const habitId = selectedHabitId === 'general' ? undefined : selectedHabitId;
    startTimer(customDuration, timerType, habitId);
  };

  const handleReset = () => {
    stopTimer();
    setCustomDuration(state.settings.defaultWorkDuration);
  };

  const progress = state.isRunning 
    ? ((state.currentDuration * 60 - state.timeRemaining) / (state.currentDuration * 60)) * 100
    : 0;

  const recentSessions = state.sessions
    .filter((s) => s.completed && s.type === 'focus')
    .slice(-5)
    .reverse();

  const totalFocusMinutes = getTotalFocusTime();
  const totalHours = Math.floor(totalFocusMinutes / 60);
  const totalMins = totalFocusMinutes % 60;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Focus Timer</h1>
        <p className="text-muted-foreground mt-1">Stay focused and track your productive time</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Timer Card */}
        <Card className="border-border/50">
          <CardContent className="p-8">
            {/* Timer Display */}
            <div className="relative flex items-center justify-center mb-8">
              <div className="relative">
                {/* Background circle */}
                <svg className="w-64 h-64 transform -rotate-90">
                  <circle
                    cx="128"
                    cy="128"
                    r="120"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    className="text-muted"
                  />
                  <circle
                    cx="128"
                    cy="128"
                    r="120"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={2 * Math.PI * 120}
                    strokeDashoffset={2 * Math.PI * 120 * (1 - progress / 100)}
                    className={cn(
                      "transition-all duration-1000",
                      state.currentType === 'focus' ? 'text-success' : 'text-info'
                    )}
                    strokeLinecap="round"
                  />
                </svg>
                {/* Timer text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-5xl font-mono font-bold">
                    {formatTime(state.timeRemaining)}
                  </span>
                  <span className="text-sm text-muted-foreground mt-2 capitalize">
                    {state.isRunning ? `${state.currentType} Session` : 'Ready'}
                  </span>
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-4">
              {!state.isRunning ? (
                <Button size="lg" onClick={handleStart} className="gap-2">
                  <Play className="h-5 w-5" />
                  Start
                </Button>
              ) : (
                <>
                  {state.isPaused ? (
                    <Button size="lg" onClick={resumeTimer} className="gap-2">
                      <Play className="h-5 w-5" />
                      Resume
                    </Button>
                  ) : (
                    <Button size="lg" variant="outline" onClick={pauseTimer} className="gap-2">
                      <Pause className="h-5 w-5" />
                      Pause
                    </Button>
                  )}
                  <Button size="lg" variant="destructive" onClick={stopTimer} className="gap-2">
                    <Square className="h-5 w-5" />
                    Stop
                  </Button>
                </>
              )}
              <Button size="lg" variant="ghost" onClick={handleReset}>
                <RotateCcw className="h-5 w-5" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Settings Card */}
        <div className="space-y-6">
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Session Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Duration */}
              <div className="space-y-2">
                <Label>Duration (minutes)</Label>
                <Input
                  type="number"
                  min={1}
                  max={120}
                  value={customDuration}
                  onChange={(e) => setCustomDuration(Math.max(1, parseInt(e.target.value)))}
                  disabled={state.isRunning}
                />
              </div>

              {/* Session Type */}
              <div className="space-y-2">
                <Label>Session Type</Label>
                <Select
                  value={timerType}
                  onValueChange={(v) => setTimerType(v as 'focus' | 'break')}
                  disabled={state.isRunning}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="focus">Focus Session</SelectItem>
                    <SelectItem value="break">Break</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Link to Habit */}
              <div className="space-y-2">
                <Label>Link to Habit (optional)</Label>
                <Select
                  value={selectedHabitId}
                  onValueChange={setSelectedHabitId}
                  disabled={state.isRunning}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a habit" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General Focus Time</SelectItem>
                    {habitState.habits.map((habit) => (
                      <SelectItem key={habit.id} value={habit.id}>
                        {habit.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Quick Presets */}
              <div className="space-y-2">
                <Label>Quick Presets</Label>
                <div className="flex gap-2">
                  {[15, 25, 45, 60].map((mins) => (
                    <Button
                      key={mins}
                      variant={customDuration === mins ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setCustomDuration(mins)}
                      disabled={state.isRunning}
                    >
                      {mins}m
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stats Card */}
          <Card className="border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Total Focus Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">
                {totalHours}h {totalMins}m
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                across {state.sessions.filter((s) => s.completed && s.type === 'focus').length} sessions
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Sessions */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <History className="h-5 w-5" />
            Recent Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentSessions.length === 0 ? (
            <p className="text-muted-foreground text-center py-4">
              No focus sessions yet. Start your first session!
            </p>
          ) : (
            <div className="space-y-3">
              {recentSessions.map((session) => {
                const habit = habitState.habits.find((h) => h.id === session.habitId);
                return (
                  <div
                    key={session.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-success/10 flex items-center justify-center">
                        <Target className="h-5 w-5 text-success" />
                      </div>
                      <div>
                        <p className="font-medium">
                          {habit?.title || 'General Focus'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {format(parseISO(session.startTime), 'MMM d, h:mm a')}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-medium">
                      {session.duration} min
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
