export interface TranscriptSegment {
  id: number;
  start: number;
  duration: number;
  text: string;
}

export interface UnifiedSegment {
  id: number;
  start: number;
  duration: number;
  original_text: string;
  translated_text: string;
}

export interface TranscriptResponse {
  video_id: string;
  target_language: string;
  available_languages?: string[];
  original: TranscriptSegment[];
  translated: TranscriptSegment[];
  segments: UnifiedSegment[];
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "ko", name: "Korean", nativeName: "한국어", flag: "🇰🇷" },
  { code: "en", name: "English", nativeName: "English", flag: "🇺🇸" },
  { code: "ja", name: "Japanese", nativeName: "日本語", flag: "🇯🇵" },
  { code: "zh", name: "Chinese (Simplified)", nativeName: "简体中文", flag: "🇨🇳" },
  { code: "es", name: "Spanish", nativeName: "Español", flag: "🇪🇸" },
  { code: "fr", name: "French", nativeName: "Français", flag: "🇫🇷" },
  { code: "de", name: "German", nativeName: "Deutsch", flag: "🇩🇪" },
  { code: "vi", name: "Vietnamese", nativeName: "Tiếng Việt", flag: "🇻🇳" },
];
