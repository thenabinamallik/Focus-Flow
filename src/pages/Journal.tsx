import { useState, useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useJournal } from '@/contexts/JournalContext';
import { useGamification } from '@/contexts/GamificationContext';
import { Calendar, Search, Plus, Smile, Meh, Frown, Heart, Angry } from 'lucide-react';
import { cn } from '@/lib/utils';

const moodIcons = {
  great: { icon: Heart, color: 'text-success' },
  good: { icon: Smile, color: 'text-success' },
  neutral: { icon: Meh, color: 'text-warning' },
  bad: { icon: Frown, color: 'text-warning' },
  terrible: { icon: Angry, color: 'text-destructive' },
};

export default function Journal() {
  const { state, addEntry, updateEntry, getEntryByDate } = useJournal();
  const { addJournalEntry } = useGamification();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  
  const today = new Date().toISOString().split('T')[0];
  const todayEntry = getEntryByDate(today);
  
  const [content, setContent] = useState(todayEntry?.content || '');
  const [selectedMood, setSelectedMood] = useState<'great' | 'good' | 'neutral' | 'bad' | 'terrible' | undefined>(
    todayEntry?.mood
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(todayEntry?.tags || []);

  const filteredEntries = useMemo(() => {
    let entries = state.entries;
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      entries = entries.filter(
        (e) =>
          e.content.toLowerCase().includes(query) ||
          e.tags.some((t) => t.toLowerCase().includes(query))
      );
    }
    
    if (selectedTag) {
      entries = entries.filter((e) => e.tags.includes(selectedTag));
    }
    
    return entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [state.entries, searchQuery, selectedTag]);

  const handleSave = () => {
    if (!content.trim()) return;

    if (todayEntry) {
      updateEntry({
        ...todayEntry,
        content,
        mood: selectedMood,
        tags: selectedTags,
      });
    } else {
      addEntry({
        date: today,
        content,
        mood: selectedMood,
        tags: selectedTags,
      });
      addJournalEntry();
    }
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Journal</h1>
        <p className="text-muted-foreground mt-1">Reflect on your day and track your thoughts</p>
      </div>

      {/* Today's Entry */}
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Today's Entry
            </CardTitle>
            <span className="text-sm text-muted-foreground">
              {format(new Date(), 'EEEE, MMMM d')}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Mood Selection */}
          <div>
            <p className="text-sm font-medium mb-2">How are you feeling?</p>
            <div className="flex gap-2">
              {(Object.entries(moodIcons) as [keyof typeof moodIcons, typeof moodIcons[keyof typeof moodIcons]][]).map(
                ([mood, { icon: Icon, color }]) => (
                  <Button
                    key={mood}
                    variant={selectedMood === mood ? 'default' : 'outline'}
                    size="sm"
                    className="gap-1.5"
                    onClick={() => setSelectedMood(mood)}
                  >
                    <Icon className={cn('h-4 w-4', selectedMood === mood ? '' : color)} />
                    <span className="capitalize">{mood}</span>
                  </Button>
                )
              )}
            </div>
          </div>

          {/* Content */}
          <Textarea
            placeholder="What's on your mind today?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="min-h-[150px] resize-none"
          />

          {/* Tags */}
          <div>
            <p className="text-sm font-medium mb-2">Tags</p>
            <div className="flex flex-wrap gap-2">
              {state.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant={selectedTags.includes(tag) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </Badge>
              ))}
            </div>
          </div>

          <Button onClick={handleSave} disabled={!content.trim()}>
            {todayEntry ? 'Update Entry' : 'Save Entry'}
          </Button>
        </CardContent>
      </Card>

      {/* Past Entries */}
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search entries..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          {selectedTag && (
            <Button variant="ghost" size="sm" onClick={() => setSelectedTag(null)}>
              Clear filter
            </Button>
          )}
        </div>

        {/* Tag Filter */}
        <div className="flex flex-wrap gap-2">
          {state.tags.map((tag) => (
            <Badge
              key={tag}
              variant={selectedTag === tag ? 'default' : 'secondary'}
              className="cursor-pointer"
              onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
            >
              {tag}
            </Badge>
          ))}
        </div>

        {/* Entries List */}
        <div className="space-y-4">
          {filteredEntries.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-lg">
              <p className="text-muted-foreground">No journal entries yet</p>
              <p className="text-sm text-muted-foreground mt-1">
                Start writing to track your journey
              </p>
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const MoodIcon = entry.mood ? moodIcons[entry.mood].icon : null;
              const moodColor = entry.mood ? moodIcons[entry.mood].color : '';
              
              return (
                <Card key={entry.id} className="border-border/50">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {format(parseISO(entry.date), 'EEEE, MMMM d, yyyy')}
                        </span>
                        {MoodIcon && (
                          <MoodIcon className={cn('h-4 w-4', moodColor)} />
                        )}
                      </div>
                    </div>
                    <p className="text-muted-foreground whitespace-pre-wrap">
                      {entry.content}
                    </p>
                    {entry.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {entry.tags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
