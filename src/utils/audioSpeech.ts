import {
  buildAudioCacheKey,
  getCachedAudioWav,
  putCachedAudioWav,
  synthesizeOfflineSpeechWav,
} from './offlineAudioSynth';

export type AudioMode = 'auto' | 'native' | 'offline';
export type AudioSpeed = 0.6 | 0.75 | 1 | 1.2;

export interface AudioPrefs {
  mode: AudioMode;
  speed: AudioSpeed;
  loop: boolean;
}

export type AudioEngineKind = 'cache' | 'voice' | 'synth';

export interface SpeakOptions {
  lang: string;
  phonetic?: string;
  slow?: boolean;
  rate?: number;
  mode?: AudioMode;
  loop?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
  onEngine?: (engine: AudioEngineKind) => void;
}

const AUDIO_PREFS_KEY = 'monolingua_audio_prefs_v1';
const DEFAULT_PREFS: AudioPrefs = {
  mode: 'auto',
  speed: 1,
  loop: false,
};

let sharedAudioCtx: AudioContext | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let activeLoopTimer: number | null = null;
let activeSeqToken = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new Ctx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function getAudioPrefs(): AudioPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    const mode: AudioMode =
      parsed.mode === 'native' || parsed.mode === 'offline' || parsed.mode === 'auto'
        ? parsed.mode
        : 'auto';
    const speed: AudioSpeed =
      parsed.speed === 0.6 || parsed.speed === 0.75 || parsed.speed === 1 || parsed.speed === 1.2
        ? parsed.speed
        : 1;
    return {
      mode,
      speed,
      loop: Boolean(parsed.loop),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function setAudioPrefs(patch: Partial<AudioPrefs>): AudioPrefs {
  const next: AudioPrefs = {...getAudioPrefs(), ...patch};
  try {
    window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function playFeedbackTone(kind: 'success' | 'retry' | 'flip' | 'complete'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'complete') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.08);
      osc.frequency.setValueAtTime(783.99, now + 0.16);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now);
      osc.stop(now + 0.37);
    } else if (kind === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.09);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (kind === 'retry') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(380, now);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.08);
    }
  } catch {
    // ignore WebAudio restrictions in headless/locked contexts
  }
}

export function getAvailableVoicesForLang(lang: string): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    const voices = window.speechSynthesis.getVoices() || [];
    const prefix = lang.split('-')[0].toLowerCase();
    const exact = voices.filter((v) => v.lang.toLowerCase() === lang.toLowerCase());
    if (exact.length > 0) {
      return [...exact].sort((a, b) => Number(b.localService) - Number(a.localService));
    }
    return voices
      .filter((v) => v.lang.toLowerCase().startsWith(prefix))
      .sort((a, b) => Number(b.localService) - Number(a.localService));
  } catch {
    return [];
  }
}

export function hasLocalOfflineVoice(lang: string): boolean {
  const voices = getAvailableVoicesForLang(lang);
  return voices.some((v) => v.localService);
}

export function getAudioEngineStatus(lang: string): {
  ready: boolean;
  label: string;
  detail: string;
  hasLocalVoice: boolean;
} {
  const localVoice = hasLocalOfflineVoice(lang);
  const anyVoice = getAvailableVoicesForLang(lang).length > 0;
  if (localVoice) {
    return {
      ready: true,
      label: 'Device Voice + Synth',
      detail: 'Local OS voice installed; offline formant synth ready as instant backup.',
      hasLocalVoice: true,
    };
  }
  if (anyVoice) {
    return {
      ready: true,
      label: 'Offline Synth + Voice',
      detail: 'Built-in offline audio synthesizer active when offline; voice ready when online.',
      hasLocalVoice: false,
    };
  }
  return {
    ready: true,
    label: '100% Offline Synth',
    detail: 'Built-in phonetic formant synthesizer generates real playable clips offline.',
    hasLocalVoice: false,
  };
}

function stopActiveNodesOnly(): void {
  if (activeLoopTimer !== null) {
    window.clearTimeout(activeLoopTimer);
    activeLoopTimer = null;
  }
  if (activeBufferSource) {
    try {
      activeBufferSource.onended = null;
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // ignore
    }
    activeBufferSource = null;
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore speech synthesis cancellation errors
  }
}

export function stopSpeaking(): void {
  activeSeqToken += 1;
  stopActiveNodesOnly();
}

async function playWavOffline(
  wav: ArrayBuffer,
  token: number,
  onStart: () => void,
  onEnd: () => void
): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx || token !== activeSeqToken) return false;
  try {
    const copy = wav.slice(0);
    const decoded = await ctx.decodeAudioData(copy);
    if (token !== activeSeqToken) return false;
    const source = ctx.createBufferSource();
    source.buffer = decoded;
    source.connect(ctx.destination);
    activeBufferSource = source;
    source.onended = () => {
      if (activeBufferSource === source) {
        activeBufferSource = null;
      }
      if (token === activeSeqToken) {
        onEnd();
      }
    };
    onStart();
    source.start(0);
    return true;
  } catch {
    return false;
  }
}

