"""POC: Santa verdict (LLM JSON, text + image) and reminder email send."""
import asyncio
import base64
import io
import os
import sys

from dotenv import load_dotenv

load_dotenv()
sys.path.insert(0, os.path.dirname(__file__))

from santa_ai import judge_gift  # noqa: E402
from mailer import send_email  # noqa: E402


async def main():
    ok = True
    r1 = await judge_gift("A scented candle, still with the £4.99 price tag, wrapped in yesterday's newspaper.",
                          ["Price tag still on", "Smells like a regift"], None)
    print("TEXT ONLY:", r1)
    ok &= isinstance(r1["score"], int) and len(r1["reasoning"]) > 10

    r2 = await judge_gift("A hand-knitted scarf in my team colours with a little card.",
                          ["Handwritten note", "From my wishlist"], None)
    print("GOOD GIFT:", r2)
    ok &= r2["score"] > r1["score"]

    from PIL import Image
    im = Image.open("/app/frontend/public/images/santa-original.png").convert("RGB")
    im.thumbnail((512, 512))
    buf = io.BytesIO(); im.save(buf, "JPEG", quality=80)
    r3 = await judge_gift("This framed photo of Santa himself.", ["Came in a gift bag"],
                          base64.b64encode(buf.getvalue()).decode())
    print("WITH IMAGE:", r3)

    eid = await send_email(to="delivered@resend.dev", subject="Secret Santa POC",
                           html="<table role='presentation'><tr><td><p>Ho ho, the reminder pipe works.</p>"
                                "<p style='font-size:12px'>Sent by Secret Santa.</p></td></tr></table>")
    print("EMAIL ID:", eid)
    ok &= bool(eid)
    print("ALL OK" if ok else "FAILED")


asyncio.run(main())
