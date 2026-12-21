import type {
  CEFRLevel,
  DialogueTurn,
  LanguageCourse,
  QuizQuestion,
} from '../types/curriculum';
import {CHAPTER_BANKS} from './banks';
import {CEFR_LEVELS} from './courses';
import {
  CHAPTERS_PER_LEVEL,
  getChapterTopicsForCourse,
  parseWordGloss,
  type AnimeSceneKey,
  type VocabTuple,
  type WordGloss,
} from './vocabTypes';

export interface DeepTeachItem {
  id: string;
  term: string;
  phonetic: string;
  translation: string;
  partOfSpeech: string;
  wordBreakdown?: WordGloss[];
  exampleNative: string;
  exampleEnglish: string;
  exampleBreakdown?: WordGloss[];
  memoryTip: string;
}

export type LessonKind = 'lesson' | 'revision' | 'checkpoint' | 'capstone';

export interface DeepLesson {
  id: string; // `${courseId}:L${lessonNumber}`
  lessonNumber: number; // 1..432
  lessonKind: LessonKind;
  level: CEFRLevel;
  unitNumber: number; // 1..72
  unitTitle: string;
  title: string;
  focusSkill: string;
  animeScene: AnimeSceneKey;
  summary: string;
  teachItems: DeepTeachItem[];
  dialogueTurns: DialogueTurn[];
  exercises: QuizQuestion[];
}

function tupleToTeachItem(id: string, tuple: VocabTuple): DeepTeachItem {
  const [
    term,
    phonetic,
    translation,
    partOfSpeech,
    termGloss,
    exampleNative,
    exampleEnglish,
    exGloss,
    memoryTip,
  ] = tuple;

  const parsedTerm = parseWordGloss(termGloss);
  const parsedExample = parseWordGloss(exGloss);

  return {
    id,
    term,
    phonetic,
    translation,
    partOfSpeech,
    wordBreakdown: parsedTerm.length > 0 ? parsedTerm : undefined,
    exampleNative,
    exampleEnglish,
    exampleBreakdown: parsedExample.length > 0 ? parsedExample : undefined,
    memoryTip,
  };
}

/**
 * Baby-step ordering: always introduce the shortest, easiest word/phrase
 * first and climb gently toward longer expressions and full sentences.
 */
function sortBabySteps(items: DeepTeachItem[]): DeepTeachItem[] {
  return [...items].sort((a, b) => {
    const wordsA = a.term.trim().split(/\s+/).filter(Boolean).length;
    const wordsB = b.term.trim().split(/\s+/).filter(Boolean).length;
    if (wordsA !== wordsB) return wordsA - wordsB;
    return a.term.length - b.term.length;
  });
}

function pickUniqueDistractors(
  correctValue: string,
  candidates: string[],
  startOffset: number,
  fallbacks: string[]
): string[] {
  const picked: string[] = [];
  const total = candidates.length;

  if (total > 0) {
    for (let step = 0; step < total && picked.length < 3; step++) {
      const idx = (startOffset + step * 7) % total;
      const cand = candidates[idx];
      if (cand && cand !== correctValue && !picked.includes(cand)) {
        picked.push(cand);
      }
    }
  }

  for (const fb of fallbacks) {
    if (picked.length >= 3) break;
    if (fb !== correctValue && !picked.includes(fb)) {
      picked.push(fb);
    }
  }

  let extraCounter = 1;
  while (picked.length < 3) {
    const gen = `Option ${extraCounter++}`;
    if (gen !== correctValue && !picked.includes(gen)) {
      picked.push(gen);
    }
  }

  return picked;
}

