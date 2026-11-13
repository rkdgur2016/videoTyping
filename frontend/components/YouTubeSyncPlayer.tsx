"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import YouTube, { YouTubeProps, YouTubePlayer } from "react-youtube";
import { Play, Pause, SkipBack, SkipForward, Clock } from "lucide-react";
import { UnifiedSegment } from "@/types/transcript";
import { formatTime } from "@/lib/utils";

interface YouTubeSyncPlayerProps {
  videoId: string;
  onPlayerReady?: (player: YouTubePlayer) => void;
  activeSegment?: UnifiedSegment;
  onSegmentEnd?: () => void;
  autoPauseAtSegmentEnd?: boolean;
  onPrevSegment?: () => void;
  onNextSegment?: () => void;
  hasPrevSegment?: boolean;
  hasNextSegment?: boolean;
}

export function YouTubeSyncPlayer({
  videoId,
  onPlayerReady,
  activeSegment,
  onSegmentEnd,
  autoPauseAtSegmentEnd = true,
  onPrevSegment,
  onNextSegment,
  hasPrevSegment = false,
  hasNextSegment = false,
}: YouTubeSyncPlayerProps) {
  const playerRef = useRef<YouTubePlayer | null>(null);
  const currentTimeRef = useRef<number>(0);
  const activeSegmentRef = useRef<UnifiedSegment | undefined>(activeSegment);
  const onSegmentEndRef = useRef<(() => void) | undefined>(onSegmentEnd);
  const [displayTime, setDisplayTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    activeSegmentRef.current = activeSegment;
  }, [activeSegment]);

  useEffect(() => {
    onSegmentEndRef.current = onSegmentEnd;
  }, [onSegmentEnd]);

  const updateCurrentTime = useCallback((time: number) => {
    currentTimeRef.current = time;
    const floored = Math.floor(time);
    setDisplayTime((prev) => (prev === floored ? prev : floored));
  }, []);

  // Poll current player time while playing & enforce strict sentence boundary
  const startTimer = useCallback((player: YouTubePlayer) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(async () => {
      try {
        if (player && typeof player.getCurrentTime === "function") {
          const time = await player.getCurrentTime();
          updateCurrentTime(time);

          const currentSeg = activeSegmentRef.current;
          // If auto-pause is enabled and the sentence ended, stop video and rewind to sentence start
          if (autoPauseAtSegmentEnd && currentSeg) {
            const segmentEnd = currentSeg.start + currentSeg.duration;
            if (time >= segmentEnd - 0.05) {
              player.pauseVideo();
              setIsPlaying(false);
              // Reset playhead back to segment start so subsequent play stays strictly within this sentence
              player.seekTo(currentSeg.start, true);
              updateCurrentTime(currentSeg.start);
              if (onSegmentEndRef.current) {
                onSegmentEndRef.current();
              }
            }
          }
        }
      } catch {
        // Player might be unmounting
      }
    }, 100);
  }, [autoPauseAtSegmentEnd, updateCurrentTime]);

  const stopTimer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopTimer();
    };
  }, []);

  const handleReady: YouTubeProps["onReady"] = (event) => {
    const player = event.target;
    playerRef.current = player;
    if (typeof player.getDuration === "function") {
      setDuration(player.getDuration());
    }
    if (onPlayerReady) {
      onPlayerReady(player);
    }
  };

  const handleStateChange: YouTubeProps["onStateChange"] = (event) => {
    const player = event.target;
    if (event.data === 1) {
      setIsPlaying(true);
      startTimer(player);
      if (typeof player.getDuration === "function") {
        setDuration(player.getDuration());
      }
    } else {
      setIsPlaying(false);
      stopTimer();
      if (typeof player.getCurrentTime === "function") {
        Promise.resolve(player.getCurrentTime()).then((t) => {
          if (typeof t === "number") updateCurrentTime(t);
        });
      }
    }
  };

  const togglePlay = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      // Ensure playing stays within the current sentence if already at or past the end
      if (activeSegment) {
        const segmentEnd = activeSegment.start + activeSegment.duration;
        const now = currentTimeRef.current;
        if (now >= segmentEnd - 0.2 || now < activeSegment.start) {
          playerRef.current.seekTo(activeSegment.start, true);
          updateCurrentTime(activeSegment.start);
        }
      }
      playerRef.current.playVideo();
    }
  };

  const opts: YouTubeProps["opts"] = {
    height: "100%",
    width: "100%",
    playerVars: {
      autoplay: 0,
      modestbranding: 1,
      rel: 0,
      playsinline: 1,
      controls: 1,
    },
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      {/* 16:9 Video Container */}
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black border border-stone-200 shadow-sm">
        <YouTube
          videoId={videoId}
          opts={opts}
          onReady={handleReady}
          onStateChange={handleStateChange}
          className="w-full h-full"
          iframeClassName="w-full h-full"
        />
      </div>

      {/* Clean Control Bar with Sentence-level Previous / Next Buttons */}
      <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-white border border-stone-200 text-stone-800 text-xs">
        <div className="flex items-center gap-2">
          {/* Play / Pause */}
          <button
            type="button"
            onClick={togglePlay}
            className="flex items-center justify-center w-7 h-7 rounded-md bg-stone-900 text-white hover:bg-stone-800 transition-colors"
            title={isPlaying ? "일시정지" : "재생"}
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-white" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-white translate-x-0.5" />
            )}
          </button>

          {/* Previous Sentence Button */}
          <button
            type="button"
            onClick={onPrevSegment}
            disabled={!hasPrevSegment}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-stone-100 text-stone-700 disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
            title="이전 문장으로 이동"
          >
            <SkipBack className="w-3.5 h-3.5 text-stone-600" />
            <span className="text-xs font-medium">이전 문장</span>
          </button>

          {/* Next Sentence Button */}
          <button
            type="button"
            onClick={onNextSegment}
            disabled={!hasNextSegment}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-stone-100 text-stone-700 disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
            title="다음 문장으로 이동"
          >
            <span className="text-xs font-medium">다음 문장</span>
            <SkipForward className="w-3.5 h-3.5 text-stone-600" />
          </button>
        </div>

        {/* Current Time Progress */}
        <div className="flex items-center gap-1.5 font-mono text-stone-500">
          <Clock className="w-3 h-3 text-stone-400" />
          <span className="font-semibold text-stone-900">{formatTime(displayTime)}</span>
          <span>/</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
}
