import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, ListTree, Search, Tag, X } from 'lucide-react';
import { ThemeMode } from '../types/reading';
import { ReflectionCard } from '../types/reflection';
import { cardMatchesQuery } from '../utils/arabicSearch';
import { TOPIC_CATEGORIES, TopicFilterId, cardMatchesTopic } from '../utils/topicFilters';

interface TopicIndexModalProps {
  isOpen: boolean;
  cards: ReflectionCard[];
  themeMode: ThemeMode;
  onSelectCard: (cardId: string) => void;
  onSelectTopic: (topicId: TopicFilterId) => void;
  onClose: () => void;
}

export const TopicIndexModal: React.FC<TopicIndexModalProps> = ({
  isOpen,
  cards,
  themeMode,
  onSelectCard,
  onSelectTopic,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<TopicFilterId>('all');

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const groupedSections = useMemo(() => {
    const filteredCards = query.trim()
      ? cards.filter((c) => cardMatchesQuery(c, query))
      : cards;

    return TOPIC_CATEGORIES.filter((cat) => cat.id !== 'all')
      .filter((cat) => activeCategory === 'all' || cat.id === activeCategory)
      .map((cat) => ({
        category: cat,
        items: filteredCards.filter((card) => cardMatchesTopic(card, cat.id)),
      }))
      .filter((section) => section.items.length > 0);
  }, [cards, query, activeCategory]);

  if (!isOpen) return null;

  const modalTheme = {
    warm: {
      panel: 'bg-[#FCF9F2] text-[#231C15] border-[#E2D6C1]',
      divider: 'border-[#EAE0CE]',
      muted: 'text-[#6E5F4E]',
      closeBtn: 'text-[#5E5040] hover:bg-[#EFE7D6]',
      input: 'bg-[#F5EFE3] border-[#DFD2BA] text-[#231C15] placeholder:text-[#8E7F6D]',
      chipIdle: 'bg-[#F5EFE3] border-[#DFD2BA] text-[#5C4E3F] hover:bg-[#ECE2CF]',
      chipActive: 'bg-[#9A7020] border-[#9A7020] text-white',
      item: 'bg-[#F8F3E8] hover:bg-[#EFE4CC] border-[#E8DEC9]',
      accent: 'text-[#8A651D]',
    },
    sepia: {
      panel: 'bg-[#FBF0D9] text-[#302213] border-[#D9C29A]',
      divider: 'border-[#DEC498]',
      muted: 'text-[#664D31]',
      closeBtn: 'text-[#5C4529] hover:bg-[#EBD7B0]',
      input: 'bg-[#F3E2BD] border-[#CEB380] text-[#302213] placeholder:text-[#806544]',
      chipIdle: 'bg-[#F3E2BD] border-[#CEB380] text-[#5C4529] hover:bg-[#E7D2A7]',
      chipActive: 'bg-[#805510] border-[#805510] text-[#FDF8EE]',
      item: 'bg-[#F5E6C6] hover:bg-[#EBD4A8] border-[#DEC498]',
      accent: 'text-[#7A5010]',
    },
    dark: {
      panel: 'bg-[#0F1F3A] text-[#EED282] border-[#294370]',
      divider: 'border-[#1F3459]',
      muted: 'text-[#C8A656]',
      closeBtn: 'text-[#D4B466] hover:bg-[#1A3156]',
      input: 'bg-[#142747] border-[#2C4775] text-[#F5DE98] placeholder:text-[#98824B]',
      chipIdle: 'bg-[#142747] border-[#2A4470] text-[#D4B466] hover:bg-[#1B335C]',
      chipActive: 'bg-[#E2BC59] border-[#E2BC59] text-[#091324]',
      item: 'bg-[#132544] hover:bg-[#1B325A] border-[#253D66]',
      accent: 'text-[#F5DE98]',
    },
  }[themeMode];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#090C12]/65 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="topic-index-title"
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-3xl max-h-[88dvh] rounded-t-3xl sm:rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${modalTheme.panel}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`px-5 py-4 border-b ${modalTheme.divider} flex items-center justify-between gap-3 shrink-0`}>
          <div className="min-w-0">
            <h2 id="topic-index-title" className="text-base sm:text-lg font-bold flex items-center gap-2">
              <ListTree className={`w-5 h-5 shrink-0 ${modalTheme.accent}`} />
              <span>فهرس جميع المواضيع والخواطر</span>
            </h2>
            <p className={`text-xs ${modalTheme.muted} mt-0.5`}>
              {cards.length} خاطرة قرآنية موزعة على {TOPIC_CATEGORIES.length - 1} محاور رئيسية
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق فهرس المواضيع"
            className={`min-w-[42px] min-h-[42px] rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${modalTheme.closeBtn}`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Category Tabs */}
        <div className={`px-5 py-3 border-b ${modalTheme.divider} space-y-2.5 shrink-0`}>
          <div className={`flex items-center gap-2 px-3 rounded-xl border ${modalTheme.input}`}>
            <Search className="w-4 h-4 opacity-70 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث داخل الفهرس باسم الموضوع أو السورة أو العالم..."
              className="w-full min-h-[38px] bg-transparent text-xs sm:text-sm outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="مسح بحث الفهرس"
                className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {TOPIC_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[30px] px-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  activeCategory === cat.id ? modalTheme.chipActive : modalTheme.chipIdle
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Grouped Index */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {groupedSections.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <p className="text-sm font-bold">لا توجد نتائج مطابقة داخل الفهرس</p>
              <p className={`text-xs ${modalTheme.muted}`}>جرّب كلمة أخرى أو اعرض كل المحاور.</p>
            </div>
          ) : (
            groupedSections.map(({ category, items }) => (
              <section key={category.id} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-current/10">
                  <h3 className={`text-sm font-bold flex items-center gap-1.5 ${modalTheme.accent}`}>
                    <Tag className="w-4 h-4 shrink-0" />
                    <span>{category.label}</span>
                    <span className={`text-xs font-medium ${modalTheme.muted} tabular-nums`}>
                      ({items.length})
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTopic(category.id);
                      onClose();
                    }}
                    className={`text-xs font-semibold hover:underline cursor-pointer ${modalTheme.accent}`}
                  >
                    عرض هذا المحور فقط
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {items.map((card) => (
                    <button
                      key={`${category.id}-${card.id}`}
                      type="button"
                      onClick={() => {
                        onSelectCard(card.id);
                        onClose();
                      }}
                      className={`text-right p-3 rounded-xl border transition-colors cursor-pointer space-y-1 ${modalTheme.item}`}
                    >
                      <div className="text-xs font-bold flex items-center justify-between gap-2">
                        <span className="truncate">{card.topic}</span>
                        <BookOpen className={`w-3.5 h-3.5 shrink-0 opacity-75 ${modalTheme.accent}`} />
                      </div>
                      <div className={`text-[11px] ${modalTheme.muted} flex items-center justify-between gap-2`}>
                        <span className="truncate">
                          {card.surahName} · {card.ayahLabel}
                        </span>
                        <span className="truncate opacity-85">{card.scholarName || 'الشعراوي'}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
