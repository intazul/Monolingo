export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type IllustrationKey =
  | 'greetings'
  | 'cafe'
  | 'directions'
  | 'market'
  | 'office';

export interface DialogueTurn {
  id: string;
  speaker: string;
  role: 'You' | 'Partner';
  native: string;
  phonetic: string;
  english: string;
  wordBreakdown?: {w: string; m: string}[];
  tip?: string;
}

export interface DialogueScene {
  id: string;
  title: string;
  context: string;
  illustration: IllustrationKey;
  turns: DialogueTurn[];
}

export interface FlashcardItem {
  id: string;
  term: string;
  phonetic: string;
  translation: string;
  partOfSpeech: string;
  exampleNative: string;
  examplePhonetic: string;
  exampleEnglish: string;
  illustration: IllustrationKey;
  usageNote: string;
}

export type QuizType = 'choice' | 'listening' | 'fill';

export interface QuizQuestion {
  id: string;
  type: QuizType;
  prompt: string;
  audioText?: string;
  audioPhonetic?: string;
  sentenceWithBlank?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PronunciationDrill {
  id: string;
  phrase: string;
  phonetic: string;
  english: string;
  articulationTip: string;
}

export interface LevelModule {
  level: CEFRLevel;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  dialogue: DialogueScene;
  flashcards: FlashcardItem[];
  quiz: QuizQuestion[];
  pronunciationDrills: PronunciationDrill[];
}

export interface LanguageCourse {
  id: string;
  name: string;
  nativeName: string;
  family: string;
  script: string;
  speechLang: string;
  rtl?: boolean;
  packSizeKB: number;
  greeting: string;
  greetingPhonetic: string;
  greetingEnglish: string;
  summary: string;
  modules: Record<CEFRLevel, LevelModule>;
}

export interface FlashcardProgress {
  status: 'new' | 'learning' | 'mastered';
  reviews: number;
  lastReviewedAt: number;
}

export interface QuizResultRecord {
  courseId: string;
  level: CEFRLevel;
  score: number;
  total: number;
  completedAt: number;
}

export interface ReminderSettings {
  enabled: boolean;
  time: string; // HH:mm 24h
  dailyGoalXP: number;
  lastNotifiedDate: string | null;
}

export interface BlendPreset {
  id: string;
  name: string;
  courseIds: string[];
}

export interface UserProgressState {
  activeCourseId: string;
  activeLevel: CEFRLevel;
  streakDays: number;
  lastPracticeDate: string | null;
  practiceDates: string[]; // YYYY-MM-DD
  todayXP: number;
  todayDate: string;
  totalXP: number;
  minutesStudied: number;
  completedDialogues: string[]; // `${courseId}:${level}`
  completedCheckpoints: string[]; // `${courseId}:${level}:${checkpointKind}`
  completedPronunciations: string[]; // drill id
  lessonStars?: Record<string, number>; // `${courseId}:L${lessonNumber}` -> 1..3
  completedSideQuests?: string[]; // `${courseId}:SQ${unitNumber}`
  blendCourseIds?: string[]; // 2+ languages learned simultaneously
  blendEnabled?: boolean;
  blendPresets?: BlendPreset[]; // Saved favorite language combos
  blendCompletedIds?: string[]; // `${courseId}:L${stopNumber}` completed via Blend Mode
  dailyPace?: 'baby' | 'steady' | 'deep'; // 2 / 4 / 6 words per round
  trickyItemIds?: string[]; // `${courseId}::${term}` missed words for targeted review
  lastBackupDate?: string | null; // YYYY-MM-DD of last JSON backup export
  showPhonetics?: boolean; // Reading guide toggle moved to Settings
  lessonFontScale?: 'sm' | 'md' | 'lg'; // Lesson text size moved to Settings
  flashcards: Record<string, FlashcardProgress>; // key: `${courseId}:${level}:${cardId}`
  quizHistory: QuizResultRecord[];
  reminders: ReminderSettings;
  theme: 'light' | 'dark';
}
