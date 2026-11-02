import logging
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.schemas import (
    TranscriptRequest,
    TranscriptResponse,
    TranscriptSegment,
    UnifiedSegment,
)
from app.services.youtube import extract_video_id, fetch_youtube_transcripts

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("video-transcript-api")

app = FastAPI(
    title="YouTube Transcript & Interactive Player API",
    description="Extracts English transcripts (manual & auto-generated) from YouTube.",
    version="2.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "healthy",
        "service": "youtube-transcript-extractor",
        "language": "en"
    }

@app.post(
    "/api/transcript",
    response_model=TranscriptResponse,
    status_code=status.HTTP_200_OK,
    tags=["Transcript"],
    summary="Extract English YouTube Transcript"
)
async def get_transcript(payload: TranscriptRequest):
    """
    Extracts English transcript (manual or auto-generated).
    Returns clean uniform error message '자막이 존재하지 않는 영상입니다' on any error.
    """
    logger.info(f"Extracting English transcript for URL: {payload.url}")
    
    try:
        video_id = extract_video_id(payload.url)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail="자막이 존재하지 않는 영상입니다"
        )
        
    try:
        segments = fetch_youtube_transcripts(video_id=video_id)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="자막이 존재하지 않는 영상입니다"
        )

    # Construct segments
    unified_list = [
        UnifiedSegment(
            id=s["id"],
            start=s["start"],
            duration=s["duration"],
            original_text=s["text"],
            translated_text=s["text"]
        )
        for s in segments
    ]

    return TranscriptResponse(
        video_id=video_id,
        target_language="en",
        available_languages=["en"],
        original=[TranscriptSegment(**s) for s in segments],
        translated=[TranscriptSegment(**s) for s in segments],
        segments=unified_list
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
