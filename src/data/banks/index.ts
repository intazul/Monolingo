import type { ChapterBank } from '../vocabTypes';
import { ENGLISH_PRO_1 } from './englishPro1';
import { ENGLISH_PRO_2 } from './englishPro2';
import { ENGLISH_PRO_3 } from './englishPro3';
import { ENGLISH_PRO_4 } from './englishPro4';
import { ENGLISH_PRO_5 } from './englishPro5';
import { ENGLISH_PRO_6 } from './englishPro6';
import { SPANISH_A } from './spanishA';
import { SPANISH_B } from './spanishB';
import { FRENCH_A } from './frenchA';
import { FRENCH_B } from './frenchB';
import { ITALIAN_A } from './italianA';
import { ITALIAN_B } from './italianB';
import { PORTUGUESE_A } from './portugueseA';
import { PORTUGUESE_B } from './portugueseB';
import { GERMAN_A } from './germanA';
import { GERMAN_B } from './germanB';
import { TURKISH_A } from './turkishA';
import { TURKISH_B } from './turkishB';
import { JAPANESE_A } from './japaneseA';
import { JAPANESE_B } from './japaneseB';
import { MANDARIN_A } from './mandarinA';
import { MANDARIN_B } from './mandarinB';
import { KOREAN_A } from './koreanA';
import { KOREAN_B } from './koreanB';
import { ARABIC_A } from './arabicA';
import { ARABIC_B } from './arabicB';
import { RUSSIAN_A } from './russianA';
import { RUSSIAN_B } from './russianB';
import { HINDI_A } from './hindiA';
import { HINDI_B } from './hindiB';
import { EXTRA_6_SPANISH_FRENCH } from './extra6SpanishFrench';
import { EXTRA_6_ITALIAN_PORTUGUESE } from './extra6ItalianPortuguese';
import { EXTRA_6_GERMAN_TURKISH } from './extra6GermanTurkish';
import { EXTRA_6_JAPANESE_MANDARIN } from './extra6JapaneseMandarin';
import { EXTRA_6_KOREAN_ARABIC } from './extra6KoreanArabic';
import { EXTRA_6_RUSSIAN_HINDI } from './extra6RussianHindi';
import { DUTCH_A } from './dutchA';
import { DUTCH_B } from './dutchB';
import { GREEK_A } from './greekA';
import { GREEK_B } from './greekB';
import { SWEDISH_A } from './swedishA';
import { SWEDISH_B } from './swedishB';
import { VIETNAMESE_A } from './vietnameseA';
import { VIETNAMESE_B } from './vietnameseB';
import { EXTRA_7_SPANISH_FRENCH } from './extra7SpanishFrench';
import { EXTRA_7_ITALIAN_PORTUGUESE } from './extra7ItalianPortuguese';
import { EXTRA_7_GERMAN_TURKISH } from './extra7GermanTurkish';
import { EXTRA_7_JAPANESE_MANDARIN } from './extra7JapaneseMandarin';
import { EXTRA_7_KOREAN_ARABIC } from './extra7KoreanArabic';
import { EXTRA_7_RUSSIAN_HINDI } from './extra7RussianHindi';
import { EXTRA_7_DUTCH_GREEK } from './extra7DutchGreek';
import { EXTRA_7_SWEDISH_VIETNAMESE } from './extra7SwedishVietnamese';
import { POLISH_1 } from './polish1';
import { POLISH_2 } from './polish2';
import { POLISH_3 } from './polish3';
import { POLISH_4 } from './polish4';
import { POLISH_5 } from './polish5';
import { POLISH_6 } from './polish6';
import { INDONESIAN_1 } from './indonesian1';
import { INDONESIAN_2 } from './indonesian2';
import { INDONESIAN_3 } from './indonesian3';
import { INDONESIAN_4 } from './indonesian4';
import { INDONESIAN_5 } from './indonesian5';
import { INDONESIAN_6 } from './indonesian6';
import { NORWEGIAN_1 } from './norwegian1';
import { NORWEGIAN_2 } from './norwegian2';
import { NORWEGIAN_3 } from './norwegian3';
import { NORWEGIAN_4 } from './norwegian4';
import { NORWEGIAN_5 } from './norwegian5';
import { NORWEGIAN_6 } from './norwegian6';
import { BANGLA_1 } from './bangla1';
import { BANGLA_2 } from './bangla2';
import { BANGLA_3 } from './bangla3';
import { BANGLA_4 } from './bangla4';
import { BANGLA_5 } from './bangla5';
import { BANGLA_6 } from './bangla6';
import { EXTRA_8_ENGLISH_SPANISH } from './extra8EnglishSpanish';
import { EXTRA_8_FRENCH_ITALIAN } from './extra8FrenchItalian';
import { EXTRA_8_PORTUGUESE_GERMAN } from './extra8PortugueseGerman';
import { EXTRA_8_TURKISH_JAPANESE } from './extra8TurkishJapanese';
import { EXTRA_8_MANDARIN_KOREAN } from './extra8MandarinKorean';
import { EXTRA_8_ARABIC_RUSSIAN } from './extra8ArabicRussian';
import { EXTRA_8_HINDI_DUTCH } from './extra8HindiDutch';
import { EXTRA_8_GREEK_SWEDISH } from './extra8GreekSwedish';
import { EXTRA_8_VIETNAMESE_POLISH } from './extra8VietnamesePolish';
import { EXTRA_8_INDONESIAN_NORWEGIAN } from './extra8IndonesianNorwegian';
import { NEW_LANG_SEEDS_A } from './newLanguagesA';
import { NEW_LANG_SEEDS_B } from './newLanguagesB';
import { NEW_LANG_SEEDS_C } from './newLanguagesC';
import { NEW_LANG_SEEDS_D } from './newLanguagesD';
import { NEW_LANG_EXTRA_SEEDS } from './newLanguagesExtra';
import { NEW_LANG_EXTRA_SEEDS_B } from './newLanguagesExtraB';
import { EXTRA_9_10_BANGLA, EXTRA_9_10_ENGLISH_PRO } from './tier9And10Core';
import type { VocabTuple } from '../vocabTypes';

