export interface VocabItem {
  id: string;
  word: string;
  sentence: string;
  videoId?: string;
  startTime?: number;
  createdAt: string;
}

const STORAGE_KEY = "videotyping_vocab_list";

/**
 * Retrieve all saved vocabulary items from localStorage
 */
export function getVocabList(): VocabItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as VocabItem[];
  } catch (err) {
    console.error("Failed to load vocab list:", err);
    return [];
  }
}

/**
 * Save vocabulary items list to localStorage and dispatch update event
 */
export function saveVocabList(items: VocabItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event("vocab_updated"));
  } catch (err) {
    console.error("Failed to save vocab list:", err);
  }
}

/**
 * Add a new word to the vocabulary list.
 * Returns true if newly added, false if already exists.
 */
export function addVocabWord(
  word: string,
  sentence: string,
  videoId?: string,
  startTime?: number
): boolean {
  const clean = word.trim().replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
  if (!clean) return false;

  const current = getVocabList();
  // Check if identical word & sentence already saved
  const exists = current.some(
    (item) =>
      item.word.toLowerCase() === clean.toLowerCase() &&
      item.sentence.trim() === sentence.trim()
  );

  if (exists) {
    return false;
  }

  const newItem: VocabItem = {
    id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    word: clean,
    sentence: sentence.trim(),
    videoId,
    startTime,
    createdAt: new Date().toISOString(),
  };

  saveVocabList([newItem, ...current]);
  return true;
}

/**
 * Remove a word by id from vocabulary list
 */
export function removeVocabWord(id: string): void {
  const current = getVocabList();
  const filtered = current.filter((item) => item.id !== id);
  saveVocabList(filtered);
}

/**
 * Clear all vocabulary items
 */
export function clearAllVocab(): void {
  saveVocabList([]);
}

/**
 * Check if a word is already in the vocabulary list
 */
export function isWordSaved(word: string, sentence?: string): boolean {
  const clean = word.trim().replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "").toLowerCase();
  if (!clean) return false;

  const current = getVocabList();
  if (sentence) {
    return current.some(
      (item) =>
        item.word.toLowerCase() === clean && item.sentence.trim() === sentence.trim()
    );
  }
  return current.some((item) => item.word.toLowerCase() === clean);
}

/**
 * Export vocabulary items to a CSV file and trigger browser download
 */
export function exportVocabToCSV(items: VocabItem[]): void {
  if (!items || items.length === 0) return;

  const headers = ["번호 (No.)", "단어 (Word)", "예문 문장 (Context Sentence)", "저장 일시 (Date)"];

  const escapeCSV = (str: string) => {
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const rows = items.map((item, index) => {
    const dateFormatted = item.createdAt
      ? new Date(item.createdAt).toLocaleDateString("ko-KR")
      : "";

    return [
      escapeCSV(String(index + 1)),
      escapeCSV(item.word),
      escapeCSV(item.sentence),
      escapeCSV(dateFormatted),
    ].join(",");
  });

  // Prepend UTF-8 BOM (\uFEFF) so Excel on Windows opens Korean and foreign characters properly
  const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");

  link.setAttribute("href", url);
  link.setAttribute("download", `videoTyping_단어장_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

