import type { StudyState } from '../types';

export const STORAGE_KEY = 'chemdent_studio_v4';
const LEGACY_KEY = 'chemdent_quest_pro_v3';

export const DEFAULT_STATE: StudyState = {
  theme: 'light',
  activeChapterTab: 'ch2',
  xp: 0,
  curStreak: 0,
  bestStreak: 0,
  answered: {},
  mistakes: {},
  bookmarks: {},
  notes: {},
  mistakeGrad: 2,
  sectionProgress: {},
  fcKnown: {},
  examHistory: [],
  customChapters: [],
};

export function createDefaultState(): StudyState {
  return JSON.parse(JSON.stringify(DEFAULT_STATE)) as StudyState;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

export function sanitizeStudyState(raw: unknown): StudyState {
  if (!isPlainObject(raw)) {
    throw new Error('Invalid study state payload');
  }

  const parsed = raw as Partial<StudyState> & {
    activeTab?: string;
    questProgress?: Record<string, { done?: boolean; bestAcc?: number }>;
  };

  const base = createDefaultState();
  const migratedSectionProgress: StudyState['sectionProgress'] = isPlainObject(
    parsed.sectionProgress
  )
    ? { ...(parsed.sectionProgress as StudyState['sectionProgress']) }
    : {};

  if (isPlainObject(parsed.questProgress)) {
    for (const [k, v] of Object.entries(parsed.questProgress)) {
      if (!migratedSectionProgress[k] && isPlainObject(v)) {
        migratedSectionProgress[k] = {
          completed: Boolean(v.done),
          bestAcc: typeof v.bestAcc === 'number' ? v.bestAcc : 0,
          attempts: v.done ? 1 : 0,
        };
      }
    }
  }

  const safeCustomChapters = Array.isArray(parsed.customChapters)
    ? parsed.customChapters.filter(
        (c) =>
          isPlainObject(c) &&
          typeof c.id === 'string' &&
          typeof c.code === 'string' &&
          typeof c.title === 'string' &&
          Array.isArray(c.sections) &&
          Array.isArray(c.questions)
      )
    : [];

  return {
    ...base,
    theme: parsed.theme === 'dark' ? 'dark' : 'light',
    activeChapterTab:
      typeof parsed.activeChapterTab === 'string' && parsed.activeChapterTab.trim()
        ? parsed.activeChapterTab
        : typeof parsed.activeTab === 'string' && parsed.activeTab.trim()
        ? parsed.activeTab
        : 'ch2',
    xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, parsed.xp) : 0,
    curStreak:
      typeof parsed.curStreak === 'number' && Number.isFinite(parsed.curStreak)
        ? Math.max(0, parsed.curStreak)
        : 0,
    bestStreak:
      typeof parsed.bestStreak === 'number' && Number.isFinite(parsed.bestStreak)
        ? Math.max(0, parsed.bestStreak)
        : 0,
    answered: isPlainObject(parsed.answered)
      ? (parsed.answered as StudyState['answered'])
      : {},
    mistakes: isPlainObject(parsed.mistakes)
      ? (parsed.mistakes as StudyState['mistakes'])
      : {},
    bookmarks: isPlainObject(parsed.bookmarks)
      ? (parsed.bookmarks as StudyState['bookmarks'])
      : {},
    notes: isPlainObject(parsed.notes)
      ? (parsed.notes as StudyState['notes'])
      : {},
    mistakeGrad: parsed.mistakeGrad === 1 ? 1 : 2,
    sectionProgress: migratedSectionProgress,
    fcKnown: isPlainObject(parsed.fcKnown)
      ? (parsed.fcKnown as StudyState['fcKnown'])
      : {},
    examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
    customChapters: safeCustomChapters as StudyState['customChapters'],
  };
}

export function loadStudyState(): { state: StudyState; storageOk: boolean } {
  try {
    const testKey = '__chemdent_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);

    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_KEY);
    if (!raw) {
      return { state: createDefaultState(), storageOk: true };
    }
    const parsed: unknown = JSON.parse(raw);
    return { state: sanitizeStudyState(parsed), storageOk: true };
  } catch {
    return { state: createDefaultState(), storageOk: false };
  }
}

export function saveStudyState(state: StudyState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