function makeExercisesForItems(
  items: DeepTeachItem[],
  allPool: DeepTeachItem[],
  courseId: string,
  lessonNum: number,
  kind: LessonKind
): QuizQuestion[] {
  const result: QuizQuestion[] = [];
  const translationPool = allPool.map((p) => p.translation);
  const termPool = allPool.map((p) => p.term);
  const examplePool = allPool.map((p) => p.exampleEnglish);

  // Friendly meaning checks (shortest -> longest)
  const primaryTargets: DeepTeachItem[] =
    kind === 'revision'
      ? [items[0], items[5], items[10], items[15], items[20]].filter(Boolean)
      : kind === 'checkpoint' || kind === 'capstone'
      ? items.slice(0, 4)
      : [items[0], items[Math.min(1, items.length - 1)]].filter(Boolean);

  primaryTargets.forEach((item, idx) => {
    const distractors = pickUniqueDistractors(
      item.translation,
      translationPool,
      lessonNum * 11 + idx * 17,
      ['Excuse me', 'Good evening', 'Two tickets, please', 'See you tomorrow']
    );

    const opts = [item.translation, ...distractors];
    const shift = (lessonNum + idx) % opts.length;
    const rotated = opts.map((_, i) => opts[(i - shift + opts.length) % opts.length]);

    result.push({
      id: `${courseId}-L${lessonNum}-q${idx + 1}`,
      type: 'choice',
      prompt: `What does "${item.term}" mean?`,
      sentenceWithBlank: item.phonetic ? `/${item.phonetic}/` : undefined,
      options: rotated,
      correctIndex: rotated.indexOf(item.translation),
      explanation: `"${item.term}" means "${item.translation}".`,
    });
  });

  // Gentle reverse check: English -> Target language
  const reverseTargets: DeepTeachItem[] =
    kind === 'revision'
      ? [items[7], items[17]].filter(Boolean)
      : kind === 'checkpoint' || kind === 'capstone'
      ? [items[2], items[4]].filter(Boolean)
      : [items[items.length - 1]].filter(Boolean);

  reverseTargets.forEach((target, rIdx) => {
    const nativeDistractors = pickUniqueDistractors(
      target.term,
      termPool,
      lessonNum * 13 + rIdx * 19,
      ['—', '…', '·']
    );

    const opts = [target.term, ...nativeDistractors];
    const shift = (lessonNum + 2 + rIdx) % opts.length;
    const rotated = opts.map((_, i) => opts[(i - shift + opts.length) % opts.length]);

    result.push({
      id: `${courseId}-L${lessonNum}-revQ${rIdx}`,
      type: 'choice',
      prompt: `How do you say "${target.translation}"?`,
      options: rotated,
      correctIndex: rotated.indexOf(target.term),
      explanation: `"${target.term}" (${target.phonetic}) — ${target.memoryTip}`,
    });
  });

  // Real-sentence meaning check on bigger milestones (revision / checkpoint / capstone)
  if (kind === 'checkpoint' || kind === 'capstone' || kind === 'revision') {
    const anchor =
      kind === 'revision'
        ? items[Math.min(22, items.length - 1)]
        : items[items.length - 1];
    if (anchor) {
      const exampleDistractors = pickUniqueDistractors(
        anchor.exampleEnglish,
        examplePool,
        lessonNum * 23 + 5,
        ['I arrive tomorrow morning.', 'One cold water, please.', 'Where is the main station?']
      );

      const opts = [anchor.exampleEnglish, ...exampleDistractors];
      const shift = (lessonNum + 1) % opts.length;
      const rotated = opts.map((_, i) => opts[(i - shift + opts.length) % opts.length]);

      result.push({
        id: `${courseId}-L${lessonNum}-ctxQ`,
        type: 'choice',
        prompt: 'Which meaning matches this full sentence?',
        sentenceWithBlank: anchor.exampleNative,
        options: rotated,
        correctIndex: rotated.indexOf(anchor.exampleEnglish),
        explanation: `"${anchor.exampleNative}" means "${anchor.exampleEnglish}".`,
      });
    }
  }

  return result;
}

function buildConversationTurns(
  course: LanguageCourse,
  level: CEFRLevel,
  unitNumber: number,
  stopTag: string,
  items: DeepTeachItem[],
  useWholeTermDialogue: boolean
): DialogueTurn[] {
  const partnerName =
    course.modules[level]?.dialogue.turns.find((t) => t.role === 'Partner')?.speaker ??
    'Local Partner';

  if (useWholeTermDialogue) {
    return items.slice(0, 4).map((item, idx) => ({
      id: `${course.id}-u${unitNumber}-${stopTag}-t${idx + 1}`,
      speaker: idx % 2 === 0 ? partnerName : 'You',
      role: idx % 2 === 0 ? 'Partner' : 'You',
      native: item.term,
      phonetic: item.phonetic,
      english: item.translation,
      wordBreakdown:
        item.wordBreakdown && item.wordBreakdown.length > 0
          ? item.wordBreakdown
          : item.exampleBreakdown,
      tip: item.memoryTip,
    }));
  }

  const picked = [items[0], items[2] ?? items[1]].filter(Boolean);
  return picked.map((item, idx) => ({
    id: `${course.id}-u${unitNumber}-${stopTag}-t${idx + 1}`,
    speaker: idx % 2 === 0 ? partnerName : 'You',
    role: idx % 2 === 0 ? 'Partner' : 'You',
    native: item.exampleNative,
    phonetic: item.exampleNative === item.term ? item.phonetic : '',
    english: item.exampleEnglish,
    wordBreakdown: item.exampleBreakdown,
    tip: item.memoryTip,
  }));
}

