"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Headphones, Plus, BookMarked } from "lucide-react";
import { VocabModal } from "@/components/VocabModal";
import { getVocabList } from "@/lib/vocab";

export function Navbar() {
  const [isVocabOpen, setIsVocabOpen] = useState(false);
  const [vocabCount, setVocabCount] = useState(0);

  useEffect(() => {
    const updateCount = () => {
      setVocabCount(getVocabList().length);
    };
    updateCount();
    window.addEventListener("vocab_updated", updateCount);
    return () => window.removeEventListener("vocab_updated", updateCount);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-white/95 border-b border-stone-200/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-stone-900 text-stone-100 group-hover:bg-amber-950 transition-colors">
              <Headphones className="w-4 h-4 text-amber-300" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-bold tracking-tight text-stone-900">
                VideoTyping
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-stone-100 text-amber-900 font-medium hidden sm:inline-block border border-stone-200">
                리스닝 연습
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsVocabOpen(true)}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg text-stone-700 hover:text-stone-950 hover:bg-stone-100 transition-colors border border-stone-200 bg-stone-50/60"
              title="내 단어장 열기 및 CSV 내보내기"
            >
              <BookMarked className="w-3.5 h-3.5 text-amber-800" />
              <span>단어장</span>
              {vocabCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                  {vocabCount}
                </span>
              )}
            </button>

            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg text-stone-700 hover:text-stone-950 hover:bg-stone-100 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>새 영상</span>
            </Link>
          </div>
        </div>
      </header>

      <VocabModal isOpen={isVocabOpen} onClose={() => setIsVocabOpen(false)} />
    </>
  );
}
