import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Film,
  FolderPlus,
  Loader2,
  Pause,
  Play,
  Share2,
  Volume2,
} from 'lucide-react';
import { AudioPlaybackMode } from '../hooks/useQuranAudio';
import { CustomMediaAttachment, ReflectionCard } from '../types/reflection';
import { FontScale, ReadingMode, ThemeMode } from '../types/reading';
import { getShaarawyLinks } from '../utils/shaarawyLinks';

interface ReflectionCardViewProps {
  card: ReflectionCard;
  index: number;
  total: number;
  isSaved: boolean;
  isRevealed: boolean;
  isPlayingAudio: boolean;
  isLoadingAudio: boolean;
  audioProgress: number;
  audioMode: AudioPlaybackMode;
  hasCustomVideo: boolean;
  customAttachment?: CustomMediaAttachment;
  readingMode: ReadingMode;
  themeMode: ThemeMode;
  fontScale?: FontScale;
  reciterLabel?: string;
  folderCount?: number;
  onToggleSave: (cardId: string) => void;
  onToggleReveal: (cardId: string) => void;
  onToggleAudio: (card: ReflectionCard) => void;
  onToggleExplanation: (card: ReflectionCard) => void;
  onShare: (card: ReflectionCard) => void;
  onOpenFolders?: (card: ReflectionCard) => void;
  onOpenVideo: (card: ReflectionCard) => void;
  onNext?: () => void;
  onPrev?: () => void;
}

