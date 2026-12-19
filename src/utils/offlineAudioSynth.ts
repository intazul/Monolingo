/**
 * 100% Client-Side Offline Formant Speech Synthesizer & IndexedDB WAV Cache.
 * Generates genuine playable 16-bit PCM WAV clips directly from phonetic strings
 * (with vowel formants F1/F2/F3, consonant bursts/fricatives, stress contours,
 * rising question intonation, and language prosody hints) so every listen control
 * works completely offline in every language—even without OS TTS voices.
 */

const SAMPLE_RATE = 16000;
const AUDIO_DB_NAME = 'monolingua-audio-cache';
const AUDIO_DB_VERSION = 1;
const AUDIO_STORE_NAME = 'clips';

export interface FormantSpec {
  f1: number;
  f2: number;
  f3: number;
  amp: number;
}

const VOWEL_FORMANTS: Record<string, FormantSpec> = {
  a: {f1: 760, f2: 1240, f3: 2550, amp: 1.0},
  ah: {f1: 740, f2: 1120, f3: 2520, amp: 1.0},
  aw: {f1: 580, f2: 880, f3: 2450, amp: 0.96},
  ay: {f1: 530, f2: 1960, f3: 2680, amp: 0.98},
  e: {f1: 520, f2: 1860, f3: 2580, amp: 0.95},
  eh: {f1: 600, f2: 1740, f3: 2520, amp: 0.95},
  ee: {f1: 300, f2: 2290, f3: 3010, amp: 0.88},
  ey: {f1: 420, f2: 2080, f3: 2740, amp: 0.94},
  i: {f1: 360, f2: 2150, f3: 2880, amp: 0.88},
  ih: {f1: 420, f2: 1980, f3: 2650, amp: 0.9},
  o: {f1: 490, f2: 920, f3: 2440, amp: 0.96},
  oh: {f1: 460, f2: 860, f3: 2420, amp: 0.96},
  oo: {f1: 320, f2: 840, f3: 2300, amp: 0.86},
  ow: {f1: 640, f2: 1050, f3: 2460, amp: 0.98},
  oy: {f1: 510, f2: 1380, f3: 2540, amp: 0.95},
  u: {f1: 360, f2: 920, f3: 2360, amp: 0.86},
  uh: {f1: 620, f2: 1220, f3: 2480, amp: 0.92},
  y: {f1: 350, f2: 2100, f3: 2800, amp: 0.84},
};

function getBasePitch(lang: string): number {
  const code = lang.toLowerCase();
  if (code.startsWith('ja') || code.startsWith('zh') || code.startsWith('ko') || code.startsWith('th')) {
    return 198;
  }
  if (code.startsWith('es') || code.startsWith('it') || code.startsWith('pt') || code.startsWith('ro')) {
    return 172;
  }
  if (code.startsWith('fr') || code.startsWith('vi') || code.startsWith('bn')) {
    return 184;
  }
  if (code.startsWith('ar') || code.startsWith('he') || code.startsWith('ur') || code.startsWith('fa')) {
    return 154;
  }
  if (code.startsWith('de') || code.startsWith('nl') || code.startsWith('sv') || code.startsWith('no') || code.startsWith('fi')) {
    return 162;
  }
  if (code.startsWith('ru') || code.startsWith('uk') || code.startsWith('pl') || code.startsWith('cs')) {
    return 158;
  }
  return 170;
}

function getLanguageTempoMultiplier(lang: string): number {
  const prefix = lang.split('-')[0].toLowerCase();
  if (prefix === 'ja' || prefix === 'es' || prefix === 'it' || prefix === 'sw') return 0.94;
  if (prefix === 'fr' || prefix === 'zh' || prefix === 'vi' || prefix === 'th') return 1.06;
  if (prefix === 'de' || prefix === 'fi' || prefix === 'ru' || prefix === 'uk') return 1.02;
  return 1.0;
}

interface ParsedSyllable {
  raw: string;
  onset: string;
  vowel: string;
  coda: string;
  stressed: boolean;
  wordEnd: boolean;
  pauseAfterMs: number;
}

