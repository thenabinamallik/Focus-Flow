import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useGamification } from '@/contexts/GamificationContext';
import { ACHIEVEMENTS } from '@/types/gamification';
import { Trophy, Lock, CheckCircle, Flame, Target, Zap, Clock, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

const typeIcons = {
  streak: Flame,
  tasks: Target,
  xp: Zap,
  focus: Clock,
  journal: BookOpen,
};

export default function Achievements() {
  const { state, getProgress } = useGamification();
  const { level, rank, xp } = getProgress();

  const unlockedCount = state.unlockedAchievements.length;
  const totalCount = ACHIEVEMENTS.length;
  const progressPercentage = Math.round((unlockedCount / totalCount) * 100);

  const getAchievementProgress = (achievement: typeof ACHIEVEMENTS[0]) => {
    switch (achievement.type) {
      case 'streak':
        return Math.min((state.longestStreak / achievement.requirement) * 100, 100);
      case 'tasks':
        return Math.min((state.totalTasksCompleted / achievement.requirement) * 100, 100);
      case 'xp':
        return Math.min((state.xp / achievement.requirement) * 100, 100);
      default:
        return 0;
    }
  };

  const getAchievementCurrentValue = (achievement: typeof ACHIEVEMENTS[0]) => {
    switch (achievement.type) {
      case 'streak':
        return state.longestStreak;
      case 'tasks':
        return state.totalTasksCompleted;
      case 'xp':
        return state.xp;
      default:
        return 0;
    }
  };

  const groupedAchievements = ACHIEVEMENTS.reduce((acc, achievement) => {
    if (!acc[achievement.type]) {
      acc[achievement.type] = [];
    }
    acc[achievement.type].push(achievement);
    return acc;
  }, {} as Record<string, typeof ACHIEVEMENTS>);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Achievements</h1>
        <p className="text-muted-foreground mt-1">Track your milestones and earn badges</p>
      </div>

      {/* Overview Card */}
      <Card className="border-border/50 bg-gradient-to-br from-achievement/5 to-transparent">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-achievement/10 flex items-center justify-center">
                <Trophy className="h-8 w-8 text-achievement" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{rank}</h2>
                <p className="text-muted-foreground">Level {level} · {xp.toLocaleString()} XP</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold">{unlockedCount}/{totalCount}</p>
              <p className="text-sm text-muted-foreground">Achievements</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Overall Progress</span>
              <span>{progressPercentage}%</span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Achievement Categories */}
      {Object.entries(groupedAchievements).map(([type, achievements]) => {
        const TypeIcon = typeIcons[type as keyof typeof typeIcons] || Target;
        
        return (
          <div key={type} className="space-y-4">
            <div className="flex items-center gap-2">
              <TypeIcon className="h-5 w-5 text-muted-foreground" />
              <h3 className="text-lg font-semibold capitalize">{type} Achievements</h3>
            </div>
            
            <div className="grid gap-4 sm:grid-cols-2">
              {achievements.map((achievement) => {
                const isUnlocked = state.unlockedAchievements.includes(achievement.id);
                const progress = getAchievementProgress(achievement);
                const currentValue = getAchievementCurrentValue(achievement);
                
                return (
                  <Card
                    key={achievement.id}
                    className={cn(
                      "border-border/50 transition-all",
                      isUnlocked && "bg-success/5 border-success/20"
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        <div
                          className={cn(
                            "text-4xl flex-shrink-0",
                            !isUnlocked && "grayscale opacity-50"
                          )}
                        >
                          {achievement.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium truncate">{achievement.name}</h4>
                            {isUnlocked ? (
                              <CheckCircle className="h-4 w-4 text-success flex-shrink-0" />
                            ) : (
                              <Lock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-0.5">
                            {achievement.description}
                          </p>
                          {!isUnlocked && (
                            <div className="mt-3 space-y-1">
                              <div className="flex justify-between text-xs text-muted-foreground">
                                <span>{currentValue.toLocaleString()}</span>
                                <span>{achievement.requirement.toLocaleString()}</span>
                              </div>
                              <Progress value={progress} className="h-1.5" />
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
