import type {
  CEFRLevel,
  DialogueTurn,
  LanguageCourse,
  QuizQuestion,
} from '../types/curriculum';
import {CHAPTER_BANKS} from './banks';
import {CEFR_LEVELS} from './courses';
import {
  getGrammarAtlas,
  getGrammarGuideForLevel,
  type LanguageGrammarAtlas,
} from './grammarAtlas';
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
  grammarInsight?: string;
}

export type LessonKind = 'lesson' | 'revision' | 'checkpoint' | 'capstone';

export interface DeepLesson {
  id: string; // `${courseId}:L${lessonNumber}`
  lessonNumber: number; // 1..360
  lessonKind: LessonKind;
  level: CEFRLevel;
  unitNumber: number; // 1..60
  unitTitle: string;
  title: string;
  focusSkill: string;
  animeScene: AnimeSceneKey;
  grammarTitle: string;
  grammarRule: string;
  wordOrder: string;
  grammarFormula: string;
  grammarPatternTitle: string;
  grammarPatternExample: string;
  grammarPatternPhonetic: string;
  grammarPatternEnglish: string;
  grammarPatternNote: string;
  grammarPitfall: string;
  teachItems: DeepTeachItem[];
  dialogueTurns: DialogueTurn[];
  exercises: QuizQuestion[];
}

function buildItemGrammarInsight(
  pos: string,
  atlas: LanguageGrammarAtlas,
  formula: string
): string {
  const p = pos.toLowerCase();
  if (p.includes('verb')) {
    return `${atlas.verbSystem.split('.')[0]}. Pattern: ${formula}.`;
  }
  if (p.includes('noun')) {
    return `${atlas.nounSystem.split('.')[0]}.`;
  }
  if (p.includes('conj')) {
    return `Connector link: ${atlas.connectors}`;
  }
  if (p.includes('sentence') || p.includes('phrase')) {
    return `Order: ${atlas.wordOrder.split('(')[0].trim()} · ${formula}`;
  }
  return `Grammar cue: ${atlas.politeness.split('.')[0]}.`;
}

