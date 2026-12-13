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

export const CHAPTER_BANKS: Record<string, ChapterBank> = {
  english: [
    ...ENGLISH_PRO_1,
    ...ENGLISH_PRO_2,
    ...ENGLISH_PRO_3,
    ...ENGLISH_PRO_4,
    ...ENGLISH_PRO_5,
    ...ENGLISH_PRO_6,
  ],
  spanish: appendOnePerTier(
    mergeWithCapstones(SPANISH_A, SPANISH_B, EXTRA_6_SPANISH_FRENCH.spanish),
    EXTRA_7_SPANISH_FRENCH.spanish
  ),
  french: appendOnePerTier(
    mergeWithCapstones(FRENCH_A, FRENCH_B, EXTRA_6_SPANISH_FRENCH.french),
    EXTRA_7_SPANISH_FRENCH.french
  ),
  italian: appendOnePerTier(
    mergeWithCapstones(ITALIAN_A, ITALIAN_B, EXTRA_6_ITALIAN_PORTUGUESE.italian),
    EXTRA_7_ITALIAN_PORTUGUESE.italian
  ),
  portuguese: appendOnePerTier(
    mergeWithCapstones(PORTUGUESE_A, PORTUGUESE_B, EXTRA_6_ITALIAN_PORTUGUESE.portuguese),
    EXTRA_7_ITALIAN_PORTUGUESE.portuguese
  ),
  german: appendOnePerTier(
    mergeWithCapstones(GERMAN_A, GERMAN_B, EXTRA_6_GERMAN_TURKISH.german),
    EXTRA_7_GERMAN_TURKISH.german
  ),
  turkish: appendOnePerTier(
    mergeWithCapstones(TURKISH_A, TURKISH_B, EXTRA_6_GERMAN_TURKISH.turkish),
    EXTRA_7_GERMAN_TURKISH.turkish
  ),
  japanese: appendOnePerTier(
    mergeWithCapstones(JAPANESE_A, JAPANESE_B, EXTRA_6_JAPANESE_MANDARIN.japanese),
    EXTRA_7_JAPANESE_MANDARIN.japanese
  ),
  mandarin: appendOnePerTier(
    mergeWithCapstones(MANDARIN_A, MANDARIN_B, EXTRA_6_JAPANESE_MANDARIN.mandarin),
    EXTRA_7_JAPANESE_MANDARIN.mandarin
  ),
  korean: appendOnePerTier(
    mergeWithCapstones(KOREAN_A, KOREAN_B, EXTRA_6_KOREAN_ARABIC.korean),
    EXTRA_7_KOREAN_ARABIC.korean
  ),
  arabic: appendOnePerTier(
    mergeWithCapstones(ARABIC_A, ARABIC_B, EXTRA_6_KOREAN_ARABIC.arabic),
    EXTRA_7_KOREAN_ARABIC.arabic
  ),
  russian: appendOnePerTier(
    mergeWithCapstones(RUSSIAN_A, RUSSIAN_B, EXTRA_6_RUSSIAN_HINDI.russian),
    EXTRA_7_RUSSIAN_HINDI.russian
  ),
  hindi: appendOnePerTier(
    mergeWithCapstones(HINDI_A, HINDI_B, EXTRA_6_RUSSIAN_HINDI.hindi),
    EXTRA_7_RUSSIAN_HINDI.hindi
  ),
  dutch: appendOnePerTier([...DUTCH_A, ...DUTCH_B], EXTRA_7_DUTCH_GREEK.dutch),
  greek: appendOnePerTier([...GREEK_A, ...GREEK_B], EXTRA_7_DUTCH_GREEK.greek),
  swedish: appendOnePerTier([...SWEDISH_A, ...SWEDISH_B], EXTRA_7_SWEDISH_VIETNAMESE.swedish),
  vietnamese: appendOnePerTier([...VIETNAMESE_A, ...VIETNAMESE_B], EXTRA_7_SWEDISH_VIETNAMESE.vietnamese),
  polish: [...POLISH_1, ...POLISH_2, ...POLISH_3, ...POLISH_4, ...POLISH_5, ...POLISH_6],
  indonesian: [
    ...INDONESIAN_1,
    ...INDONESIAN_2,
    ...INDONESIAN_3,
    ...INDONESIAN_4,
    ...INDONESIAN_5,
    ...INDONESIAN_6,
  ],
  norwegian: [
    ...NORWEGIAN_1,
    ...NORWEGIAN_2,
    ...NORWEGIAN_3,
    ...NORWEGIAN_4,
    ...NORWEGIAN_5,
    ...NORWEGIAN_6,
  ],
};
