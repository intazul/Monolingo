import type {CEFRLevel, LanguageCourse} from '../types/curriculum';
import {COURSES_PART_1} from './coursesPart1';
import {COURSES_PART_2} from './coursesPart2';
import {COURSES_PART_3} from './coursesPart3';
import {COURSES_PART_4} from './coursesPart4';
import {COURSES_PART_5} from './coursesPart5';
import {COURSES_PART_6} from './coursesPart6';

export const COURSES: LanguageCourse[] = [
  COURSES_PART_4[0], // Flagship English (Pro)
  COURSES_PART_4[COURSES_PART_4.length - 1], // Bangla (Banglish)
  ...COURSES_PART_1,
  ...COURSES_PART_2,
  ...COURSES_PART_3,
  ...COURSES_PART_4.slice(1, -1),
  ...COURSES_PART_5,
  ...COURSES_PART_6,
];

export const CEFR_LEVELS: {
  level: CEFRLevel;
  label: string;
  tier: string;
  description: string;
}[] = [
  {
    level: 'A1',
    label: 'Beginner',
    tier: 'Foundations',
    description: 'Warm greetings, everyday cafés, polite requests, and core phrases.',
  },
  {
    level: 'A2',
    label: 'Elementary',
    tier: 'Navigation',
    description: 'Directions, city transit, timetables, and practical street interactions.',
  },
  {
    level: 'B1',
    label: 'Intermediate',
    tier: 'Everyday Flow',
    description: 'Market conversations, explaining reasons, and personal preferences.',
  },
  {
    level: 'B2',
    label: 'Upper Intermediate',
    tier: 'Fluency',
    description: 'Workplace collaboration, balanced reasoning, and structured opinions.',
  },
  {
    level: 'C1',
    label: 'Advanced',
    tier: 'Professional',
    description: 'Formal negotiations, nuanced conditionals, and institutional tact.',
  },
  {
    level: 'C2',
    label: 'Mastery',
    tier: 'Executive',
    description: 'Rhetorical poise, idioms, and high-register strategic communication.',
  },
];

export function getCourseById(id: string): LanguageCourse {
  return COURSES.find((c) => c.id === id) ?? COURSES[0];
}
