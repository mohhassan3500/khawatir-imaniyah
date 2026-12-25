export type ReadingMode = 'card' | 'list' | 'focus';

export type ThemeMode = 'warm' | 'sepia' | 'dark';

export type ReciterId = 'maher' | 'tablawi' | 'ajamy';

export type FontScale = 'normal' | 'large' | 'xlarge';

export type TafsirVoiceGender = 'male' | 'female';

export interface ExternalTtsConfig {
  endpoint: string;
  apiKey: string;
}