export const ReflectionCardView: React.FC<ReflectionCardViewProps> = ({
  card,
  index,
  total,
  isSaved,
  isRevealed,
  isPlayingAudio,
  isLoadingAudio,
  audioProgress,
  audioMode,
  hasCustomVideo,
  readingMode,
  themeMode,
  fontScale = 'normal',
  reciterLabel,
  folderCount = 0,
  onToggleSave,
  onToggleReveal,
  onToggleAudio,
  onToggleExplanation,
  onShare,
  onOpenFolders,
  onOpenVideo,
  onNext,
  onPrev,
}) => {
  const isPlayingRecitation = isPlayingAudio && (audioMode === 'recitation' || audioMode === 'speech');
  const isLoadingRecitation = isLoadingAudio && audioMode === 'recitation';
  const isPlayingExplanation = isPlayingAudio && audioMode === 'explanation';
  const isLoadingExplanation = isLoadingAudio && audioMode === 'explanation';
  const shaarawyLinks = getShaarawyLinks(card);
  const scaleClasses = {
    normal: {
      verse: 'text-[22px] sm:text-[27px] leading-[1.82]',
      body: 'text-[14px] sm:text-[15px] leading-[1.85]',
      simp: 'text-[14px] sm:text-[15px] leading-[1.75]',
    },
    large: {
      verse: 'text-[26px] sm:text-[31px] leading-[1.88]',
      body: 'text-[16px] sm:text-[17px] leading-[1.9]',
      simp: 'text-[16px] sm:text-[17px] leading-[1.82]',
    },
    xlarge: {
      verse: 'text-[30px] sm:text-[35px] leading-[1.95]',
      body: 'text-[18px] sm:text-[19px] leading-[1.95]',
      simp: 'text-[18px] sm:text-[19px] leading-[1.88]',
    },
  }[fontScale];
  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      if ((e.target as HTMLElement).closest('button, a')) return;
      e.preventDefault();
      onToggleReveal(card.id);
    }
  };

  // Theme style mapping with strong WCAG AA contrast in all 3 modes
  const themeClasses = {
    warm: {
      cardBg: 'bg-[#FCF9F2] text-[#231C15]',
      border: 'border-[#E2D6C1]',
      topBarBorder: 'border-[#EDE2CE]',
      navBtn: 'bg-[#EFE7D6] hover:bg-[#E4D8C0] text-[#2B2219] border border-[#DDD0B8]',
      saveBtn: isSaved
        ? 'bg-[#EFE3C8] text-[#8F6518] border-[#D4BC88]'
        : 'bg-[#F5EFE3] text-[#6B5D4D] border-[#E5DAC5] hover:bg-[#EFE7D6] hover:text-[#231C15]',
      metaText: 'text-[#6E5F4E]',
      surahText: 'text-[#8A651D]',
      coreBox: 'bg-[#F5EFE3] border-[#E8DEC9] text-[#31271C]',
      coreTitle: 'text-[#8A651D]',
      simpText: 'text-[#231C15]',
      stepOpen: 'bg-[#EFE4CC] border-[#D4BE92] text-[#1F1810]',
      stepOpenTitle: 'text-[#7C5814]',
      stepBtn: 'border-[#CEBA93] bg-[#F8F3E8] hover:bg-[#F2E9D7] text-[#7A591B]',
      footer: 'bg-[#FAF5EA] border-[#EAE0CE]',
      audioActive: 'bg-[#2B2219] text-[#FBF7EE]',
      audioIdle: 'bg-[#EFE7D6] hover:bg-[#E6DBC4] text-[#2B2219]',
      videoBtn: 'border-[#DFD2BA] bg-[#FCF9F2] hover:bg-[#F3ECE0] text-[#2B2219]',
      videoIcon: 'text-[#9A7020]',
      progressBar: 'bg-[#A87D28]',
      progressTrack: 'bg-[#E5DAC5]',
      ornament: 'text-[#C9A24E]/15',
      shaarawyLink: 'border-[#E2D6C1] bg-[#F5EFE3] hover:bg-[#ECE2CF] text-[#5B451B]',
    },
    sepia: {
      cardBg: 'bg-[#FBF0D9] text-[#302213]',
      border: 'border-[#D9C29A]',
      topBarBorder: 'border-[#E6D2AB]',
      navBtn: 'bg-[#EBD7B0] hover:bg-[#DEC595] text-[#2B1C0B] border border-[#CEB27E]',
      saveBtn: isSaved
        ? 'bg-[#E8D3A9] text-[#7A5010] border-[#C5A76E]'
        : 'bg-[#F5E6C6] text-[#5C4529] border-[#D8C19A] hover:bg-[#EEDDB8] hover:text-[#2B1C0B]',
      metaText: 'text-[#664D31]',
      surahText: 'text-[#7A5010]',
      coreBox: 'bg-[#F5E6C6] border-[#DEC498] text-[#2B1D0E]',
      coreTitle: 'text-[#805510]',
      simpText: 'text-[#302213]',
      stepOpen: 'bg-[#E6CFA0] border-[#BE9E63] text-[#24170A]',
      stepOpenTitle: 'text-[#6E470B]',
      stepBtn: 'border-[#CBB07B] bg-[#F3E2BD] hover:bg-[#E8D4A8] text-[#6E4810]',
      footer: 'bg-[#F5E6C6] border-[#DEC498]',
      audioActive: 'bg-[#2B1C0B] text-[#FDF8EE]',
      audioIdle: 'bg-[#EAD4AB] hover:bg-[#DEC596] text-[#2B1C0B]',
      videoBtn: 'border-[#CEB380] bg-[#FBF0D9] hover:bg-[#EEDCB9] text-[#2B1C0B]',
      videoIcon: 'text-[#805510]',
      progressBar: 'bg-[#916215]',
      progressTrack: 'bg-[#D9C29A]',
      ornament: 'text-[#916215]/15',
      shaarawyLink: 'border-[#D4BA8B] bg-[#EFE0BE] hover:bg-[#E7D2A7] text-[#593B0E]',
    },
    dark: {
      cardBg: 'bg-[#10203B] text-[#EED282]',
      border: 'border-[#263F6B]',
      topBarBorder: 'border-[#1F3459]',
      navBtn: 'bg-[#16294B] hover:bg-[#1E3660] text-[#EED282] border border-[#2C4775]',
      saveBtn: isSaved
        ? 'bg-[#1F355C] text-[#F5DE98] border-[#C9A243]'
        : 'bg-[#142544] text-[#D4B466] border-[#2A4470] hover:bg-[#1C325A] hover:text-[#F5DE98]',
      metaText: 'text-[#C8A656]',
      surahText: 'text-[#F0CF70]',
      coreBox: 'bg-[#142747] border-[#2A4470] text-[#EED282]',
      coreTitle: 'text-[#F5DE98]',
      simpText: 'text-[#ECD07E]',
      stepOpen: 'bg-[#182E52] border-[#A68232] text-[#F7E3A3]',
      stepOpenTitle: 'text-[#F5DE98]',
      stepBtn: 'border-[#8E6F2D] bg-[#132542] hover:bg-[#1A3156] text-[#F0CF70]',
      footer: 'bg-[#0C1930] border-[#1F3459]',
      audioActive: 'bg-[#E2BC59] text-[#091324]',
      audioIdle: 'bg-[#172B4E] hover:bg-[#1F3863] text-[#F0CF70]',
      videoBtn: 'border-[#2C4775] bg-[#122442] hover:bg-[#1A3156] text-[#F0CF70]',
      videoIcon: 'text-[#E6C05E]',
      progressBar: 'bg-[#E2BC59]',
      progressTrack: 'bg-[#223961]',
      ornament: 'text-[#E2BC59]/18',
      shaarawyLink: 'border-[#253D66] bg-[#132544] hover:bg-[#1A3158] text-[#EED282]',
    },
  }[themeMode];

  // Layout wrappers depending on readingMode — no forced snap-always so users can calmly reach playback buttons
  const containerClasses =
    readingMode === 'list'
      ? 'w-full max-w-2xl mx-auto'
      : readingMode === 'focus'
      ? 'w-full max-w-xl mx-auto flex items-center justify-center animate-card-enter'
      : 'w-full flex items-center justify-center py-2 scroll-mt-4';

  const articleClasses =
    readingMode === 'card' || readingMode === 'focus'
      ? `relative w-full max-w-xl ${themeClasses.cardBg} border ${themeClasses.border} rounded-3xl shadow-sm flex flex-col justify-between overflow-hidden cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2953E]`
      : `relative w-full ${themeClasses.cardBg} border ${themeClasses.border} rounded-3xl shadow-sm flex flex-col justify-between overflow-hidden cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2953E]`;

  return (
    <section
      className={containerClasses}
      data-card-index={index}
      aria-label={`${card.surahName} ${card.ayahLabel}`}
    >
      <article
        onClick={() => onToggleReveal(card.id)}
        onKeyDown={handleCardKeyDown}
        tabIndex={0}
        className={articleClasses}
      >
        {/* Subtle Islamic geometric corner ornament */}
        <svg
          className={`w-24 h-24 ${themeClasses.ornament} absolute top-0 left-0 pointer-events-none`}
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M0 0 H68 C52 16 40 28 32 48 C18 40 8 24 0 68 Z"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle cx="24" cy="24" r="10" stroke="currentColor" strokeWidth="1" />
        </svg>

        {/* Card Top Row: Save + Share (start/right), counter + navigation (end/left) — zero overlap */}
        <div className={`px-3.5 sm:px-6 py-2.5 border-b ${themeClasses.topBarBorder} flex items-center justify-between gap-2 z-10`}>
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(card.id);
              }}
              aria-label={isSaved ? 'إزالة من المحفوظات' : 'حفظ الخاطرة'}
              aria-pressed={isSaved}
              title={isSaved ? 'إزالة من المحفوظات' : 'حفظ الخاطرة'}
              className={`min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer border shrink-0 ${themeClasses.saveBtn}`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>

            {onOpenFolders && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenFolders(card);
                }}
                aria-label={folderCount > 0 ? `منظم في ${folderCount} مجلد` : 'إضافة إلى مجلد'}
                title={folderCount > 0 ? `منظم في ${folderCount} مجلد` : 'إضافة إلى مجلد'}
                className={`relative min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer border shrink-0 ${
                  folderCount > 0 ? themeClasses.saveBtn : themeClasses.navBtn
                }`}
              >
                <FolderPlus className="w-4 h-4" />
                {folderCount > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${themeClasses.progressBar} text-white`}
                  >
                    {folderCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShare(card);
              }}
              aria-label="مشاركة الخاطرة"
              title="مشاركة الخاطرة"
              className={`min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer border shrink-0 ${themeClasses.navBtn}`}
            >
              <Share2 className="w-4 h-4" />
            </button>

            <div className={`text-xs ${themeClasses.metaText} flex items-center gap-1.5 tabular-nums truncate`}>
              <span className="truncate hidden sm:inline">{card.topic}</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="shrink-0">
                {index + 1} / {total}
              </span>
            </div>
          </div>

          {readingMode !== 'list' && (onPrev || onNext) && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPrev?.();
                }}
                disabled={index === 0}
                aria-label="البطاقة السابقة"
                className={`min-h-[36px] text-xs font-semibold px-2.5 py-1.5 rounded-xl disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap ${themeClasses.navBtn}`}
              >
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                <span>السابق</span>
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNext?.();
                }}
                disabled={index >= total - 1}
                aria-label="البطاقة التالية"
                className={`min-h-[36px] text-xs font-semibold px-2.5 py-1.5 rounded-xl disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap ${themeClasses.navBtn}`}
              >
                <span>التالي</span>
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          )}
        </div>

        {/* Card Body — comfortable, compact spacing so audio buttons stay easily visible */}
        <div className="flex-1 px-4 sm:px-7 py-3.5 sm:py-5 flex flex-col justify-center gap-3 sm:gap-4 z-10">
          {/* 1. Quranic Verse */}
          <div className="text-center space-y-1.5">
            <h2 className={`font-quran ${scaleClasses.verse} font-normal px-1`}>
              {card.verseText}
            </h2>
            <p className={`text-xs font-semibold ${themeClasses.surahText} flex items-center justify-center gap-2`}>
              <span>{card.surahName}</span>
              <span aria-hidden="true">·</span>
              <span>{card.ayahLabel}</span>
            </p>
          </div>

          {/* 2. Core Idea */}
          <div className={`${themeClasses.coreBox} border rounded-2xl p-4 sm:p-5 space-y-1.5`}>
            <div className={`text-xs font-bold ${themeClasses.coreTitle} flex items-center gap-1.5 flex-wrap`}>
              <span>الفكرة الأساسية</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium opacity-85">{card.scholarName || 'خواطر الشعراوي'}</span>
            </div>
            <p className={`${scaleClasses.body} ${themeClasses.simpText} select-text`}>
              {card.coreIdea}
            </p>
          </div>

          {/* 3. Colloquial Simplification */}
          <div className="px-1 space-y-1">
            <div className={`text-xs font-bold ${themeClasses.metaText}`}>التبسيط</div>
            <p className={`${scaleClasses.simp} font-medium ${themeClasses.simpText} select-text`}>
              {card.simplification}
            </p>
          </div>

          {/* 4. Practical Step (Tap card to reveal) */}
          <div className="pt-0.5">
            {isRevealed ? (
              <div
                className={`${themeClasses.stepOpen} border rounded-2xl p-4 space-y-1.5 transition-all duration-200`}
                role="region"
                aria-label="الخطوة العملية"
              >
                <div className={`flex items-center justify-between text-xs font-bold ${themeClasses.stepOpenTitle}`}>
                  <span>الخطوة العملية</span>
                  <ChevronUp className="w-4 h-4" />
                </div>
                <p className={`${scaleClasses.simp} font-semibold select-text`}>
                  {card.practicalStep}
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleReveal(card.id);
                }}
                className={`w-full min-h-[46px] px-4 py-2.5 rounded-2xl border border-dashed text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer ${themeClasses.stepBtn}`}
              >
                <span>انقر على البطاقة لعرض الخطوة العملية</span>
                <ChevronDown className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>
        </div>

        {/* Media Footer Controls */}
        <div
          className={`px-5 sm:px-7 py-3 border-t ${themeClasses.footer} space-y-2 z-10`}
          onClick={(e) => e.stopPropagation()}
        >
          {(isPlayingAudio || isLoadingAudio) && (
            <div className="space-y-1">
              <div className={`flex items-center justify-between text-[11px] ${themeClasses.metaText}`}>
                <span>
                  {isLoadingExplanation
                    ? 'جاري بدء قراءة التفسير...'
                    : isLoadingRecitation
                    ? 'جاري تجهيز التلاوة...'
                    : audioMode === 'explanation'
                    ? 'قراءة التفسير صوتيًا'
                    : `تلاوة: ${reciterLabel || card.reciterName}`}
                </span>
                {!isLoadingAudio && (
                  <span className="tabular-nums">{audioProgress}%</span>
                )}
              </div>
              <div className={`h-1 w-full rounded-full ${themeClasses.progressTrack} overflow-hidden`}>
                <div
                  className={`h-full ${themeClasses.progressBar} transition-all duration-150`}
                  style={{ width: `${isLoadingAudio ? 30 : audioProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onToggleAudio(card)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                isPlayingRecitation ? themeClasses.audioActive : themeClasses.audioIdle
              }`}
            >
              {isLoadingRecitation ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : isPlayingRecitation ? (
                <Pause className="w-4 h-4 shrink-0" />
              ) : (
                <Play className="w-4 h-4 shrink-0" />
              )}
              <span>{isPlayingRecitation ? 'إيقاف التلاوة' : 'استماع للآية'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleExplanation(card)}
              className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                isPlayingExplanation || isLoadingExplanation ? themeClasses.audioActive : themeClasses.audioIdle
              }`}
            >
              {isLoadingExplanation ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : isPlayingExplanation ? (
                <Pause className="w-4 h-4 shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isPlayingExplanation || isLoadingExplanation
                  ? 'إيقاف القراءة'
                  : 'اقرأ التفسير صوتيًا'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenVideo(card)}
              className={`col-span-2 sm:col-span-1 min-h-[42px] sm:min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-[13px] font-semibold flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap ${themeClasses.videoBtn}`}
            >
              <Film className={`w-4 h-4 ${themeClasses.videoIcon} shrink-0`} />
              <span>{hasCustomVideo ? 'تشغيل الفيديو' : 'فيديو التدبر'}</span>
            </button>
          </div>

          <p className={`text-[11px] leading-relaxed text-center ${themeClasses.metaText}`}>
            إذا لم يعمل الصوت داخل المعاينة، فذلك لأن المعاينة تعمل داخل إطار محمي. افتح التطبيق في نافذة مستقلة أو انشره ليعمل الصوت.
          </p>

          {/* Sheikh Al-Shaarawy links for this verse */}
          <div className={`pt-2 border-t ${themeClasses.topBarBorder} flex flex-wrap items-center justify-center gap-2`}>
            {shaarawyLinks.tafsirUrl && (
              <a
                href={shaarawyLinks.tafsirUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className={`min-h-[34px] px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${themeClasses.shaarawyLink}`}
              >
                <BookOpen className={`w-3.5 h-3.5 ${themeClasses.videoIcon} shrink-0`} />
                <span>خواطر الشعراوي مكتوبة</span>
                <ExternalLink className="w-3 h-3 opacity-70 shrink-0" />
              </a>
            )}
            <a
              href={shaarawyLinks.youtubeSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={`min-h-[34px] px-3 py-1.5 rounded-xl border text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${themeClasses.shaarawyLink}`}
            >
              <Film className={`w-3.5 h-3.5 ${themeClasses.videoIcon} shrink-0`} />
              <span>خواطر الشعراوي (فيديو)</span>
              <ExternalLink className="w-3 h-3 opacity-70 shrink-0" />
            </a>
          </div>
        </div>
      </article>
    </section>
  );
};
