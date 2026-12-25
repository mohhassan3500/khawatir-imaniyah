import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, ExternalLink, Film, Link2, Pause, Play, Upload, Volume2, X } from 'lucide-react';
import { CustomMediaAttachment, ReflectionCard } from '../types/reflection';
import { ThemeMode } from '../types/reading';
import { getShaarawyLinks } from '../utils/shaarawyLinks';

interface VideoReflectionSheetProps {
  card: ReflectionCard | null;
  attachment?: CustomMediaAttachment;
  isPlayingAudio: boolean;
  themeMode: ThemeMode;
  onToggleAudio: (card: ReflectionCard) => void;
  onAttachVideo: (cardId: string, media: CustomMediaAttachment) => void;
  onRemoveVideo: (cardId: string) => void;
  onClose: () => void;
}

export const VideoReflectionSheet: React.FC<VideoReflectionSheetProps> = ({
  card,
  attachment,
  isPlayingAudio,
  themeMode,
  onToggleAudio,
  onAttachVideo,
  onRemoveVideo,
  onClose,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [showAttachForm, setShowAttachForm] = useState(false);
  const [urlError, setUrlError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setUrlInput('');
    setShowAttachForm(false);
    setUrlError('');
  }, [card?.id]);

  useEffect(() => {
    if (!card) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [card, onClose]);

  if (!card) return null;

  const activeVideoUrl = attachment?.videoUrl || card.videoUrl;
  const shaarawyLinks = getShaarawyLinks(card);

  const sheetTheme = {
    warm: {
      panel: 'bg-[#FCF9F2] text-[#231C15] border-[#E2D6C1]',
      divider: 'border-[#EAE0CE]',
      muted: 'text-[#6E5F4E]',
      handle: 'bg-[#D5C6AE]',
      closeBtn: 'text-[#5E5040] hover:bg-[#EFE7D6]',
      secondaryBtn: 'border-[#D8C9AE] bg-[#F5EFE3] hover:bg-[#ECE2CF] text-[#2B2219]',
      dashedBtn: 'border-[#C7B492] bg-[#F6F0E4] hover:bg-[#EFE6D4] text-[#2B2219]',
      input: 'border-[#D8C9AE] bg-white text-[#231C15] placeholder:text-[#9D8E7A]',
      submitBtn: 'bg-[#2B2219] hover:bg-[#3B2F23] text-[#FBF7EE]',
      accentIcon: 'text-[#9A7020]',
      removeBtn: 'text-[#8C4A2F]',
    },
    sepia: {
      panel: 'bg-[#FBF0D9] text-[#302213] border-[#D9C29A]',
      divider: 'border-[#DEC498]',
      muted: 'text-[#664D31]',
      handle: 'bg-[#C9AF7E]',
      closeBtn: 'text-[#5C4529] hover:bg-[#EBD7B0]',
      secondaryBtn: 'border-[#CEB380] bg-[#F5E6C6] hover:bg-[#EBD7B0] text-[#2B1C0B]',
      dashedBtn: 'border-[#BE9E63] bg-[#F3E2BD] hover:bg-[#E8D4A8] text-[#2B1C0B]',
      input: 'border-[#CEB380] bg-[#FFF8EA] text-[#302213] placeholder:text-[#8F7657]',
      submitBtn: 'bg-[#2B1C0B] hover:bg-[#3D2912] text-[#FDF8EE]',
      accentIcon: 'text-[#805510]',
      removeBtn: 'text-[#8A3B1E]',
    },
    dark: {
      panel: 'bg-[#10203B] text-[#EED282] border-[#263F6B]',
      divider: 'border-[#1F3459]',
      muted: 'text-[#C8A656]',
      handle: 'bg-[#314E7E]',
      closeBtn: 'text-[#D4B466] hover:bg-[#1A3156]',
      secondaryBtn: 'border-[#2C4775] bg-[#142747] hover:bg-[#1C335A] text-[#F0CF70]',
      dashedBtn: 'border-[#8E6F2D] bg-[#132542] hover:bg-[#1A3156] text-[#F0CF70]',
      input: 'border-[#2C4775] bg-[#091324] text-[#F5DE98] placeholder:text-[#8E7743]',
      submitBtn: 'bg-[#E2BC59] hover:bg-[#D4AD4A] text-[#091324]',
      accentIcon: 'text-[#E6C05E]',
      removeBtn: 'text-[#F09A7A]',
    },
  }[themeMode];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    onAttachVideo(card.id, {
      videoUrl: objectUrl,
      videoTitle: file.name.replace(/\.[^/.]+$/, ''),
    });
    setShowAttachForm(false);
    setUrlError('');
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setUrlError('يرجى إدخال رابط مقطع الفيديو أولاً.');
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setUrlError('يرجى إدخال رابط يبدأ بـ https أو http.');
        return;
      }
      onAttachVideo(card.id, {
        videoUrl: trimmed,
        videoTitle: card.videoTitle || `تدبر ${card.surahName}`,
      });
      setShowAttachForm(false);
      setUrlError('');
      setUrlInput('');
    } catch {
      setUrlError('صيغة الرابط غير صالحة.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0E0B08]/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-sheet-title"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-lg ${sheetTheme.panel} rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="pt-3 pb-1 flex justify-center sm:hidden">
          <div className={`w-10 h-1.5 rounded-full ${sheetTheme.handle}`} />
        </div>

        {/* Sheet Header */}
        <div className={`px-5 py-3.5 border-b ${sheetTheme.divider} flex items-center justify-between gap-4`}>
          <div className="min-w-0">
            <h2 id="video-sheet-title" className="text-base font-bold truncate">
              {attachment?.videoTitle || card.videoTitle || 'مقطع التدبر المرئي'}
            </h2>
            <p className={`text-xs ${sheetTheme.muted} mt-0.5 flex items-center gap-1.5`}>
              <span>{card.surahName}</span>
              <span aria-hidden="true">·</span>
              <span>{card.ayahLabel}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التدبر المرئي"
            className={`min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer shrink-0 ${sheetTheme.closeBtn}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sheet Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {activeVideoUrl ? (
            <div className="space-y-3">
              <div className="rounded-2xl overflow-hidden bg-[#120E0A] border border-[#3E3123] aspect-video">
                <video
                  src={activeVideoUrl}
                  controls
                  playsInline
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className={`text-xs ${sheetTheme.muted}`}>
                  تم إرفاق مقطع التدبر لهذه البطاقة
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveVideo(card.id)}
                  className={`text-xs font-semibold hover:underline py-2 px-3 min-h-[40px] cursor-pointer whitespace-nowrap ${sheetTheme.removeBtn}`}
                >
                  إزالة المقطع
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-2xl p-6 border flex flex-col justify-between min-h-[230px] relative overflow-hidden ${
                themeMode === 'dark'
                  ? 'bg-gradient-to-b from-[#162B50] to-[#0B172C] text-[#F5DE98] border-[#2C4775]'
                  : 'bg-gradient-to-b from-[#2B2219] to-[#1D1610] text-[#FBF7EE] border-[#3E3123]'
              }`}
            >
              <svg
                className="w-24 h-24 text-[#E2BC59]/18 absolute -top-4 -left-4 pointer-events-none"
                viewBox="0 0 100 100"
                fill="none"
                aria-hidden="true"
              >
                <polygon
                  points="50,5 62,38 95,50 62,62 50,95 38,62 5,50 38,38"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>

              <div className="flex items-center justify-between text-xs text-[#E6C05E]">
                <span className="flex items-center gap-1.5">
                  <Film className="w-4 h-4" />
                  <span>تدبر صوتي ومرئي</span>
                </span>
                {card.videoDuration && (
                  <span className="tabular-nums opacity-85">{card.videoDuration}</span>
                )}
              </div>

              <div className="my-4 text-center space-y-3">
                <p
                  className={`font-quran text-xl sm:text-2xl leading-relaxed ${
                    themeMode === 'dark' ? 'text-[#F7E3A3]' : 'text-[#FDF8EE]'
                  }`}
                >
                  {card.verseText}
                </p>
                <p
                  className={`text-xs sm:text-sm leading-relaxed ${
                    themeMode === 'dark' ? 'text-[#DFC16E]' : 'text-[#DED2BE]'
                  }`}
                >
                  {card.coreIdea}
                </p>
              </div>

              <div className="flex items-center justify-center pt-1">
                <button
                  type="button"
                  onClick={() => onToggleAudio(card)}
                  className={`min-h-[44px] px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    themeMode === 'dark'
                      ? 'bg-[#E2BC59] hover:bg-[#D4AD4A] text-[#091324]'
                      : 'bg-[#C2953E] hover:bg-[#B08431] text-[#1A140D]'
                  }`}
                >
                  {isPlayingAudio ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>إيقاف التلاوة</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>تشغيل تلاوة الآية مع التدبر</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Sheikh Al-Shaarawy External Links */}
          <div className={`pt-3 border-t ${sheetTheme.divider} space-y-2`}>
            <p className={`text-xs font-bold ${sheetTheme.muted}`}>
              روابط خواطر الإمام الشعراوي لهذه الآية
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {shaarawyLinks.tafsirUrl && (
                <a
                  href={shaarawyLinks.tafsirUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex-1 min-w-[160px] min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${sheetTheme.secondaryBtn}`}
                >
                  <BookOpen className={`w-3.5 h-3.5 ${sheetTheme.accentIcon} shrink-0`} />
                  <span>قراءة التفسير مكتوباً</span>
                  <ExternalLink className="w-3 h-3 opacity-70 shrink-0" />
                </a>
              )}
              <a
                href={shaarawyLinks.youtubeSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex-1 min-w-[160px] min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${sheetTheme.secondaryBtn}`}
              >
                <Film className={`w-3.5 h-3.5 ${sheetTheme.accentIcon} shrink-0`} />
                <span>بحث الحلقات على يوتيوب</span>
                <ExternalLink className="w-3 h-3 opacity-70 shrink-0" />
              </a>
            </div>
          </div>

          {/* Attach Future Video Section */}
          <div className={`pt-1 border-t ${sheetTheme.divider}`}>
            {!showAttachForm ? (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className={`text-xs ${sheetTheme.muted}`}>
                  يمكنك إرفاق مقطع فيديو تدبر من جهازك أو عبر رابط مباشر
                </span>
                <button
                  type="button"
                  onClick={() => setShowAttachForm(true)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${sheetTheme.secondaryBtn}`}
                >
                  <Upload className={`w-3.5 h-3.5 ${sheetTheme.accentIcon}`} />
                  <span>إضافة مقطع فيديو</span>
                </button>
              </div>
            ) : (
              <div className="pt-3 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">
                    إرفاق مقطع تدبر لهذه البطاقة
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAttachForm(false);
                      setUrlError('');
                    }}
                    className={`text-xs ${sheetTheme.muted} py-1 px-2 cursor-pointer`}
                  >
                    إلغاء
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${sheetTheme.dashedBtn}`}
                >
                  <Upload className={`w-4 h-4 ${sheetTheme.accentIcon}`} />
                  <span>اختيار ملف فيديو من الجهاز (MP4 / WebM)</span>
                </button>

                <form onSubmit={handleUrlSubmit} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-4 h-4 text-[#857562] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="url"
                      dir="ltr"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://example.com/tadabbur.mp4"
                      className={`w-full min-h-[44px] pr-9 pl-3 rounded-xl border text-xs focus:outline-none focus:border-[#C2953E] ${sheetTheme.input}`}
                    />
                  </div>
                  <button
                    type="submit"
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${sheetTheme.submitBtn}`}
                  >
                    تشغيل
                  </button>
                </form>

                {urlError && (
                  <p className={`text-xs ${sheetTheme.removeBtn}`} role="alert">
                    {urlError}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className={`flex items-center justify-between text-[11px] ${sheetTheme.muted} pt-1`}>
            <span className="flex items-center gap-1.5">
              <Volume2 className={`w-3.5 h-3.5 ${sheetTheme.accentIcon}`} />
              <span>القارئ: {card.reciterName}</span>
            </span>
            <span>{card.topic}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
