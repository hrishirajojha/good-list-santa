"""Santa the judge: turns a gift description + clues into a JSON verdict."""
import asyncio
import json
import os
import time
import re
import uuid
import logging

from dotenv import load_dotenv
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

load_dotenv()
logger = logging.getLogger(__name__)

MODEL_PROVIDER = "anthropic"
MODEL_NAME = "claude-sonnet-4-6"

CLUES = {
    "Price tag still on": "lowers the score a little (they didn't even peel it off)",
    "Came in a gift bag": "neutral-to-slightly-lower (bags are the shortcut of wrapping)",
    "Handwritten note": "raises the score (effort and heart)",
    "Smells like a regift": "lowers the score (but be gracious about it)",
    "From my wishlist": "raises the score a lot (they actually listened)",
}

SYSTEM = """You are Santa, the very honest judge of an office Secret Santa.
You rate how much EFFORT went into a gift someone received from a colleague.
Tone: witty, warm office banter. Kind and funny, never mean, never personal, never about
body, money troubles, religion or identity. Short punchy lines, British-ish dry humour welcome.

Scoring guide (effort out of 10, integer):
- 9-10: thoughtful, personal, clearly from the wishlist or handmade with a note.
- 6-8: solid effort, decent wrapping, some thought.
- 3-5: functional, generic, last-minute energy.
- 0-2: regift with the tag on, petrol-station panic buy.
Clues shift the score:
{clues}

Reply with ONLY a JSON object, no markdown fences, no extra text:
{{"score": <int 0-10>,
  "headline": "<one line, max 9 words, e.g. 'Regifted, but with confidence.'>",
  "reasoning": "<exactly two sentences explaining the score, playful>",
  "sentence": "<a playful 'sentence' Santa hands down for the gift, lowercase, max 8 words, e.g. 'snacks for the January stand-up'>"}}
"""


LLM_TIMEOUT_SECONDS = 25


def _parse(text: str) -> dict:
    text = (text or "").strip()
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.I | re.M).strip()
    m = re.search(r"\{.*\}", text, re.S)
    if not m:
        raise ValueError("no json")
    data = json.loads(m.group(0))
    if not isinstance(data, dict):
        raise ValueError("not an object")
    score = int(round(float(data["score"])))
    score = max(0, min(10, score))
    headline = str(data.get("headline", "")).strip()
    reasoning = data.get("reasoning", "")
    if isinstance(reasoning, list):
        reasoning = " ".join(str(x) for x in reasoning)
    reasoning = str(reasoning).strip()
    sentence = str(data.get("sentence", "")).strip()
    if not headline or not reasoning or not sentence:
        raise ValueError("missing fields")
    return {"score": score, "headline": headline[:120], "reasoning": reasoning[:600], "sentence": sentence[:120]}


async def judge_gift(description: str, clues: list, image_b64: str | None = None) -> dict:
    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        raise RuntimeError("EMERGENT_LLM_KEY missing")
    clue_text = "\n".join(f"- {c}: {CLUES[c]}" for c in CLUES)
    picked = [c for c in clues if c in CLUES]
    prompt = (
        f"The gift, in the recipient's words: \"{description.strip()[:800]}\"\n"
        f"Clues ticked: {', '.join(picked) if picked else 'none'}.\n"
        + ("A photo of the gift is attached; use it as extra evidence.\n" if image_b64 else "")
        + "Deliver your verdict as JSON only."
    )
    last_err = None
    deadline = time.monotonic() + LLM_TIMEOUT_SECONDS
    for attempt in range(2):
        remaining = deadline - time.monotonic()
        if remaining < 4:
            break
        chat = LlmChat(
            api_key=key,
            session_id=f"verdict-{uuid.uuid4()}",
            system_message=SYSTEM.format(clues=clue_text),
        ).with_model(MODEL_PROVIDER, MODEL_NAME)
        msg = UserMessage(
            text=prompt if attempt == 0 else prompt + "\nIMPORTANT: reply with one valid JSON object only. No code fences, no extra words.",
            file_contents=[ImageContent(image_base64=image_b64)] if image_b64 else None,
        )
        try:
            reply = await asyncio.wait_for(chat.send_message(msg), timeout=remaining)
            return _parse(reply if isinstance(reply, str) else str(reply))
        except asyncio.TimeoutError:
            last_err = TimeoutError(f"LLM timed out after {LLM_TIMEOUT_SECONDS}s")
            logger.warning("verdict attempt %s timed out", attempt)
            break
        except Exception as e:  # noqa: BLE001
            last_err = e
            logger.warning(f"verdict attempt {attempt} failed: {e}")
    raise RuntimeError(f"Santa could not decide: {last_err}")
