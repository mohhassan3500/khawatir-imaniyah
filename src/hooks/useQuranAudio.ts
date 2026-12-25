import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalTtsConfig, ReciterId } from '../types/reading';
import { ReflectionCard } from '../types/reflection';
import { resolveAudioUrlForReciter, warmAlQuranCloudAyahUrl } from '../utils/reciters';

export type AudioPlaybackMode = 'recitation' | 'explanation' | 'speech' | null;

export const AUDIO_ERROR_MESSAGE = 'تعذر تشغيل الصوت. اضغط زر التشغيل.';
export const NO_SPEECH_SUPPORT_MESSAGE = 'هذا المتصفح لا يدعم القراءة الصوتية.';
export const NO_ARABIC_VOICE_MESSAGE =
  'لا يوجد صوت عربي مثبت على جهازك. ثبّت حزمة اللغة العربية (مصر) من إعدادات النظام ثم أعد تشغيل المتصفح.';
export const SPEECH_TIMEOUT_MESSAGE =
  'لم يبدأ الصوت. إن كنت داخل معاينة AI Studio، فالمعاينة تمنع الصوت. انشر التطبيق وافتحه في نافذة متصفح مستقلة.';

interface AudioState {
  playingId: string | null;
  loadingId: string | null;
  progress: number;
  mode: AudioPlaybackMode;
  error: string | null;
}

function buildTafsirScript(card: ReflectionCard): string {
  const scholar = card.scholarName ? `من تأملات ${card.scholarName}.` : '';
  return `${card.surahName}، ${card.ayahLabel}. ${scholar} ${card.coreIdea} ${card.simplification} ${card.practicalStep}`.trim();
}

function selectArabicVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const egyptian = voices.find(
    (v) =>
      v.lang.toLowerCase().includes('ar-eg') ||
      v.lang.toLowerCase().includes('ar_eg') ||
      v.name.toLowerCase().includes('ar-eg') ||
      v.name.toLowerCase().includes('egypt') ||
      v.name.includes('مصر')
  );
  if (egyptian) return egyptian;

  const anyArabic = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
  return anyArabic || null;
}

