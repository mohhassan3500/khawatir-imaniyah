export interface ReflectionCard {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  ayahLabel: string;
  verseText: string;
  plainVerseForSpeech: string;
  scholarName?: string;
  coreIdea: string;
  simplification: string;
  practicalStep: string;
  topic: string;
  reciterName: string;
  audioUrl: string;
  audioUrls?: string[];
  videoUrl?: string;
  videoTitle?: string;
  videoDuration?: string;
}

export interface CustomMediaAttachment {
  videoUrl?: string;
  videoTitle?: string;
}

export interface SavedFolder {
  id: string;
  name: string;
  cardIds: string[];
  createdAt: number;
}
