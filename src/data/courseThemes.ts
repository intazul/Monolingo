export interface CourseVisualTheme {
  paletteName: string;
  meshStyle: string;
  orbOuterGlow: string;
  dailyGradStart: string;
  dailyGradEnd: string;
  memoryStroke: string;
  masteryStroke: string;
  waveFront: string;
  waveBack: string;
  fluidBodyStyle: string;
  primaryBtnClass: string;
  accentTextClass: string;
  softSurfaceClass: string;
  greetings: {
    morning: {native: string; english: string};
    afternoon: {native: string; english: string};
    evening: {native: string; english: string};
  };
}

export const COURSE_THEMES: Record<string, CourseVisualTheme> = {
  spanish: {
    paletteName: 'Mediterranean Cobalt & Sunlit Gold',
    meshStyle:
      'radial-gradient(circle at 18% 20%, rgba(14,165,233,0.14), transparent 45%), radial-gradient(circle at 82% 24%, rgba(245,158,11,0.14), transparent 42%), radial-gradient(circle at 50% 85%, rgba(16,185,129,0.10), transparent 50%)',
    orbOuterGlow: 'rgba(14, 165, 233, 0.22)',
    dailyGradStart: '#F59E0B',
    dailyGradEnd: '#0EA5E9',
    memoryStroke: '#0284C7',
    masteryStroke: '#10B981',
    waveFront: '#0EA5E9',
    waveBack: '#38BDF8',
    fluidBodyStyle: 'linear-gradient(180deg, #0EA5E9 0%, #0284C7 55%, #0369A1 100%)',
    primaryBtnClass:
      'bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white shadow-[0_10px_24px_rgba(2,132,199,0.26)]',
    accentTextClass: 'text-sky-700',
    softSurfaceClass: 'bg-sky-50/80',
    greetings: {
      morning: {native: '¡Buenos días!', english: 'Good morning'},
      afternoon: {native: '¡Buenas tardes!', english: 'Good afternoon'},
      evening: {native: '¡Buenas noches!', english: 'Good evening'},
    },
  },
  french: {
    paletteName: 'Riviera Indigo & Mint',
    meshStyle:
      'radial-gradient(circle at 20% 18%, rgba(99,102,241,0.13), transparent 45%), radial-gradient(circle at 80% 25%, rgba(20,184,166,0.13), transparent 44%), radial-gradient(circle at 50% 88%, rgba(14,165,233,0.10), transparent 50%)',
    orbOuterGlow: 'rgba(99, 102, 241, 0.22)',
    dailyGradStart: '#6366F1',
    dailyGradEnd: '#14B8A6',
    memoryStroke: '#0EA5E9',
    masteryStroke: '#6366F1',
    waveFront: '#6366F1',
    waveBack: '#818CF8',
    fluidBodyStyle: 'linear-gradient(180deg, #6366F1 0%, #4F46E5 55%, #4338CA 100%)',
    primaryBtnClass:
      'bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-[0_10px_24px_rgba(79,70,229,0.25)]',
    accentTextClass: 'text-indigo-700',
    softSurfaceClass: 'bg-indigo-50/80',
    greetings: {
      morning: {native: 'Bonjour !', english: 'Good morning'},
      afternoon: {native: 'Bon après-midi !', english: 'Good afternoon'},
      evening: {native: 'Bonsoir !', english: 'Good evening'},
    },
  },
  japanese: {
    paletteName: 'Sakura Rose & Indigo Ink',
    meshStyle:
      'radial-gradient(circle at 20% 20%, rgba(244,63,94,0.13), transparent 45%), radial-gradient(circle at 82% 24%, rgba(99,102,241,0.13), transparent 44%), radial-gradient(circle at 50% 85%, rgba(251,191,36,0.10), transparent 50%)',
    orbOuterGlow: 'rgba(225, 29, 72, 0.2)',
    dailyGradStart: '#F43F5E',
    dailyGradEnd: '#F59E0B',
    memoryStroke: '#6366F1',
    masteryStroke: '#EC4899',
    waveFront: '#E11D48',
    waveBack: '#FB7185',
    fluidBodyStyle: 'linear-gradient(180deg, #E11D48 0%, #BE123C 55%, #9F1239 100%)',
    primaryBtnClass:
      'bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white shadow-[0_10px_24px_rgba(225,29,72,0.25)]',
    accentTextClass: 'text-rose-700',
    softSurfaceClass: 'bg-rose-50/80',
    greetings: {
      morning: {native: 'おはようございます', english: 'Good morning'},
      afternoon: {native: 'こんにちは', english: 'Good afternoon'},
      evening: {native: 'こんばんは', english: 'Good evening'},
    },
  },
  german: {
    paletteName: 'Alpine Teal & Amber',
    meshStyle:
      'radial-gradient(circle at 18% 22%, rgba(13,148,136,0.14), transparent 45%), radial-gradient(circle at 82% 22%, rgba(245,158,11,0.13), transparent 44%), radial-gradient(circle at 50% 85%, rgba(16,185,129,0.10), transparent 50%)',
    orbOuterGlow: 'rgba(13, 148, 136, 0.22)',
    dailyGradStart: '#0D9488',
    dailyGradEnd: '#F59E0B',
    memoryStroke: '#0EA5E9',
    masteryStroke: '#059669',
    waveFront: '#0D9488',
    waveBack: '#2DD4BF',
    fluidBodyStyle: 'linear-gradient(180deg, #0D9488 0%, #0F766E 55%, #115E59 100%)',
    primaryBtnClass:
      'bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white shadow-[0_10px_24px_rgba(13,148,136,0.25)]',
    accentTextClass: 'text-teal-700',
    softSurfaceClass: 'bg-teal-50/80',
    greetings: {
      morning: {native: 'Guten Morgen!', english: 'Good morning'},
      afternoon: {native: 'Guten Tag!', english: 'Good afternoon'},
      evening: {native: 'Guten Abend!', english: 'Good evening'},
    },
  },
  mandarin: {
    paletteName: 'Vermilion Coral & Imperial Jade',
    meshStyle:
      'radial-gradient(circle at 20% 20%, rgba(239,68,68,0.12), transparent 44%), radial-gradient(circle at 82% 24%, rgba(16,185,129,0.13), transparent 44%), radial-gradient(circle at 50% 85%, rgba(245,158,11,0.11), transparent 50%)',
    orbOuterGlow: 'rgba(220, 38, 38, 0.2)',
    dailyGradStart: '#EF4444',
    dailyGradEnd: '#F59E0B',
    memoryStroke: '#10B981',
    masteryStroke: '#F97316',
    waveFront: '#EA580C',
    waveBack: '#FB923C',
    fluidBodyStyle: 'linear-gradient(180deg, #EA580C 0%, #C2410C 55%, #9A3412 100%)',
    primaryBtnClass:
      'bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white shadow-[0_10px_24px_rgba(234,88,12,0.25)]',
    accentTextClass: 'text-orange-700',
    softSurfaceClass: 'bg-orange-50/80',
    greetings: {
      morning: {native: '早上好！', english: 'Good morning'},
      afternoon: {native: '你好！', english: 'Good afternoon'},
      evening: {native: '晚上好！', english: 'Good evening'},
    },
  },
  italian: {
    paletteName: 'Botanical Emerald & Terracotta',
    meshStyle:
      'radial-gradient(circle at 18% 20%, rgba(16,185,129,0.14), transparent 45%), radial-gradient(circle at 82% 24%, rgba(249,115,22,0.12), transparent 44%), radial-gradient(circle at 50% 85%, rgba(14,165,233,0.10), transparent 50%)',
    orbOuterGlow: 'rgba(5, 150, 105, 0.22)',
    dailyGradStart: '#10B981',
    dailyGradEnd: '#F59E0B',
    memoryStroke: '#0EA5E9',
    masteryStroke: '#10B981',
    waveFront: '#10B981',
    waveBack: '#34D399',
    fluidBodyStyle: 'linear-gradient(180deg, #10B981 0%, #059669 55%, #047857 100%)',
    primaryBtnClass:
      'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-[0_10px_24px_rgba(5,150,105,0.26)]',
    accentTextClass: 'text-emerald-700',
    softSurfaceClass: 'bg-emerald-50/80',
    greetings: {
      morning: {native: 'Buongiorno!', english: 'Good morning'},
      afternoon: {native: 'Buon pomeriggio!', english: 'Good afternoon'},
      evening: {native: 'Buonasera!', english: 'Good evening'},
    },
  },
  english: {
    paletteName: 'Savile Navy & Burnished Gold',
    meshStyle:
      'radial-gradient(circle at 18% 20%, rgba(15,23,42,0.10), transparent 46%), radial-gradient(circle at 82% 22%, rgba(217,119,6,0.14), transparent 44%), radial-gradient(circle at 50% 86%, rgba(14,165,233,0.10), transparent 50%)',
    orbOuterGlow: 'rgba(217, 119, 6, 0.22)',
    dailyGradStart: '#D97706',
    dailyGradEnd: '#0F172A',
    memoryStroke: '#0284C7',
    masteryStroke: '#059669',
    waveFront: '#0F172A',
    waveBack: '#334155',
    fluidBodyStyle: 'linear-gradient(180deg, #1E293B 0%, #0F172A 60%, #020617 100%)',
    primaryBtnClass:
      'bg-gradient-to-r from-slate-900 via-slate-800 to-amber-700 hover:from-slate-950 hover:to-amber-800 text-white shadow-[0_10px_24px_rgba(15,23,42,0.24)]',
    accentTextClass: 'text-amber-700',
    softSurfaceClass: 'bg-amber-50/80',
    greetings: {
      morning: {native: 'Good morning — Executive Studio', english: 'Elevate your professional vocabulary'},
      afternoon: {native: 'Good afternoon — Executive Studio', english: 'Sharpen your articulate command'},
      evening: {native: 'Good evening — Executive Studio', english: 'Refine your boardroom fluency'},
    },
  },
  bangla: {
    paletteName: 'Bengal Emerald & Terracotta Gold',
    meshStyle:
      'radial-gradient(circle at 16% 18%, rgba(5,150,105,0.16), transparent 46%), radial-gradient(circle at 84% 24%, rgba(225,29,72,0.12), transparent 44%), radial-gradient(circle at 50% 88%, rgba(245,158,11,0.13), transparent 50%)',
    orbOuterGlow: 'rgba(5, 150, 105, 0.24)',
    dailyGradStart: '#059669',
    dailyGradEnd: '#E11D48',
    memoryStroke: '#0284C7',
    masteryStroke: '#10B981',
    waveFront: '#047857',
    waveBack: '#10B981',
    fluidBodyStyle: 'linear-gradient(180deg, #10B981 0%, #047857 60%, #064E3B 100%)',
    primaryBtnClass:
      'bg-gradient-to-r from-emerald-700 via-teal-700 to-rose-600 hover:from-emerald-800 hover:to-rose-700 text-white shadow-[0_10px_24px_rgba(4,120,87,0.26)]',
    accentTextClass: 'text-emerald-700',
    softSurfaceClass: 'bg-emerald-50/80',
    greetings: {
      morning: {native: 'Shubho Shokal!', english: 'Good morning (Banglish)'},
      afternoon: {native: 'Shubho Dupur!', english: 'Good afternoon (Banglish)'},
      evening: {native: 'Shubho Shondhya!', english: 'Good evening (Banglish)'},
    },
  },
};