function tupleToTeachItem(
  id: string,
  tuple: VocabTuple,
  atlas: LanguageGrammarAtlas,
  formula: string
): DeepTeachItem {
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
    grammarInsight: buildItemGrammarInsight(partOfSpeech, atlas, formula),
  };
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
  kind: LessonKind,
  level: CEFRLevel
): QuizQuestion[] {
  const result: QuizQuestion[] = [];
  const translationPool = allPool.map((p) => p.translation);
  const termPool = allPool.map((p) => p.term);
  const examplePool = allPool.map((p) => p.exampleEnglish);
  const atlas = getGrammarAtlas(courseId);
  const guide = getGrammarGuideForLevel(courseId, level);

  const primaryTargets: DeepTeachItem[] =
    kind === 'revision'
      ? [items[0], items[4], items[8], items[12]].filter(Boolean)
      : kind === 'checkpoint' || kind === 'capstone'
      ? items.slice(0, 3)
      : [items[0], items[Math.min(2, items.length - 1)]].filter(Boolean);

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
    const isListening = idx % 2 === 1;

    result.push({
      id: `${courseId}-L${lessonNum}-q${idx + 1}`,
      type: isListening ? 'listening' : 'choice',
      audioText: isListening ? item.term : undefined,
      audioPhonetic: isListening ? item.phonetic : undefined,
      prompt: isListening
        ? `Listen carefully and select what "${item.term}" means:`
        : `What does "${item.term}" (${item.phonetic}) mean?`,
      options: rotated,
      correctIndex: rotated.indexOf(item.translation),
      explanation: `"${item.term}" means "${item.translation}" — e.g. ${item.exampleNative} (${item.exampleEnglish}).`,
    });
  });

  // Reverse recall question(s): English -> Target language
  const reverseTargets: DeepTeachItem[] =
    kind === 'revision'
      ? [items[6], items[10]].filter(Boolean)
      : kind === 'checkpoint' || kind === 'capstone'
      ? [items[1], items[3]].filter(Boolean)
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
      prompt: `How do you say "${target.translation}" naturally?`,
      options: rotated,
      correctIndex: rotated.indexOf(target.term),
      explanation: `"${target.term}" (${target.phonetic}) — ${target.memoryTip}`,
    });
  });

  // Integrated Grammar Pattern Question (in every lesson so grammar is learned as a whole!)
  const otherLevels = (['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as CEFRLevel[]).filter(
    (lv) => lv !== level
  );
  const gCorrect = `${guide.title}: ${guide.formula}`;
  const gDistractors = otherLevels
    .slice(0, 3)
    .map((lv) => {
      const alt = atlas.levelGuides[lv];
      return `${alt.title}: ${alt.formula}`;
    })
    .filter((d) => d !== gCorrect);

  if (gDistractors.length === 3) {
    const gOpts = [gCorrect, ...gDistractors];
    const gShift = lessonNum % gOpts.length;
    const gRotated = gOpts.map((_, i) => gOpts[(i - gShift + gOpts.length) % gOpts.length]);
    result.push({
      id: `${courseId}-L${lessonNum}-gramQ`,
      type: 'listening',
      audioText: guide.example,
      audioPhonetic: guide.phonetic,
      prompt: `Grammar in Action: Which structure builds "${guide.example}" ("${guide.english}")?`,
      sentenceWithBlank: `${guide.example}  ·  /${guide.phonetic}/`,
      options: gRotated,
      correctIndex: gRotated.indexOf(gCorrect),
      explanation: `${guide.note} Pitfall tip: ${atlas.pitfall}`,
    });
  }

  // Contextual sentence comprehension check (present on checkpoints, capstones, and revisions)
  if (kind === 'checkpoint' || kind === 'capstone' || kind === 'revision') {
    const anchor =
      kind === 'revision'
        ? items[Math.min(14, items.length - 1)]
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
        type: 'listening',
        audioText: anchor.exampleNative,
        audioPhonetic: anchor.phonetic,
        prompt: 'Listen to the full sentence and choose its accurate meaning:',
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
  const atlas = getGrammarAtlas(course.id);
  const lessons: DeepLesson[] = [];

  const chapterItemsList: DeepTeachItem[][] = topics.map((topic, chapterIdx) => {
    const rawChapter = bank[chapterIdx] ?? bank[chapterIdx % bank.length] ?? [];
    const guide = getGrammarGuideForLevel(course.id, topic.level);
    return rawChapter.map((tuple, itemIdx) =>
      tupleToTeachItem(`${course.id}-c${topic.unitNumber}-w${itemIdx + 1}`, tuple, atlas, guide.formula)
    );
  });

  const allPool: DeepTeachItem[] = chapterItemsList.flat();

  let lessonNumber = 1;

  topics.forEach((topic, chapterIdx) => {
    const chapterItems = chapterItemsList[chapterIdx] ?? [];
    const levelLabel =
      CEFR_LEVELS.find((l) => l.level === topic.level)?.label ?? topic.level;
    const guide = getGrammarGuideForLevel(course.id, topic.level);

    const sharedGrammar = {
      wordOrder: atlas.wordOrder,
      grammarFormula: guide.formula,
      grammarPatternTitle: guide.title,
      grammarPatternExample: guide.example,
      grammarPatternPhonetic: guide.phonetic,
      grammarPatternEnglish: guide.english,
      grammarPatternNote: guide.note,
      grammarPitfall: atlas.pitfall,
    };

    // Stops 1..4: Gentle scaffold (4 words -> 4 builders -> 4 pairs -> 4 conversation lines)
    for (let stopIdx = 0; stopIdx < 4; stopIdx++) {
      const sliceItems = chapterItems.slice(stopIdx * 4, stopIdx * 4 + 4);
      const isConversationStop = stopIdx === 3;
      const dialogueTurns = buildConversationTurns(
        course,
        topic.level,
        topic.unitNumber,
        `s${stopIdx + 1}`,
        isConversationStop ? chapterItems.slice(12, 16) : sliceItems,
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
        grammarTitle: topic.grammarTitle,
        grammarRule: topic.grammarRule,
        ...sharedGrammar,
        teachItems: sliceItems,
        dialogueTurns,
        exercises: makeExercisesForItems(
          sliceItems,
          allPool,
          course.id,
          lessonNumber,
          'lesson',
          topic.level
        ),
      });

      lessonNumber += 1;
    }

    // Stop 5: Dedicated Chapter Revision covering all 16 unique items from Stops 1..4
    const revisionDialogue = buildConversationTurns(
      course,
      topic.level,
      topic.unitNumber,
      'rev',
      chapterItems.slice(12, 16),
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
      focusSkill: `${levelLabel} · 16-Item Recall & Synthesis`,
      animeScene: topic.scene,
      grammarTitle: `Chapter ${topic.unitNumber} Revision`,
      grammarRule: `Review all 16 words, expressions, and grammar patterns from Chapter ${topic.unitNumber} before unlocking the checkpoint gate.`,
      ...sharedGrammar,
      teachItems: chapterItems,
      dialogueTurns: revisionDialogue,
      exercises: makeExercisesForItems(
        chapterItems,
        allPool,
        course.id,
        lessonNumber,
        'revision',
        topic.level
      ),
    });
    lessonNumber += 1;

    // Stop 6: Chapter Checkpoint Gate (or CEFR Graduation Exam every 10 chapters)
    const isCapstone = topic.unitNumber % CHAPTERS_PER_LEVEL === 0;
    const gateKind: LessonKind = isCapstone ? 'capstone' : 'checkpoint';
    const gateItems = [
      chapterItems[0],
      chapterItems[4],
      chapterItems[8],
      chapterItems[12],
    ].filter(Boolean);

    lessons.push({
      id: `${course.id}:L${lessonNumber}`,
      lessonNumber,
      lessonKind: gateKind,
      level: topic.level,
      unitNumber: topic.unitNumber,
      unitTitle: `Chapter ${topic.unitNumber} · ${topic.unitTitle}`,
      title: isCapstone
        ? `CEFR ${topic.level} Graduation Exam`
        : `Checkpoint ${topic.unitNumber}: ${topic.unitTitle} Gate`,
      focusSkill: isCapstone
        ? `${levelLabel} · CEFR ${topic.level} Capstone`
        : `${levelLabel} · Chapter ${topic.unitNumber} Gate`,
      animeScene: topic.scene,
      grammarTitle: topic.grammarTitle,
      grammarRule: isCapstone
        ? `Prove your mastery of CEFR ${topic.level} across Chapters ${topic.unitNumber - (CHAPTERS_PER_LEVEL - 1)}–${topic.unitNumber} to advance to a brand-new tier.`
        : `Clear this Chapter ${topic.unitNumber} checkpoint to unlock Chapter ${topic.unitNumber + 1} with 16 expressions and integrated grammar.`,
      ...sharedGrammar,
      teachItems: gateItems,
      dialogueTurns: revisionDialogue,
      exercises: makeExercisesForItems(
        gateItems,
        allPool,
        course.id,
        lessonNumber,
        gateKind,
        topic.level
      ),
    });
    lessonNumber += 1;
  });

  return lessons;
}