export function useQuranAudio(
  reciterId: ReciterId = 'maher',
  _externalTts?: ExternalTtsConfig
) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadRef = useRef<HTMLAudioElement | null>(null);
  const speechTimerRef = useRef<number | null>(null);
  const voicesWaitTimerRef = useRef<number | null>(null);
  const cancelDelayTimerRef = useRef<number | null>(null);
  const activeIdRef = useRef<string | null>(null);
  const activeModeRef = useRef<AudioPlaybackMode>(null);
  const segmentUrlsRef = useRef<string[]>([]);
  const segmentIndexRef = useRef(0);
  const volumeRef = useRef(1);
  const reciterRef = useRef<ReciterId>(reciterId);
  const voicesCacheRef = useRef<SpeechSynthesisVoice[]>([]);

  reciterRef.current = reciterId;

  const [volume, setVolumeState] = useState(1);
  const [state, setState] = useState<AudioState>({
    playingId: null,
    loadingId: null,
    progress: 0,
    mode: null,
    error: null,
  });

  const ensureAudioElement = useCallback(() => {
    if (!audioRef.current) {
      const el = new Audio();
      el.preload = 'auto';
      el.volume = volumeRef.current;
      audioRef.current = el;
    }
    return audioRef.current;
  }, []);

  const clearSpeechTimers = useCallback(() => {
    if (speechTimerRef.current !== null) {
      window.clearInterval(speechTimerRef.current);
      speechTimerRef.current = null;
    }
    if (voicesWaitTimerRef.current !== null) {
      window.clearTimeout(voicesWaitTimerRef.current);
      voicesWaitTimerRef.current = null;
    }
    if (cancelDelayTimerRef.current !== null) {
      window.clearTimeout(cancelDelayTimerRef.current);
      cancelDelayTimerRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    clearSpeechTimers();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (activeModeRef.current === 'explanation' || activeModeRef.current === 'speech') {
      activeIdRef.current = null;
      activeModeRef.current = null;
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setState({
        playingId: null,
        loadingId: null,
        progress: 0,
        mode: null,
        error: null,
      });
    }
  }, [clearSpeechTimers]);

  const stopAll = useCallback(() => {
    activeIdRef.current = null;
    activeModeRef.current = null;
    segmentUrlsRef.current = [];
    segmentIndexRef.current = 0;
    clearSpeechTimers();
    if (audioRef.current) {
      audioRef.current.oncanplay = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setState({
      playingId: null,
      loadingId: null,
      progress: 0,
      mode: null,
      error: null,
    });
  }, [clearSpeechTimers]);

  const setVolume = useCallback((nextVolume: number) => {
    const clamped = Math.max(0, Math.min(1, nextVolume));
    volumeRef.current = clamped;
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  // Non-blocking background voice population via onvoiceschanged and a max 2-second poll
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    let stopped = false;

    const refreshVoices = () => {
      const list = synth.getVoices();
      if (list.length > 0) {
        voicesCacheRef.current = list;
        return true;
      }
      return false;
    };

    const onVoicesChanged = () => {
      if (refreshVoices() && pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    synth.addEventListener('voiceschanged', onVoicesChanged);

    let pollTimer: number | null = null;
    if (!refreshVoices()) {
      const startedAt = Date.now();
      pollTimer = window.setInterval(() => {
        if (stopped || refreshVoices() || Date.now() - startedAt >= 2000) {
          if (pollTimer !== null) {
            window.clearInterval(pollTimer);
            pollTimer = null;
          }
        }
      }, 200);
    }

    return () => {
      stopped = true;
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
      }
      synth.removeEventListener('voiceschanged', onVoicesChanged);
    };
  }, []);

  useEffect(() => {
    return () => {
      stopAll();
      if (preloadRef.current) {
        preloadRef.current.src = '';
        preloadRef.current = null;
      }
    };
  }, [stopAll]);

  const attachRecitationHandlers = useCallback(
    (cardId: string, audio: HTMLAudioElement) => {
      audio.oncanplay = () => {
        if (activeIdRef.current !== cardId || activeModeRef.current !== 'recitation') return;
        setState((prev) => ({
          ...prev,
          playingId: cardId,
          loadingId: null,
          mode: 'recitation',
          error: null,
        }));
      };

      audio.ontimeupdate = () => {
        if (
          activeIdRef.current !== cardId ||
          activeModeRef.current !== 'recitation' ||
          !audio.duration
        ) {
          return;
        }
        const totalSegments = Math.max(1, segmentUrlsRef.current.length);
        const segIdx = segmentIndexRef.current;
        const segmentProgress = audio.currentTime / audio.duration;
        const totalPct = Math.min(
          100,
          Math.round(((segIdx + segmentProgress) / totalSegments) * 100)
        );
        setState((prev) => ({
          ...prev,
          playingId: cardId,
          loadingId: null,
          progress: totalPct,
          mode: 'recitation',
        }));
      };

      audio.onended = () => {
        if (activeIdRef.current !== cardId || activeModeRef.current !== 'recitation') return;
        const nextIdx = segmentIndexRef.current + 1;
        if (nextIdx < segmentUrlsRef.current.length) {
          segmentIndexRef.current = nextIdx;
          audio.src = segmentUrlsRef.current[nextIdx];
          audio.load();
          audio.play().catch(() => {
            if (activeIdRef.current === cardId) {
              activeIdRef.current = null;
              activeModeRef.current = null;
              setState({
                playingId: null,
                loadingId: null,
                progress: 0,
                mode: null,
                error: AUDIO_ERROR_MESSAGE,
              });
            }
          });
        } else {
          stopAll();
        }
      };

      audio.onerror = () => {
        if (activeIdRef.current !== cardId || activeModeRef.current !== 'recitation') return;
        activeIdRef.current = null;
        activeModeRef.current = null;
        setState({
          playingId: null,
          loadingId: null,
          progress: 0,
          mode: null,
          error: AUDIO_ERROR_MESSAGE,
        });
      };
    },
    [stopAll]
  );

  /**
   * Synchronous Quran audio starter designed to run directly inside a user gesture handler
   * (pointerdown, touchstart, click) without losing autoplay activation.
   */
  const playCardRecitationSync = useCallback(
    (card: ReflectionCard, overrideReciter?: ReciterId): Promise<boolean> => {
      const targetReciter = overrideReciter || reciterRef.current;
      // Stop any ongoing Tafsir speech without tearing down our reusable audio element
      clearSpeechTimers();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      const baseUrls =
        card.audioUrls && card.audioUrls.length > 0 ? card.audioUrls : [card.audioUrl];
      const urls = baseUrls.map((u) => resolveAudioUrlForReciter(u, targetReciter));

      activeIdRef.current = card.id;
      activeModeRef.current = 'recitation';
      segmentUrlsRef.current = urls;
      segmentIndexRef.current = 0;

      const audio = ensureAudioElement();
      audio.volume = volumeRef.current;
      attachRecitationHandlers(card.id, audio);

      // Load and play immediately inside the gesture handler
      const nextSrc = urls[0];
      if (audio.src !== nextSrc) {
        audio.src = nextSrc;
        audio.load();
      } else if (audio.ended || audio.currentTime >= (audio.duration || Infinity)) {
        audio.currentTime = 0;
      }

      setState({
        playingId: null,
        loadingId: card.id,
        progress: 0,
        mode: 'recitation',
        error: null,
      });

      return audio
        .play()
        .then(() => {
          if (activeIdRef.current === card.id && activeModeRef.current === 'recitation') {
            setState((prev) => ({
              ...prev,
              playingId: card.id,
              loadingId: null,
              mode: 'recitation',
              error: null,
            }));
          }
          return true;
        })
        .catch(() => {
          if (activeIdRef.current === card.id && activeModeRef.current === 'recitation') {
            activeIdRef.current = null;
            activeModeRef.current = null;
            setState({
              playingId: null,
              loadingId: null,
              progress: 0,
              mode: null,
              error: AUDIO_ERROR_MESSAGE,
            });
          }
          return false;
        });
    },
    [attachRecitationHandlers, clearSpeechTimers, ensureAudioElement]
  );

  const togglePlay = useCallback(
    (card: ReflectionCard) => {
      if (
        (state.playingId === card.id || state.loadingId === card.id) &&
        state.mode === 'recitation'
      ) {
        stopAll();
        return;
      }
      void playCardRecitationSync(card);
    },
    [playCardRecitationSync, state.loadingId, state.mode, state.playingId, stopAll]
  );

  const preloadCardAudio = useCallback(
    (card: ReflectionCard | undefined) => {
      if (!card) return;
      const baseUrls =
        card.audioUrls && card.audioUrls.length > 0 ? card.audioUrls : [card.audioUrl];
      const nextUrl = resolveAudioUrlForReciter(baseUrls[0], reciterRef.current);

      if (!preloadRef.current) {
        preloadRef.current = new Audio();
        preloadRef.current.preload = 'auto';
      }
      if (preloadRef.current.src !== nextUrl) {
        preloadRef.current.src = nextUrl;
        preloadRef.current.load();
      }

      // Warm Al Quran Cloud URL cache in the background (non-blocking)
      void warmAlQuranCloudAyahUrl(card.surahNumber, card.ayahNumber, reciterRef.current);
    },
    []
  );

  const speakWithBrowserTts = useCallback(
    (card: ReflectionCard) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        activeIdRef.current = null;
        activeModeRef.current = null;
        setState({
          playingId: null,
          loadingId: null,
          progress: 0,
          mode: null,
          error: NO_SPEECH_SUPPORT_MESSAGE,
        });
        return;
      }

      const synth = window.speechSynthesis;
      clearSpeechTimers();

      const performSpeak = () => {
        if (activeIdRef.current !== card.id || activeModeRef.current !== 'explanation') return;

        // Read whatever voices are already populated; never block synchronously
        const currentVoices = synth.getVoices();
        if (currentVoices.length > 0) {
          voicesCacheRef.current = currentVoices;
        }
        const voices = currentVoices.length > 0 ? currentVoices : voicesCacheRef.current;
        const arabicVoice = selectArabicVoice(voices);
        const missingArabicVoice = voices.length > 0 && !arabicVoice;

        const text = buildTafsirScript(card);
        const utterance = new SpeechSynthesisUtterance(text);
        // Always set lang explicitly (Chrome ignores HTML lang attribute)
        utterance.lang = 'ar-EG';
        if (arabicVoice) {
          utterance.voice = arabicVoice;
        }
        utterance.rate = 0.92;
        utterance.pitch = 1;
        utterance.volume = volumeRef.current;

        let hasStarted = false;
        let elapsed = 0;
        const estimatedMs = Math.max(4000, text.length * 80);

        // 2-second timeout to detect silent failure (e.g. blocked inside AI Studio preview)
        voicesWaitTimerRef.current = window.setTimeout(() => {
          if (hasStarted) return;
          if (activeIdRef.current !== card.id || activeModeRef.current !== 'explanation') return;
          synth.cancel();
          clearSpeechTimers();
          activeIdRef.current = null;
          activeModeRef.current = null;
          setState({
            playingId: null,
            loadingId: null,
            progress: 0,
            mode: null,
            error: SPEECH_TIMEOUT_MESSAGE,
          });
        }, 2000);

        utterance.onstart = () => {
          hasStarted = true;
          if (voicesWaitTimerRef.current !== null) {
            window.clearTimeout(voicesWaitTimerRef.current);
            voicesWaitTimerRef.current = null;
          }
          if (activeIdRef.current !== card.id || activeModeRef.current !== 'explanation') return;
          setState({
            playingId: card.id,
            loadingId: null,
            progress: 5,
            mode: 'explanation',
            error: missingArabicVoice ? NO_ARABIC_VOICE_MESSAGE : null,
          });
          speechTimerRef.current = window.setInterval(() => {
            elapsed += 200;
            const pct = Math.min(96, Math.round((elapsed / estimatedMs) * 100));
            setState((prev) =>
              prev.playingId === card.id && prev.mode === 'explanation'
                ? { ...prev, progress: pct }
                : prev
            );
          }, 200);
        };

        utterance.onend = () => {
          clearSpeechTimers();
          if (activeIdRef.current === card.id && activeModeRef.current === 'explanation') {
            activeIdRef.current = null;
            activeModeRef.current = null;
            setState({
              playingId: null,
              loadingId: null,
              progress: 0,
              mode: null,
              error: missingArabicVoice ? NO_ARABIC_VOICE_MESSAGE : null,
            });
          }
        };

        utterance.onerror = () => {
          clearSpeechTimers();
          if (activeIdRef.current === card.id && activeModeRef.current === 'explanation') {
            activeIdRef.current = null;
            activeModeRef.current = null;
            setState({
              playingId: null,
              loadingId: null,
              progress: 0,
              mode: null,
              error: hasStarted ? null : SPEECH_TIMEOUT_MESSAGE,
            });
          }
        };

        try {
          synth.speak(utterance);
        } catch {
          clearSpeechTimers();
          activeIdRef.current = null;
          activeModeRef.current = null;
          setState({
            playingId: null,
            loadingId: null,
            progress: 0,
            mode: null,
            error: SPEECH_TIMEOUT_MESSAGE,
          });
        }
      };

      const initialVoices = synth.getVoices();
      const initialMissingArabicVoice =
        (initialVoices.length > 0 || voicesCacheRef.current.length > 0) &&
        !selectArabicVoice(initialVoices.length > 0 ? initialVoices : voicesCacheRef.current);

      // Show active non-loading state right away so "إيقاف القراءة" is immediately available
      setState({
        playingId: card.id,
        loadingId: null,
        progress: 0,
        mode: 'explanation',
        error: initialMissingArabicVoice ? NO_ARABIC_VOICE_MESSAGE : null,
      });

      // Cancel first; if speaking or pending remains true, wait briefly then cancel again
      synth.cancel();
      if (synth.speaking || synth.pending) {
        cancelDelayTimerRef.current = window.setTimeout(() => {
          cancelDelayTimerRef.current = null;
          synth.cancel();
          performSpeak();
        }, 120);
      } else {
        performSpeak();
      }
    },
    [clearSpeechTimers]
  );

  const toggleExplanation = useCallback(
    (card: ReflectionCard) => {
      if (
        (state.playingId === card.id || state.loadingId === card.id) &&
        state.mode === 'explanation'
      ) {
        stopSpeech();
        return;
      }

      stopAll();
      activeIdRef.current = card.id;
      activeModeRef.current = 'explanation';
      speakWithBrowserTts(card);
    },
    [speakWithBrowserTts, state.loadingId, state.mode, state.playingId, stopAll, stopSpeech]
  );

  return {
    playingId: state.playingId,
    loadingAudioId: state.loadingId,
    audioProgress: state.progress,
    audioMode: state.mode,
    audioError: state.error,
    volume,
    setVolume,
    togglePlay,
    playCardRecitationSync,
    toggleExplanation,
    preloadCardAudio,
    stopSpeech,
    stopAll,
  };
}