const DEFAULT_THEME: CourseVisualTheme = COURSE_THEMES.italian;

const EXTRA_GREETINGS: Record<
  string,
  CourseVisualTheme['greetings'] & {base: keyof typeof COURSE_THEMES}
> = {
  portuguese: {
    base: 'italian',
    morning: {native: 'Bom dia!', english: 'Good morning'},
    afternoon: {native: 'Boa tarde!', english: 'Good afternoon'},
    evening: {native: 'Boa noite!', english: 'Good evening'},
  },
  korean: {
    base: 'french',
    morning: {native: '좋은 아침이에요', english: 'Good morning'},
    afternoon: {native: '안녕하세요', english: 'Hello'},
    evening: {native: '좋은 저녁이에요', english: 'Good evening'},
  },
  arabic: {
    base: 'german',
    morning: {native: 'صباح الخير', english: 'Good morning'},
    afternoon: {native: 'مرحباً بك', english: 'Welcome'},
    evening: {native: 'مساء الخير', english: 'Good evening'},
  },
  russian: {
    base: 'spanish',
    morning: {native: 'Доброе утро!', english: 'Good morning'},
    afternoon: {native: 'Добрый день!', english: 'Good afternoon'},
    evening: {native: 'Добрый вечер!', english: 'Good evening'},
  },
  hindi: {
    base: 'mandarin',
    morning: {native: 'सुप्रभात!', english: 'Good morning'},
    afternoon: {native: 'नमस्ते!', english: 'Hello'},
    evening: {native: 'शुभ संध्या!', english: 'Good evening'},
  },
  turkish: {
    base: 'japanese',
    morning: {native: 'Günaydın!', english: 'Good morning'},
    afternoon: {native: 'İyi günler!', english: 'Good afternoon'},
    evening: {native: 'İyi akşamlar!', english: 'Good evening'},
  },
  dutch: {
    base: 'mandarin',
    morning: {native: 'Goedemorgen!', english: 'Good morning'},
    afternoon: {native: 'Goedemiddag!', english: 'Good afternoon'},
    evening: {native: 'Goedenavond!', english: 'Good evening'},
  },
  greek: {
    base: 'spanish',
    morning: {native: 'Καλημέρα!', english: 'Good morning'},
    afternoon: {native: 'Γεια σας!', english: 'Hello'},
    evening: {native: 'Καλησπέρα!', english: 'Good evening'},
  },
  swedish: {
    base: 'french',
    morning: {native: 'God morgon!', english: 'Good morning'},
    afternoon: {native: 'God dag!', english: 'Good afternoon'},
    evening: {native: 'God kväll!', english: 'Good evening'},
  },
  vietnamese: {
    base: 'italian',
    morning: {native: 'Chào buổi sáng!', english: 'Good morning'},
    afternoon: {native: 'Xin chào!', english: 'Hello'},
    evening: {native: 'Chào buổi tối!', english: 'Good evening'},
  },
  polish: {
    base: 'japanese',
    morning: {native: 'Dzień dobry!', english: 'Good morning'},
    afternoon: {native: 'Miłego popołudnia!', english: 'Good afternoon'},
    evening: {native: 'Dobry wieczór!', english: 'Good evening'},
  },
  indonesian: {
    base: 'italian',
    morning: {native: 'Selamat pagi!', english: 'Good morning'},
    afternoon: {native: 'Selamat siang!', english: 'Good afternoon'},
    evening: {native: 'Selamat malam!', english: 'Good evening'},
  },
  norwegian: {
    base: 'spanish',
    morning: {native: 'God morgen!', english: 'Good morning'},
    afternoon: {native: 'God ettermiddag!', english: 'Good afternoon'},
    evening: {native: 'God kveld!', english: 'Good evening'},
  },
  swahili: {
    base: 'italian',
    morning: {native: 'Habari za asubuhi!', english: 'Good morning'},
    afternoon: {native: 'Habari za mchana!', english: 'Good afternoon'},
    evening: {native: 'Habari za jioni!', english: 'Good evening'},
  },
  thai: {
    base: 'japanese',
    morning: {native: 'อรุณสวัสดิ์ครับ', english: 'Good morning'},
    afternoon: {native: 'สวัสดีครับ', english: 'Hello'},
    evening: {native: 'สายัณห์สวัสดิ์ครับ', english: 'Good evening'},
  },
  urdu: {
    base: 'bangla',
    morning: {native: 'صبح بخیر!', english: 'Good morning'},
    afternoon: {native: 'السلام علیکم!', english: 'Peace be upon you'},
    evening: {native: 'شام بخیر!', english: 'Good evening'},
  },
  persian: {
    base: 'french',
    morning: {native: 'صبح بخیر!', english: 'Good morning'},
    afternoon: {native: 'روز بخیر!', english: 'Good afternoon'},
    evening: {native: 'عصر بخیر!', english: 'Good evening'},
  },
  hebrew: {
    base: 'spanish',
    morning: {native: 'בוקר טוב!', english: 'Good morning'},
    afternoon: {native: 'צהריים טובים!', english: 'Good afternoon'},
    evening: {native: 'ערב טוב!', english: 'Good evening'},
  },
  ukrainian: {
    base: 'spanish',
    morning: {native: 'Доброго ранку!', english: 'Good morning'},
    afternoon: {native: 'Добрий день!', english: 'Good afternoon'},
    evening: {native: 'Добрий вечір!', english: 'Good evening'},
  },
  czech: {
    base: 'german',
    morning: {native: 'Dobré ráno!', english: 'Good morning'},
    afternoon: {native: 'Dobrý den!', english: 'Good afternoon'},
    evening: {native: 'Dobrý večer!', english: 'Good evening'},
  },
  finnish: {
    base: 'french',
    morning: {native: 'Hyvää huomenta!', english: 'Good morning'},
    afternoon: {native: 'Hyvää päivää!', english: 'Good afternoon'},
    evening: {native: 'Hyvää iltaa!', english: 'Good evening'},
  },
  romanian: {
    base: 'mandarin',
    morning: {native: 'Bună dimineața!', english: 'Good morning'},
    afternoon: {native: 'Bună ziua!', english: 'Good afternoon'},
    evening: {native: 'Bună seara!', english: 'Good evening'},
  },
  melayu: {
    base: 'spanish',
    morning: {native: 'Selamat pagi!', english: 'Good morning'},
    afternoon: {native: 'Selamat tengah hari!', english: 'Good afternoon'},
    evening: {native: 'Selamat petang!', english: 'Good evening'},
  },
  tagalog: {
    base: 'mandarin',
    morning: {native: 'Magandang umaga!', english: 'Good morning'},
    afternoon: {native: 'Magandang hapon!', english: 'Good afternoon'},
    evening: {native: 'Magandang gabi!', english: 'Good evening'},
  },
  hungarian: {
    base: 'german',
    morning: {native: 'Jó reggelt!', english: 'Good morning'},
    afternoon: {native: 'Jó napot!', english: 'Good afternoon'},
    evening: {native: 'Jó estét!', english: 'Good evening'},
  },
  danish: {
    base: 'french',
    morning: {native: 'Godmorgen!', english: 'Good morning'},
    afternoon: {native: 'God eftermiddag!', english: 'Good afternoon'},
    evening: {native: 'Godaften!', english: 'Good evening'},
  },
  bulgarian: {
    base: 'spanish',
    morning: {native: 'Добро утро!', english: 'Good morning'},
    afternoon: {native: 'Добър ден!', english: 'Good afternoon'},
    evening: {native: 'Добър вечер!', english: 'Good evening'},
  },
  croatian: {
    base: 'french',
    morning: {native: 'Dobro jutro!', english: 'Good morning'},
    afternoon: {native: 'Dobar dan!', english: 'Good afternoon'},
    evening: {native: 'Dobra večer!', english: 'Good evening'},
  },
  serbian: {
    base: 'german',
    morning: {native: 'Добро јутро!', english: 'Good morning'},
    afternoon: {native: 'Добар дан!', english: 'Good afternoon'},
    evening: {native: 'Добро вече!', english: 'Good evening'},
  },
  slovak: {
    base: 'spanish',
    morning: {native: 'Dobré ráno!', english: 'Good morning'},
    afternoon: {native: 'Dobrý deň!', english: 'Good afternoon'},
    evening: {native: 'Dobrý večer!', english: 'Good evening'},
  },
  tamil: {
    base: 'mandarin',
    morning: {native: 'காலை வணக்கம்!', english: 'Good morning'},
    afternoon: {native: 'மதிய வணக்கம்!', english: 'Good afternoon'},
    evening: {native: 'மாலை வணக்கம்!', english: 'Good evening'},
  },
  telugu: {
    base: 'french',
    morning: {native: 'శుభోదయం!', english: 'Good morning'},
    afternoon: {native: 'శుభ మధ్యాహ్నం!', english: 'Good afternoon'},
    evening: {native: 'శుభ సాయంత్రం!', english: 'Good evening'},
  },
  punjabi: {
    base: 'mandarin',
    morning: {native: 'ਸ਼ੁਭ ਸਵੇਰ!', english: 'Good morning'},
    afternoon: {native: 'ਸ਼ੁਭ ਦੁਪਹਿਰ!', english: 'Good afternoon'},
    evening: {native: 'ਸ਼ੁਭ ਸ਼ਾਮ!', english: 'Good evening'},
  },
  hausa: {
    base: 'spanish',
    morning: {native: 'Ina kwana!', english: 'Good morning'},
    afternoon: {native: 'Barka da rana!', english: 'Good afternoon'},
    evening: {native: 'Barka da yamma!', english: 'Good evening'},
  },
};

