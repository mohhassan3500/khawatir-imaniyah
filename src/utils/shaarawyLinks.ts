import { ReflectionCard } from '../types/reflection';

/**
 * Verified Quranpedia slugs for surahs that return HTTP 200 on:
 * https://quranpedia.net/tafsir/{slug}/{ayah}/al-shaarawi
 *
 * Late surahs missing from Quranpedia's Al-Shaarawy archive (59, 65, 93, 94, 99, 103, 108)
 * are intentionally omitted to avoid broken 404 links; users still get a targeted YouTube
 * search link for Sheikh Al-Shaarawy's recorded khawater on those verses.
 */
const VERIFIED_SHAARAWY_SURAH_SLUGS: Record<number, string> = {
  1: 'al-fatiha',
  2: 'al-baqara',
  3: 'aal-imran',
  4: 'an-nisa',
  8: 'al-anfal',
  9: 'at-tawba',
  11: 'hud',
  12: 'yusuf',
  13: 'ar-rad',
  14: 'ibrahim',
  16: 'an-nahl',
  17: 'al-isra',
  18: 'al-kahf',
  20: 'ta-ha',
  21: 'al-anbiya',
  23: 'al-muminun',
  24: 'an-nur',
  25: 'al-furqan',
  26: 'ash-shuara',
  29: 'al-ankabut',
  31: 'luqman',
  33: 'al-ahzab',
  35: 'fatir',
  38: 'sad',
  39: 'az-zumar',
  41: 'fussilat',
  42: 'ash-shura',
  47: 'muhammad',
  49: 'al-hujurat',
  50: 'qaf',
  52: 'at-tur',
  55: 'ar-rahman',
  57: 'al-hadid',
};

export interface ShaarawyLinks {
  /** Direct verified written tafsir page on Quranpedia (available for 42/50 passages). */
  tafsirUrl?: string;
  /** Targeted YouTube search link for Sheikh Al-Shaarawy's video khawater on this exact verse. */
  youtubeSearchUrl: string;
}

export function getShaarawyLinks(card: ReflectionCard): ShaarawyLinks {
  const slug = VERIFIED_SHAARAWY_SURAH_SLUGS[card.surahNumber];
  const tafsirUrl = slug
    ? `https://quranpedia.net/tafsir/${slug}/${card.ayahNumber}/al-shaarawi`
    : undefined;

  const verseQueryPart =
    card.surahNumber === 2 && card.ayahNumber === 255
      ? 'سورة البقرة آية الكرسي'
      : `${card.surahName} ${card.ayahLabel}`;

  const query = `خواطر الشعراوي ${verseQueryPart}`;
  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;

  return {
    tafsirUrl,
    youtubeSearchUrl,
  };
}
