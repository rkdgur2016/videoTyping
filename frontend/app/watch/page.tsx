"use client";

import { Suspense, useEffect, useState, useRef, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  RefreshCw,
  List,
  PanelRightClose,
  PanelRightOpen,
  Award,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { YouTubeSyncPlayer } from "@/components/YouTubeSyncPlayer";
import { TypingPractice } from "@/components/TypingPractice";
import { TranscriptSidebar } from "@/components/TranscriptSidebar";
import { fetchTranscript } from "@/lib/api";
import { TranscriptResponse, UnifiedSegment } from "@/types/transcript";

function WatchPlayerContent() {
  const searchParams = useSearchParams();
  const urlParam = searchParams.get("v") || searchParams.get("url") || "";
  const langParam = searchParams.get("lang") || "en";

  const [data, setData] = useState<TranscriptResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

  // Active segment index
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<Set<number>>(new Set());
  const [isPausedForTyping, setIsPausedForTyping] = useState(false);

  // Collapsible transcript list toggle
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const playerRef = useRef<any>(null);

  const loadTranscript = async (url: string, targetLang: string) => {
    if (!url) {
      setError("유효한 YouTube URL 또는 동영상 ID를 입력해주세요.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await fetchTranscript(url, "en");
      setData(result);
      setCurrentIndex(0);
      setCompletedIds(new Set());
    } catch {
      setError("자막이 존재하지 않는 영상입니다");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (urlParam) {
      loadTranscript(urlParam, langParam);
    } else {
      setLoading(false);
    }
  }, [urlParam, langParam]);

  const currentSegment: UnifiedSegment | undefined = data?.segments?.[currentIndex];

  const handleSegmentEnd = useCallback(() => {
    setIsPausedForTyping(true);
  }, []);

  const handleReplay = (speed: number = 1.0) => {
    if (!currentSegment || !playerRef.current) return;
    try {
      if (typeof playerRef.current.setPlaybackRate === "function") {
        playerRef.current.setPlaybackRate(speed);
      }
      playerRef.current.seekTo(currentSegment.start, true);
      playerRef.current.playVideo();
      setIsPausedForTyping(false);
    } catch {
      // Ignore
    }
  };

  const handleNextSegment = () => {
    if (!data?.segments) return;
    
    if (currentSegment) {
      setCompletedIds((prev) => new Set(prev).add(currentSegment.id));
    }

    const nextIndex = currentIndex + 1;
    if (nextIndex < data.segments.length) {
      setCurrentIndex(nextIndex);
      const nextSeg = data.segments[nextIndex];
      if (playerRef.current) {
        try {
          if (typeof playerRef.current.setPlaybackRate === "function") {
            playerRef.current.setPlaybackRate(1.0);
          }
          playerRef.current.seekTo(nextSeg.start, true);
          playerRef.current.playVideo();
          setIsPausedForTyping(false);
        } catch {
          // Ignore
        }
      }
    } else {
      setIsPausedForTyping(false);
    }
  };

  const handlePrevSegment = () => {
    if (!data?.segments) return;
    const prevIndex = currentIndex - 1;
    if (prevIndex >= 0) {
      setCurrentIndex(prevIndex);
      const prevSeg = data.segments[prevIndex];
      if (playerRef.current) {
        playerRef.current.seekTo(prevSeg.start, true);
        playerRef.current.playVideo();
        setIsPausedForTyping(false);
      }
    }
  };

  const handleSkip = () => {
    if (!data?.segments) return;
    const nextIndex = currentIndex + 1;
    if (nextIndex < data.segments.length) {
      setCurrentIndex(nextIndex);
      const nextSeg = data.segments[nextIndex];
      if (playerRef.current) {
        playerRef.current.seekTo(nextSeg.start, true);
        playerRef.current.playVideo();
        setIsPausedForTyping(false);
      }
    }
  };

  const handleSelectSegment = (index: number) => {
    if (!data?.segments?.[index]) return;
    setCurrentIndex(index);
    const seg = data.segments[index];
    if (playerRef.current) {
      playerRef.current.seekTo(seg.start, true);
      playerRef.current.playVideo();
      setIsPausedForTyping(false);
    }
  };

  const progressPercent = data?.segments?.length
    ? Math.round((completedIds.size / data.segments.length) * 100)
    : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#fbfaf8] text-stone-900">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {/* Navigation & Progress Header */}
        <div className="flex items-center justify-between gap-3 mb-6 pb-3 border-b border-stone-200">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>뒤로</span>
            </Link>

            {data && (
              <span className="text-xs font-mono text-stone-500">
                {completedIds.size} / {data.segments.length} 문장 완료 ({progressPercent}%)
              </span>
            )}
          </div>

          {/* Right Header: Sidebar toggle button */}
          {data && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  isSidebarOpen
                    ? "bg-stone-900 text-white border-stone-900"
                    : "bg-white text-stone-700 border-stone-200 hover:bg-stone-50"
                }`}
              >
                {isSidebarOpen ? (
                  <>
                    <PanelRightClose className="w-3.5 h-3.5" />
                    <span>목록 닫기</span>
                  </>
                ) : (
                  <>
                    <List className="w-3.5 h-3.5 text-amber-800" />
                    <span>전체 문장 목록 ({data.segments.length})</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="py-24 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-6 h-6 text-stone-400 animate-spin mb-3" />
            <h3 className="text-sm font-semibold text-stone-800 mb-1">
              동영상 자막을 불러오는 중...
            </h3>
            <p className="text-xs text-stone-500">
              잠시만 기다려주세요.
            </p>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="max-w-md mx-auto py-20 text-center">
            <AlertCircle className="w-8 h-8 text-stone-400 mx-auto mb-2" />
            <h3 className="text-base font-semibold text-stone-900 mb-4">
              자막이 존재하지 않는 영상입니다
            </h3>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => loadTranscript(urlParam, "en")}
                className="px-3 py-1.5 rounded-lg bg-stone-900 text-xs font-medium text-white hover:bg-stone-800 transition-colors"
              >
                다시 시도
              </button>
              <Link
                href="/"
                className="px-3 py-1.5 rounded-lg bg-stone-100 text-xs font-medium text-stone-800 hover:bg-stone-200 transition-colors"
              >
                다른 영상 선택
              </Link>
            </div>
          </div>
        )}

        {/* Workspace: Airy, box-free layout */}
        {!loading && !error && data && currentSegment && (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Main Center Area: Video + Typing Practice */}
            <div
              className={`w-full transition-all duration-300 ${
                isSidebarOpen ? "lg:w-7/12" : "max-w-3xl mx-auto"
              }`}
            >
              <YouTubeSyncPlayer
                videoId={data.video_id}
                currentTime={currentTime}
                onTimeUpdate={setCurrentTime}
                onPlayerReady={(p) => {
                  playerRef.current = p;
                }}
                activeSegment={currentSegment}
                onSegmentEnd={handleSegmentEnd}
                autoPauseAtSegmentEnd={true}
                onPrevSegment={handlePrevSegment}
                onNextSegment={handleSkip}
                hasPrevSegment={currentIndex > 0}
                hasNextSegment={currentIndex < data.segments.length - 1}
              />

              <div className="mt-4">
                <TypingPractice
                  key={currentSegment.id}
                  segment={currentSegment}
                  segmentIndex={currentIndex}
                  totalSegments={data.segments.length}
                  onReplay={handleReplay}
                  onNext={handleNextSegment}
                  onSkip={handleSkip}
                  isPaused={isPausedForTyping}
                />
              </div>
            </div>

            {/* Collapsible Transcript Sidebar */}
            {isSidebarOpen && (
              <div className="w-full lg:w-5/12 h-[600px] transition-all duration-300">
                <TranscriptSidebar
                  segments={data.segments}
                  currentSegmentIndex={currentIndex}
                  completedSegmentIds={completedIds}
                  onSelectSegment={handleSelectSegment}
                  targetLanguage={data.target_language}
                  onClose={() => setIsSidebarOpen(false)}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function WatchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#fbfaf8] text-stone-400">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      }
    >
      <WatchPlayerContent />
    </Suspense>
  );
}
