# schemas.py — Pydantic models for request/response

from pydantic import BaseModel
from typing import List, Literal


class HashtagGroup(BaseModel):
    category: str           # e.g. "trending", "niche", "branded"
    tags: List[str]


class PlatformRecommendation(BaseModel):
    platform: str           # Instagram, Twitter, LinkedIn, TikTok
    score: int              # 1-10 fit score
    reason: str


class AnalysisResult(BaseModel):
    # Image understanding
    scene_description: str
    mood: str
    dominant_colors: List[str]
    objects_detected: List[str]

    # Content generation
    captions: dict          # {"professional": "...", "casual": "...", "witty": "..."}
    hashtags: HashtagGroup
    trending_hashtags: List[str]

    # Strategy
    platforms: List[PlatformRecommendation]
    best_time_to_post: str
    engagement_score: int   # predicted 1-100
    engagement_tips: List[str]

    # Sentiment
    sentiment: Literal["positive", "neutral", "negative"]
    sentiment_score: float  # -1.0 to 1.0
    emotions: List[str]


class ErrorResponse(BaseModel):
    error: str
    detail: str