function asciiFallbackText(text: string): string {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¡¿"'«»()[\]{}/\\]/g, ' ');
  const latinCount = (normalized.match(/[a-zA-Z]/g) || []).length;
  if (latinCount >= Math.max(2, Math.floor(normalized.trim().length * 0.25))) {
    return normalized;
  }
  // If non-Latin script arrives with no phonetic string, derive deterministic pronounceable syllables
  // from character code points so rhythm and pitch contour still reflect the real phrase length.
  const consonants = ['m', 'n', 'l', 's', 't', 'k', 'r', 'd', 'p', 'h', 'b', 'v'];
  const vowels = ['a', 'e', 'i', 'o', 'u', 'ah', 'oh', 'ee'];
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words
    .map((w) => {
      const chars = Array.from(w);
      const count = Math.max(1, Math.min(4, Math.ceil(chars.length / 2)));
      const syls: string[] = [];
      for (let i = 0; i < count; i++) {
        const cp = chars[Math.min(chars.length - 1, i * 2)]?.codePointAt(0) ?? 65;
        const c = consonants[cp % consonants.length];
        const v = vowels[(cp >> 2) % vowels.length];
        syls.push(i === 0 ? `${c}${v}`.toUpperCase() : `${c}${v}`);
      }
      return syls.join('-');
    })
    .join(' ');
}

