from __future__ import annotations

import json
import logging
from dataclasses import dataclass

from django.conf import settings

logger = logging.getLogger(__name__)


class OpenAIGenerationError(Exception):
    """Raised when OpenAI is configured but generation fails."""

    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


@dataclass
class GenerationRequest:
    prompt: str
    tone: str
    platform: str


@dataclass
class GenerationResult:
    title: str
    body: str


def _platform_instructions(platform: str) -> str:
    if platform == "linkedin":
        return (
            "LinkedIn: professional hook, skimmable lines or short paragraphs, "
            "optional bullet-style clarity, strong close; aim roughly 150–220 words unless the topic demands less."
        )
    if platform == "twitter":
        return (
            "Twitter/X: concise thread-friendly voice; prefer under 260 characters per logical block "
            "(single tweet or compact multi-part feel without numbering unless essential)."
        )
    return "Match the platform conventions."


def _openai_generate(req: GenerationRequest) -> GenerationResult:
    from openai import APIConnectionError, APIError, AuthenticationError, OpenAI, RateLimitError

    api_key = (settings.OPENAI_API_KEY or "").strip()
    if not api_key:
        raise OpenAIGenerationError("OPENAI_API_KEY is not set.")

    client = OpenAI(api_key=api_key)
    model = settings.OPENAI_MODEL or "gpt-4o-mini"

    system = (
        "You are a senior B2B social copywriter. "
        f"{_platform_instructions(req.platform)}\n"
        f"Tone: {req.tone}.\n"
        'Respond with a single JSON object only (no markdown), keys exactly "title" and "body". '
        '"title" is a short headline (under 90 chars). '
        '"body" is the full post text only.'
    )

    try:
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": req.prompt.strip()},
            ],
            response_format={"type": "json_object"},
            temperature=0.75,
            max_tokens=1024,
        )
    except RateLimitError as e:
        logger.warning("OpenAI rate limited: %s", e)
        raise OpenAIGenerationError("AI service is busy. Try again in a moment.") from e
    except APIConnectionError as e:
        logger.warning("OpenAI connection error: %s", e)
        raise OpenAIGenerationError("Could not reach AI service. Check your network.") from e
    except AuthenticationError as e:
        logger.warning("OpenAI authentication failed: %s", e)
        raise OpenAIGenerationError(
            "Invalid or revoked OPENAI_API_KEY. Check backend/.env."
        ) from e
    except APIError as e:
        logger.warning("OpenAI API error: %s", e)
        raise OpenAIGenerationError(
            "AI provider returned an error. Check API key, OPENAI_MODEL, and quota."
        ) from e

    raw = (completion.choices[0].message.content or "").strip()
    if not raw:
        raise OpenAIGenerationError("AI returned empty content.")

    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        logger.warning("OpenAI returned non-JSON; using raw text as body")
        return GenerationResult(title="Draft", body=raw)

    title = str(data.get("title") or "").strip() or "Untitled"
    body = str(data.get("body") or "").strip()
    if len(title) > 200:
        title = title[:197] + "…"
    return GenerationResult(title=title, body=body)


def _stub_generate(req: GenerationRequest) -> GenerationResult:
    platform_hint = "LinkedIn" if req.platform == "linkedin" else "X"
    title = f"{platform_hint} idea · {req.tone.title()} tone"
    body = (
        f"{req.prompt.strip()[:280]}\n\n"
        f"— drafted for {platform_hint} ({req.tone} tone). "
        "Add OPENAI_API_KEY to backend/.env and pip install openai for live generation."
    )
    return GenerationResult(title=title, body=body)


def generate_social_content(req: GenerationRequest) -> GenerationResult:
    """
    Uses OpenAI when OPENAI_API_KEY is set; otherwise returns a deterministic stub.
    On provider failures with a key configured, raises OpenAIGenerationError.
    """
    if (settings.OPENAI_API_KEY or "").strip():
        try:
            return _openai_generate(req)
        except OpenAIGenerationError:
            raise
        except ImportError:
            logger.warning("openai package missing; install openai>=1.40")
            raise OpenAIGenerationError(
                'Install the OpenAI SDK: pip install "openai>=1.40"'
            ) from None
        except Exception as e:
            logger.exception("OpenAI generation failed")
            raise OpenAIGenerationError(
                "Unexpected error during AI generation. Check server logs."
            ) from e
    return _stub_generate(req)
