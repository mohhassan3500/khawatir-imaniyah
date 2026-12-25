import { ReflectionCard } from '../types/reflection';
import { normalizeArabic } from './arabicSearch';

export type TopicFilterId =
  | 'all'
  | 'serenity'
  | 'patience'
  | 'trust'
  | 'dua'
  | 'mercy'
  | 'provision'
  | 'character';

export interface TopicCategory {
  id: TopicFilterId;
  label: string;
  keywords: string[];
}

export const TOPIC_CATEGORIES: TopicCategory[] = [
  {
    id: 'all',
    label: 'الكل',
    keywords: [],
  },
  {
    id: 'serenity',
    label: 'الطمأنينة والسكينة',
    keywords: [
      'طمانين',
      'سكين',
      'انشراح',
      'راحه',
      'سكون',
      'انس',
      'شفاء',
      'تداوي',
      'سعاد',
      'اعتدال',
    ],
  },
  {
    id: 'patience',
    label: 'الصبر والفرج',
    keywords: [
      'صبر',
      'صابر',
      'فرج',
      'كرب',
      'يسر',
      'عسر',
      'امل',
      'ياس',
      'رجاء',
      'ثبات',
      'تثبيت',
      'ازمات',
      'نجاه',
      'عزيم',
      'ابتلاء',
      'بشار',
      'حزن',
      'شكوي',
    ],
  },
  {
    id: 'trust',
    label: 'التوكل والرضا',
    keywords: [
      'توكل',
      'تفويض',
      'رضا',
      'تسليم',
      'يقين',
      'كفاي',
      'تدبير',
      'اختيار',
      'استغناء',
      'تاييد',
      'نصر',
      'انقطاع الاسباب',
      'حفظ',
      'رعاي',
      'قيومي',
      'شافي',
      'ادب',
      'مرض',
    ],
  },
  {
    id: 'dua',
    label: 'الدعاء والذكر',
    keywords: [
      'دعاء',
      'استجاب',
      'ذكر',
      'استغفار',
      'صلاه',
      'خشوع',
      'شكر',
      'عباد',
      'قرب',
      'مراقب',
      'قران',
      'كتاب الله',
      'تدبر',
      'تامل',
      'اقفال',
    ],
  },
  {
    id: 'mercy',
    label: 'الرحمة والتوبة',
    keywords: [
      'رحم',
      'توب',
      'لطف',
      'قنوط',
      'تيسير',
      'رفع الحرج',
      'هداي',
      'بصير',
      'نور',
      'فتح',
    ],
  },
  {
    id: 'provision',
    label: 'الرزق والتقوى',
    keywords: ['رزق', 'تقوي', 'برك', 'عطاء', 'مخرج', 'زياد', 'الخير'],
  },
  {
    id: 'character',
    label: 'الأخلاق والعمل',
    keywords: [
      'اخلاق',
      'تواضع',
      'رفق',
      'لين',
      'والدين',
      'اصلاح',
      'موده',
      'حسن الظن بالناس',
      'سلامه الصدر',
      'محاسب',
      'مسؤول',
      'نبل',
      'اخلاص',
      'رياء',
      'كبر',
      'زمن',
      'عمل',
      'استقام',
      'منهج',
      'غايه',
      'عدل',
      'حساب',
      'اعمال',
      'مجاهد',
      'تهذيب',
      'وقار',
      'رصيد',
      'ختام',
      'خلاف',
      'توازن',
      'بالتي هي احسن',
      'الدفع',
    ],
  },
];

const NORMALIZED_TOPIC_MAP = new Map<TopicFilterId, string[]>(
  TOPIC_CATEGORIES.map((category) => [
    category.id,
    category.keywords.map((kw) => normalizeArabic(kw)),
  ])
);

export function cardMatchesTopic(card: ReflectionCard, topicId: TopicFilterId): boolean {
  if (topicId === 'all') return true;
  const keywords = NORMALIZED_TOPIC_MAP.get(topicId);
  if (!keywords || keywords.length === 0) return true;
  const normalizedTopic = normalizeArabic(card.topic);
  return keywords.some((kw) => normalizedTopic.includes(kw));
}
