import { ReciterId } from '../types/reading';

export interface ReciterOption {
  id: ReciterId;
  shortName: string;
  fullName: string;
  /** Al Quran Cloud edition identifier */
  edition: string;
  /** EveryAyah folder for instant synchronous gesture playback & complete coverage */
  folder: string;
}

export const RECITER_OPTIONS: ReciterOption[] = [
  {
    id: 'maher',
    shortName: 'ماهر المعيقلي',
    fullName: 'الشيخ ماهر المعيقلي',
    edition: 'ar.mahermuaiqly',
    folder: 'Maher_AlMuaiqly_64kbps',
  },
  {
    id: 'tablawi',
    shortName: 'محمود الطبلاوي',
    fullName: 'الشيخ محمود الطبلاوي',
    edition: 'ar.mohamedtablawi',
    folder: 'Mohammad_al_Tablaway_128kbps',
  },
  {
    id: 'ajamy',
    shortName: 'أحمد العجمي',
    fullName: 'الشيخ أحمد العجمي',
    edition: 'ar.ahmedajamy',
    folder: 'Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net',
  },
];

const alQuranCloudUrlCache = new Map<string, string>();

export function getReciterOption(reciterId: ReciterId): ReciterOption {
  return RECITER_OPTIONS.find((r) => r.id === reciterId) || RECITER_OPTIONS[0];
}

export function buildAyahAudioUrl(surah: number, ayah: number, reciterId: ReciterId): string {
  const s = String(surah).padStart(3, '0');
  const a = String(ayah).padStart(3, '0');
  const { folder } = getReciterOption(reciterId);
  const cachedCloudUrl = alQuranCloudUrlCache.get(`${reciterId}:${surah}:${ayah}`);
  return cachedCloudUrl || `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
}

/**
 * Swap an existing everyayah.com MP3 URL (single or multi-ayah array item)
 * to the currently selected reciter synchronously (safe inside user gestures).
 */
export function resolveAudioUrlForReciter(url: string, reciterId: ReciterId): string {
  const { folder, edition } = getReciterOption(reciterId);
  const everyAyahMatch = url.match(/\/data\/[^/]+\/(\d{3})(\d{3})\.mp3/);
  if (everyAyahMatch) {
    const surah = Number(everyAyahMatch[1]);
    const ayah = Number(everyAyahMatch[2]);
    const cached = alQuranCloudUrlCache.get(`${reciterId}:${surah}:${ayah}`);
    if (cached && edition !== 'ar.mohamedtablawi') {
      return cached;
    }
  }
  return url.replace(/\/data\/[^/]+\//, `/data/${folder}/`);
}

/**
 * Warm the Al Quran Cloud per-Ayah audio URL cache asynchronously for preloading
 * (never awaited inside user-gesture playback calls).
 */
export async function warmAlQuranCloudAyahUrl(
  surah: number,
  ayah: number,
  reciterId: ReciterId
): Promise<string | null> {
  const { edition } = getReciterOption(reciterId);
  if (edition === 'ar.mohamedtablawi') return null;

  const key = `${reciterId}:${surah}:${ayah}`;
  const existing = alQuranCloudUrlCache.get(key);
  if (existing) return existing;

  try {
    const response = await fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/${edition}`);
    if (!response.ok) return null;
    const payload = (await response.json()) as { data?: { audio?: string } };
    const url = payload?.data?.audio;
    if (url && (url.startsWith('https://') || url.startsWith('http://'))) {
      alQuranCloudUrlCache.set(key, url);
      return url;
    }
  } catch {
    // Non-fatal: synchronous EveryAyah fallback URL remains available
  }
  return null;
}
