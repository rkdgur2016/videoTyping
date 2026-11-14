"use client";

import { useEffect, useState, useMemo } from "react";
import {
  X,
  Download,
  Trash2,
  Search,
  BookMarked,
  Volume2,
} from "lucide-react";
import {
  VocabItem,
  getVocabList,
  removeVocabWord,
  clearAllVocab,
  exportVocabToCSV,
} from "@/lib/vocab";

interface VocabModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function VocabModal({ isOpen, onClose }: VocabModalProps) {
  const [items, setItems] = useState<VocabItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const refreshList = () => {
    setItems(getVocabList());
  };

  useEffect(() => {
    if (isOpen) {
      refreshList();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleUpdate = () => {
      refreshList();
    };
    window.addEventListener("vocab_updated", handleUpdate);
    return () => window.removeEventListener("vocab_updated", handleUpdate);
  }, []);

  // Filter items by search query
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return items;
    const q = searchQuery.toLowerCase().trim();
    return items.filter(
      (item) =>
        item.word.toLowerCase().includes(q) ||
        item.sentence.toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const handleDelete = (id: string) => {
    removeVocabWord(id);
    refreshList();
  };

  const handleClearAll = () => {
    if (items.length === 0) return;
    if (confirm("단어장의 모든 단어를 삭제하시겠습니까?")) {
      clearAllVocab();
      refreshList();
    }
  };

  const handleExportCSV = () => {
    if (items.length === 0) return;
    exportVocabToCSV(filteredItems.length > 0 ? filteredItems : items);
  };

  // Text-to-speech pronunciation
  const speakWord = (word: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-stone-200 flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-100 text-amber-900 rounded-lg">
              <BookMarked className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900">
                내 단어장{" "}
                <span className="text-xs font-normal text-stone-500">
                  (총 {items.length}개)
                </span>
              </h2>
              <p className="text-xs text-stone-500">
                연습 중 모르는 단어를 모아 복습하고 CSV로 내보낼 수 있습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors"
            title="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar: Search & Action Buttons */}
        <div className="p-4 bg-stone-50/80 border-b border-stone-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="단어 또는 예문 검색..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-stone-400 transition-colors"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={items.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-amber-900 text-white rounded-lg hover:bg-amber-950 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
              title="CSV 파일로 다운로드"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV 내보내기</span>
            </button>

            {items.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                title="단어장 전체 비우기"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>비우기</span>
              </button>
            )}
          </div>
        </div>

        {/* Word List Area */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-1.5">
          {filteredItems.length === 0 ? (
            <div className="py-16 text-center text-stone-400">
              <BookMarked className="w-10 h-10 mx-auto mb-2 text-stone-300 stroke-[1.5]" />
              <p className="text-sm font-medium text-stone-700">
                {items.length === 0
                  ? "아직 저장된 단어가 없습니다."
                  : "검색 결과가 없습니다."}
              </p>
              <p className="text-xs text-stone-400 mt-1">
                {items.length === 0 &&
                  "타이핑 연습 중 문장의 단어를 클릭하여 단어장에 추가해보세요!"}
              </p>
            </div>
          ) : (
            filteredItems.map((item, index) => (
              <div
                key={item.id}
                className="px-3 py-2 bg-white rounded-lg border border-stone-200 hover:border-amber-300 hover:bg-stone-50/60 transition-all shadow-2xs flex items-center justify-between gap-3 group text-xs"
              >
                {/* Number + Word + TTS Audio + Sentence */}
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="flex items-center justify-center min-w-5 h-5 px-1 rounded bg-stone-100 text-stone-500 font-mono text-[11px] font-bold shrink-0 select-none border border-stone-200/80">
                    {index + 1}
                  </span>
                  <span className="font-bold text-amber-950 text-sm shrink-0">
                    {item.word}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakWord(item.word)}
                    className="p-1 text-stone-400 hover:text-amber-800 rounded transition-colors shrink-0"
                    title="발음 듣기"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <p
                    className="text-stone-600 truncate flex-1 min-w-0 text-xs"
                    title={item.sentence}
                  >
                    {item.sentence}
                  </p>
                </div>

                {/* Date + Delete button */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-[11px] text-stone-400 font-mono hidden sm:inline-block">
                    {new Date(item.createdAt).toLocaleDateString("ko-KR", {
                      month: "2-digit",
                      day: "2-digit",
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1 text-stone-300 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors opacity-70 sm:opacity-0 group-hover:opacity-100"
                    title="단어 삭제"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
