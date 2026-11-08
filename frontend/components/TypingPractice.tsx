"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  RotateCcw,
  Volume1,
  Check,
  ArrowRight,
  HelpCircle,
} from "lucide-react";
import { UnifiedSegment } from "@/types/transcript";

interface TypingPracticeProps {
  segment: UnifiedSegment;
  segmentIndex: number;
  totalSegments: number;
  onReplay: (speed?: number) => void;
  onNext: () => void;
  onSkip: () => void;
  isPaused: boolean;
}

export type DifficultyMode = "easy" | "hard";

/**
 * Normalizes text for lenient, stress-free comparison:
 * Removes punctuation, apostrophes, lowercases, and collapses whitespace.
 */
function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\w\s\uAC00-\uD7A3]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface BlankToken {
  index: number;
  word: string;
  cleanWord: string;
  punctuation: string;
  isBlank: boolean;
}

export function TypingPractice({
  segment,
  segmentIndex,
  totalSegments,
  onReplay,
  onNext,
  onSkip,
  isPaused,
}: TypingPracticeProps) {
  const [difficulty, setDifficulty] = useState<DifficultyMode>("easy");
  const [blankInputs, setBlankInputs] = useState<Record<number, string>>({});
  const [fullInput, setFullInput] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "incorrect">("idle");
  const [showHint, setShowHint] = useState(false);
  const [shake, setShake] = useState(false);

  const firstInputRef = useRef<HTMLInputElement>(null);
  const fullInputRef = useRef<HTMLInputElement>(null);
  const inputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  // Parse sentence into tokens for Easy mode (~40% blank words)
  const tokens: BlankToken[] = useMemo(() => {
    const rawTokens = segment.original_text.split(/\s+/).filter(Boolean);
    
    return rawTokens.map((raw, idx) => {
      const match = raw.match(/^([a-zA-Z0-9\uAC00-\uD7A3'’]+)([^a-zA-Z0-9\uAC00-\uD7A3'’]*)$/);
      const clean = match ? match[1] : raw;
      const punct = match ? match[2] : "";

      const isEligible = clean.length >= 2;
      const isBlank = isEligible && (idx % 2 === 1 || (idx % 3 === 0 && clean.length > 3));

      return {
        index: idx,
        word: raw,
        cleanWord: clean,
        punctuation: punct,
        isBlank,
      };
    });
  }, [segment.original_text]);

  // Find the index of the very first blank token
  const firstBlankIndex = useMemo(() => {
    return tokens.find((t) => t.isBlank)?.index ?? -1;
  }, [tokens]);

  // Words that user hasn't correctly completed yet (for selective hint)
  const unwrittenWords = useMemo(() => {
    if (difficulty === "easy") {
      return tokens
        .filter(
          (t) =>
            t.isBlank &&
            normalizeText(blankInputs[t.index] || "") !== normalizeText(t.cleanWord)
        )
        .map((t) => t.cleanWord);
    } else {
      const targetWords = tokens.map((t) => t.cleanWord);
      const userWords = normalizeText(fullInput).split(/\s+/).filter(Boolean);
      const unwritten: string[] = [];
      let uIdx = 0;
      for (let i = 0; i < targetWords.length; i++) {
        const targetNorm = normalizeText(targetWords[i]);
        const userNorm = userWords[uIdx] ? normalizeText(userWords[uIdx]) : null;
        if (userNorm && userNorm === targetNorm) {
          uIdx++;
        } else {
          unwritten.push(targetWords[i]);
        }
      }
      return unwritten;
    }
  }, [difficulty, tokens, blankInputs, fullInput]);

  // Focus navigation helpers for Easy mode
  const focusNextBlank = useCallback((currentIndex: number) => {
    const blankTokens = tokens.filter((t) => t.isBlank);
    const currentPos = blankTokens.findIndex((t) => t.index === currentIndex);
    if (currentPos !== -1 && currentPos < blankTokens.length - 1) {
      const nextToken = blankTokens[currentPos + 1];
      const nextEl = inputRefs.current[nextToken.index];
      if (nextEl) {
        nextEl.focus();
        nextEl.select();
      }
    }
  }, [tokens]);

  const focusPrevBlank = useCallback((currentIndex: number) => {
    const blankTokens = tokens.filter((t) => t.isBlank);
    const currentPos = blankTokens.findIndex((t) => t.index === currentIndex);
    if (currentPos > 0) {
      const prevToken = blankTokens[currentPos - 1];
      const prevEl = inputRefs.current[prevToken.index];
      if (prevEl) {
        prevEl.focus();
        prevEl.select();
      }
    }
  }, [tokens]);

  // Reset inputs when segment changes
  useEffect(() => {
    setBlankInputs({});
    setFullInput("");
    setStatus("idle");
    setShowHint(false);
    setShake(false);

    const timer = setTimeout(() => {
      if (difficulty === "easy") {
        if (firstBlankIndex !== -1 && inputRefs.current[firstBlankIndex]) {
          inputRefs.current[firstBlankIndex]?.focus();
        } else {
          firstInputRef.current?.focus();
        }
      } else {
        fullInputRef.current?.focus();
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [segment.id, difficulty, firstBlankIndex]);

  // Evaluation
  const handleCheck = useCallback(() => {
    let isAllCorrect = false;

    if (difficulty === "easy") {
      const blanks = tokens.filter((t) => t.isBlank);
      if (blanks.length === 0) {
        isAllCorrect = true;
      } else {
        isAllCorrect = blanks.every((b) => {
          const userVal = blankInputs[b.index] || "";
          return normalizeText(userVal) === normalizeText(b.cleanWord);
        });
      }
    } else {
      isAllCorrect = normalizeText(fullInput) === normalizeText(segment.original_text);
    }

    if (isAllCorrect) {
      setStatus("correct");
      setTimeout(() => {
        onNext();
      }, 850);
    } else {
      setStatus("incorrect");
      setShake(true);
      setTimeout(() => setShake(false), 400);

      // Focus first incorrect blank for quick correction
      if (difficulty === "easy") {
        const blanks = tokens.filter((t) => t.isBlank);
        const firstWrong = blanks.find((b) => {
          const userVal = blankInputs[b.index] || "";
          return normalizeText(userVal) !== normalizeText(b.cleanWord);
        });
        if (firstWrong && inputRefs.current[firstWrong.index]) {
          inputRefs.current[firstWrong.index]?.focus();
          inputRefs.current[firstWrong.index]?.select();
        }
      } else {
        fullInputRef.current?.focus();
      }
    }
  }, [difficulty, tokens, blankInputs, fullInput, segment.original_text, onNext]);

  // Keep fresh references for global keyboard shortcuts
  const statusRef = useRef(status);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const onNextRef = useRef(onNext);
  useEffect(() => {
    onNextRef.current = onNext;
  }, [onNext]);

  const onReplayRef = useRef(onReplay);
  useEffect(() => {
    onReplayRef.current = onReplay;
  }, [onReplay]);

  const handleCheckRef = useRef(handleCheck);
  useEffect(() => {
    handleCheckRef.current = handleCheck;
  }, [handleCheck]);

  // Global Keyboard Shortcuts: Ctrl (다시 듣기), Enter (정답 확인/다음 이동)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Ignore IME composition events (Korean character input)
      if (e.isComposing || (e as unknown as { keyCode: number }).keyCode === 229) {
        return;
      }

      // 1. Ctrl key -> 다시 듣기 (Replay current segment)
      if (e.key === "Control" && !e.repeat) {
        onReplayRef.current(1.0);
        return;
      }

      // 2. Enter key -> 정답 확인 또는 다음 문장 이동
      if (e.key === "Enter") {
        e.preventDefault();
        if (statusRef.current === "correct") {
          onNextRef.current();
        } else {
          handleCheckRef.current();
        }
        return;
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, []);

  // Word-level Input handler for Easy mode (Auto advance on match or Space)
  const handleBlankChange = (
    tokenIndex: number,
    rawVal: string,
    cleanWord: string
  ) => {
    // If user typed space at the end, jump to next blank
    if (rawVal.endsWith(" ")) {
      const trimmed = rawVal.trim();
      setBlankInputs((prev) => ({
        ...prev,
        [tokenIndex]: trimmed,
      }));
      if (status !== "idle") setStatus("idle");
      focusNextBlank(tokenIndex);
      return;
    }

    setBlankInputs((prev) => ({
      ...prev,
      [tokenIndex]: rawVal,
    }));
    if (status !== "idle") setStatus("idle");

    // Automatically advance to the next blank input if the word matches!
    if (rawVal.length > 0 && normalizeText(rawVal) === normalizeText(cleanWord)) {
      setTimeout(() => {
        focusNextBlank(tokenIndex);
      }, 40);
    }
  };

  const handleBlankKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    tokenIndex: number
  ) => {
    // Space: move to next blank immediately
    if (e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      focusNextBlank(tokenIndex);
      return;
    }

    // Backspace on empty blank: move back to previous blank
    if (e.key === "Backspace") {
      const currentVal = blankInputs[tokenIndex] || "";
      if (!currentVal) {
        e.preventDefault();
        focusPrevBlank(tokenIndex);
        return;
      }
    }

    // Arrow navigation
    if (e.key === "ArrowRight") {
      const el = e.currentTarget;
      if (el.selectionStart === el.value.length) {
        focusNextBlank(tokenIndex);
      }
    } else if (e.key === "ArrowLeft") {
      const el = e.currentTarget;
      if (el.selectionStart === 0) {
        focusPrevBlank(tokenIndex);
      }
    }
  };

  return (
    <div className="py-2 text-stone-900 flex flex-col gap-5">
      {/* Top Meta & Difficulty bar (No heavy boxes) */}
      <div className="flex items-center justify-between text-xs text-stone-500 pb-2 border-b border-stone-200">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-stone-900 text-sm">
            문장 {segmentIndex + 1} <span className="text-stone-400 font-normal">/ {totalSegments}</span>
          </span>
          {isPaused && (
            <span className="text-amber-800 font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-700 animate-pulse" />
              듣기 일시정지 (타이핑 대기)
            </span>
          )}
        </div>

        {/* Minimal Difficulty Selector */}
        <div className="flex items-center gap-1 text-xs">
          <button
            type="button"
            onClick={() => setDifficulty("easy")}
            className={`px-2.5 py-1 rounded transition-colors ${
              difficulty === "easy"
                ? "bg-stone-900 text-white font-medium"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            빈칸 채우기
          </button>
          <button
            type="button"
            onClick={() => setDifficulty("hard")}
            className={`px-2.5 py-1 rounded transition-colors ${
              difficulty === "hard"
                ? "bg-stone-900 text-white font-medium"
                : "text-stone-600 hover:text-stone-900"
            }`}
          >
            통받아쓰기
          </button>
        </div>
      </div>

      {/* Main Sentence & Typing Area (No box containers, open typography) */}
      <div className={`py-4 transition-all duration-200 ${shake ? "animate-shake" : ""}`}>
        {difficulty === "easy" ? (
          /* Easy Mode: Inline words with underline inputs (no box styling) */
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-3.5 text-xl sm:text-2xl font-normal leading-relaxed text-stone-900">
            {tokens.map((token, idx) => {
              if (!token.isBlank) {
                return (
                  <span key={idx} className="text-stone-800 select-none">
                    {token.word}
                  </span>
                );
              }

              const value = blankInputs[token.index] || "";
              const isMatched =
                normalizeText(value) === normalizeText(token.cleanWord);
              const isEvaluatedIncorrect =
                status === "incorrect" && !isMatched;

              return (
                <span key={idx} className="inline-flex items-baseline">
                  <input
                    ref={(el) => {
                      inputRefs.current[token.index] = el;
                    }}
                    type="text"
                    value={value}
                    onChange={(e) =>
                      handleBlankChange(token.index, e.target.value, token.cleanWord)
                    }
                    onKeyDown={(e) => handleBlankKeyDown(e, token.index)}
                    style={{
                      width: `${Math.max(token.cleanWord.length * 15 + 10, 54)}px`,
                    }}
                    className={`bg-transparent text-center font-medium border-b-2 outline-none transition-colors px-1 py-0.5 ${
                      status === "correct" || (status === "idle" && value && isMatched)
                        ? "text-emerald-700 border-b-emerald-600 font-semibold"
                        : isEvaluatedIncorrect
                        ? "text-rose-600 border-b-rose-500 font-semibold"
                        : "text-stone-900 border-b-stone-400 focus:border-b-stone-900 placeholder:text-stone-300"
                    }`}
                  />
                  {token.punctuation && (
                    <span className="text-stone-700">{token.punctuation}</span>
                  )}
                </span>
              );
            })}
          </div>
        ) : (
          /* Hard Mode: Minimal seamless underline input line */
          <div className="space-y-2">
            <input
              ref={fullInputRef}
              type="text"
              value={fullInput}
              onChange={(e) => {
                setFullInput(e.target.value);
                if (status !== "idle") setStatus("idle");
              }}
              placeholder="들리는 문장 전체를 입력하세요..."
              className={`w-full bg-transparent border-b-2 text-xl sm:text-2xl py-2 outline-none transition-colors ${
                status === "correct"
                  ? "text-emerald-700 border-b-emerald-600 font-semibold"
                  : status === "incorrect"
                  ? "text-rose-600 border-b-rose-500"
                  : "text-stone-900 border-b-stone-300 focus:border-b-stone-900 placeholder:text-stone-300"
              }`}
            />
          </div>
        )}

        {/* Status Text (colored text directly, no heavy boxes) */}
        {status === "correct" && (
          <div className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-emerald-700 animate-pop">
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>정답입니다! 다음 문장으로 이동합니다.</span>
          </div>
        )}

        {status === "incorrect" && (
          <div className="mt-3 text-sm font-medium text-rose-600">
            틀린 단어가 있습니다. 빨간색 단어를 다시 듣고 고쳐보세요.
          </div>
        )}

        {showHint && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-amber-900 bg-amber-50/80 border border-amber-200/80 px-3 py-2 rounded-lg">
            <span className="font-semibold text-amber-950">미작성 단어 힌트:</span>
            {unwrittenWords.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 font-mono">
                {unwrittenWords.map((word, i) => (
                  <span
                    key={i}
                    className="bg-white px-2 py-0.5 rounded border border-amber-200 text-amber-900 font-semibold shadow-xs"
                  >
                    {word}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-stone-600">
                모든 단어가 올바르게 입력되었습니다. Enter 키를 눌러 정답을 확인하세요!
              </span>
            )}
          </div>
        )}
      </div>

      {/* Control Buttons (Warm brown, clean black, airy alignment) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-200">
        {/* Replay Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onReplay(1.0)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-700 hover:text-stone-950 hover:bg-stone-100 transition-colors"
            title="현재 문장 다시 듣기 (단축키: Ctrl)"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-900" />
            <span>다시 듣기</span>
            <kbd className="hidden sm:inline-block px-1 py-0.5 text-[10px] font-mono font-normal text-stone-500 bg-stone-100 border border-stone-200 rounded">
              Ctrl
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => onReplay(0.8)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition-colors"
            title="0.8배속 느리게 듣기"
          >
            <Volume1 className="w-3.5 h-3.5 text-amber-800" />
            <span>0.8x 느리게</span>
          </button>
        </div>

        {/* Check & Hint Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHint(!showHint)}
            className="text-xs text-stone-500 hover:text-stone-800 px-2.5 py-1.5 transition-colors"
          >
            {showHint ? "힌트 닫기" : "정답 힌트"}
          </button>

          <button
            type="button"
            onClick={handleCheck}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-900 hover:bg-amber-950 text-white font-medium text-xs sm:text-sm transition-colors shadow-sm"
            title="정답 확인 (단축키: Enter)"
          >
            <Check className="w-4 h-4" />
            <span>정답 확인</span>
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-normal text-amber-100 bg-amber-950/60 border border-amber-800/60 rounded">
              Enter
            </kbd>
          </button>

          <button
            type="button"
            onClick={onSkip}
            className="flex items-center gap-1 text-xs text-stone-500 hover:text-stone-800 px-2 py-1.5 transition-colors"
          >
            <span>스킵</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