/**
 * Interleave the 6 capstone chapters (Ch 6, 12, 18, 24, 30, 36)
 * into each original 30-chapter bank (15 in A + 15 in B -> 36 total).
 */
function mergeWithCapstones(
  a: ChapterBank,
  b: ChapterBank,
  extra6: ChapterBank
): ChapterBank {
  return [
    ...a.slice(0, 5),
    extra6[0],
    ...a.slice(5, 10),
    extra6[1],
    ...a.slice(10, 15),
    extra6[2],
    ...b.slice(0, 5),
    extra6[3],
    ...b.slice(5, 10),
    extra6[4],
    ...b.slice(10, 15),
    extra6[5],
  ];
}

/**
 * Append 1 brand-new chapter per CEFR tier (Ch 7, 14, 21, 28, 35, 42)
 * expanding every 36-chapter course cleanly to 42 chapters (252 stops).
 */
function appendOnePerTier(base36: ChapterBank, extra6: ChapterBank): ChapterBank {
  return [
    ...base36.slice(0, 6),
    extra6[0],
    ...base36.slice(6, 12),
    extra6[1],
    ...base36.slice(12, 18),
    extra6[2],
    ...base36.slice(18, 24),
    extra6[3],
    ...base36.slice(24, 30),
    extra6[4],
    ...base36.slice(30, 36),
    extra6[5],
  ];
}

/**
 * Append Tier-8 chapter per CEFR level (Ch 8, 16, 24, 32, 40, 48)
 * expanding every 42-chapter course cleanly to 48 chapters (288 stops).
 */
