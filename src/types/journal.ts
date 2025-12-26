export interface JournalEntry {
  id: string;
  date: string; // ISO date string (YYYY-MM-DD)
  content: string;
  tags: string[];
  mood?: 'great' | 'good' | 'neutral' | 'bad' | 'terrible';
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_TAGS = [
  '#wins',
  '#struggles', 
  '#motivation',
  '#gratitude',
  '#goals',
  '#reflection',
  '#learning',
  '#health',
];
