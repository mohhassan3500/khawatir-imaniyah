import { ReflectionCard } from '../types/reflection';

/**
 * Normalize Arabic text for forgiving verse search:
 * strips tashkeel/Quranic annotations, tatweel, verse brackets,
 * and unifies common hamza/alef/taa-marbuta/yaa forms.
 */
export function normalizeArabic(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[﴿﴾«»"'،؛:.؟!·\-–—()\[\]]/g, ' ')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function cardMatchesQuery(card: ReflectionCard, rawQuery: string): boolean {
  const normalizedQuery = normalizeArabic(rawQuery);
  if (!normalizedQuery) return true;

  const haystack = normalizeArabic(
    [
      card.plainVerseForSpeech,
      card.verseText,
      card.surahName,
      card.ayahLabel,
      String(card.ayahNumber),
      card.topic,
      card.scholarName || '',
      card.coreIdea,
      card.simplification,
      card.practicalStep,
    ].join(' ')
  );

  // Support multi-word phrase match or all individual tokens appearing in the card
  if (haystack.includes(normalizedQuery)) return true;
  const tokens = normalizedQuery.split(' ').filter(Boolean);
  return tokens.every((token) => haystack.includes(token));
}