function triggerOfflineSynth(
  text: string,
  options: SpeakOptions,
  rate: number,
  token: number,
  onComplete: () => void
): void {
  const cacheKey = buildAudioCacheKey(options.lang, rate, options.phonetic || text);
  void (async () => {
    const cached = await getCachedAudioWav(cacheKey);
    if (token !== activeSeqToken) return;
    if (cached) {
      options.onEngine?.('cache');
      const ok = await playWavOffline(
        cached,
        token,
        () => options.onStart?.(),
        onComplete
      );
      if (ok) return;
    }

    const wav = synthesizeOfflineSpeechWav({
      text,
      phonetic: options.phonetic,
      lang: options.lang,
      rate,
    });
    if (token !== activeSeqToken) return;
    // Save in IndexedDB for instant offline replay next time
    void putCachedAudioWav(cacheKey, options.lang, wav);
    options.onEngine?.('synth');
    const started = await playWavOffline(
      wav,
      token,
      () => options.onStart?.(),
      onComplete
    );
    if (!started && token === activeSeqToken) {
      options.onStart?.();
      playFeedbackTone('flip');
      window.setTimeout(() => {
        if (token === activeSeqToken) onComplete();
      }, 380);
    }
  })();
}

export function speakPhrase(text: string, options: SpeakOptions): boolean {
  if (typeof window === 'undefined') {
    options.onEnd?.();
    return false;
  }

  stopActiveNodesOnly();
  const token = ++activeSeqToken;
  const prefs = getAudioPrefs();
  const effectiveMode: AudioMode = options.mode ?? prefs.mode;
  const effectiveRate = options.rate ?? (options.slow ? 0.68 : prefs.speed);
  const shouldLoop = options.loop ?? false;

  const finishOnce = () => {
    if (token !== activeSeqToken) return;
    if (shouldLoop) {
      activeLoopTimer = window.setTimeout(() => {
        if (token !== activeSeqToken) return;
        speakPhrase(text, options);
      }, 650);
    } else {
      options.onEnd?.();
    }
  };

  // Offline-first mode: always use cached clip / offline formant synthesizer
  if (effectiveMode === 'offline') {
    triggerOfflineSynth(text, options, effectiveRate, token, finishOnce);
    return true;
  }

  const hasSpeechApi = 'speechSynthesis' in window;
  const matchingVoices = hasSpeechApi ? getAvailableVoicesForLang(options.lang) : [];
  const localVoice = matchingVoices.find((v) => v.localService);
  const preferredVoice =
    effectiveMode === 'auto' ? localVoice : localVoice ?? matchingVoices[0];

  // If no offline OS voice exists in 'auto' mode (or browser is offline), use real offline WAV synth
  const isBrowserOffline =
    typeof navigator !== 'undefined' && 'onLine' in navigator && navigator.onLine === false;
  if (!hasSpeechApi || (!preferredVoice && (effectiveMode === 'auto' || isBrowserOffline))) {
    triggerOfflineSynth(text, options, effectiveRate, token, finishOnce);
    return true;
  }

  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang;
    utterance.rate = effectiveRate;
    utterance.pitch = 1.0;
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    let settled = false;
    let fallbackTriggered = false;

    const fallbackToOffline = () => {
      if (fallbackTriggered || settled || token !== activeSeqToken) return;
      fallbackTriggered = true;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      triggerOfflineSynth(text, options, effectiveRate, token, finishOnce);
    };

    const startGuard = window.setTimeout(() => {
      if (!settled && token === activeSeqToken) {
        fallbackToOffline();
      }
    }, 900);

    utterance.onstart = () => {
      if (token !== activeSeqToken) return;
      window.clearTimeout(startGuard);
      options.onEngine?.('voice');
      options.onStart?.();
    };
    utterance.onend = () => {
      window.clearTimeout(startGuard);
      if (settled || fallbackTriggered || token !== activeSeqToken) return;
      settled = true;
      finishOnce();
    };
    utterance.onerror = () => {
      window.clearTimeout(startGuard);
      if (settled || token !== activeSeqToken) return;
      fallbackToOffline();
    };

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    triggerOfflineSynth(text, options, effectiveRate, token, finishOnce);
    return true;
  }
}

export function playDialogueSequence(
  items: {text: string; phonetic?: string}[],
  options: {
    lang: string;
    rate?: number;
    mode?: AudioMode;
    onTurnChange?: (idx: number) => void;
    onDone?: () => void;
    onEngine?: (engine: AudioEngineKind) => void;
  }
): () => void {
  stopActiveNodesOnly();
  const seqToken = ++activeSeqToken;
  let cancelled = false;

  const playAt = (idx: number) => {
    if (cancelled || seqToken !== activeSeqToken || idx >= items.length) {
      if (!cancelled) options.onDone?.();
      return;
    }
    options.onTurnChange?.(idx);
    const current = items[idx];
    speakPhrase(current.text, {
      lang: options.lang,
      phonetic: current.phonetic,
      rate: options.rate,
      mode: options.mode,
      onEngine: options.onEngine,
      onEnd: () => {
        if (cancelled || idx + 1 >= items.length) {
          options.onDone?.();
          return;
        }
        activeLoopTimer = window.setTimeout(() => {
          playAt(idx + 1);
        }, 420);
      },
    });
  };

  playAt(0);
  return () => {
    cancelled = true;
    stopSpeaking();
  };
}

