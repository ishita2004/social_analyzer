# main.py — FastAPI backend

import io
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image

from analyzer import analyze_image
from schemas import AnalysisResult

# Allowed image types
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}
MAX_SIZE_MB = 10


@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Social Media Analyzer API starting...")
    yield
    print("Shutting down.")


app = FastAPI(
    title="Social Media Analyzer API",
    description="Upload an image → get captions, hashtags, sentiment, and strategy powered by Groq Vision",
    version="1.0.0",
    lifespan=lifespan,
)

# Allow React frontend to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],    # lock down in production
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {
        "message": "Social Media Analyzer API",
        "docs": "/docs",
        "endpoint": "POST /analyze"
    }


@app.get("/health")
async def health():
    return {"status": "healthy", "model": "llama-3.2-11b-vision-preview"}


@app.post("/analyze", response_model=AnalysisResult)
async def analyze(file: UploadFile = File(...)):
    """
    Analyze an image for social media content.

    Upload any image → get:
    - Scene description and mood
    - 3 caption styles (professional, casual, witty)
    - 10 hashtags + 5 trending tags
    - Platform recommendations with scores
    - Best time to post
    - Engagement score and tips
    - Sentiment analysis
    """
    # Validate file type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type: {file.content_type}. Allowed: {ALLOWED_TYPES}"
        )

    # Read and validate file size
    image_bytes = await file.read()
    size_mb = len(image_bytes) / 1_000_000
    if size_mb > MAX_SIZE_MB:
        raise HTTPException(
            status_code=400,
            detail=f"File too large: {size_mb:.1f}MB. Max: {MAX_SIZE_MB}MB"
        )

    # Validate it's actually an image
    try:
        img = Image.open(io.BytesIO(image_bytes))
        img.verify()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file")

    # Run vision analysis
    try:
        t0 = time.time()
        result = analyze_image(image_bytes, file.content_type)
        elapsed = round(time.time() - t0, 2)
        print(f"Analysis complete in {elapsed}s")
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)