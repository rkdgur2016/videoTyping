import html
import json
import logging
import re
import threading
from pathlib import Path
from typing import List, Dict, Any, Optional
from urllib.parse import urlparse, parse_qs
from youtube_transcript_api import (
    YouTubeTranscriptApi,
)

logger = logging.getLogger("video-transcript-api")

YOUTUBE_ID_REGEX = re.compile(r"^[a-zA-Z0-9_-]{11}$")

# Server-side persistent transcript cache directory (backend/cache/{video_id}.json)
CACHE_DIR = Path(__file__).resolve().parent.parent.parent / "cache"
_MEMORY_CACHE: Dict[str, List[Dict[str, Any]]] = {}
_VIDEO_LOCKS: Dict[str, threading.Lock] = {}
_GLOBAL_LOCK = threading.Lock()


def _get_video_lock(video_id: str) -> threading.Lock:
    with _GLOBAL_LOCK:
        if video_id not in _VIDEO_LOCKS:
            _VIDEO_LOCKS[video_id] = threading.Lock()
        return _VIDEO_LOCKS[video_id]


def _fix_overlapping_durations(segments: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    YouTube auto-generated (roll-up) captions keep 2 lines on screen at once,
    so each raw snippet's duration extends until the *second* following snippet
    (i.e. start[i] + duration[i] == start[i+2]), causing the video player to speak
    2 segments worth of audio for 1 segment of text.
    Clamp each segment's duration so it ends when the next segment starts.
    """
    n = len(segments)
    for i in range(n):
        seg = segments[i]
        # Clean speaker arrows like '>> ' if present
        cleaned_text = re.sub(r"^(?:>>+\s*)+", "", str(seg.get("text", ""))).strip()
        if cleaned_text:
            seg["text"] = cleaned_text

        if i + 1 < n:
            curr_start = float(seg["start"])
            curr_dur = float(seg["duration"])
            next_start = float(segments[i + 1]["start"])
            if next_start > curr_start and (curr_start + curr_dur) > next_start:
                seg["duration"] = round(next_start - curr_start, 2)
    return segments


def _get_cached_transcript(video_id: str) -> Optional[List[Dict[str, Any]]]:
    if video_id in _MEMORY_CACHE:
        return _MEMORY_CACHE[video_id]

    cache_file = CACHE_DIR / f"{video_id}.json"
    if cache_file.exists():
        try:
            data = json.loads(cache_file.read_text(encoding="utf-8"))
            if isinstance(data, list) and len(data) > 0:
                data = _fix_overlapping_durations(data)
                _MEMORY_CACHE[video_id] = data
                return data
        except Exception as e:
            logger.warning(f"Failed to read transcript cache for {video_id}: {e}")

    return None


def _save_cached_transcript(video_id: str, segments: List[Dict[str, Any]]) -> None:
    _MEMORY_CACHE[video_id] = segments
    try:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        cache_file = CACHE_DIR / f"{video_id}.json"
        cache_file.write_text(
            json.dumps(segments, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    except Exception as e:
        logger.warning(f"Failed to write transcript cache for {video_id}: {e}")

# Fallback cache for demo video (Steve Jobs Stanford Address) in case YouTube temporarily rate-limits the IP
DEMO_STEVE_JOBS_TRANSCRIPT: List[Dict[str, Any]] = [
    {"id": 0, "start": 7.47, "duration": 2.9, "text": "This program is brought to you by Stanford University."},
    {"id": 1, "start": 10.47, "duration": 3.97, "text": "Please visit us at stanford.edu"},
    {"id": 2, "start": 21.03, "duration": 4.14, "text": "I am honored to be with you today at your commencement from one of the finest universities in the world."},
    {"id": 3, "start": 27.63, "duration": 3.42, "text": "Truth be told, I never graduated from college."},
    {"id": 4, "start": 32.73, "duration": 4.08, "text": "And this is the closest I've ever gotten to a college graduation."},
    {"id": 5, "start": 38.83, "duration": 3.73, "text": "Today, I want to tell you three stories from my life."},
    {"id": 6, "start": 44.53, "duration": 3.42, "text": "That's it. No big deal. Just three stories."},
    {"id": 7, "start": 51.53, "duration": 3.32, "text": "The first story is about connecting the dots."},
    {"id": 8, "start": 56.53, "duration": 5.42, "text": "I dropped out of Reed College after the first six months, but then stayed around as a drop-in for another 18 months or so before I really quit."},
    {"id": 9, "start": 63.83, "duration": 2.65, "text": "So why did I drop out?"},
    {"id": 10, "start": 67.43, "duration": 3.48, "text": "It started before I was born."},
    {"id": 11, "start": 72.03, "duration": 5.75, "text": "My biological mother was a young, unwed college graduate student, and she decided to put me up for adoption."},
    {"id": 12, "start": 79.53, "duration": 4.58, "text": "She felt very strongly that I should be adopted by college graduates."},
    {"id": 13, "start": 85.53, "duration": 5.38, "text": "So everything was all set for me to be adopted at birth by a lawyer and his wife."},
    {"id": 14, "start": 92.43, "duration": 5.14, "text": "Except that when I popped out, they decided at the last minute that they really wanted a girl."},
    {"id": 15, "start": 98.63, "duration": 6.84, "text": "So my parents, who were on a waiting list, got a call in the middle of the night asking: We have an unexpected baby boy; do you want him?"},
    {"id": 16, "start": 106.33, "duration": 2.38, "text": "They said: Of course."},
    {"id": 17, "start": 109.83, "duration": 5.58, "text": "My biological mother found out later that my mother had never graduated from college and that my father had never graduated from high school."},
    {"id": 18, "start": 116.53, "duration": 3.35, "text": "She refused to sign the final adoption papers."},
    {"id": 19, "start": 121.23, "duration": 4.45, "text": "She only relented a few months later when my parents promised that I would go to college."},
    {"id": 20, "start": 127.33, "duration": 3.28, "text": "This was the start in my life."},
    {"id": 21, "start": 131.83, "duration": 3.48, "text": "And 17 years later, I did go to college."},
    {"id": 22, "start": 136.53, "duration": 4.58, "text": "But I naively chose a college that was almost as expensive as Stanford,"},
    {"id": 23, "start": 142.13, "duration": 5.68, "text": "and all of my working-class parents' savings were being spent on my college tuition."},
    {"id": 24, "start": 149.03, "duration": 3.75, "text": "After six months, I couldn't see the value in it."},
    {"id": 25, "start": 153.63, "duration": 4.18, "text": "I had no idea what I wanted to do with my life and no idea how college was going to help me figure it out."},
    {"id": 26, "start": 159.23, "duration": 4.65, "text": "And here I was spending all of the money my parents had saved their entire life."},
    {"id": 27, "start": 165.03, "duration": 4.38, "text": "So I decided to drop out and trust that it would all work out OK."},
    {"id": 28, "start": 170.53, "duration": 4.28, "text": "It was pretty scary at the time, but looking back it was one of the best decisions I ever made."},
    {"id": 29, "start": 176.03, "duration": 4.68, "text": "The minute I dropped out I could stop taking the required classes that didn't interest me,"},
    {"id": 30, "start": 181.53, "duration": 3.45, "text": "and begin dropping in on the ones that looked interesting."},
]

def extract_video_id(url_or_id: str) -> str:
    cleaned = url_or_id.strip()
    
    if YOUTUBE_ID_REGEX.match(cleaned):
        return cleaned
    
    try:
        parsed = urlparse(cleaned)
        netloc = parsed.netloc.lower()
        path = parsed.path
        
        if "youtu.be" in netloc:
            parts = [p for p in path.split("/") if p]
            if parts and YOUTUBE_ID_REGEX.match(parts[0]):
                return parts[0]
                
        if "youtube.com" in netloc:
            if path == "/watch":
                query_params = parse_qs(parsed.query)
                video_ids = query_params.get("v")
                if video_ids and YOUTUBE_ID_REGEX.match(video_ids[0]):
                    return video_ids[0]
            
            for prefix in ("/embed/", "/v/", "/shorts/", "/live/"):
                if path.startswith(prefix):
                    parts = path[len(prefix):].split("/")
                    if parts and YOUTUBE_ID_REGEX.match(parts[0]):
                        return parts[0]
    except Exception:
        pass
    
    match = re.search(r"(?:v=|\/embed\/|\/shorts\/|\/live\/|youtu\.be\/)([a-zA-Z0-9_-]{11})", cleaned)
    if match:
        return match.group(1)
        
    raise ValueError("자막이 존재하지 않는 영상입니다")


def _clean_snippets(raw_snippets: Any) -> List[Dict[str, Any]]:
    cleaned: List[Dict[str, Any]] = []
    for idx, item in enumerate(raw_snippets):
        if hasattr(item, "text"):
            raw_text = getattr(item, "text", "")
            raw_start = getattr(item, "start", 0.0)
            raw_dur = getattr(item, "duration", 0.0)
        elif isinstance(item, dict):
            raw_text = item.get("text", "")
            raw_start = item.get("start", 0.0)
            raw_dur = item.get("duration", 0.0)
        else:
            continue

        clean_text = " ".join(html.unescape(raw_text).split())
        clean_text = re.sub(r"^(?:>>+\s*)+", "", clean_text).strip()
        if not clean_text:
            continue

        cleaned.append({
            "id": len(cleaned),
            "start": round(float(raw_start), 2),
            "duration": round(float(raw_dur), 2),
            "text": clean_text
        })
    return _fix_overlapping_durations(cleaned)


def fetch_youtube_transcripts(video_id: str) -> List[Dict[str, Any]]:
    """
    Fetches English transcripts (both manual and auto-generated) from YouTube.
    If already fetched before, returns the saved transcript from server cache (memory/disk)
    without making any request to YouTube.
    If no English transcript is available or an error occurs, raises:
    ValueError("자막이 존재하지 않는 영상입니다")
    """
    # 1. Fast path: check memory/disk cache before acquiring lock
    cached = _get_cached_transcript(video_id)
    if cached is not None:
        logger.info(f"[{video_id}] Loaded transcript from server cache ({len(cached)} segments)")
        return cached

    # 2. Per-video lock so simultaneous requests (e.g. fast refresh / double mount) only hit YouTube once
    with _get_video_lock(video_id):
        cached = _get_cached_transcript(video_id)
        if cached is not None:
            logger.info(f"[{video_id}] Loaded transcript from server cache ({len(cached)} segments)")
            return cached

        try:
            try:
                api = YouTubeTranscriptApi()
            except TypeError:
                api = YouTubeTranscriptApi

            list_fn = getattr(api, "list", None) or getattr(YouTubeTranscriptApi, "list_transcripts", None)
            if not callable(list_fn):
                raise ValueError("자막이 존재하지 않는 영상입니다")

            transcript_list = list_fn(video_id)
            
            english_track = None

            # 1. Look for manual English transcript first
            for t in transcript_list:
                if t.language_code.startswith("en") and not t.is_generated:
                    english_track = t
                    break

            # 2. Look for auto-generated English transcript if manual not found
            if not english_track:
                for t in transcript_list:
                    if t.language_code.startswith("en") and t.is_generated:
                        english_track = t
                        break

            # 3. Fallback: find any english variant
            if not english_track:
                try:
                    english_track = transcript_list.find_transcript(["en", "en-US", "en-GB", "en-CA", "en-AU", "en-IN"])
                except Exception:
                    english_track = None

            # If no English transcript was found
            if not english_track:
                raise ValueError("자막이 존재하지 않는 영상입니다")

            raw_snippets = english_track.fetch()
            segments = _clean_snippets(raw_snippets)

            if not segments:
                raise ValueError("자막이 존재하지 않는 영상입니다")

            # Save to server disk & memory cache so future requests never hit YouTube again
            _save_cached_transcript(video_id, segments)
            logger.info(f"[{video_id}] Fetched from YouTube and saved to server cache ({len(segments)} segments)")
            return segments

        except Exception:
            # If this is the demo video (UF8uR6Z6KLc), provide cached segments so user can always test the app
            if video_id == "UF8uR6Z6KLc":
                _save_cached_transcript(video_id, DEMO_STEVE_JOBS_TRANSCRIPT)
                return DEMO_STEVE_JOBS_TRANSCRIPT
                
            # Clean uniform error message for all other videos
            raise ValueError("자막이 존재하지 않는 영상입니다")
