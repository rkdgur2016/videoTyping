"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  RotateCcw,
  Volume1,
  Check,
  ArrowRight,
  HelpCircle,
  Bookmark,
  BookmarkCheck,
} from "lucide-react";
import { UnifiedSegment } from "@/types/transcript";
import {
  addVocabWord,
  removeVocabWord,
  getVocabList,
} from "@/lib/vocab";

interface TypingPracticeProps {
  segment: UnifiedSegment;
  segmentIndex: number;
  totalSegments: number;
  onReplay: (speed?: number) => void;
  onNext: () => void;
  onSkip: () => void;
  onJumpTo?: (index: number) => void;
  isPaused: boolean;
  videoId?: string;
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
  prefix: string;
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
  onJumpTo,
  isPaused,
  videoId,
}: TypingPracticeProps) {
  const [difficulty, setDifficulty] = useState<DifficultyMode>("easy");
  const [blankInputs, setBlankInputs] = useState<Record<number, string>>({});
  const [fullInput, setFullInput] = useState("");
  const [jumpInput, setJumpInput] = useState(String(segmentIndex + 1));
  const [status, setStatus] = useState<"idle" | "correct" | "incorrect">("idle");
  const [shake, setShake] = useState(false);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const firstInputRef = useRef<HTMLInputElement>(null);
  const fullInputRef = useRef<HTMLInputElement>(null);
  const jumpInputRef = useRef<HTMLInputElement>(null);
  const inputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2000);
  }, []);

  const updateSavedWords = useCallback(() => {
    const list = getVocabList();
    const set = new Set<string>();
    list.forEach((item) => {
      set.add(`${item.word.toLowerCase()}_${item.sentence.trim()}`);
    });
    setSavedWords(set);
  }, []);

  useEffect(() => {
    updateSavedWords();
    window.addEventListener("vocab_updated", updateSavedWords);
    return () => {
      window.removeEventListener("vocab_updated", updateSavedWords);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [updateSavedWords]);

  const handleToggleWordBookmark = useCallback(
    (rawWord: string) => {
      const clean = rawWord.trim().replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, "");
      if (!clean) return;

      const key = `${clean.toLowerCase()}_${segment.original_text.trim()}`;
      const isSaved = savedWords.has(key);

      if (isSaved) {
        const list = getVocabList();
        const target = list.find(
          (item) =>
            item.word.toLowerCase() === clean.toLowerCase() &&
            item.sentence.trim() === segment.original_text.trim()
        );
        if (target) {
          removeVocabWord(target.id);
          showToast(`'${clean}' 단어장에서 삭제되었습니다.`);
        }
      } else {
        addVocabWord(clean, segment.original_text, videoId, segment.start);
        showToast(`'${clean}' 단어장에 추가되었습니다.`);
      }
    },
    [savedWords, segment.original_text, segment.start, videoId, showToast]
  );

  useEffect(() => {
    setJumpInput(String(segmentIndex + 1));
  }, [segmentIndex]);

  const handleJumpSubmit = useCallback(() => {
    if (!onJumpTo) return;
    const parsed = parseInt(jumpInput.trim(), 10);
    if (isNaN(parsed)) {
      setJumpInput(String(segmentIndex + 1));
      return;
    }
    const clamped = Math.max(1, Math.min(totalSegments, parsed));
    setJumpInput(String(clamped));
    if (clamped - 1 !== segmentIndex) {
      onJumpTo(clamped - 1);
    }
  }, [jumpInput, onJumpTo, segmentIndex, totalSegments]);

  // Parse sentence into tokens for Easy mode (~40% blank words, strictly real words only)
  const tokens: BlankToken[] = useMemo(() => {
    const rawTokens = segment.original_text.split(/\s+/).filter(Boolean);
    let eligibleCount = 0;
    let inBracket = false;

    const parsed = rawTokens.map((raw, idx) => {
      if (/[\[\(<]/.test(raw)) inBracket = true;
      const hasBrackets = inBracket || /[\[\]()<>]/.test(raw);
      if (/[\]\)>]/.test(raw)) inBracket = false;

      const match = hasBrackets
        ? null
        : raw.match(
            /^([^a-zA-Z0-9\uAC00-\uD7A3]*)([a-zA-Z\uAC00-\uD7A3]+(?:['’][a-zA-Z\uAC00-\uD7A3]+)*)([^a-zA-Z0-9\uAC00-\uD7A3]*)$/
          );

      const prefix = match ? match[1] : "";
      const clean = match ? match[2] : "";
      const punct = match ? match[3] : "";

      const normClean = normalizeText(clean);
      const isEligible = normClean.length >= 2;

      let isBlank = false;
      if (isEligible) {
        isBlank =
          eligibleCount % 2 === 1 ||
          (eligibleCount % 3 === 0 && normClean.length > 3);
        eligibleCount++;
      }

      return {
        index: idx,
        word: raw,
        prefix,
        cleanWord: clean,
        punctuation: punct,
        isBlank,
      };
    });

    // Ensure at least one blank if there is an eligible word but none was picked
    if (eligibleCount > 0 && !parsed.some((t) => t.isBlank)) {
      const firstEligible = parsed.find((t) => normalizeText(t.cleanWord).length >= 2);
      if (firstEligible) {
        firstEligible.isBlank = true;
      }
    }

    return parsed;
  }, [segment.original_text]);

  // Find the index of the very first blank token
  const firstBlankIndex = useMemo(() => {
    return tokens.find((t) => t.isBlank)?.index ?? -1;
  }, [tokens]);

  // Fill answers directly into the inputs when user clicks "정답 보기"
  const handleShowAnswer = useCallback(() => {
    if (difficulty === "easy") {
      const filled: Record<number, string> = {};
      tokens.forEach((t) => {
        if (t.isBlank) {
          filled[t.index] = t.cleanWord;
        }
      });
      setBlankInputs(filled);
    } else {
      setFullInput(segment.original_text);
    }
    setStatus("idle");
  }, [difficulty, tokens, segment.original_text]);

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

      // 2. Enter key -> 정답 확인 또는 다음 문장 이동 (단, 문장 번호 이동 입력창 포커스 시 제외)
      if (e.key === "Enter") {
        if (jumpInputRef.current && document.activeElement === jumpInputRef.current) {
          return;
        }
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
          <div className="flex items-center gap-1.5 text-sm">
            <span className="font-semibold text-stone-900">문장</span>
            <input
              ref={jumpInputRef}
              type="text"
              inputMode="numeric"
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value.replace(/[^0-9]/g, ""))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  handleJumpSubmit();
                  jumpInputRef.current?.blur();
                }
              }}
              onBlur={() => setJumpInput(String(segmentIndex + 1))}
              aria-label="이동할 문장 번호"
              className="w-12 px-1.5 py-0.5 text-center font-semibold text-stone-900 bg-white border border-stone-300 rounded focus:outline-none focus:border-stone-900 transition-colors"
            />
            <span className="text-stone-400 font-normal">/ {totalSegments}</span>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleJumpSubmit();
              }}
              className="ml-0.5 px-2 py-0.5 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 hover:text-stone-900 rounded transition-colors"
            >
              이동
            </button>
          </div>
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
                const key = `${token.cleanWord.toLowerCase()}_${segment.original_text.trim()}`;
                const isSaved = savedWords.has(key);
                return (
                  <span
                    key={idx}
                    onClick={() => handleToggleWordBookmark(token.cleanWord)}
                    className={`cursor-pointer transition-colors ${
                      isSaved
                        ? "text-amber-800 font-semibold underline decoration-amber-500 underline-offset-4"
                        : "text-stone-800 hover:text-amber-900 hover:underline underline-offset-4"
                    }`}
                    title="클릭하여 단어장에 추가/삭제"
                  >
                    {token.word}
                  </span>
                );
              }

              const value = blankInputs[token.index] || "";
              const isMatched =
                normalizeText(value) === normalizeText(token.cleanWord);
              const isEvaluatedIncorrect =
                status === "incorrect" && !isMatched;
              const blankKey = `${token.cleanWord.toLowerCase()}_${segment.original_text.trim()}`;
              const isBlankSaved = savedWords.has(blankKey);

              return (
                <span key={idx} className="inline-flex items-baseline relative group/blank">
                  {token.prefix && (
                    <span className="text-stone-700">{token.prefix}</span>
                  )}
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
                    onDoubleClick={() => handleToggleWordBookmark(token.cleanWord)}
                    style={{
                      width: `${Math.max(token.cleanWord.length * 15 + 10, 54)}px`,
                    }}
                    className={`bg-transparent text-center font-medium border-b-2 outline-none transition-colors px-1 py-0.5 ${
                      isBlankSaved
                        ? "border-b-amber-500 font-semibold text-amber-900"
                        : status === "correct" || (status === "idle" && value && isMatched)
                        ? "text-emerald-700 border-b-emerald-600 font-semibold"
                        : isEvaluatedIncorrect
                        ? "text-rose-600 border-b-rose-500 font-semibold"
                        : "text-stone-900 border-b-stone-400 focus:border-b-stone-900 placeholder:text-stone-300"
                    }`}
                    title={value ? "더블클릭하여 단어장에 저장/삭제" : undefined}
                  />
                  {value && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleWordBookmark(token.cleanWord);
                      }}
                      className={`ml-0.5 p-0.5 rounded transition-all inline-flex items-center ${
                        isBlankSaved
                          ? "text-amber-800 opacity-100"
                          : "text-stone-400 hover:text-amber-800 opacity-70 hover:opacity-100"
                      }`}
                      title={isBlankSaved ? "단어장에서 삭제" : "단어장에 추가"}
                    >
                      {isBlankSaved ? (
                        <BookmarkCheck className="w-3.5 h-3.5 text-amber-700" />
                      ) : (
                        <Bookmark className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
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
              onDoubleClick={(e) => {
                const el = e.currentTarget;
                const start = el.selectionStart ?? 0;
                const end = el.selectionEnd ?? 0;
                const selected = el.value.substring(start, end).trim();
                if (selected) {
                  handleToggleWordBookmark(selected);
                }
              }}
              placeholder="들리는 문장 전체를 입력하세요... (단어 더블클릭 시 단어장 저장)"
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

        {/* Check & Answer Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShowAnswer}
            className="text-xs px-3 py-1.5 rounded-lg border bg-white border-stone-200 text-stone-700 hover:bg-stone-50 hover:text-stone-900 transition-colors font-medium"
          >
            정답 보기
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

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-stone-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-150 flex items-center gap-2 border border-stone-800 pointer-events-none">
          <BookmarkCheck className="w-4 h-4 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
