import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioPlaybackMode } from '../hooks/useQuranAudio';
import { TafsirVoiceGender, ThemeMode } from '../types/reading';
import { ReflectionCard } from '../types/reflection';

interface AudioPlayerBarProps {
  currentCard: ReflectionCard | undefined;
  reciterFullName: string;
  tafsirVoiceGender: TafsirVoiceGender;
  isPlaying: boolean;
  isLoading: boolean;
  audioMode: AudioPlaybackMode;
  progress: number;
  error: string | null;
  volume: number;
  hasPrev: boolean;
  hasNext: boolean;
  themeMode: ThemeMode;
  onTogglePlay: () => void;
  onToggleTafsir: () => void;
  onStopTafsir: () => void;
  onChangeTafsirVoice: (gender: TafsirVoiceGender) => void;
  onPrev: () => void;
  onNext: () => void;
  onVolumeChange: (next: number) => void;
}

export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  currentCard,
  reciterFullName,
  tafsirVoiceGender,
  isPlaying,
  isLoading,
  audioMode,
  progress,
  error,
  volume,
  hasPrev,
  hasNext,
  themeMode,
  onTogglePlay,
  onToggleTafsir,
  onStopTafsir,
  onChangeTafsirVoice,
  onPrev,
  onNext,
  onVolumeChange,
}) => {
  if (!currentCard) return null;

  const isPlayingRecitation = isPlaying && audioMode === 'recitation';
  const isLoadingRecitation = isLoading && audioMode === 'recitation';
  const isLoadingTafsir = isLoading && audioMode === 'explanation';
  const isReadingTafsir = (isPlaying || isLoading) && audioMode === 'explanation';

  const barTheme = {
    warm: {
      shell: 'bg-[#FAF5EA]/95 border-[#E3D7C3] text-[#231C15]',
      muted: 'text-[#6B5D4D]',
      btnIdle: 'bg-[#EDE4D2] hover:bg-[#E2D6BE] border-[#DFD2BA] text-[#231C15]',
      btnPrimary: 'bg-[#2B2219] hover:bg-[#3B2F23] text-[#FBF7EE]',
      btnTafsirActive: 'bg-[#9A7020] hover:bg-[#855F19] text-white',
      track: 'bg-[#E5DAC5]',
      fill: 'bg-[#A87D28]',
      errorBox: 'bg-[#F5E1D8] border-[#DCBAA8] text-[#7C321D]',
      accent: 'text-[#8A651D]',
    },
    sepia: {
      shell: 'bg-[#EBD8B2]/95 border-[#D2B98A] text-[#302213]',
      muted: 'text-[#5C4529]',
      btnIdle: 'bg-[#E2CB9E] hover:bg-[#D7BC88] border-[#CCA96F] text-[#302213]',
      btnPrimary: 'bg-[#2B1C0B] hover:bg-[#3D2912] text-[#FDF8EE]',
      btnTafsirActive: 'bg-[#805510] hover:bg-[#6D480C] text-[#FDF8EE]',
      track: 'bg-[#D6B882]',
      fill: 'bg-[#916215]',
      errorBox: 'bg-[#F2D8C4] border-[#C99B79] text-[#732A10]',
      accent: 'text-[#7A5010]',
    },
    dark: {
      shell: 'bg-[#0C1930]/95 border-[#21375C] text-[#EED282]',
      muted: 'text-[#C8A656]',
      btnIdle: 'bg-[#142544] hover:bg-[#1C3259] border-[#294370] text-[#EED282]',
      btnPrimary: 'bg-[#E2BC59] hover:bg-[#D4AD4A] text-[#091324]',
      btnTafsirActive: 'bg-[#C99A2E] hover:bg-[#B48824] text-[#091324]',
      track: 'bg-[#1F365E]',
      fill: 'bg-[#E2BC59]',
      errorBox: 'bg-[#2A1F2D] border-[#9A6B4A] text-[#F5DE98]',
      accent: 'text-[#F5DE98]',
    },
  }[themeMode];

  return (
    <footer
      className={`shrink-0 border-t ${barTheme.shell} backdrop-blur-md z-30`}
      aria-label="مشغل الصوت"
    >
      <div className="h-1 w-full overflow-hidden" style={{ opacity: isPlaying || isLoading ? 1 : 0 }}>
        <div className={`h-full w-full ${barTheme.track}`}>
          <div
            className={`h-full ${barTheme.fill} transition-all duration-150`}
            style={{ width: `${isLoading ? 25 : progress}%` }}
          />
        </div>
      </div>

      {error && (
        <div className="max-w-6xl mx-auto px-3 sm:px-6 pt-1.5">
          <div
            className={`px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold text-center ${barTheme.errorBox}`}
            role="alert"
          >
            {error}
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Current Ayah + Reciter */}
        <div className="min-w-0 flex-1 basis-[160px]">
          <div className="text-xs font-bold truncate">
            {currentCard.surahName} · {currentCard.ayahLabel}
          </div>
          <div className={`text-[10px] sm:text-[11px] ${barTheme.muted} truncate`}>
            {isLoadingTafsir
              ? 'جاري تجهيز الصوت المصري...'
              : isReadingTafsir
              ? tafsirVoiceGender === 'female'
                ? 'قراءة التفسير · صوت مصري نسائي (سلمى)'
                : 'قراءة التفسير · صوت مصري رجالي (شاكر)'
              : isLoadingRecitation
              ? 'جاري تحميل التلاوة...'
              : reciterFullName}
          </div>
        </div>

        {/* Transport Controls: Previous / Play-Pause / Next */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            disabled={!hasPrev}
            aria-label="الآية السابقة"
            title="الآية السابقة"
            className={`min-w-[36px] min-h-[36px] rounded-xl border flex items-center justify-center transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${barTheme.btnIdle}`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlayingRecitation ? 'إيقاف التلاوة' : 'تشغيل الآية'}
            title={isPlayingRecitation ? 'إيقاف مؤقت' : 'تشغيل'}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${barTheme.btnPrimary}`}
          >
            {isLoadingRecitation ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : isPlayingRecitation ? (
              <Pause className="w-4 h-4 shrink-0" />
            ) : (
              <Play className="w-4 h-4 shrink-0" />
            )}
            <span>{isPlayingRecitation ? 'إيقاف' : 'تشغيل'}</span>
          </button>

          <button
            type="button"
            onClick={onNext}
            disabled={!hasNext}
            aria-label="الآية التالية"
            title="الآية التالية"
            className={`min-w-[36px] min-h-[36px] rounded-xl border flex items-center justify-center transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${barTheme.btnIdle}`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Tafsir Read-Aloud Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <select
            value={tafsirVoiceGender}
            onChange={(e) => onChangeTafsirVoice(e.target.value as TafsirVoiceGender)}
            aria-label="اختيار صوت التفسير"
            className={`min-h-[36px] px-2 rounded-xl border text-[11px] font-semibold cursor-pointer outline-none max-w-[155px] ${barTheme.btnIdle}`}
          >
            <option value="male">صوت مصري رجالي (شاكر)</option>
            <option value="female">صوت مصري نسائي (سلمى)</option>
          </select>

          {isReadingTafsir ? (
            <button
              type="button"
              onClick={onStopTafsir}
              className={`min-h-[36px] px-3 rounded-xl text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${barTheme.btnTafsirActive}`}
            >
              {isLoadingTafsir ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Square className="w-3.5 h-3.5 shrink-0 fill-current" />
              )}
              <span>إيقاف القراءة</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleTafsir}
              className={`min-h-[36px] px-3 rounded-xl border text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${barTheme.btnIdle}`}
            >
              <Volume2 className={`w-3.5 h-3.5 shrink-0 ${barTheme.accent}`} />
              <span>اقرأ التفسير صوتيًا</span>
            </button>
          )}
        </div>

        {/* Volume Slider */}
        <div className="hidden sm:flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onVolumeChange(volume > 0 ? 0 : 1)}
            aria-label={volume > 0 ? 'كتم الصوت' : 'إعادة الصوت'}
            className={`min-w-[32px] min-h-[32px] rounded-lg border flex items-center justify-center cursor-pointer ${barTheme.btnIdle}`}
          >
            {volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="مستوى الصوت"
            className="w-20 accent-[#C2953E] cursor-pointer"
          />
        </div>
      </div>
    </footer>
  );
};