export function buildDeepLessons(course: LanguageCourse): DeepLesson[] {
  const bank = CHAPTER_BANKS[course.id] ?? CHAPTER_BANKS.english ?? CHAPTER_BANKS.spanish;
  const topics = getChapterTopicsForCourse(course.id);
  const lessons: DeepLesson[] = [];

  const chapterItemsList: DeepTeachItem[][] = topics.map((topic, chapterIdx) => {
    const rawChapter = bank[chapterIdx] ?? bank[chapterIdx % bank.length] ?? [];
    return rawChapter.map((tuple, itemIdx) =>
      tupleToTeachItem(`${course.id}-c${topic.unitNumber}-w${itemIdx + 1}`, tuple)
    );
  });

  const allPool: DeepTeachItem[] = chapterItemsList.flat();

  let lessonNumber = 1;

  topics.forEach((topic, chapterIdx) => {
    const chapterItems = chapterItemsList[chapterIdx] ?? [];
    const levelLabel =
      CEFR_LEVELS.find((l) => l.level === topic.level)?.label ?? topic.level;

    // Stops 1..4: Baby steps (6 words per stop × 4 stops = 24 words per chapter!)
    for (let stopIdx = 0; stopIdx < 4; stopIdx++) {
      const sliceItems = sortBabySteps(chapterItems.slice(stopIdx * 6, stopIdx * 6 + 6));
      const isConversationStop = stopIdx === 3;
      const dialogueTurns = buildConversationTurns(
        course,
        topic.level,
        topic.unitNumber,
        `s${stopIdx + 1}`,
        isConversationStop ? chapterItems.slice(18, 22) : sliceItems,
        isConversationStop
      );

      lessons.push({
        id: `${course.id}:L${lessonNumber}`,
        lessonNumber,
        lessonKind: 'lesson',
        level: topic.level,
        unitNumber: topic.unitNumber,
        unitTitle: `Chapter ${topic.unitNumber} · ${topic.unitTitle}`,
        title: topic.lessonTitles[stopIdx],
        focusSkill: `${levelLabel} · ${topic.lessonFocus[stopIdx]}`,
        animeScene: topic.scene,
        summary: `${sliceItems.length} tiny steps: meet each word, quick easy pick, real sentence, then a short chat.`,
        teachItems: sliceItems,
        dialogueTurns,
        exercises: makeExercisesForItems(
          sliceItems,
          allPool,
          course.id,
          lessonNumber,
          'lesson'
        ),
      });

      lessonNumber += 1;
    }

    // Stop 5: Dedicated Chapter Revision covering all 24 items from Stops 1..4
    const revisionDialogue = buildConversationTurns(
      course,
      topic.level,
      topic.unitNumber,
      'rev',
      chapterItems.slice(18, 22),
      true
    );

    lessons.push({
      id: `${course.id}:L${lessonNumber}`,
      lessonNumber,
      lessonKind: 'revision',
      level: topic.level,
      unitNumber: topic.unitNumber,
      unitTitle: `Chapter ${topic.unitNumber} · ${topic.unitTitle}`,
      title: `Chapter ${topic.unitNumber} Revision: ${topic.unitTitle}`,
      focusSkill: `${levelLabel} · ${chapterItems.length}-Item Recap`,
      animeScene: topic.scene,
      summary: `Quickly look back at all ${chapterItems.length} words and phrases from Chapter ${topic.unitNumber} before the checkpoint.`,
      teachItems: chapterItems,
      dialogueTurns: revisionDialogue,
      exercises: makeExercisesForItems(
        chapterItems,
        allPool,
        course.id,
        lessonNumber,
        'revision'
      ),
    });
    lessonNumber += 1;

    // Stop 6: Chapter Checkpoint Gate (or CEFR Milestone every 12 chapters)
    const isCapstone = topic.unitNumber % CHAPTERS_PER_LEVEL === 0;
    const gateKind: LessonKind = isCapstone ? 'capstone' : 'checkpoint';
    const gateItems = [
      chapterItems[0],
      chapterItems[4],
      chapterItems[8],
      chapterItems[12],
      chapterItems[16],
      chapterItems[20],
    ].filter(Boolean);

    lessons.push({
      id: `${course.id}:L${lessonNumber}`,
      lessonNumber,
      lessonKind: gateKind,
      level: topic.level,
      unitNumber: topic.unitNumber,
      unitTitle: `Chapter ${topic.unitNumber} · ${topic.unitTitle}`,
      title: isCapstone
        ? `CEFR ${topic.level} Milestone`
        : `Checkpoint ${topic.unitNumber}: ${topic.unitTitle}`,
      focusSkill: isCapstone
        ? `${levelLabel} · Level Milestone`
        : `${levelLabel} · Chapter ${topic.unitNumber} Check`,
      animeScene: topic.scene,
      summary: isCapstone
        ? `A friendly check across Chapters ${topic.unitNumber - (CHAPTERS_PER_LEVEL - 1)}–${topic.unitNumber} to celebrate reaching the next level.`
        : `An easy recap check to unlock Chapter ${topic.unitNumber + 1}.`,
      teachItems: gateItems,
      dialogueTurns: revisionDialogue,
      exercises: makeExercisesForItems(
        gateItems,
        allPool,
        course.id,
        lessonNumber,
        gateKind
      ),
    });
    lessonNumber += 1;
  });

  return lessons;
}
