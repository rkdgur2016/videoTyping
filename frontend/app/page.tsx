"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Clipboard,
  Check,
  Headphones,
  ArrowRight,
  Play,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { LanguageSelector } from "@/components/LanguageSelector";
import { YoutubeIcon } from "@/components/Icons";

const SAMPLE_VIDEOS = [
  {
    title: "Steve Jobs: Stanford Commencement",
    desc: "Stay hungry, stay foolish",
    url: "https://www.youtube.com/watch?v=UF8uR6Z6KLc",
    lang: "en",
  },
  {
    title: "3Blue1Brown: Neural Networks",
    desc: "Visual introduction to AI",
    url: "https://www.youtube.com/watch?v=aircAruvnKk",
    lang: "en",
  },
  {
    title: "TED: How to speak so people want to listen",
    desc: "Julian Treasure",
    url: "https://www.youtube.com/watch?v=eIho2S0ZahI",
    lang: "en",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [targetLanguage, setTargetLanguage] = useState("en");
  const [error, setError] = useState("");
  const [pasted, setPasted] = useState(false);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!url.trim()) {
      setError("YouTube 링크를 입력해주세요.");
      return;
    }
    setError("");
    router.push(`/watch?v=${encodeURIComponent(url.trim())}&lang=${targetLanguage}`);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text);
        setPasted(true);
        setTimeout(() => setPasted(false), 1500);
      }
    } catch {
      // Fallback
    }
  };

  const handleSampleClick = (sampleUrl: string, sampleLang: string) => {
    setUrl(sampleUrl);
    setTargetLanguage(sampleLang);
    router.push(`/watch?v=${encodeURIComponent(sampleUrl)}&lang=${sampleLang}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fbfaf8] text-stone-900">
      <Navbar />

      <main className="flex-1 flex flex-col items-center justify-center max-w-3xl w-full mx-auto px-4 py-16 sm:py-24">
        {/* Clean, Airy Hero Header */}
        <div className="text-center space-y-3 mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-100 text-xs font-medium text-amber-950 mb-1 border border-stone-200">
            <Headphones className="w-3.5 h-3.5 text-amber-800" />
            <span>YouTube 리스닝 & 받아쓰기</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-stone-900 leading-tight">
            듣고, 채우며 <span className="text-amber-900">귀를 트이게</span> 하세요
          </h1>

          <p className="text-sm text-stone-600 max-w-lg mx-auto leading-relaxed">
            문장마다 자동으로 멈추고, 빈칸에 단어를 타이핑하며 실시간으로 정답을 확인하세요.
          </p>
        </div>

        {/* Minimal Input Panel (No boxy congestion) */}
        <div className="w-full max-w-lg bg-white p-6 sm:p-7 rounded-2xl border border-stone-200 shadow-sm mb-10">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="youtube-url"
                  className="text-xs font-semibold text-stone-700 flex items-center gap-1.5"
                >
                  <YoutubeIcon className="w-3.5 h-3.5 text-red-600" />
                  <span>YouTube 영상 링크</span>
                </label>
                <button
                  type="button"
                  onClick={handlePaste}
                  className="text-xs text-amber-900 hover:text-amber-950 flex items-center gap-1 transition-colors"
                >
                  {pasted ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-700" />
                      <span className="text-emerald-700">붙여넣기 완료</span>
                    </>
                  ) : (
                    <>
                      <Clipboard className="w-3 h-3" />
                      <span>붙여넣기</span>
                    </>
                  )}
                </button>
              </div>

              <input
                id="youtube-url"
                type="text"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (error) setError("");
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-stone-50 border border-stone-300 text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-stone-800 transition-colors"
              />

              {error && (
                <p className="mt-1.5 text-xs text-rose-600 font-medium">{error}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-medium text-sm transition-colors shadow-sm"
            >
              <span>시작하기</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Section */}
          <div className="mt-5 pt-4 border-t border-stone-100">
            <span className="block text-xs text-stone-500 mb-2">
              추천 영상으로 바로 시작하기:
            </span>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_VIDEOS.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSampleClick(sample.url, sample.lang)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 hover:bg-stone-100 text-xs text-stone-700 transition-colors"
                >
                  <Play className="w-3 h-3 fill-stone-500 text-stone-500" />
                  <span>{sample.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 3 Simple Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full text-center sm:text-left">
          <div className="p-3">
            <div className="text-xs font-mono font-bold text-amber-900 mb-1">01. 문장 재생</div>
            <p className="text-xs text-stone-600">
              한 문장이 끝나면 자동으로 일시정지됩니다.
            </p>
          </div>
          <div className="p-3">
            <div className="text-xs font-mono font-bold text-amber-900 mb-1">02. 빈칸 입력</div>
            <p className="text-xs text-stone-600">
              들리는 단어를 입력하면 글자 색상으로 즉시 채점됩니다.
            </p>
          </div>
          <div className="p-3">
            <div className="text-xs font-mono font-bold text-amber-900 mb-1">03. 반복 청취</div>
            <p className="text-xs text-stone-600">
              안 들리는 발음은 0.8x 느리게 다시 들을 수 있습니다.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
