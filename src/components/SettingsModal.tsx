import React, { useEffect, useState } from 'react';
import { Settings, Trash2, Volume2, X } from 'lucide-react';
import { ExternalTtsConfig, TafsirVoiceGender, ThemeMode } from '../types/reading';

interface SettingsModalProps {
  isOpen: boolean;
  tafsirVoiceGender: TafsirVoiceGender;
  externalTts: ExternalTtsConfig;
  themeMode: ThemeMode;
  onChangeTafsirVoice: (gender: TafsirVoiceGender) => void;
  onSaveExternalTts: (next: ExternalTtsConfig) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  tafsirVoiceGender,
  externalTts,
  themeMode,
  onChangeTafsirVoice,
  onSaveExternalTts,
  onClose,
}) => {
  const [endpoint, setEndpoint] = useState(externalTts.endpoint);
  const [apiKey, setApiKey] = useState(externalTts.apiKey);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setEndpoint(externalTts.endpoint);
    setApiKey(externalTts.apiKey);
    setError('');
    setSavedNotice('');

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [externalTts.apiKey, externalTts.endpoint, isOpen, onClose]);

  if (!isOpen) return null;

  const isExternalActive = Boolean(externalTts.endpoint.trim() && externalTts.apiKey.trim());

  const modalTheme = {
    warm: {
      panel: 'bg-[#FCF9F2] text-[#231C15] border-[#E2D6C1]',
      divider: 'border-[#EAE0CE]',
      muted: 'text-[#6E5F4E]',
      closeBtn: 'text-[#5E5040] hover:bg-[#EFE7D6]',
      box: 'bg-[#F5EFE3] border-[#E6DAC4]',
      input: 'bg-white border-[#D8C9AE] text-[#231C15] placeholder:text-[#9D8E7A]',
      primaryBtn: 'bg-[#2B2219] hover:bg-[#3B2F23] text-[#FBF7EE]',
      secondaryBtn: 'bg-[#EDE4D2] hover:bg-[#E2D6BE] border-[#DFD2BA] text-[#231C15]',
      accent: 'text-[#8A651D]',
      errorText: 'text-[#8C3A22]',
    },
    sepia: {
      panel: 'bg-[#FBF0D9] text-[#302213] border-[#D9C29A]',
      divider: 'border-[#DEC498]',
      muted: 'text-[#664D31]',
      closeBtn: 'text-[#5C4529] hover:bg-[#EBD7B0]',
      box: 'bg-[#F3E2BD] border-[#DEC498]',
      input: 'bg-[#FFF8EA] border-[#CEB380] text-[#302213] placeholder:text-[#8F7657]',
      primaryBtn: 'bg-[#2B1C0B] hover:bg-[#3D2912] text-[#FDF8EE]',
      secondaryBtn: 'bg-[#E2CB9E] hover:bg-[#D7BC88] border-[#CCA96F] text-[#302213]',
      accent: 'text-[#7A5010]',
      errorText: 'text-[#8A3B1E]',
    },
    dark: {
      panel: 'bg-[#0F1F3A] text-[#EED282] border-[#294370]',
      divider: 'border-[#1F3459]',
      muted: 'text-[#C8A656]',
      closeBtn: 'text-[#D4B466] hover:bg-[#1A3156]',
      box: 'bg-[#132544] border-[#253D66]',
      input: 'bg-[#091324] border-[#2C4775] text-[#F5DE98] placeholder:text-[#8E7743]',
      primaryBtn: 'bg-[#E2BC59] hover:bg-[#D4AD4A] text-[#091324]',
      secondaryBtn: 'bg-[#142747] hover:bg-[#1C335A] border-[#2C4775] text-[#F0CF70]',
      accent: 'text-[#E6C05E]',
      errorText: 'text-[#F09A7A]',
    },
  }[themeMode];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEndpoint = endpoint.trim();
    const trimmedKey = apiKey.trim();

    if (trimmedEndpoint) {
      try {
        const parsed = new URL(trimmedEndpoint);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setError('يرجى إدخال رابط يبدأ بـ https:// أو http://');
          return;
        }
      } catch {
        setError('صيغة الرابط غير صالحة.');
        return;
      }
    }

    onSaveExternalTts({ endpoint: trimmedEndpoint, apiKey: trimmedKey });
    setError('');
    setSavedNotice(
      trimmedEndpoint && trimmedKey
        ? 'تم حفظ إعدادات خدمة النطق الخارجية (ar-EG).'
        : 'تم الاعتماد على قراءة المتصفح (Web Speech API) فقط.'
    );
  };

  const handleClear = () => {
    setEndpoint('');
    setApiKey('');
    setError('');
    onSaveExternalTts({ endpoint: '', apiKey: '' });
    setSavedNotice('تم مسح الإعدادات الخارجية والرجوع لقراءة المتصفح.');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#090C12]/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-lg max-h-[88dvh] rounded-t-3xl sm:rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${modalTheme.panel}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`px-5 py-3.5 border-b ${modalTheme.divider} flex items-center justify-between gap-3 shrink-0`}>
          <h2 id="settings-modal-title" className="text-base font-bold flex items-center gap-2">
            <Settings className={`w-4 h-4 shrink-0 ${modalTheme.accent}`} />
            <span>إعدادات الصوت والقراءة</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className={`min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${modalTheme.closeBtn}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
          <div className={`p-3.5 rounded-2xl border space-y-2.5 ${modalTheme.box}`}>
            <div className={`text-xs font-bold flex items-center gap-1.5 ${modalTheme.accent}`}>
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>قراءة التفسير صوتيًا (صوت مصري طبيعي)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label="اختيار صوت التفسير المصري">
              <button
                type="button"
                role="radio"
                aria-checked={tafsirVoiceGender === 'male'}
                onClick={() => onChangeTafsirVoice('male')}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  tafsirVoiceGender === 'male' ? modalTheme.primaryBtn : modalTheme.secondaryBtn
                }`}
              >
                صوت مصري رجالي (شاكر)
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={tafsirVoiceGender === 'female'}
                onClick={() => onChangeTafsirVoice('female')}
                className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                  tafsirVoiceGender === 'female' ? modalTheme.primaryBtn : modalTheme.secondaryBtn
                }`}
              >
                صوت مصري نسائي (سلمى)
              </button>
            </div>

            <p className={`text-[11px] leading-relaxed ${modalTheme.muted}`}>
              يستخدم التطبيق الصوت المصري الطبيعي أولاً، وفي حال تعذر الاتصال ينتقل تلقائيًا لصوت المتصفح (ar-EG).
            </p>
            <p className={`text-[10px] ${modalTheme.muted}`}>
              {isExternalActive
                ? 'تم حفظ إعدادات إضافية اختيارية أدناه.'
                : 'جودة الصوت الاحتياطي تعتمد على جهازك ومتصفحك.'}
            </p>
          </div>

          <div className={`pt-2 border-t ${modalTheme.divider} space-y-3`}>
            <div className="space-y-0.5">
              <h3 className="text-xs font-bold">خدمة نطق خارجية (اختياري)</h3>
              <p className={`text-[11px] leading-relaxed ${modalTheme.muted}`}>
                لا حاجة لتعبئة هذه الحقول لكي يعمل التطبيق. إذا أدخلت الرابط والمفتاح معاً سيُستخدم
                لطلب قراءة التفسير باللغة ar-EG؛ وإلا يعتمد التطبيق على صوت المتصفح فقط.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="external-tts-endpoint" className="text-xs font-semibold block">
                رابط خدمة النطق الخارجية (Endpoint)
              </label>
              <input
                id="external-tts-endpoint"
                type="url"
                dir="ltr"
                value={endpoint}
                onChange={(e) => {
                  setEndpoint(e.target.value);
                  setError('');
                  setSavedNotice('');
                }}
                placeholder="https://your-tts-endpoint.example/speak"
                autoComplete="off"
                className={`w-full min-h-[40px] px-3 rounded-xl border text-xs outline-none focus:ring-2 focus:ring-[#C2953E]/50 ${modalTheme.input}`}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="external-tts-key" className="text-xs font-semibold block">
                مفتاح API (اختياري)
              </label>
              <input
                id="external-tts-key"
                type="password"
                dir="ltr"
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setError('');
                  setSavedNotice('');
                }}
                placeholder="أدخل مفتاحك الشخصي هنا"
                autoComplete="off"
                className={`w-full min-h-[40px] px-3 rounded-xl border text-xs outline-none focus:ring-2 focus:ring-[#C2953E]/50 ${modalTheme.input}`}
              />
              <p className={`text-[10px] ${modalTheme.muted}`}>
                يُحفظ المفتاح مؤقتاً في جلسة المتصفح الحالية فقط ولا يتم تضمين أي مفاتيح داخل التطبيق.
              </p>
            </div>

            {error && (
              <p className={`text-xs font-semibold ${modalTheme.errorText}`} role="alert">
                {error}
              </p>
            )}
            {savedNotice && (
              <p className={`text-xs font-semibold ${modalTheme.accent}`} role="status">
                {savedNotice}
              </p>
            )}
          </div>

          <div className={`pt-3 border-t ${modalTheme.divider} flex items-center justify-between gap-2`}>
            <button
              type="button"
              onClick={handleClear}
              className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${modalTheme.secondaryBtn}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>مسح الإعدادات الخارجية</span>
            </button>

            <button
              type="submit"
              className={`min-h-[38px] px-5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${modalTheme.primaryBtn}`}
            >
              حفظ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