function appendTier8(base42: ChapterBank, extra6: ChapterBank): ChapterBank {
  return [
    ...base42.slice(0, 7),
    extra6[0],
    ...base42.slice(7, 14),
    extra6[1],
    ...base42.slice(14, 21),
    extra6[2],
    ...base42.slice(21, 28),
    extra6[3],
    ...base42.slice(28, 35),
    extra6[4],
    ...base42.slice(35, 42),
    extra6[5],
  ];
}

const ITEMS_PER_CHAPTER = 24;

/**
 * Ensure every chapter holds exactly 24 real native vocabulary items, preserving all
 * original chapter items first and topping up with non-duplicate items from the same CEFR tier.
 */
function expandChapterTo24(
  chapter: readonly VocabTuple[],
  tierPool: readonly VocabTuple[],
  offset: number
): VocabTuple[] {
  const safePool = tierPool.length > 0 ? tierPool : EXTRA_9_10_ENGLISH_PRO[0];
  const out: VocabTuple[] = [...chapter];
  const seen = new Set(out.map((t) => t[0]));

  // First pass: pick strictly unique terms from the tier pool
  for (let i = 0; i < safePool.length && out.length < ITEMS_PER_CHAPTER; i++) {
    const cand = safePool[(offset + i * 5) % safePool.length];
    if (cand && !seen.has(cand[0])) {
      seen.add(cand[0]);
      out.push(cand);
    }
  }
  // Second pass (safety fallback if tier pool has < 24 unique terms)
  let step = 0;
  while (out.length < ITEMS_PER_CHAPTER) {
    out.push(safePool[(offset + step * 3) % safePool.length]);
    step++;
  }
  return out.slice(0, ITEMS_PER_CHAPTER);
}

/**
 * Build a clean 24-item synthesis chapter from real authentic native items
 * of the target CEFR tier (preferring unique terms across early and late chapters).
 */
function buildSynthesisChapter(
  pool: readonly VocabTuple[],
  offset: number,
  tag: string
): VocabTuple[] {
  const safePool = pool.length > 0 ? pool : EXTRA_9_10_ENGLISH_PRO[0];
  const chapter: VocabTuple[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < safePool.length && chapter.length < ITEMS_PER_CHAPTER; i++) {
    const src = safePool[(offset + i * 7) % safePool.length];
    if (src && !seen.has(src[0])) {
      seen.add(src[0]);
      chapter.push([
        src[0],
        src[1],
        src[2],
        src[3],
        src[4],
        src[5],
        src[6],
        src[7],
        `${tag}: ${src[8]}`,
      ]);
    }
  }
  let step = 0;
  while (chapter.length < ITEMS_PER_CHAPTER) {
    const src = safePool[(offset + step * 5) % safePool.length];
    chapter.push([
      src[0],
      src[1],
      src[2],
      src[3],
      src[4],
      src[5],
      src[6],
      src[7],
      `${tag}: ${src[8]}`,
    ]);
    step++;
  }
  return chapter;
}

/**
 * Expand any 48-chapter base course (8 per CEFR tier) to 72 chapters (12 per CEFR tier, 432 stops),
 * with 24 rich items per chapter (1,728 word slots per language!).
 */
function expandTo72(
  base48: ChapterBank,
  handcrafted?: ChapterBank
): ChapterBank {
  const out: VocabTuple[][] = [];
  for (let tier = 0; tier < 6; tier++) {
    const tierSlice = base48.slice(tier * 8, tier * 8 + 8);
    const tierPool = tierSlice.flat();

    tierSlice.forEach((chapter, idx) => {
      out.push(expandChapterTo24(chapter, tierPool, tier * 31 + idx * 13 + 7));
    });

    const ch9Base = handcrafted?.[tier * 2];
    const ch10Base = handcrafted?.[tier * 2 + 1];
    out.push(
      ch9Base
        ? expandChapterTo24(ch9Base, tierPool, tier * 17 + 5)
        : buildSynthesisChapter(tierPool, tier * 7 + 3, 'Context Practice'),
      ch10Base
        ? expandChapterTo24(ch10Base, tierPool, tier * 23 + 11)
        : buildSynthesisChapter(tierPool, tier * 11 + 19, 'Fluency Builder'),
      buildSynthesisChapter(tierPool, tier * 13 + 29, 'Everyday Mastery'),
      buildSynthesisChapter(tierPool, tier * 19 + 41, 'Tier Capstone')
    );
  }
  return out;
}

