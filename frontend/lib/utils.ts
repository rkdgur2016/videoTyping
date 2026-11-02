import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { UnifiedSegment } from "@/types/transcript";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formats seconds into mm:ss or hh:mm:ss format
 */
export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return "00:00";
  
  const totalSeconds = Math.floor(seconds);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hrs > 0) {
    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Formats timestamp for SRT format (00:00:00,000)
 */
function formatSrtTimestamp(seconds: number): string {
  const totalSeconds = Math.floor(seconds);
  const milliseconds = Math.floor((seconds - totalSeconds) * 1000);
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  return `${hrs.toString().padStart(2, "0")}:${mins
    .toString()
    .padStart(2, "0")}:${secs.toString().padStart(2, "0")},${milliseconds
    .toString()
    .padStart(3, "0")}`;
}

/**
 * Generates SubRip (.srt) subtitle file content
 */
export function generateSrt(segments: UnifiedSegment[], language: "translated" | "original" | "dual" = "translated"): string {
  return segments
    .map((seg, index) => {
      const startTime = formatSrtTimestamp(seg.start);
      const endTime = formatSrtTimestamp(seg.start + seg.duration);
      let text = seg.translated_text;

      if (language === "original") {
        text = seg.original_text;
      } else if (language === "dual") {
        text = `${seg.translated_text}\n${seg.original_text}`;
      }

      return `${index + 1}\n${startTime} --> ${endTime}\n${text}\n`;
    })
    .join("\n");
}

/**
 * Generates plain text transcript content
 */
export function generateTxt(segments: UnifiedSegment[], language: "translated" | "original" | "dual" = "translated"): string {
  return segments
    .map((seg) => {
      const timeStr = `[${formatTime(seg.start)}]`;
      if (language === "original") {
        return `${timeStr} ${seg.original_text}`;
      }
      if (language === "dual") {
        return `${timeStr} ${seg.translated_text} (Original: ${seg.original_text})`;
      }
      return `${timeStr} ${seg.translated_text}`;
    })
    .join("\n\n");
}
