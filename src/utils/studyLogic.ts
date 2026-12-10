import type { ChapterData, QuestionData, StudyState } from '../types';

export function qKey(chapId: string, qId: number): string {
  return `${chapId}::${qId}`;
}

export function shuffleArray<T>(arr: T[], rng: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

export function getLevelInfo(xp: number): { level: number; inLv: number; need: number; pct: number } {
  const safeXp = Math.max(0, xp || 0);
  const need = 150;
  const level = Math.floor(safeXp / need) + 1;
  const inLv = safeXp % need;
  return { level, inLv, need, pct: Math.round((inLv / need) * 100) };
}

export function getChapterMastery(
  chap: ChapterData,
  answered: StudyState['answered']
): { correct: number; attempted: number; total: number; pct: number } {
  const total = chap.questions.length;
  let correct = 0;
  let attempted = 0;
  for (const q of chap.questions) {
    const rec = answered[qKey(chap.id, q.id)];
    if (rec) {
      attempted++;
      if (rec.ok) correct++;
    }
  }
  return {
    correct,
    attempted,
    total,
    pct: total > 0 ? Math.round((correct / total) * 100) : 0,
  };
}

export function getSectionMastery(
  chap: ChapterData,
  secId: string,
  answered: StudyState['answered']
): { correct: number; attempted: number; total: number; pct: number } {
  const qs = chap.questions.filter((q) => q.sec === secId);
  const total = qs.length;
  let correct = 0;
  let attempted = 0;
  for (const q of qs) {
    const rec = answered[qKey(chap.id, q.id)];
    if (rec) {
      attempted++;
      if (rec.ok) correct++;
    }
  }
  return {
    correct,
    attempted,
    total,
    pct: total > 0 ? Math.round((correct / total) * 100) : 0,
  };
}

export function getOverallMastery(
  chapters: ChapterData[],
  answered: StudyState['answered']
): { correct: number; attempted: number; total: number; pct: number } {
  let correct = 0;
  let attempted = 0;
  let total = 0;
  for (const chap of chapters) {
    const m = getChapterMastery(chap, answered);
    correct += m.correct;
    attempted += m.attempted;
    total += m.total;
  }
  return {
    correct,
    attempted,
    total,
    pct: total > 0 ? Math.round((correct / total) * 100) : 0,
  };
}

export interface WeakSectionInfo {
  chapId: string;
  chapCode: string;
  secId: string;
  secName: string;
  pct: number;
  mistakeCount: number;
}

export function getRecommendedSection(
  chapters: ChapterData[],
  state: StudyState
): WeakSectionInfo | null {
  const candidates: WeakSectionInfo[] = [];
  for (const chap of chapters) {
    for (const sec of chap.sections) {
      const m = getSectionMastery(chap, sec.id, state.answered);
      let mistakeCount = 0;
      for (const mk of Object.values(state.mistakes)) {
        if (mk.chapId === chap.id && mk.sec === sec.id) mistakeCount++;
      }
      candidates.push({
        chapId: chap.id,
        chapCode: chap.code,
        secId: sec.id,
        secName: sec.name,
        pct: m.pct,
        mistakeCount,
      });
    }
  }
  if (!candidates.length) return null;
  // Prioritize sections with mistakes first, then lowest mastery percentage
  candidates.sort((a, b) => {
    if (b.mistakeCount !== a.mistakeCount) return b.mistakeCount - a.mistakeCount;
    return a.pct - b.pct;
  });
  return candidates[0];
}

export interface ApplyAnswerResult {
  nextState: StudyState;
  ok: boolean;
  gainedXp: number;
  graduatedFromMistakes: boolean;
}

export function applyAnswer(
  prevState: StudyState,
  chapId: string,
  q: QuestionData,
  chosenIdx: number,
  isMistakeMode: boolean,
  now: number = Date.now()
): ApplyAnswerResult {
  const k = qKey(chapId, q.id);
  const ok = chosenIdx === q.a;
  let gainedXp = 0;
  let graduatedFromMistakes = false;

  const nextAnswered = {
    ...prevState.answered,
    [k]: { ok, lastOpt: chosenIdx, updatedAt: now },
  };
  const nextMistakes = { ...prevState.mistakes };
  let nextXp = prevState.xp || 0;
  let nextCurStreak = prevState.curStreak || 0;
  let nextBestStreak = prevState.bestStreak || 0;

  if (ok) {
    gainedXp = isMistakeMode ? 5 : 10;
    nextXp += gainedXp;
    nextCurStreak += 1;
    if (nextCurStreak > nextBestStreak) nextBestStreak = nextCurStreak;

    if (nextMistakes[k]) {
      const updatedConsecutive = (nextMistakes[k].consecutiveOk || 0) + 1;
      if (updatedConsecutive >= (prevState.mistakeGrad || 2)) {
        delete nextMistakes[k];
        graduatedFromMistakes = true;
      } else {
        nextMistakes[k] = {
          ...nextMistakes[k],
          consecutiveOk: updatedConsecutive,
        };
      }
    }
  } else {
    nextCurStreak = 0;
    const prev = nextMistakes[k] || {
      chapId,
      qId: q.id,
      sec: q.sec,
      wrongCount: 0,
      lastWrong: chosenIdx,
      consecutiveOk: 0,
      at: now,
    };
    nextMistakes[k] = {
      ...prev,
      wrongCount: prev.wrongCount + 1,
      lastWrong: chosenIdx,
      consecutiveOk: 0,
      at: now,
    };
  }

  return {
    nextState: {
      ...prevState,
      xp: nextXp,
      curStreak: nextCurStreak,
      bestStreak: nextBestStreak,
      answered: nextAnswered,
      mistakes: nextMistakes,
    },
    ok,
    gainedXp,
    graduatedFromMistakes,
  };
}

export interface BadgeInfo {
  id: string;
  name: string;
  desc: string;
  earned: boolean;
}

export function getBadges(chapters: ChapterData[], state: StudyState): BadgeInfo[] {
  const completedSections = Object.values(state.sectionProgress).filter((p) => p && p.completed).length;
  const mistakeCount = Object.keys(state.mistakes).length;
  const answeredCount = Object.keys(state.answered).length;
  const ch2 = chapters.find((c) => c.id === 'ch2');
  const ch3 = chapters.find((c) => c.id === 'ch3');
  const m2 = ch2 ? getChapterMastery(ch2, state.answered) : { pct: 0 };
  const m3 = ch3 ? getChapterMastery(ch3, state.answered) : { pct: 0 };

  return [
    {
      id: 'first-sec',
      name: 'Khởi động vững vàng',
      desc: 'Hoàn thành 1 chuyên đề đầu tiên',
      earned: completedSections >= 1,
    },
    {
      id: 'streak-5',
      name: 'Chuỗi 5 câu chính xác',
      desc: 'Trả lời đúng 5 câu liên tiếp',
      earned: (state.bestStreak || 0) >= 5,
    },
    {
      id: 'clean-mistakes',
      name: 'Sạch sổ câu sai',
      desc: 'Không còn câu sai sau khi luyện ≥ 5 câu',
      earned: mistakeCount === 0 && answeredCount >= 5,
    },
    {
      id: 'master-ch2',
      name: 'Làm chủ Chương 2',
      desc: 'Đạt 100% độ chính xác Chương 2',
      earned: m2.pct === 100,
    },
    {
      id: 'master-ch3',
      name: 'Làm chủ Chương 3',
      desc: 'Đạt 100% độ chính xác Chương 3',
      earned: m3.pct === 100,
    },
  ];
}

export function encodeSaveCode(obj: StudyState): string {
  const json = JSON.stringify(obj);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export function decodeSaveCode(code: string): Partial<StudyState> {
  const bin = atob(code.trim());
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json) as Partial<StudyState>;
}

export function validateImportedChapter(raw: unknown): { ok: true; chapter: ChapterData } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Dữ liệu JSON phải là một đối tượng hợp lệ.' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) {
    return { ok: false, error: 'Thiếu trường "id" (chuỗi định danh chương).' };
  }
  if (typeof obj.code !== 'string' || !obj.code.trim()) {
    return { ok: false, error: 'Thiếu trường "code" (VD: "Chương 4").' };
  }
  if (typeof obj.title !== 'string' || !obj.title.trim()) {
    return { ok: false, error: 'Thiếu trường "title" (tên chủ đề chương).' };
  }
  if (!Array.isArray(obj.questions) || obj.questions.length === 0) {
    return { ok: false, error: 'Chương mới cần có ít nhất 1 câu hỏi trong mảng "questions".' };
  }
  if (!Array.isArray(obj.sections) || obj.sections.length === 0) {
    return { ok: false, error: 'Chương mới cần có ít nhất 1 phần học trong mảng "sections".' };
  }

  for (let i = 0; i < obj.sections.length; i++) {
    const s = obj.sections[i] as Record<string, unknown>;
    if (!s || typeof s !== 'object' || typeof s.id !== 'string' || typeof s.name !== 'string') {
      return { ok: false, error: `Phần học thứ ${i + 1} thiếu "id" hoặc "name".` };
    }
  }

  for (let i = 0; i < obj.questions.length; i++) {
    const q = obj.questions[i] as Record<string, unknown>;
    if (
      !q ||
      typeof q !== 'object' ||
      typeof q.id !== 'number' ||
      typeof q.q !== 'string' ||
      !Array.isArray(q.o) ||
      q.o.length !== 4 ||
      typeof q.a !== 'number' ||
      !Number.isInteger(q.a) ||
      q.a < 0 ||
      q.a > 3
    ) {
      return {
        ok: false,
        error: `Câu hỏi thứ ${i + 1} chưa hợp lệ (cần id dạng số, nội dung q, đúng 4 phương án o và chỉ số đáp án a từ 0–3).`,
      };
    }
  }

  const normalizedSections = (obj.sections as Record<string, unknown>[]).map((s) => ({
    id: String(s.id),
    name: String(s.name),
    range: typeof s.range === 'string' ? s.range : '',
    estMin: typeof s.estMin === 'number' ? s.estMin : 10,
    bullets: Array.isArray(s.bullets) ? s.bullets.map(String) : [],
    formulas: Array.isArray(s.formulas) ? s.formulas.map(String) : [],
    dentalLink: typeof s.dentalLink === 'string' ? s.dentalLink : '',
  }));

  const normalizedQuestions: QuestionData[] = (obj.questions as Record<string, unknown>[]).map(
    (q) => {
      const lvl: QuestionData['lvl'] =
        q.lvl === 'nb' || q.lvl === 'hieu' || q.lvl === 'vd' ? q.lvl : 'hieu';
      return {
        id: Number(q.id),
        sec: typeof q.sec === 'string' ? q.sec : normalizedSections[0].id,
        lvl,
        q: String(q.q),
        o: (q.o as unknown[]).map(String),
        a: Number(q.a),
        e: typeof q.e === 'string' ? q.e : '',
        w: Array.isArray(q.w) ? q.w.map(String) : [],
        t: typeof q.t === 'string' ? q.t : '',
      };
    }
  );

  const chapter: ChapterData = {
    id: obj.id.trim(),
    code: obj.code.trim(),
    shortTitle: typeof obj.shortTitle === 'string' && obj.shortTitle.trim()
      ? obj.shortTitle.trim()
      : `${obj.code.trim()} (${normalizedQuestions.length} câu)`,
    title: obj.title.trim(),
    description: typeof obj.description === 'string' ? obj.description : '',
    commonData: typeof obj.commonData === 'string' ? obj.commonData : '',
    sections: normalizedSections,
    questions: normalizedQuestions,
    formulas: Array.isArray(obj.formulas) ? (obj.formulas as ChapterData['formulas']) : [],
    dentalMap: Array.isArray(obj.dentalMap) ? (obj.dentalMap as ChapterData['dentalMap']) : [],
    flashcards: Array.isArray(obj.flashcards) ? (obj.flashcards as ChapterData['flashcards']) : [],
  };

  return { ok: true, chapter };
}
