import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Pause, Play, Volume2 } from 'lucide-react';
import { ReciterId, ThemeMode } from '../types/reading';
import { buildAyahAudioUrl, getReciterOption, RECITER_OPTIONS } from '../utils/reciters';

export interface OpeningVerse {
  id: 'nisa-82' | 'muhammad-24';
  surahNumber: number;
  ayahNumber: number;
  label: string;
  surahLabel: string;
  verseText: string;
  cardId: string;
}

const OPENING_VERSES: OpeningVerse[] = [
  {
    id: 'nisa-82',
    surahNumber: 4,
    ayahNumber: 82,
    label: 'النساء ٨٢',
    surahLabel: 'سورة النساء · آية ٨٢',
    verseText: '﴿أَفَلَا يَتَدَبَّرُونَ الْقُرْآنَ ۚ وَلَوْ كَانَ مِنْ عِندِ غَيْرِ اللَّهِ لَوَجَدُوا فِيهِ اخْتِلَافًا كَثِيرًا﴾',
    cardId: 'nisa-82-sharawi',
  },
  {
    id: 'muhammad-24',
    surahNumber: 47,
    ayahNumber: 24,
    label: 'محمد ٢٤',
    surahLabel: 'سورة محمد · آية ٢٤',
    verseText: '﴿أَفَلَا يَتَدَبَّرُونَ الْقُرْآنَ أَمْ عَلَىٰ قُلُوبٍ أَقْفَالُهَا﴾',
    cardId: 'muhammad-24-sharawi',
  },
];

interface OpeningTadabburBannerProps {
  themeMode: ThemeMode;
  reciterId: ReciterId;
  onChangeReciter: (reciter: ReciterId) => void;
  onBeforePlay: () => void;
  onJumpToCard: (cardId: string) => void;
  stopSignal: number;
}

