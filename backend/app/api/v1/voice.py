"""
NOVA AI - Voice Assistant API Endpoints
Provides speech-to-text transcription status and text-to-speech synthesis adapter.
"""
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
import httpx
from app.schemas.schemas import SynthesizeRequest
from app.core.config import settings
from app.api.deps import get_current_user

router = APIRouter(prefix="/voice", tags=["Voice Assistant"])


@router.get("/status")
async def voice_status(current_user=Depends(get_current_user)):
    """Return voice capabilities and supported STT/TTS providers."""
    return {
        "browser_speech_supported": True,
        "stt_provider": settings.VOICE_STT_PROVIDER,
        "tts_provider": settings.VOICE_TTS_PROVIDER,
        "has_openai_voice": bool(settings.OPENAI_API_KEY),
        "supported_voices": ["alloy", "echo", "fable", "onyx", "nova", "shimmer"]
    }


@router.post("/transcribe")
async def transcribe_audio(
    audio_file: UploadFile = File(...),
    current_user=Depends(get_current_user)
):
    """Server-side audio transcription using Whisper API when configured."""
    if not settings.OPENAI_API_KEY:
        return {
            "text": "",
            "provider": "browser",
            "message": "Server Whisper API key not set. Using browser-native Web Speech recognition."
        }

    audio_bytes = await audio_file.read()
    files = {"file": (audio_file.filename or "speech.wav", audio_bytes, "audio/wav")}
    data = {"model": "whisper-1"}

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                "https://api.openai.com/v1/audio/transcriptions",
                headers={"Authorization": f"Bearer {settings.OPENAI_API_KEY}"},
                files=files,
                data=data
            )
            if res.status_code == 200:
                return {"text": res.json().get("text", ""), "provider": "whisper"}
            raise RuntimeError(f"Whisper error: {res.text}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")


@router.post("/synthesize")
async def synthesize_speech(
    payload: SynthesizeRequest,
    current_user=Depends(get_current_user)
):
    """Text-to-speech synthesis endpoint."""
    if not settings.OPENAI_API_KEY:
        return {
            "use_browser_tts": True,
            "text": payload.text,
            "message": "Using browser-native speech synthesis."
        }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(
                "https://api.openai.com/v1/audio/speech",
                headers={
                    "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "tts-1",
                    "input": payload.text[:4000],
                    "voice": payload.voice or "nova"
                }
            )
            if res.status_code == 200:
                import base64
                b64_audio = base64.b64encode(res.content).decode("utf-8")
                return {
                    "use_browser_tts": False,
                    "audio_base64": b64_audio,
                    "format": "audio/mp3"
                }
            raise RuntimeError(f"TTS error: {res.text}")
    except Exception as e:
        return {"use_browser_tts": True, "text": payload.text, "error": str(e)}
