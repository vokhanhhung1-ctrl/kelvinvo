import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS_DATA } from '../data/chapters';
import {
  applyAnswer,
  decodeSaveCode,
  encodeSaveCode,
  getChapterMastery,
  getLevelInfo,
  getRecommendedSection,
  qKey,
  validateImportedChapter,
} from './studyLogic';
import {
  computeAnestheticFraction,
  computeGibbs,
  computeStephanCurve,
  computeVantHoff,
  evaluateChemExpression,
  isAuthorVerificationCode,
} from './chemistryMath';
import { createDefaultState, sanitizeStudyState } from './storage';

test('CHAPTERS_DATA preserves all 100 original questions untouched', () => {
  assert.equal(CHAPTERS_DATA.length, 2);
  assert.equal(CHAPTERS_DATA[0].id, 'ch2');
  assert.equal(CHAPTERS_DATA[0].questions.length, 50);
  assert.equal(CHAPTERS_DATA[0].sections.length, 4);
  assert.equal(CHAPTERS_DATA[0].formulas.length, 13);
  assert.equal(CHAPTERS_DATA[0].dentalMap.length, 5);
  assert.equal(CHAPTERS_DATA[0].flashcards.length, 16);

  assert.equal(CHAPTERS_DATA[1].id, 'ch3');
  assert.equal(CHAPTERS_DATA[1].questions.length, 50);
  assert.equal(CHAPTERS_DATA[1].sections.length, 4);
  assert.equal(CHAPTERS_DATA[1].formulas.length, 13);
  assert.equal(CHAPTERS_DATA[1].dentalMap.length, 8);
  assert.equal(CHAPTERS_DATA[1].flashcards.length, 16);
});

test('applyAnswer updates XP, streak, and 2-hit mistake graduation accurately', () => {
  let st = createDefaultState();
  const q1 = CHAPTERS_DATA[0].questions[0];

  // Wrong answer adds to mistakes & resets streak
  const rWrong = applyAnswer(st, 'ch2', q1, 0, false, 1000);
  assert.equal(rWrong.ok, false);
  assert.equal(rWrong.gainedXp, 0);
  assert.equal(rWrong.nextState.mistakes[qKey('ch2', q1.id)].wrongCount, 1);

  // First right answer increments consecutiveOk to 1 (still in mistakes when grad=2)
  const rOk1 = applyAnswer(rWrong.nextState, 'ch2', q1, q1.a, true, 2000);
  assert.equal(rOk1.ok, true);
  assert.equal(rOk1.gainedXp, 5);
  assert.equal(rOk1.graduatedFromMistakes, false);
  assert.equal(rOk1.nextState.mistakes[qKey('ch2', q1.id)].consecutiveOk, 1);

  // Second right answer graduates question from mistakes
  const rOk2 = applyAnswer(rOk1.nextState, 'ch2', q1, q1.a, true, 3000);
  assert.equal(rOk2.ok, true);
  assert.equal(rOk2.graduatedFromMistakes, true);
  assert.equal(rOk2.nextState.mistakes[qKey('ch2', q1.id)], undefined);
  assert.equal(rOk2.nextState.curStreak, 2);
});

test('mastery, level, and recommendation helpers compute accurately', () => {
  const st = createDefaultState();
  const q1 = CHAPTERS_DATA[0].questions[0];
  st.answered[qKey('ch2', q1.id)] = { ok: true, lastOpt: q1.a };

  const m2 = getChapterMastery(CHAPTERS_DATA[0], st.answered);
  assert.equal(m2.correct, 1);
  assert.equal(m2.total, 50);
  assert.equal(m2.pct, 2);

  const lv = getLevelInfo(320);
  assert.equal(lv.level, 3);
  assert.equal(lv.inLv, 20);

  const rec = getRecommendedSection(CHAPTERS_DATA, st);
  assert.ok(rec !== null);
  assert.equal(rec.pct, 0);
});

test('chemistry expression evaluator computes pH, Arrhenius, and rejects unsafe code', () => {
  const ph = evaluateChemExpression('-log(2.5e-4)');
  assert.equal(ph.ok, true);
  if (ph.ok) assert.ok(Math.abs(ph.value - 3.6021) < 0.001);

  const poh = evaluateChemExpression('14 - 2.87');
  assert.equal(poh.ok, true);
  if (poh.ok) assert.ok(Math.abs(poh.value - 11.13) < 0.001);

  const root = evaluateChemExpression('√(1.8e-5 * 0.1)');
  assert.equal(root.ok, true);
  if (root.ok) assert.ok(Math.abs(root.value - 0.0013416) < 0.0001);

  const negExp = evaluateChemExpression('10^-3');
  assert.equal(negExp.ok, true);
  if (negExp.ok) assert.ok(Math.abs(negExp.value - 0.001) < 1e-9);

  const sciExp = evaluateChemExpression('4.0 * 10^-3 / (1.0 * 10^-3)');
  assert.equal(sciExp.ok, true);
  if (sciExp.ok) assert.ok(Math.abs(sciExp.value - 4) < 1e-9);

  const unsafe = evaluateChemExpression('process.exit(1)');
  assert.equal(unsafe.ok, false);

  assert.equal(isAuthorVerificationCode('031108'), true);
  assert.equal(isAuthorVerificationCode(' 031108 '), true);
  assert.equal(isAuthorVerificationCode('031109'), false);

  const authorRes = evaluateChemExpression('031108');
  assert.equal(authorRes.ok, true);
  if (authorRes.ok) {
    assert.equal(authorRes.isAuthorSignature, true);
    assert.equal(authorRes.formatted, 'Võ Khánh Hưng RHM26');
  }
});