function parsePhoneticToSyllables(rawInput: string, punctuationHint: string): ParsedSyllable[] {
  const cleaned = asciiFallbackText(rawInput)
    .replace(/—|–/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return [
      {
        raw: 'ah',
        onset: '',
        vowel: 'ah',
        coda: '',
        stressed: true,
        wordEnd: true,
        pauseAfterMs: 0,
      },
    ];
  }

  const words = cleaned.split(' ').filter(Boolean);
  const syllables: ParsedSyllable[] = [];

  words.forEach((word, wIdx) => {
    const trailingPunct = /[,;:]$/.test(word)
      ? 145
      : /[.!?]$/.test(word)
      ? 210
      : 0;
    const strippedWord = word.replace(/[^a-zA-Z'-]/g, '');
    if (!strippedWord) return;

    const explicitParts = strippedWord.split('-').filter(Boolean);
    const parts: string[] = [];
    for (const part of explicitParts) {
      if (part.length <= 5) {
        parts.push(part);
      } else {
        const matches = part.match(/[^aeiouyAEIOUY]*[aeiouyAEIOUY]+[^aeiouyAEIOUY]*/g);
        if (matches && matches.length > 0) {
          parts.push(...matches);
        } else {
          parts.push(part);
        }
      }
    }

    parts.forEach((part, pIdx) => {
      const letters = part.replace(/[^a-zA-Z]/g, '');
      if (!letters) return;
      const upperLetters = (letters.match(/[A-Z]/g) || []).length;
      const stressed =
        upperLetters >= 2 ||
        (parts.length > 1 && upperLetters === letters.length) ||
        (parts.length === 1 && letters.length >= 3 && upperLetters === letters.length);

      const lower = letters.toLowerCase();
      const vMatch = lower.match(
        /^([^aeiouy]*)(ah|aw|ay|eh|ee|ey|ih|oh|oo|ow|oy|uh|[aeiouy]+)(.*)$/
      );

      let onset = '';
      let vowel = 'ah';
      let coda = '';
      if (vMatch) {
        onset = vMatch[1] || '';
        vowel = VOWEL_FORMANTS[vMatch[2]] ? vMatch[2] : vMatch[2][0] || 'a';
        coda = vMatch[3] || '';
      } else {
        onset = lower.slice(0, 2);
        vowel = 'uh';
      }

      const isWordEnd = pIdx === parts.length - 1;
      const isLastWord = wIdx === words.length - 1;
      syllables.push({
        raw: part,
        onset,
        vowel: VOWEL_FORMANTS[vowel] ? vowel : 'ah',
        coda,
        stressed,
        wordEnd: isWordEnd,
        pauseAfterMs: isWordEnd && !isLastWord ? Math.max(48, trailingPunct) : 0,
      });
    });
  });

  // Cap extreme length to keep clip snappy & small in IndexedDB
  if (syllables.length > 42) {
    return syllables.slice(0, 42);
  }
  if (syllables.length === 0) {
    const isQ = punctuationHint.includes('?');
    return [
      {
        raw: 'ah',
        onset: '',
        vowel: isQ ? 'ee' : 'ah',
        coda: '',
        stressed: true,
        wordEnd: true,
        pauseAfterMs: 0,
      },
    ];
  }
  return syllables;
}

class ResonatorFilter {
  private a1 = 0;
  private a2 = 0;
  private b0 = 0;
  private y1 = 0;
  private y2 = 0;

  configure(freq: number, bandwidth: number): void {
    const clampedFreq = Math.max(80, Math.min(SAMPLE_RATE * 0.46, freq));
    const r = Math.exp((-Math.PI * bandwidth) / SAMPLE_RATE);
    const theta = (2 * Math.PI * clampedFreq) / SAMPLE_RATE;
    this.a1 = -2 * r * Math.cos(theta);
    this.a2 = r * r;
    this.b0 = 1 - r;
  }

  process(x: number): number {
    const y = this.b0 * x - this.a1 * this.y1 - this.a2 * this.y2;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }

  reset(): void {
    this.y1 = 0;
    this.y2 = 0;
  }
}

function encodeWavFromFloat32(samples: Float32Array): ArrayBuffer {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return buffer;
}

function seededNoise(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };
}

function consonantNoiseBand(consonant: string): {center: number; bw: number; voiced: boolean; gain: number; ms: number} | null {
  const c = consonant.toLowerCase();
  if (!c) return null;
  if (c.includes('sh') || c.includes('ch')) return {center: 2650, bw: 900, voiced: false, gain: 0.24, ms: 58};
  if (c.includes('zh') || c.includes('j')) return {center: 2200, bw: 750, voiced: true, gain: 0.22, ms: 52};
  if (c.includes('s') || c.includes('c')) return {center: 4600, bw: 1200, voiced: false, gain: 0.2, ms: 56};
  if (c.includes('z')) return {center: 3900, bw: 1000, voiced: true, gain: 0.18, ms: 52};
  if (c.includes('f') || c.includes('th')) return {center: 3200, bw: 1400, voiced: false, gain: 0.14, ms: 48};
  if (c.includes('v')) return {center: 2400, bw: 900, voiced: true, gain: 0.15, ms: 44};
  if (c.includes('h')) return {center: 1800, bw: 1100, voiced: false, gain: 0.12, ms: 42};
  if (c.includes('k') || c.includes('q') || c.includes('x')) return {center: 2100, bw: 950, voiced: false, gain: 0.22, ms: 26};
  if (c.includes('t')) return {center: 3400, bw: 1100, voiced: false, gain: 0.2, ms: 22};
  if (c.includes('p')) return {center: 950, bw: 600, voiced: false, gain: 0.16, ms: 20};
  if (c.includes('g')) return {center: 1400, bw: 650, voiced: true, gain: 0.18, ms: 24};
  if (c.includes('d')) return {center: 2300, bw: 700, voiced: true, gain: 0.17, ms: 20};
  if (c.includes('b')) return {center: 780, bw: 500, voiced: true, gain: 0.16, ms: 20};
  if (c.includes('m') || c.includes('n')) return {center: 280, bw: 110, voiced: true, gain: 0.22, ms: 40};
  if (c.includes('l') || c.includes('r') || c.includes('w')) return {center: 520, bw: 240, voiced: true, gain: 0.2, ms: 34};
  return null;
}

export function synthesizeOfflineSpeechWav(options: {
  text: string;
  phonetic?: string;
  lang: string;
  rate?: number;
}): ArrayBuffer {
  const {text, phonetic, lang} = options;
  const rate = Math.max(0.5, Math.min(1.45, options.rate ?? 0.96));
  const sourceStr = phonetic && phonetic.trim().length > 0 ? phonetic : text;
  const syllables = parsePhoneticToSyllables(sourceStr, text);

  const isQuestion = text.trim().endsWith('?') || text.trim().startsWith('¿');
  const isExclaim = text.trim().endsWith('!') || text.trim().startsWith('¡');
  const baseF0 = getBasePitch(lang) * (isExclaim ? 1.07 : 1.0);
  const tempoScale = getLanguageTempoMultiplier(lang) / rate;
  const isTonal = ['zh', 'vi', 'th'].includes(lang.split('-')[0].toLowerCase());

  const f1 = new ResonatorFilter();
  const f2 = new ResonatorFilter();
  const f3 = new ResonatorFilter();
  const cFilter = new ResonatorFilter();

  const hashSeed = Array.from(text).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 1337);
  const rand = seededNoise(hashSeed);

  // Estimate total length first
  const segmentSpecs = syllables.map((syl, idx) => {
    const onsetSpec = consonantNoiseBand(syl.onset);
    const codaSpec = consonantNoiseBand(syl.coda);
    const baseVowelMs = (syl.stressed ? 148 : 112) * tempoScale;
    const finalLengthen = idx === syllables.length - 1 ? 1.24 : 1.0;
    const vowelMs = Math.round(baseVowelMs * finalLengthen);
    const onsetMs = onsetSpec ? Math.round(onsetSpec.ms * tempoScale) : 0;
    const codaMs = codaSpec ? Math.round(codaSpec.ms * tempoScale * 0.72) : 0;
    const pauseMs = Math.round(syl.pauseAfterMs * tempoScale);
    return {syl, onsetSpec, codaSpec, onsetMs, vowelMs, codaMs, pauseMs};
  });

  const leadPad = Math.round(SAMPLE_RATE * 0.035);
  const tailPad = Math.round(SAMPLE_RATE * 0.08);
  const totalSamples =
    leadPad +
    tailPad +
    segmentSpecs.reduce(
      (sum, seg) =>
        sum +
        Math.round((SAMPLE_RATE * (seg.onsetMs + seg.vowelMs + seg.codaMs + seg.pauseMs)) / 1000),
      0
    );

  const out = new Float32Array(Math.max(1024, totalSamples));
  let writeIdx = leadPad;
  let phase = 0;

  let prevFormant: FormantSpec = VOWEL_FORMANTS[syllables[0].vowel] ?? VOWEL_FORMANTS.ah;
  const totalSyl = segmentSpecs.length;

  segmentSpecs.forEach((seg, idx) => {
    const {syl, onsetSpec, codaSpec} = seg;
    const targetFormant = VOWEL_FORMANTS[syl.vowel] ?? VOWEL_FORMANTS.ah;
    const pos = totalSyl > 1 ? idx / (totalSyl - 1) : 0.5;

    // Intonation curve: natural declination, stress boost, rising tail on questions
    let sylPitch = baseF0 * (1.08 - pos * 0.16);
    if (syl.stressed) sylPitch *= 1.15;
    if (isQuestion && idx >= Math.max(0, totalSyl - 2)) {
      sylPitch *= idx === totalSyl - 1 ? 1.22 : 1.08;
    }
    if (isTonal) {
      const toneMod = (idx % 4 === 0 ? 1.12 : idx % 4 === 1 ? 0.92 : idx % 4 === 2 ? 1.04 : 0.86);
      sylPitch *= toneMod;
    }

    // 1. Onset consonant burst / fricative
    if (onsetSpec && seg.onsetMs > 0) {
      const len = Math.round((SAMPLE_RATE * seg.onsetMs) / 1000);
      cFilter.reset();
      cFilter.configure(onsetSpec.center, onsetSpec.bw);
      for (let i = 0; i < len && writeIdx < out.length; i++) {
        const env = Math.sin((Math.PI * i) / Math.max(1, len));
        let exc = rand() * onsetSpec.gain;
        if (onsetSpec.voiced) {
          phase += (sylPitch * 0.88) / SAMPLE_RATE;
          if (phase >= 1) phase -= 1;
          exc += Math.sin(2 * Math.PI * phase) * 0.24;
        }
        out[writeIdx++] = cFilter.process(exc) * env * 0.72;
      }
    }

    // 2. Voiced vowel nucleus with 3-formant smooth transition
    const vLen = Math.round((SAMPLE_RATE * seg.vowelMs) / 1000);
    const sylAmp = syl.stressed ? 0.96 : 0.74;
    for (let i = 0; i < vLen && writeIdx < out.length; i++) {
      const t = i / Math.max(1, vLen);
      const blend = Math.min(1, t / 0.28);
      const curF1 = prevFormant.f1 + (targetFormant.f1 - prevFormant.f1) * blend;
      const curF2 = prevFormant.f2 + (targetFormant.f2 - prevFormant.f2) * blend;
      const curF3 = prevFormant.f3 + (targetFormant.f3 - prevFormant.f3) * blend;

      let instPitch = sylPitch;
      if (isQuestion && idx === totalSyl - 1) {
        instPitch *= 0.95 + t * 0.26;
      } else if (idx === totalSyl - 1) {
        instPitch *= 1.03 - t * 0.14;
      } else if (isTonal && idx % 4 === 1) {
        instPitch *= 0.92 + t * 0.2;
      } else if (isTonal && idx % 4 === 3) {
        instPitch *= 1.15 - t * 0.28;
      }

      if (i % 16 === 0) {
        f1.configure(curF1, 95);
        f2.configure(curF2, 145);
        f3.configure(curF3, 220);
      }

      phase += instPitch / SAMPLE_RATE;
      if (phase >= 1) phase -= 1;

      // Soft Rosenberg-inspired glottal pulse (warm, non-harsh harmonic spectrum)
      const glottal =
        phase < 0.42
          ? Math.sin((Math.PI * phase) / 0.42)
          : phase < 0.58
          ? Math.cos(((phase - 0.42) * Math.PI) / 0.32) * 0.5
          : -0.08 * (1 - phase);
      const breath = rand() * 0.035;
      const source = glottal + breath;

      const shaped =
        f1.process(source) * 1.15 +
        f2.process(source) * 0.65 +
        f3.process(source) * 0.25;

      const attack = Math.min(1, i / (SAMPLE_RATE * 0.012));
      const release = Math.min(1, (vLen - i) / (SAMPLE_RATE * 0.024));
      out[writeIdx++] = shaped * attack * release * sylAmp * targetFormant.amp;
    }
    prevFormant = targetFormant;

    // 3. Coda consonant soft release
    if (codaSpec && seg.codaMs > 0) {
      const len = Math.round((SAMPLE_RATE * seg.codaMs) / 1000);
      cFilter.reset();
      cFilter.configure(codaSpec.center, codaSpec.bw);
      for (let i = 0; i < len && writeIdx < out.length; i++) {
        const env = (1 - i / Math.max(1, len)) * Math.min(1, i / (SAMPLE_RATE * 0.005));
        let exc = rand() * codaSpec.gain * 0.8;
        if (codaSpec.voiced) {
          phase += (sylPitch * 0.84) / SAMPLE_RATE;
          if (phase >= 1) phase -= 1;
          exc += Math.sin(2 * Math.PI * phase) * 0.16;
        }
        out[writeIdx++] = cFilter.process(exc) * env * 0.55;
      }
    }

    // 4. Natural word pause
    const pLen = Math.round((SAMPLE_RATE * seg.pauseMs) / 1000);
    writeIdx = Math.min(out.length, writeIdx + pLen);
  });

  // Gentle soft-clip normalization to warm comfortable listening level
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    const a = Math.abs(out[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0.001 ? 0.78 / peak : 1;
  for (let i = 0; i < out.length; i++) {
    out[i] = Math.tanh(out[i] * scale * 1.15) * 0.86;
  }

  return encodeWavFromFloat32(out);
}

export function buildAudioCacheKey(lang: string, rate: number, text: string): string {
  const bucketRate = Math.round(rate * 20) / 20;
  return `v1|${lang.toLowerCase()}|${bucketRate.toFixed(2)}|${text.trim().slice(0, 180)}`;
}

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(AUDIO_DB_NAME, AUDIO_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
        db.createObjectStore(AUDIO_STORE_NAME, {keyPath: 'key'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

interface AudioCacheRow {
  key: string;
  lang: string;
  wav: ArrayBuffer;
  bytes: number;
  updatedAt: number;
}

export async function getCachedAudioWav(key: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openAudioDB();
    return await new Promise<ArrayBuffer | null>((resolve) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readonly');
      const store = tx.objectStore(AUDIO_STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => {
        const row = req.result as AudioCacheRow | undefined;
        resolve(row?.wav ?? null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function putCachedAudioWav(
  key: string,
  lang: string,
  wav: ArrayBuffer
): Promise<void> {
  try {
    const db = await openAudioDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
      const store = tx.objectStore(AUDIO_STORE_NAME);
      const row: AudioCacheRow = {
        key,
        lang: lang.toLowerCase(),
        wav,
        bytes: wav.byteLength,
        updatedAt: Date.now(),
      };
      store.put(row);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // gracefully ignore quota/security issues
  }
}

export async function getAudioCacheStats(): Promise<{count: number; totalKB: number}> {
  try {
    const db = await openAudioDB();
    return await new Promise<{count: number; totalKB: number}>((resolve) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readonly');
      const store = tx.objectStore(AUDIO_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as AudioCacheRow[]) || [];
        const totalBytes = rows.reduce((sum, r) => sum + (r.bytes || 0), 0);
        resolve({count: rows.length, totalKB: Math.round(totalBytes / 1024)});
      };
      req.onerror = () => resolve({count: 0, totalKB: 0});
    });
  } catch {
    return {count: 0, totalKB: 0};
  }
}

export async function clearAudioCache(): Promise<void> {
  try {
    const db = await openAudioDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
      tx.objectStore(AUDIO_STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}
