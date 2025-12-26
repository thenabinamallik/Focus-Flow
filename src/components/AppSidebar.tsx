import { 
  LayoutDashboard, 
  CheckSquare, 
  BookOpen, 
  Timer, 
  Trophy, 
  Settings,
  Menu,
  X,
  LogIn,
  LogOut,
  User,
  Cloud,
  CloudOff
} from 'lucide-react';
import { NavLink } from '@/components/NavLink';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useSettings } from '@/contexts/SettingsContext';
import { useNavigate } from 'react-router-dom';

const navItems = [
  { title: 'Dashboard', url: '/', icon: LayoutDashboard },
  { title: 'Tasks', url: '/tasks', icon: CheckSquare },
  { title: 'Journal', url: '/journal', icon: BookOpen },
  { title: 'Focus Timer', url: '/timer', icon: Timer },
  { title: 'Achievements', url: '/achievements', icon: Trophy },
  { title: 'Settings', url: '/settings', icon: Settings },
];

export function AppSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const handleAuthClick = () => {
    if (user) {
      signOut();
    } else {
      navigate('/auth');
    }
    setIsOpen(false);
  };

  return (
    <>
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 md:hidden"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Overlay for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-card transition-transform duration-300 md:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo */}
          <div className="flex h-16 items-center border-b border-border px-6">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-foreground flex items-center justify-center">
                <CheckSquare className="h-5 w-5 text-background" />
              </div>
              <span className="text-xl font-semibold tracking-tight">HabitFlow</span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-3 py-4">
            {navItems.map((item) => (
              <NavLink
                key={item.url}
                to={item.url}
                end={item.url === '/'}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                activeClassName="bg-accent text-foreground font-medium"
                onClick={() => setIsOpen(false)}
              >
                <item.icon className="h-5 w-5" />
                <span>{item.title}</span>
              </NavLink>
            ))}
          </nav>

          {/* User section */}
          <div className="border-t border-border p-4 space-y-3">
            {/* Sync status */}
            <div className="flex items-center gap-2 px-2 text-xs text-muted-foreground">
              {user && settings.cloudSyncEnabled ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-success" />
                  <span>Cloud sync enabled</span>
                </>
              ) : (
                <>
                  <CloudOff className="h-3.5 w-3.5" />
                  <span>Local storage only</span>
                </>
              )}
            </div>

            {/* User info or sign in */}
            {user ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 px-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm truncate">{user.email}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                  onClick={handleAuthClick}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={handleAuthClick}
              >
                <LogIn className="h-4 w-4 mr-2" />
                Sign In for Cloud Sync
              </Button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
