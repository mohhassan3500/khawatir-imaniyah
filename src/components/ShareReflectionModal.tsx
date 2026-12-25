import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, Loader2, Share2, X } from 'lucide-react';
import { ThemeMode } from '../types/reading';
import { ReflectionCard } from '../types/reflection';
import {
  copyTextSafely,
  formatReflectionShareText,
  renderReflectionCardImage,
} from '../utils/shareCardImage';

interface ShareReflectionModalProps {
  card: ReflectionCard | null;
  themeMode: ThemeMode;
  onClose: () => void;
}

export const ShareReflectionModal: React.FC<ShareReflectionModalProps> = ({
  card,
  themeMode,
  onClose,
}) => {
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!card) {
      setImageBlob(null);
      setPreviewUrl(null);
      setCopied(false);
      setFeedback(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setIsGenerating(true);
    setFeedback(null);
    setCopied(false);

    renderReflectionCardImage(card, themeMode)
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setImageBlob(blob);
        setPreviewUrl(createdUrl);
        setIsGenerating(false);
      })
      .catch(() => {
        if (cancelled) return;
        setIsGenerating(false);
        setFeedback('تعذر تجهيز معاينة الصورة حالياً، يمكنك نسخ النص مباشرة.');
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [card, themeMode]);

  useEffect(() => {
    if (!card) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [card, onClose]);

  if (!card) return null;

  const isDark = themeMode === 'dark';
  const theme = {
    warm: {
      panel: 'bg-[#FCF9F2] text-[#231C15] border-[#E2D6C1]',
      headerBorder: 'border-[#EAE0CE]',
      muted: 'text-[#6E5F4E]',
      closeBtn: 'bg-[#EFE7D6] hover:bg-[#E4D8C0] text-[#231C15]',
      primaryBtn: 'bg-[#2B2219] hover:bg-[#3A2E22] text-[#FBF7EE]',
      secondaryBtn: 'bg-[#EFE7D6] hover:bg-[#E4D8C0] text-[#231C15] border-[#DDD0B8]',
      previewBg: 'bg-[#F0E8D8] border-[#E2D6C1]',
      notice: 'bg-[#EFE4CC] border-[#D4BE92] text-[#5C4313]',
    },
    sepia: {
      panel: 'bg-[#FBF0D9] text-[#302213] border-[#D9C29A]',
      headerBorder: 'border-[#DEC498]',
      muted: 'text-[#664D31]',
      closeBtn: 'bg-[#EBD7B0] hover:bg-[#DEC595] text-[#2B1C0B]',
      primaryBtn: 'bg-[#2B1C0B] hover:bg-[#3C2812] text-[#FDF8EE]',
      secondaryBtn: 'bg-[#EBD7B0] hover:bg-[#DEC595] text-[#2B1C0B] border-[#CEB27E]',
      previewBg: 'bg-[#EEDBB5] border-[#D4B886]',
      notice: 'bg-[#E6CFA0] border-[#BE9E63] text-[#4E330B]',
    },
    dark: {
      panel: 'bg-[#0E1C36] text-[#EED282] border-[#2C4775]',
      headerBorder: 'border-[#1F3459]',
      muted: 'text-[#C8A656]',
      closeBtn: 'bg-[#16294B] hover:bg-[#1E3660] text-[#EED282]',
      primaryBtn: 'bg-[#E2BC59] hover:bg-[#D4AD4A] text-[#091324]',
      secondaryBtn: 'bg-[#16294B] hover:bg-[#1E3660] text-[#F0CF70] border-[#2C4775]',
      previewBg: 'bg-[#091324] border-[#243C66]',
      notice: 'bg-[#172C50] border-[#8E6F2D] text-[#F5DE98]',
    },
  }[themeMode];

  const handleCopyText = async () => {
    const ok = await copyTextSafely(formatReflectionShareText(card));
    if (ok) {
      setCopied(true);
      setFeedback('تم نسخ نص الخاطرة جاهزاً للمشاركة.');
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      setFeedback('تعذر النسخ التلقائي على هذا الجهاز.');
    }
  };

  const triggerDownload = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `khawater-${card.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadImage = () => {
    if (!imageBlob) return;
    triggerDownload(imageBlob);
    setFeedback('تم حفظ صورة البطاقة على جهازك.');
  };

  const handleShareImage = async () => {
    if (!imageBlob) {
      await handleCopyText();
      return;
    }

    const shareText = formatReflectionShareText(card);
    const imageFile = new File([imageBlob], `khawater-${card.id}.png`, {
      type: 'image/png',
    });

    const nav = navigator as Navigator & {
      canShare?: (data?: ShareData) => boolean;
    };

    if (typeof nav.share === 'function') {
      try {
        if (!nav.canShare || nav.canShare({ files: [imageFile] })) {
          await nav.share({
            files: [imageFile],
            title: `${card.surahName} · ${card.ayahLabel}`,
            text: `${card.verseText}\n${card.surahName} · ${card.ayahLabel}`,
          });
          setFeedback('تمت مشاركة الصورة بنجاح.');
          return;
        }
        await nav.share({
          title: `${card.surahName} · ${card.ayahLabel}`,
          text: shareText,
        });
        setFeedback('تمت مشاركة الخاطرة بنجاح.');
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }

    triggerDownload(imageBlob);
    await copyTextSafely(shareText);
    setFeedback('تم حفظ الصورة ونسخ النص لسهولة المشاركة من أي تطبيق.');
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 ${
        isDark ? 'bg-black/70' : 'bg-black/45'
      } backdrop-blur-xs`}
      role="dialog"
      aria-modal="true"
      aria-label="مشاركة الخاطرة"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-md max-h-[92dvh] rounded-t-3xl sm:rounded-3xl border shadow-xl flex flex-col overflow-hidden ${theme.panel}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-5 py-3.5 border-b ${theme.headerBorder} flex items-center justify-between gap-2 shrink-0`}>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold truncate">مشاركة الخاطرة</h2>
            <p className={`text-[11px] truncate ${theme.muted}`}>
              {card.surahName} · {card.ayahLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المشاركة"
            className={`min-w-[38px] min-h-[38px] rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${theme.closeBtn}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Generated Image Preview */}
          <div
            className={`w-full aspect-[4/5] max-h-[340px] mx-auto rounded-2xl border overflow-hidden flex items-center justify-center ${theme.previewBg}`}
          >
            {isGenerating ? (
              <div className={`flex flex-col items-center gap-2 text-xs ${theme.muted}`}>
                <Loader2 className="w-6 h-6 animate-spin" />
                <span>جاري تصميم صورة البطاقة...</span>
              </div>
            ) : previewUrl ? (
              <img
                src={previewUrl}
                alt={`صورة بطاقة ${card.surahName} ${card.ayahLabel}`}
                className="w-full h-full object-contain"
              />
            ) : (
              <div className={`text-xs px-4 text-center ${theme.muted}`}>
                تعذر عرض الصورة حالياً
              </div>
            )}
          </div>

          {feedback && (
            <div
              className={`px-3.5 py-2 rounded-xl border text-xs text-center font-medium ${theme.notice}`}
              role="status"
            >
              {feedback}
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleShareImage}
              disabled={isGenerating}
              className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${theme.primaryBtn}`}
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>مشاركة كصورة</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyText}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${theme.secondaryBtn}`}
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>تم النسخ</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>نسخ النص</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadImage}
                disabled={isGenerating || !imageBlob}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 ${theme.secondaryBtn}`}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>حفظ الصورة</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
