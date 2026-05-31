# analyzer.py — GPT-4o Vision analysis with Groq

import os
import base64
import json
import re
from pathlib import Path
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))
VISION_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct"


def image_to_base64(image_bytes: bytes) -> str:
    """Convert image bytes to base64 string."""
    return base64.b64encode(image_bytes).decode("utf-8")


def clean_json_response(text: str) -> str:
    """
    Extract JSON from LLM response.
    LLMs often wrap JSON in ```json ... ``` blocks.
    """
    # Remove markdown code blocks
    text = re.sub(r"```json\s*", "", text)
    text = re.sub(r"```\s*", "", text)
    # Find JSON object
    start = text.find("{")
    end   = text.rfind("}") + 1
    if start != -1 and end != 0:
        return text[start:end]
    return text


ANALYSIS_PROMPT = """Analyze this image for social media content creation.
Return ONLY a valid JSON object with NO additional text, markdown, or explanation.

Required JSON structure:
{
  "scene_description": "detailed 2-3 sentence description of the image",
  "mood": "single word mood (e.g. energetic, calm, professional, fun)",
  "dominant_colors": ["color1", "color2", "color3"],
  "objects_detected": ["object1", "object2", "object3", "object4", "object5"],
  "captions": {
    "professional": "polished professional caption under 150 chars",
    "casual": "friendly casual caption with emoji under 150 chars",
    "witty": "clever witty caption under 150 chars"
  },
  "hashtags": {
    "category": "mixed",
    "tags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5", "#tag6", "#tag7", "#tag8", "#tag9", "#tag10"]
  },
  "trending_hashtags": ["#trend1", "#trend2", "#trend3", "#trend4", "#trend5"],
  "platforms": [
    {"platform": "Instagram", "score": 8, "reason": "why this fits Instagram"},
    {"platform": "Twitter", "score": 6, "reason": "why this fits Twitter"},
    {"platform": "LinkedIn", "score": 4, "reason": "why this fits LinkedIn"},
    {"platform": "TikTok", "score": 7, "reason": "why this fits TikTok"}
  ],
  "best_time_to_post": "specific time recommendation e.g. Tuesday 6-8 PM IST",
  "engagement_score": 75,
  "engagement_tips": [
    "tip 1 to improve engagement",
    "tip 2 to improve engagement",
    "tip 3 to improve engagement"
  ],
  "sentiment": "positive",
  "sentiment_score": 0.8,
  "emotions": ["happy", "excited", "inspired"]
}

Analyze the actual image content. Be specific and relevant. Return ONLY the JSON."""


def analyze_image(image_bytes: bytes, media_type: str = "image/jpeg") -> dict:
    """
    Send image to Groq vision model and get social media analysis.

    CONCEPT: Multimodal LLMs accept both text AND images in the same message.
    The image is base64-encoded and sent alongside the text prompt.
    The model "sees" the image and reasons about it together with the prompt.
    """
    b64_image = image_to_base64(image_bytes)

    response = client.chat.completions.create(
        model=VISION_MODEL,
        messages=[
            {
                "role": "user",
                "content": [
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:{media_type};base64,{b64_image}",
                        },
                    },
                    {
                        "type": "text",
                        "text": ANALYSIS_PROMPT,
                    },
                ],
            }
        ],
        max_tokens=1500,
        temperature=0.3,
    )

    raw = response.choices[0].message.content
    cleaned = clean_json_response(raw)

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError as e:
        raise ValueError(f"Failed to parse model response as JSON: {e}\nRaw: {raw[:300]}")