export async function precacheCourseAudioClips(
  lang: string,
  clips: {text: string; phonetic?: string}[],
  onProgress?: (pct: number) => void
): Promise<number> {
  const unique = new Map<string, {text: string; phonetic?: string}>();
  for (const clip of clips) {
    const keyText = clip.phonetic?.trim() || clip.text.trim();
    if (keyText && !unique.has(keyText)) {
      unique.set(keyText, clip);
    }
  }
  const list = Array.from(unique.values()).slice(0, 120);
  let saved = 0;

  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const cacheKey = buildAudioCacheKey(lang, 1.0, item.phonetic || item.text);
    const existing = await getCachedAudioWav(cacheKey);
    if (!existing) {
      const wav = synthesizeOfflineSpeechWav({
        text: item.text,
        phonetic: item.phonetic,
        lang,
        rate: 1.0,
      });
      await putCachedAudioWav(cacheKey, lang, wav);
      saved += 1;
    }
    if (i % 6 === 0 || i === list.length - 1) {
      onProgress?.(Math.round(((i + 1) / Math.max(1, list.length)) * 100));
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  return saved;
}

export interface SpeechRecognitionResultData {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: {results: ArrayLike<ArrayLike<{transcript: string; confidence: number}>>}) => void) | null;
  onerror: ((ev: {error: string}) => void) | null;
  onend: (() => void) | null;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startVoiceRecognition(
  lang: string,
  callbacks: {
    onResult: (data: SpeechRecognitionResultData) => void;
    onError: (message: string) => void;
    onEnd: () => void;
  }
): () => void {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Rec) {
    callbacks.onError('On-device voice recognition is unavailable here—listen and practice aloud.');
    callbacks.onEnd();
    return () => {};
  }

  let recognition: SpeechRecognitionLike;
  try {
    recognition = new Rec();
  } catch {
    callbacks.onError('On-device voice recognition could not be initialized.');
    callbacks.onEnd();
    return () => {};
  }
  recognition.lang = lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    const first = event.results?.[0]?.[0];
    if (first) {
      callbacks.onResult({
        transcript: first.transcript ?? '',
        confidence: typeof first.confidence === 'number' ? first.confidence : 0.85,
      });
    }
  };

  recognition.onerror = (event) => {
    const code = event?.error || 'unknown';
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      callbacks.onError('Allow microphone permission to score your spoken pronunciation.');
    } else if (code === 'no-speech') {
      callbacks.onError('No speech detected—speak clearly closer to your microphone.');
    } else if (code === 'network') {
      callbacks.onError('Offline mode active—browser speech-to-text needs a device voice engine, so shadow along with offline audio.');
    } else {
      callbacks.onError('Voice capture paused—tap again or shadow along with offline audio.');
    }
  };

  recognition.onend = () => {
    callbacks.onEnd();
  };

  try {
    recognition.start();
  } catch {
    callbacks.onError('Could not start microphone listener.');
    callbacks.onEnd();
  }

  return () => {
    try {
      recognition.abort();
    } catch {
      // ignore abort errors
    }
  };
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¡!¿?.,;:'"()[\]«»—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({length: n + 1}, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = Math.min(prev, dp[j], dp[j - 1]) + 1;
      }
      prev = temp;
    }
  }
  return dp[n];
}

export interface PronunciationEvaluation {
  score: number;
  label: 'Excellent' | 'Good' | 'Keep Practicing';
  feedback: string;
}

export function evaluatePronunciation(expected: string, spoken: string): PronunciationEvaluation {
  const normExp = normalizeText(expected);
  const normSpk = normalizeText(spoken);

  if (!normSpk) {
    return {
      score: 0,
      label: 'Keep Practicing',
      feedback: 'No words were captured. Listen once more and speak steadily.',
    };
  }

  const dist = levenshtein(normExp, normSpk);
  const maxLen = Math.max(normExp.length, normSpk.length, 1);
  const charScore = Math.max(0, 1 - dist / maxLen);

  const expWords = normExp.split(' ').filter(Boolean);
  const spkWords = normSpk.split(' ').filter(Boolean);
  let matchedWords = 0;
  for (const w of expWords) {
    if (spkWords.includes(w)) matchedWords++;
  }
  const wordScore = expWords.length > 0 ? matchedWords / expWords.length : charScore;

  const combined = Math.round((charScore * 0.65 + wordScore * 0.35) * 100);
  const clamped = Math.min(100, Math.max(0, combined));

  if (clamped >= 80) {
    return {
      score: clamped,
      label: 'Excellent',
      feedback: 'Clear rhythm and accurate articulation.',
    };
  }
  if (clamped >= 55) {
    return {
      score: clamped,
      label: 'Good',
      feedback: 'Recognizable phrasing—try slowing down slightly on stressed syllables.',
    };
  }
  return {
    score: clamped,
    label: 'Keep Practicing',
    feedback: 'Listen to the offline slow audio and repeat one phrase segment at a time.',
  };
}
