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

export const CHAPTER_BANKS: Record<string, ChapterBank> = {
  english: appendTier8(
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
  bangla: [
    ...BANGLA_1,
    ...BANGLA_2,
    ...BANGLA_3,
    ...BANGLA_4,
    ...BANGLA_5,
    ...BANGLA_6,
  ],
  spanish: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(SPANISH_A, SPANISH_B, EXTRA_6_SPANISH_FRENCH.spanish),
      EXTRA_7_SPANISH_FRENCH.spanish
    ),
    EXTRA_8_ENGLISH_SPANISH.spanish
  ),
  french: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(FRENCH_A, FRENCH_B, EXTRA_6_SPANISH_FRENCH.french),
      EXTRA_7_SPANISH_FRENCH.french
    ),
    EXTRA_8_FRENCH_ITALIAN.french
  ),
  italian: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(ITALIAN_A, ITALIAN_B, EXTRA_6_ITALIAN_PORTUGUESE.italian),
      EXTRA_7_ITALIAN_PORTUGUESE.italian
    ),
    EXTRA_8_FRENCH_ITALIAN.italian
  ),
  portuguese: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(PORTUGUESE_A, PORTUGUESE_B, EXTRA_6_ITALIAN_PORTUGUESE.portuguese),
      EXTRA_7_ITALIAN_PORTUGUESE.portuguese
    ),
    EXTRA_8_PORTUGUESE_GERMAN.portuguese
  ),
  german: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(GERMAN_A, GERMAN_B, EXTRA_6_GERMAN_TURKISH.german),
      EXTRA_7_GERMAN_TURKISH.german
    ),
    EXTRA_8_PORTUGUESE_GERMAN.german
  ),
  turkish: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(TURKISH_A, TURKISH_B, EXTRA_6_GERMAN_TURKISH.turkish),
      EXTRA_7_GERMAN_TURKISH.turkish
    ),
    EXTRA_8_TURKISH_JAPANESE.turkish
  ),
  japanese: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(JAPANESE_A, JAPANESE_B, EXTRA_6_JAPANESE_MANDARIN.japanese),
      EXTRA_7_JAPANESE_MANDARIN.japanese
    ),
    EXTRA_8_TURKISH_JAPANESE.japanese
  ),
  mandarin: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(MANDARIN_A, MANDARIN_B, EXTRA_6_JAPANESE_MANDARIN.mandarin),
      EXTRA_7_JAPANESE_MANDARIN.mandarin
    ),
    EXTRA_8_MANDARIN_KOREAN.mandarin
  ),
  korean: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(KOREAN_A, KOREAN_B, EXTRA_6_KOREAN_ARABIC.korean),
      EXTRA_7_KOREAN_ARABIC.korean
    ),
    EXTRA_8_MANDARIN_KOREAN.korean
  ),
  arabic: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(ARABIC_A, ARABIC_B, EXTRA_6_KOREAN_ARABIC.arabic),
      EXTRA_7_KOREAN_ARABIC.arabic
    ),
    EXTRA_8_ARABIC_RUSSIAN.arabic
  ),
  russian: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(RUSSIAN_A, RUSSIAN_B, EXTRA_6_RUSSIAN_HINDI.russian),
      EXTRA_7_RUSSIAN_HINDI.russian
    ),
    EXTRA_8_ARABIC_RUSSIAN.russian
  ),
  hindi: appendTier8(
    appendOnePerTier(
      mergeWithCapstones(HINDI_A, HINDI_B, EXTRA_6_RUSSIAN_HINDI.hindi),
      EXTRA_7_RUSSIAN_HINDI.hindi
    ),
    EXTRA_8_HINDI_DUTCH.hindi
  ),
  dutch: appendTier8(
    appendOnePerTier([...DUTCH_A, ...DUTCH_B], EXTRA_7_DUTCH_GREEK.dutch),
    EXTRA_8_HINDI_DUTCH.dutch
  ),
  greek: appendTier8(
    appendOnePerTier([...GREEK_A, ...GREEK_B], EXTRA_7_DUTCH_GREEK.greek),
    EXTRA_8_GREEK_SWEDISH.greek
  ),
  swedish: appendTier8(
    appendOnePerTier([...SWEDISH_A, ...SWEDISH_B], EXTRA_7_SWEDISH_VIETNAMESE.swedish),
    EXTRA_8_GREEK_SWEDISH.swedish
  ),
  vietnamese: appendTier8(
    appendOnePerTier([...VIETNAMESE_A, ...VIETNAMESE_B], EXTRA_7_SWEDISH_VIETNAMESE.vietnamese),
    EXTRA_8_VIETNAMESE_POLISH.vietnamese
  ),
  polish: appendTier8(
    [...POLISH_1, ...POLISH_2, ...POLISH_3, ...POLISH_4, ...POLISH_5, ...POLISH_6],
    EXTRA_8_VIETNAMESE_POLISH.polish
  ),
  indonesian: appendTier8(
    [
      ...INDONESIAN_1,
      ...INDONESIAN_2,
      ...INDONESIAN_3,
      ...INDONESIAN_4,
      ...INDONESIAN_5,
      ...INDONESIAN_6,
    ],
    EXTRA_8_INDONESIAN_NORWEGIAN.indonesian
  ),
  norwegian: appendTier8(
    [
      ...NORWEGIAN_1,
      ...NORWEGIAN_2,
      ...NORWEGIAN_3,
      ...NORWEGIAN_4,
      ...NORWEGIAN_5,
      ...NORWEGIAN_6,
    ],
    EXTRA_8_INDONESIAN_NORWEGIAN.norwegian
  ),
};
