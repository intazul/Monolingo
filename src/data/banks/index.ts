import type { ChapterBank } from '../vocabTypes';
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

/**
 * Interleave the 6 new capstone chapters (Ch 6, 12, 18, 24, 30, 36)
 * into each existing 30-chapter bank (15 in A + 15 in B -> 36 total).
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

export const CHAPTER_BANKS: Record<string, ChapterBank> = {
  spanish: mergeWithCapstones(SPANISH_A, SPANISH_B, EXTRA_6_SPANISH_FRENCH.spanish),
  french: mergeWithCapstones(FRENCH_A, FRENCH_B, EXTRA_6_SPANISH_FRENCH.french),
  italian: mergeWithCapstones(ITALIAN_A, ITALIAN_B, EXTRA_6_ITALIAN_PORTUGUESE.italian),
  portuguese: mergeWithCapstones(PORTUGUESE_A, PORTUGUESE_B, EXTRA_6_ITALIAN_PORTUGUESE.portuguese),
  german: mergeWithCapstones(GERMAN_A, GERMAN_B, EXTRA_6_GERMAN_TURKISH.german),
  turkish: mergeWithCapstones(TURKISH_A, TURKISH_B, EXTRA_6_GERMAN_TURKISH.turkish),
  japanese: mergeWithCapstones(JAPANESE_A, JAPANESE_B, EXTRA_6_JAPANESE_MANDARIN.japanese),
  mandarin: mergeWithCapstones(MANDARIN_A, MANDARIN_B, EXTRA_6_JAPANESE_MANDARIN.mandarin),
  korean: mergeWithCapstones(KOREAN_A, KOREAN_B, EXTRA_6_KOREAN_ARABIC.korean),
  arabic: mergeWithCapstones(ARABIC_A, ARABIC_B, EXTRA_6_KOREAN_ARABIC.arabic),
  russian: mergeWithCapstones(RUSSIAN_A, RUSSIAN_B, EXTRA_6_RUSSIAN_HINDI.russian),
  hindi: mergeWithCapstones(HINDI_A, HINDI_B, EXTRA_6_RUSSIAN_HINDI.hindi),
  dutch: [...DUTCH_A, ...DUTCH_B],
  greek: [...GREEK_A, ...GREEK_B],
  swedish: [...SWEDISH_A, ...SWEDISH_B],
  vietnamese: [...VIETNAMESE_A, ...VIETNAMESE_B],
};
