"use client";

import { useState, useRef, useEffect, useMemo, memo } from "react";
import {
  Search,
  Download,
  Copy,
  Check,
  X,
  FileText,
} from "lucide-react";
import { UnifiedSegment } from "@/types/transcript";
import { formatTime, generateSrt, generateTxt } from "@/lib/utils";

interface TranscriptSidebarProps {
  segments: UnifiedSegment[];
  currentSegmentIndex: number;
  completedSegmentIds: Set<number>;
  onSelectSegment: (index: number) => void;
  targetLanguage: string;
  onClose?: () => void;
}

export const TranscriptSidebar = memo(function TranscriptSidebar({
  segments,
  currentSegmentIndex,
  completedSegmentIds,
  onSelectSegment,
  targetLanguage,
  onClose,
}: TranscriptSidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);

  const activeItemRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [currentSegmentIndex]);

  const indexedSegments = useMemo(
    () => segments.map((seg, idx) => ({ seg, originalIndex: idx })),
    [segments]
  );

  const filteredSegments = useMemo(() => {
    if (!searchQuery.trim()) return indexedSegments;
    const q = searchQuery.toLowerCase();
    return indexedSegments.filter(({ seg }) =>
      seg.original_text.toLowerCase().includes(q)
    );
  }, [indexedSegments, searchQuery]);

  const handleCopyAll = async () => {
    const text = generateTxt(segments, "original");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore
    }
  };

  const handleDownload = (format: "srt" | "txt") => {
    let content = "";
    let mimeType = "text/plain";
    let filename = `transcript_${targetLanguage}.${format}`;

    if (format === "srt") {
      content = generateSrt(segments, "original");
      mimeType = "application/x-subrip";
    } else {
      content = generateTxt(segments, "original");
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setExportMenuOpen(false);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-xl border border-stone-200 overflow-hidden shadow-sm">
      {/* Clean Light Header */}
      <div className="p-3 border-b border-stone-200 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-bold text-stone-900">
              전체 문장 목록
            </h2>
            <span className="text-[11px] font-semibold text-stone-500">
              ({completedSegmentIds.size}/{segments.length})
            </span>
          </div>

          <div className="flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={handleCopyAll}
              className="px-2 py-1 rounded text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
              title="전체 복사"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setExportMenuOpen(!exportMenuOpen)}
              className="px-2 py-1 rounded text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
              title="다운로드"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded text-stone-400 hover:text-stone-800 hover:bg-stone-100 transition-colors ml-1"
                title="목록 접기"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {exportMenuOpen && (
              <div className="absolute right-4 top-10 z-30 w-40 py-1 rounded-lg bg-white border border-stone-200 shadow-lg text-xs">
                <button
                  type="button"
                  onClick={() => handleDownload("srt")}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-stone-700 hover:bg-stone-50"
                >
                  <FileText className="w-3.5 h-3.5 text-stone-500" />
                  <span>.SRT 자막 다운로드</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload("txt")}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-stone-700 hover:bg-stone-50"
                >
                  <FileText className="w-3.5 h-3.5 text-stone-500" />
                  <span>.TXT 텍스트 다운로드</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Minimal Search input */}
        <div className="relative">
          <Search className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="문장 검색..."
            className="w-full pl-7 pr-2.5 py-1 rounded-md bg-stone-50 border border-stone-200 text-xs text-stone-800 placeholder-stone-400 focus:outline-none focus:border-stone-400 transition-colors"
          />
        </div>
      </div>

      {/* Clean Light List (No nested chunky boxes) */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto divide-y divide-stone-100 max-h-[calc(100vh-220px)]"
      >
        {filteredSegments.length === 0 ? (
          <div className="py-12 text-center text-xs text-stone-400">
            검색 결과가 없습니다.
          </div>
        ) : (
          filteredSegments.map(({ seg, originalIndex }) => {
            const isActive = originalIndex === currentSegmentIndex;
            const isCompleted = completedSegmentIds.has(seg.id);

            return (
              <div
                key={seg.id}
                ref={isActive ? activeItemRef : null}
                onClick={() => onSelectSegment(originalIndex)}
                style={{
                  contentVisibility: "auto",
                  containIntrinsicSize: "0 60px",
                }}
                className={`p-2.5 transition-colors cursor-pointer text-xs ${
                  isActive
                    ? "bg-amber-50/70 text-amber-950 font-medium"
                    : isCompleted
                    ? "text-stone-400 hover:bg-stone-50"
                    : "text-stone-700 hover:bg-stone-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5 text-[11px]">
                  <span className="font-mono text-stone-400">
                    {formatTime(seg.start)}
                  </span>

                  {isCompleted ? (
                    <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                      <Check className="w-3 h-3" />
                      완료
                    </span>
                  ) : isActive ? (
                    <span className="text-amber-800 font-medium">
                      학습 중
                    </span>
                  ) : null}
                </div>

                <p className="line-clamp-2 leading-relaxed">
                  {seg.original_text}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
});
