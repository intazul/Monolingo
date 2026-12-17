export interface SpeakOptions {
  lang: string;
  slow?: boolean;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

let sharedAudioCtx: AudioContext | null = null;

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

export function speakPhrase(text: string, options: SpeakOptions): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onStart?.();
    playFeedbackTone('flip');
    setTimeout(() => options.onEnd?.(), 450);
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang;
    utterance.rate = options.rate ?? (options.slow ? 0.72 : 0.96);
    utterance.pitch = 1.0;

    const matchingVoices = getAvailableVoicesForLang(options.lang);
    if (matchingVoices.length > 0) {
      const localVoice = matchingVoices.find((v) => v.localService) ?? matchingVoices[0];
      utterance.voice = localVoice;
    }

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => {
      playFeedbackTone('flip');
      options.onEnd?.();
    };

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    playFeedbackTone('flip');
    options.onEnd?.();
    return false;
  }
}

export function stopSpeaking(): void {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore speech synthesis cancellation errors
  }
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
      callbacks.onError('Offline mode active—browser speech-to-text needs a device voice engine, so shadow along with local audio.');
    } else {
      callbacks.onError('Voice capture paused—tap again or shadow along with local audio.');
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
    feedback: 'Listen to the native slow audio and repeat one phrase segment at a time.',
  };
}
