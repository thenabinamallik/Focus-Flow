import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useHabits } from '@/contexts/HabitContext';
import { useGamification } from '@/contexts/GamificationContext';
import { useTimer } from '@/contexts/TimerContext';
import { Flame, Target, Zap, Trophy, Clock, TrendingUp } from 'lucide-react';
import { StreakCalendar } from '@/components/dashboard/StreakCalendar';
import { TodayHabits } from '@/components/dashboard/TodayHabits';
import { RecentAchievements } from '@/components/dashboard/RecentAchievements';
import { WeeklyChart } from '@/components/dashboard/WeeklyChart';

export default function Dashboard() {
  const { state: habitState, getTodayProgress } = useHabits();
  const { state: gamificationState, getProgress } = useGamification();
  const { getTodayFocusTime, getTotalFocusTime } = useTimer();

  const todayProgress = getTodayProgress();
  const { xp, level, rank, xpForNextLevel, currentLevelXp } = getProgress();
  const todayFocusMinutes = getTodayFocusTime();
  const totalFocusMinutes = getTotalFocusTime();

  const stats = [
    {
      title: 'Current Streak',
      value: `${gamificationState.currentStreak} days`,
      icon: Flame,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
    },
    {
      title: 'Today\'s Progress',
      value: `${todayProgress.percentage}%`,
      subtitle: `${todayProgress.completed}/${todayProgress.total} habits`,
      icon: Target,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      title: 'Level & XP',
      value: `Level ${level}`,
      subtitle: `${xp.toLocaleString()} XP · ${rank}`,
      icon: Zap,
      color: 'text-info',
      bgColor: 'bg-info/10',
    },
    {
      title: 'Focus Time',
      value: `${todayFocusMinutes} min`,
      subtitle: `${Math.floor(totalFocusMinutes / 60)}h total`,
      icon: Clock,
      color: 'text-achievement',
      bgColor: 'bg-achievement/10',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Track your progress and stay motivated</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="border-border/50">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold mt-1">{stat.value}</p>
                  {stat.subtitle && (
                    <p className="text-xs text-muted-foreground mt-0.5">{stat.subtitle}</p>
                  )}
                </div>
                <div className={`p-2.5 rounded-lg ${stat.bgColor}`}>
                  <stat.icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* XP Progress */}
      <Card className="border-border/50">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-achievement" />
              <span className="font-medium">Level {level} Progress</span>
            </div>
            <span className="text-sm text-muted-foreground">
              {currentLevelXp} / {xpForNextLevel} XP
            </span>
          </div>
          <Progress 
            value={(currentLevelXp / xpForNextLevel) * 100} 
            className="h-2"
          />
        </CardContent>
      </Card>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Today's Habits */}
        <div className="lg:col-span-2">
          <TodayHabits />
        </div>

        {/* Recent Achievements */}
        <div>
          <RecentAchievements />
        </div>
      </div>

      {/* Charts and Calendar */}
      <div className="grid gap-6 lg:grid-cols-2">
        <WeeklyChart />
        <StreakCalendar />
      </div>
    </div>
  );
}