test('Henderson–Hasselbalch anesthetic model matches Chapter 3 Q48 (pH 7.00, pKa 7.80 -> 13.7%)', () => {
  const res = computeAnestheticFraction(7.0, 7.8);
  assert.ok(Math.abs(res.pctBase - 13.7) < 0.2);
  assert.equal(res.onsetLevel, 'slow');
});

test('Gibbs free energy & Van t Hoff simulations match Chapter 2 Q10, Q15, Q35, Q36', () => {
  // Q10: ΔH = -40 kJ/mol, ΔS = -100 J/(mol·K), T = 298 K -> -10.2 kJ/mol
  const g10 = computeGibbs(-40, -100, 298);
  assert.equal(g10.deltaGKJ, -10.2);
  assert.equal(g10.spontaneous, true);

  // Q15: ΔH = +25 kJ/mol, ΔS = +100 J/(mol·K) -> T_gh = 250 K
  const g15 = computeGibbs(25, 100, 300);
  assert.equal(g15.thresholdTempK, 250);

  // Q35 & Q36: γ=2, 20->50°C => 8x; 80 min at 30°C -> 20 min at 50°C
  assert.equal(computeVantHoff(2, 20, 50, 80).speedRatio, 8);
  assert.equal(computeVantHoff(2, 30, 50, 80).newTimeMin, 20);
});

test('Stephan curve drops lower and recovers slower at low salivary flow', () => {
  const lowFlow = computeStephanCurve({ salivaFlow: 0.6, sugarIntensity: 1.2, criticalPh: 5.5 });
  const highFlow = computeStephanCurve({ salivaFlow: 1.8, sugarIntensity: 1.2, criticalPh: 5.5 });
  assert.ok(lowFlow.minPh < highFlow.minPh);
  assert.ok(lowFlow.minutesBelowCritical > highFlow.minutesBelowCritical);
});

test('save code round-trips Vietnamese state cleanly and chapter import validates schema', () => {
  const st = createDefaultState();
  st.xp = 240;
  st.notes['ch2::1'] = 'Hệ kín khóa chất, mở nhiệt';
  const code = encodeSaveCode(st);
  const restored = decodeSaveCode(code);
  assert.equal(restored.xp, 240);
  assert.equal(restored.notes?.['ch2::1'], 'Hệ kín khóa chất, mở nhiệt');

  const bad = validateImportedChapter({ id: 'ch4' });
  assert.equal(bad.ok, false);

  const badQuestion = validateImportedChapter({
    id: 'ch4',
    code: 'Chương 4',
    title: 'Test',
    sections: [{ id: 's1', name: 'Sec 1' }],
    questions: [{ id: 1, sec: 's1', q: 'Test?', o: ['A', 'B'], a: 5 }],
  });
  assert.equal(badQuestion.ok, false);

  const goodChapter = validateImportedChapter({
    id: 'ch4',
    code: 'Chương 4',
    title: 'Test',
    sections: [{ id: 's1', name: 'Sec 1' }],
    questions: [{ id: 1, sec: 's1', q: 'Test?', o: ['A', 'B', 'C', 'D'], a: 2, e: 'Ok' }],
  });
  assert.equal(goodChapter.ok, true);
});

test('sanitizeStudyState rejects malformed payloads and normalizes corrupted fields', () => {
  assert.throws(() => sanitizeStudyState(null));
  assert.throws(() => sanitizeStudyState('bad'));
  assert.throws(() => sanitizeStudyState([]));

  const clean = sanitizeStudyState({
    xp: -50,
    theme: 'invalid',
    mistakes: null,
    answered: 'broken',
    mistakeGrad: 99,
    customChapters: [{ broken: true }],
  });
  assert.equal(clean.xp, 0);
  assert.equal(clean.theme, 'dark');
  assert.deepEqual(clean.mistakes, {});
  assert.deepEqual(clean.answered, {});
  assert.equal(clean.mistakeGrad, 2);
  assert.deepEqual(clean.customChapters, []);
});
