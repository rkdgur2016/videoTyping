from pydantic import BaseModel, Field
from typing import List

class TranscriptRequest(BaseModel):
    url: str = Field(..., description="YouTube video URL or Video ID")
    target_language: str = Field(default="ko", description="Target language code (e.g., 'ko', 'en', 'ja', 'es')")

class TranscriptSegment(BaseModel):
    id: int = Field(..., description="0-indexed segment ID")
    start: float = Field(..., description="Start timestamp in seconds")
    duration: float = Field(..., description="Duration in seconds")
    text: str = Field(..., description="Subtitle text")

class UnifiedSegment(BaseModel):
    id: int = Field(..., description="0-indexed segment ID")
    start: float = Field(..., description="Start timestamp in seconds")
    duration: float = Field(..., description="Duration in seconds")
    original_text: str = Field(..., description="Original subtitle text")
    translated_text: str = Field(..., description="Translated or target subtitle text")

class TranscriptResponse(BaseModel):
    video_id: str = Field(..., description="Extracted 11-character YouTube video ID")
    target_language: str = Field(..., description="Target or resolved subtitle language")
    available_languages: List[str] = Field(default=[], description="All subtitle languages available for this video on YouTube")
    original: List[TranscriptSegment] = Field(..., description="Original transcript segments")
    translated: List[TranscriptSegment] = Field(..., description="Target transcript segments")
    segments: List[UnifiedSegment] = Field(..., description="Synchronized unified transcript segments for player")
