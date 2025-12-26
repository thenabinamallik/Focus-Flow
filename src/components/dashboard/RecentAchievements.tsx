import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useGamification } from '@/contexts/GamificationContext';
import { ACHIEVEMENTS } from '@/types/gamification';
import { Trophy, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

export function RecentAchievements() {
  const { state } = useGamification();

  // Get last 4 unlocked achievements
  const recentUnlocked = ACHIEVEMENTS
    .filter((a) => state.unlockedAchievements.includes(a.id))
    .slice(-4)
    .reverse();

  // Get next achievements to unlock
  const nextToUnlock = ACHIEVEMENTS
    .filter((a) => !state.unlockedAchievements.includes(a.id))
    .slice(0, 4 - recentUnlocked.length);

  const displayAchievements = [...recentUnlocked, ...nextToUnlock];

  return (
    <Card className="border-border/50 h-fit">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Trophy className="h-5 w-5 text-achievement" />
            Achievements
          </CardTitle>
          <Link 
            to="/achievements" 
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            View all
          </Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {displayAchievements.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">
            Start completing habits to earn achievements!
          </p>
        ) : (
          displayAchievements.map((achievement) => {
            const isUnlocked = state.unlockedAchievements.includes(achievement.id);
            
            return (
              <div
                key={achievement.id}
                className={cn(
                  'flex items-center gap-3 p-3 rounded-lg',
                  isUnlocked ? 'bg-success/10' : 'bg-muted/50'
                )}
              >
                <span className={cn('text-2xl', !isUnlocked && 'grayscale opacity-50')}>
                  {achievement.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={cn('font-medium truncate', !isUnlocked && 'text-muted-foreground')}>
                      {achievement.name}
                    </span>
                    {!isUnlocked && <Lock className="h-3 w-3 text-muted-foreground" />}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {achievement.description}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