export const OpeningTadabburBanner: React.FC<OpeningTadabburBannerProps> = ({
  themeMode,
  reciterId,
  onChangeReciter,
  onBeforePlay,
  onJumpToCard,
  stopSignal,
}) => {
  const [verseIdx, setVerseIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(true);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const verseIdxRef = useRef(verseIdx);
  const reciterRef = useRef(reciterId);

  verseIdxRef.current = verseIdx;
  reciterRef.current = reciterId;

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    setIsPlaying(false);
    setProgress(0);
  }, []);

  const startVerse = useCallback(
    async (idx: number, reciter: ReciterId, autoAdvance: boolean) => {
      onBeforePlay();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }

      const verse = OPENING_VERSES[idx];
      const url = buildAyahAudioUrl(verse.surahNumber, verse.ayahNumber, reciter);
      const audio = new Audio(url);
      audioRef.current = audio;
      setVerseIdx(idx);
      setProgress(0);

      audio.addEventListener('timeupdate', () => {
        if (audioRef.current !== audio || !audio.duration) return;
        setProgress(Math.min(100, Math.round((audio.currentTime / audio.duration) * 100)));
      });

      audio.addEventListener('ended', () => {
        if (audioRef.current !== audio) return;
        if (autoAdvance && idx === 0) {
          void startVerse(1, reciterRef.current, false);
        } else {
          setIsPlaying(false);
          setProgress(0);
          audioRef.current = null;
        }
      });

      audio.addEventListener('error', () => {
        if (audioRef.current !== audio) return;
        setIsPlaying(false);
        setProgress(0);
        audioRef.current = null;
      });

      try {
        await audio.play();
        if (audioRef.current === audio) {
          setIsPlaying(true);
        }
      } catch {
        if (audioRef.current === audio) {
          setIsPlaying(false);
          audioRef.current = null;
        }
      }
    },
    [onBeforePlay]
  );

  // Stop banner audio whenever card audio starts playing
  useEffect(() => {
    if (stopSignal > 0) {
      stopAudio();
    }
  }, [stopSignal, stopAudio]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      void startVerse(verseIdx, reciterId, verseIdx === 0);
    }
  };

  const handleSelectVerse = (idx: number) => {
    setVerseIdx(idx);
    void startVerse(idx, reciterId, idx === 0);
  };

  const handleSelectReciter = (nextReciter: ReciterId) => {
    onChangeReciter(nextReciter);
    if (isPlaying) {
      void startVerse(verseIdxRef.current, nextReciter, verseIdxRef.current === 0);
    }
  };

  const currentVerse = OPENING_VERSES[verseIdx];
  const currentReciter = getReciterOption(reciterId);

  const bannerTheme = {
    warm: {
      box: 'bg-gradient-to-l from-[#FAF3E4] to-[#F3E8D0] border-[#DFCFAF] text-[#231C15]',
      accent: 'text-[#8A651D]',
      chipIdle: 'bg-[#F8F2E4] border-[#DECDA8] text-[#5C4E3F] hover:bg-[#EFE4CC]',
      chipActive: 'bg-[#9A7020] border-[#9A7020] text-white',
      playBtn: 'bg-[#2B2219] hover:bg-[#3D3024] text-[#FBF7EE]',
      muted: 'text-[#6B5D4D]',
      track: 'bg-[#E2D3B4]',
      bar: 'bg-[#A87D28]',
    },
    sepia: {
      box: 'bg-gradient-to-l from-[#F6E4C1] to-[#EBD3A3] border-[#CFAF78] text-[#302213]',
      accent: 'text-[#7A5010]',
      chipIdle: 'bg-[#FBF0D9] border-[#CEB380] text-[#5C4529] hover:bg-[#EBD5A9]',
      chipActive: 'bg-[#805510] border-[#805510] text-[#FDF8EE]',
      playBtn: 'bg-[#2B1C0B] hover:bg-[#3D2912] text-[#FDF8EE]',
      muted: 'text-[#664D31]',
      track: 'bg-[#D6B882]',
      bar: 'bg-[#916215]',
    },
    dark: {
      box: 'bg-gradient-to-l from-[#102344] to-[#0B1932] border-[#2C4775] text-[#F5DE98]',
      accent: 'text-[#E6C05E]',
      chipIdle: 'bg-[#14294C] border-[#2B4675] text-[#D8BA68] hover:bg-[#1B345E]',
      chipActive: 'bg-[#E2BC59] border-[#E2BC59] text-[#091324]',
      playBtn: 'bg-[#E2BC59] hover:bg-[#D4AD4A] text-[#091324]',
      muted: 'text-[#C8A656]',
      track: 'bg-[#1F365E]',
      bar: 'bg-[#E2BC59]',
    },
  }[themeMode];

  return (
    <div className="shrink-0 max-w-6xl w-full mx-auto px-3 sm:px-6 pt-2">
      <div className={`rounded-2xl border ${bannerTheme.box} px-3.5 py-2 transition-all`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              data-opening-control="true"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'إيقاف تلاوة آيتي التدبر' : 'تشغيل تلاوة آيتي التدبر'}
              className={`min-h-[34px] px-3 rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${bannerTheme.playBtn}`}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 shrink-0" />
                  <span>إيقاف</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 shrink-0" />
                  <span>تشغيل</span>
                </>
              )}
            </button>

            <div className="flex items-center gap-1">
              {OPENING_VERSES.map((v, i) => (
                <button
                  key={v.id}
                  type="button"
                  data-opening-control="true"
                  onClick={() => handleSelectVerse(i)}
                  className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    verseIdx === i ? bannerTheme.chipActive : bannerTheme.chipIdle
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-1" role="group" aria-label="اختيار القارئ">
              <Volume2 className={`w-3.5 h-3.5 hidden sm:inline shrink-0 ${bannerTheme.accent}`} />
              {RECITER_OPTIONS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  data-opening-control="true"
                  onClick={() => handleSelectReciter(r.id)}
                  aria-pressed={reciterId === r.id}
                  className={`min-h-[28px] px-2 rounded-lg border text-[10px] sm:text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    reciterId === r.id ? bannerTheme.chipActive : bannerTheme.chipIdle
                  }`}
                >
                  {r.shortName}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsCollapsed((prev) => !prev)}
              aria-label={isCollapsed ? 'إظهار نص آية التدبر' : 'إخفاء نص آية التدبر'}
              className={`min-w-[30px] min-h-[30px] rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${bannerTheme.chipIdle}`}
            >
              {isCollapsed ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {!isCollapsed && (
          <div className="mt-2 pt-2 border-t border-current/10 space-y-1.5">
            <p className="font-quran text-base sm:text-lg leading-[1.85] text-center">
              {currentVerse.verseText}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className={bannerTheme.muted}>
                {currentVerse.surahLabel} · بصوت {currentReciter.fullName}
              </span>
              <button
                type="button"
                onClick={() => onJumpToCard(currentVerse.cardId)}
                className={`font-bold flex items-center gap-1 hover:underline cursor-pointer ${bannerTheme.accent}`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>افتح خاطرة الآية</span>
              </button>
            </div>
          </div>
        )}

        {isPlaying && (
          <div className={`mt-1.5 h-1 w-full rounded-full ${bannerTheme.track} overflow-hidden`}>
            <div
              className={`h-full ${bannerTheme.bar} transition-all duration-150`}
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