export function getCourseVisualTheme(courseId: string): CourseVisualTheme {
  if (COURSE_THEMES[courseId]) {
    return COURSE_THEMES[courseId];
  }
  const extra = EXTRA_GREETINGS[courseId];
  if (extra) {
    const baseTheme = COURSE_THEMES[extra.base] ?? DEFAULT_THEME;
    return {
      ...baseTheme,
      greetings: {
        morning: extra.morning,
        afternoon: extra.afternoon,
        evening: extra.evening,
      },
    };
  }
  return DEFAULT_THEME;
}

export function getTimeOfDayGreeting(
  theme: CourseVisualTheme
): {native: string; english: string} {
  const hour = new Date().getHours();
  if (hour < 12) return theme.greetings.morning;
  if (hour < 18) return theme.greetings.afternoon;
  return theme.greetings.evening;
}

export function getTimeOfDayAtmosphere(): {
  phase: 'dawn' | 'day' | 'dusk';
  tintMesh: string;
} {
  const hour = new Date().getHours();
  if (hour < 12) {
    return {
      phase: 'dawn',
      tintMesh:
        'radial-gradient(circle at 50% 8%, rgba(251,191,36,0.16), transparent 52%), linear-gradient(180deg, rgba(255,247,237,0.75) 0%, rgba(246,248,252,0.95) 100%)',
    };
  }
  if (hour < 18) {
    return {
      phase: 'day',
      tintMesh:
        'radial-gradient(circle at 50% 6%, rgba(56,189,248,0.13), transparent 52%), linear-gradient(180deg, rgba(240,249,255,0.7) 0%, rgba(246,248,252,0.96) 100%)',
    };
  }
  return {
    phase: 'dusk',
    tintMesh:
      'radial-gradient(circle at 50% 8%, rgba(129,140,248,0.15), transparent 54%), radial-gradient(circle at 80% 25%, rgba(245,158,11,0.12), transparent 46%), linear-gradient(180deg, rgba(238,242,255,0.7) 0%, rgba(246,248,252,0.96) 100%)',
  };
}
