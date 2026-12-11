export type DifficultyLevel = 'nb' | 'hieu' | 'vd';

export interface SectionData {
  id: string;
  name: string;
  range: string;
  estMin: number;
  bullets: string[];
  formulas: string[];
  dentalLink: string;
}

export interface QuestionData {
  id: number;
  sec: string;
  lvl: DifficultyLevel;
  q: string;
  o: [string, string, string, string] | string[];
  a: number;
  e: string;
  w: string[];
  t: string;
}

export interface FormulaData {
  code: string;
  group: string;
  name: string;
  expr: string;
  note: string;
}

export interface DentalMapData {
  title: string;
  theory: string;
  clinic: string;
}

export interface FlashcardData {
  id: string;
  sec: string;
  front: string;
  back: string;
}

export interface ChapterData {
  id: string;
  code: string;
  shortTitle: string;
  title: string;
  description: string;
  commonData: string;
  sections: SectionData[];
  questions: QuestionData[];
  formulas: FormulaData[];
  dentalMap: DentalMapData[];
  flashcards: FlashcardData[];
}

export interface AnsweredRecord {
  ok: boolean;
  lastOpt: number;
  updatedAt?: number;
}

export interface MistakeRecord {
  chapId: string;
  qId: number;
  sec: string;
  wrongCount: number;
  lastWrong: number;
  consecutiveOk: number;
  at: number;
}

export interface SectionProgressRecord {
  completed: boolean;
  bestAcc: number;
  attempts: number;
}

export interface ExamHistoryRecord {
  date: string;
  label: string;
  correct: number;
  total: number;
  score10: string;
}

export interface StudyState {
  theme: 'light' | 'dark';
  activeChapterTab: string;
  xp: number;
  curStreak: number;
  bestStreak: number;
  answered: Record<string, AnsweredRecord>;
  mistakes: Record<string, MistakeRecord>;
  bookmarks: Record<string, boolean>;
  notes: Record<string, string>;
  mistakeGrad: 1 | 2;
  sectionProgress: Record<string, SectionProgressRecord>;
  fcKnown: Record<string, boolean>;
  examHistory: ExamHistoryRecord[];
  customChapters: ChapterData[];
}

export type AppView =
  | 'donate'
  | 'home'
  | 'theory'
  | 'study'
  | 'lab'
  | 'flashcards'
  | 'formulas'
  | 'mistakes'
  | 'exam';

export interface StudyItem {
  chapId: string;
  q: QuestionData;
}