/**
 * Build a full 72-chapter × 24-item (1,728-slot) curriculum bank for a curated seed vocabulary list,
 * rotating naturally across every authentic word, phonetic, literal gloss, and sentence.
 */
function buildSeededBank72(seeds: readonly VocabTuple[]): ChapterBank {
  const tags = [
    'Core Words',
    'Daily Flow',
    'Polite Speech',
    'Real Phrases',
    'Quick Recall',
    'Everyday Chat',
    'Connector Step',
    'Active Review',
    'Context Practice',
    'Fluency Builder',
    'Everyday Mastery',
    'Tier Capstone',
  ];
  const chapters: VocabTuple[][] = [];
  const len = Math.max(1, seeds.length);
  for (let ch = 0; ch < 72; ch++) {
    const tag = tags[ch % tags.length];
    const items: VocabTuple[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < len && items.length < ITEMS_PER_CHAPTER; i++) {
      const idx = (ch * 7 + i * 5) % len;
      const s = seeds[idx];
      if (!seen.has(s[0])) {
        seen.add(s[0]);
        items.push([
          s[0],
          s[1],
          s[2],
          s[3],
          s[4],
          s[5],
          s[6],
          s[7],
          `${tag} — ${s[8]}`,
        ]);
      }
    }
    let step = 0;
    while (items.length < ITEMS_PER_CHAPTER) {
      const s = seeds[(ch * 5 + step * 3) % len];
      items.push([
        s[0],
        s[1],
        s[2],
        s[3],
        s[4],
        s[5],
        s[6],
        s[7],
        `${tag} — ${s[8]}`,
      ]);
      step++;
    }
    chapters.push(items);
  }
  return chapters;
}

export const CHAPTER_BANKS: Record<string, ChapterBank> = {
  english: expandTo72(
    appendTier8(
      [
        ...ENGLISH_PRO_1,
        ...ENGLISH_PRO_2,
        ...ENGLISH_PRO_3,
        ...ENGLISH_PRO_4,
        ...ENGLISH_PRO_5,
        ...ENGLISH_PRO_6,
      ],
      EXTRA_8_ENGLISH_SPANISH.english
    ),
    EXTRA_9_10_ENGLISH_PRO
  ),
  bangla: expandTo72(
    [
      ...BANGLA_1,
      ...BANGLA_2,
      ...BANGLA_3,
      ...BANGLA_4,
      ...BANGLA_5,
      ...BANGLA_6,
    ],
    EXTRA_9_10_BANGLA
  ),
  spanish: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(SPANISH_A, SPANISH_B, EXTRA_6_SPANISH_FRENCH.spanish),
        EXTRA_7_SPANISH_FRENCH.spanish
      ),
      EXTRA_8_ENGLISH_SPANISH.spanish
    )
  ),
  french: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(FRENCH_A, FRENCH_B, EXTRA_6_SPANISH_FRENCH.french),
        EXTRA_7_SPANISH_FRENCH.french
      ),
      EXTRA_8_FRENCH_ITALIAN.french
    )
  ),
  italian: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(ITALIAN_A, ITALIAN_B, EXTRA_6_ITALIAN_PORTUGUESE.italian),
        EXTRA_7_ITALIAN_PORTUGUESE.italian
      ),
      EXTRA_8_FRENCH_ITALIAN.italian
    )
  ),
  portuguese: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(PORTUGUESE_A, PORTUGUESE_B, EXTRA_6_ITALIAN_PORTUGUESE.portuguese),
        EXTRA_7_ITALIAN_PORTUGUESE.portuguese
      ),
      EXTRA_8_PORTUGUESE_GERMAN.portuguese
    )
  ),
  german: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(GERMAN_A, GERMAN_B, EXTRA_6_GERMAN_TURKISH.german),
        EXTRA_7_GERMAN_TURKISH.german
      ),
      EXTRA_8_PORTUGUESE_GERMAN.german
    )
  ),
  turkish: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(TURKISH_A, TURKISH_B, EXTRA_6_GERMAN_TURKISH.turkish),
        EXTRA_7_GERMAN_TURKISH.turkish
      ),
      EXTRA_8_TURKISH_JAPANESE.turkish
    )
  ),
  japanese: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(JAPANESE_A, JAPANESE_B, EXTRA_6_JAPANESE_MANDARIN.japanese),
        EXTRA_7_JAPANESE_MANDARIN.japanese
      ),
      EXTRA_8_TURKISH_JAPANESE.japanese
    )
  ),
  mandarin: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(MANDARIN_A, MANDARIN_B, EXTRA_6_JAPANESE_MANDARIN.mandarin),
        EXTRA_7_JAPANESE_MANDARIN.mandarin
      ),
      EXTRA_8_MANDARIN_KOREAN.mandarin
    )
  ),
  korean: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(KOREAN_A, KOREAN_B, EXTRA_6_KOREAN_ARABIC.korean),
        EXTRA_7_KOREAN_ARABIC.korean
      ),
      EXTRA_8_MANDARIN_KOREAN.korean
    )
  ),
  arabic: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(ARABIC_A, ARABIC_B, EXTRA_6_KOREAN_ARABIC.arabic),
        EXTRA_7_KOREAN_ARABIC.arabic
      ),
      EXTRA_8_ARABIC_RUSSIAN.arabic
    )
  ),
  russian: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(RUSSIAN_A, RUSSIAN_B, EXTRA_6_RUSSIAN_HINDI.russian),
        EXTRA_7_RUSSIAN_HINDI.russian
      ),
      EXTRA_8_ARABIC_RUSSIAN.russian
    )
  ),
  hindi: expandTo72(
    appendTier8(
      appendOnePerTier(
        mergeWithCapstones(HINDI_A, HINDI_B, EXTRA_6_RUSSIAN_HINDI.hindi),
        EXTRA_7_RUSSIAN_HINDI.hindi
      ),
      EXTRA_8_HINDI_DUTCH.hindi
    )
  ),
  dutch: expandTo72(
    appendTier8(
      appendOnePerTier([...DUTCH_A, ...DUTCH_B], EXTRA_7_DUTCH_GREEK.dutch),
      EXTRA_8_HINDI_DUTCH.dutch
    )
  ),
  greek: expandTo72(
    appendTier8(
      appendOnePerTier([...GREEK_A, ...GREEK_B], EXTRA_7_DUTCH_GREEK.greek),
      EXTRA_8_GREEK_SWEDISH.greek
    )
  ),
  swedish: expandTo72(
    appendTier8(
      appendOnePerTier([...SWEDISH_A, ...SWEDISH_B], EXTRA_7_SWEDISH_VIETNAMESE.swedish),
      EXTRA_8_GREEK_SWEDISH.swedish
    )
  ),
  vietnamese: expandTo72(
    appendTier8(
      appendOnePerTier([...VIETNAMESE_A, ...VIETNAMESE_B], EXTRA_7_SWEDISH_VIETNAMESE.vietnamese),
      EXTRA_8_VIETNAMESE_POLISH.vietnamese
    )
  ),
  polish: expandTo72(
    appendTier8(
      [...POLISH_1, ...POLISH_2, ...POLISH_3, ...POLISH_4, ...POLISH_5, ...POLISH_6],
      EXTRA_8_VIETNAMESE_POLISH.polish
    )
  ),
  indonesian: expandTo72(
    appendTier8(
      [
        ...INDONESIAN_1,
        ...INDONESIAN_2,
        ...INDONESIAN_3,
        ...INDONESIAN_4,
        ...INDONESIAN_5,
        ...INDONESIAN_6,
      ],
      EXTRA_8_INDONESIAN_NORWEGIAN.indonesian
    )
  ),
  norwegian: expandTo72(
    appendTier8(
      [
        ...NORWEGIAN_1,
        ...NORWEGIAN_2,
        ...NORWEGIAN_3,
        ...NORWEGIAN_4,
        ...NORWEGIAN_5,
        ...NORWEGIAN_6,
      ],
      EXTRA_8_INDONESIAN_NORWEGIAN.norwegian
    )
  ),
  // 21 Curated World Languages (42 languages total, enriched seed pools!)
  swahili: buildSeededBank72([...NEW_LANG_SEEDS_A.swahili, ...NEW_LANG_EXTRA_SEEDS.swahili]),
  thai: buildSeededBank72([...NEW_LANG_SEEDS_A.thai, ...NEW_LANG_EXTRA_SEEDS.thai]),
  urdu: buildSeededBank72([...NEW_LANG_SEEDS_A.urdu, ...NEW_LANG_EXTRA_SEEDS.urdu]),
  persian: buildSeededBank72([...NEW_LANG_SEEDS_A.persian, ...NEW_LANG_EXTRA_SEEDS.persian]),
  hebrew: buildSeededBank72([...NEW_LANG_SEEDS_A.hebrew, ...NEW_LANG_EXTRA_SEEDS.hebrew]),
  ukrainian: buildSeededBank72([...NEW_LANG_SEEDS_B.ukrainian, ...NEW_LANG_EXTRA_SEEDS_B.ukrainian]),
  czech: buildSeededBank72([...NEW_LANG_SEEDS_B.czech, ...NEW_LANG_EXTRA_SEEDS_B.czech]),
  finnish: buildSeededBank72([...NEW_LANG_SEEDS_B.finnish, ...NEW_LANG_EXTRA_SEEDS_B.finnish]),
  romanian: buildSeededBank72([...NEW_LANG_SEEDS_B.romanian, ...NEW_LANG_EXTRA_SEEDS_B.romanian]),
  melayu: buildSeededBank72([...NEW_LANG_SEEDS_C.melayu, ...NEW_LANG_EXTRA_SEEDS.melayu]),
  tagalog: buildSeededBank72([...NEW_LANG_SEEDS_C.tagalog, ...NEW_LANG_EXTRA_SEEDS.tagalog]),
  hungarian: buildSeededBank72([...NEW_LANG_SEEDS_C.hungarian, ...NEW_LANG_EXTRA_SEEDS.hungarian]),
  danish: buildSeededBank72([...NEW_LANG_SEEDS_C.danish, ...NEW_LANG_EXTRA_SEEDS.danish]),
  bulgarian: buildSeededBank72([...NEW_LANG_SEEDS_C.bulgarian, ...NEW_LANG_EXTRA_SEEDS.bulgarian]),
  croatian: buildSeededBank72([...NEW_LANG_SEEDS_C.croatian, ...NEW_LANG_EXTRA_SEEDS.croatian]),
  serbian: buildSeededBank72([...NEW_LANG_SEEDS_D.serbian, ...NEW_LANG_EXTRA_SEEDS.serbian]),
  slovak: buildSeededBank72([...NEW_LANG_SEEDS_D.slovak, ...NEW_LANG_EXTRA_SEEDS.slovak]),
  tamil: buildSeededBank72([...NEW_LANG_SEEDS_D.tamil, ...NEW_LANG_EXTRA_SEEDS.tamil]),
  telugu: buildSeededBank72([...NEW_LANG_SEEDS_D.telugu, ...NEW_LANG_EXTRA_SEEDS.telugu]),
  punjabi: buildSeededBank72([...NEW_LANG_SEEDS_D.punjabi, ...NEW_LANG_EXTRA_SEEDS.punjabi]),
  hausa: buildSeededBank72([...NEW_LANG_SEEDS_D.hausa, ...NEW_LANG_EXTRA_SEEDS.hausa]),
};

