import asyncio
import base64
import io
import logging
import os
import random
import re
import secrets
import string
import uuid
from contextlib import suppress
from datetime import datetime, timezone, timedelta
from html import escape
from pathlib import Path
from typing import List, Optional, Literal

from dotenv import load_dotenv
from fastapi import FastAPI, APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from pymongo import ASCENDING, DESCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from quiz_data import EXAMPLE_QUESTIONS, DEFAULT_PASS_PCT, bad_list_ideas  # noqa: E402
from quiz_templates import QUIZ_TEMPLATES, CATEGORIES as TEMPLATE_CATEGORIES  # noqa: E402
from demo_data import DEMO_MEMBERS, DEMO_PENDING_INVITE, DEMO_EMAIL_DOMAIN  # noqa: E402
from santa_ai import judge_gift  # noqa: E402
from mailer import send_email  # noqa: E402

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

INDEXES: dict[str, list[IndexModel]] = {
    "users": [IndexModel([("id", ASCENDING)], name="id", unique=True),
              IndexModel([("email", ASCENDING)], name="email", unique=True)],
    "sessions": [IndexModel([("token", ASCENDING)], name="token", unique=True)],
    "groups": [IndexModel([("id", ASCENDING)], name="id", unique=True),
               IndexModel([("invite_code", ASCENDING)], name="invite_code", unique=True),
               IndexModel([("organiser_id", ASCENDING), ("demo", ASCENDING)], name="organiser_demo")],
    "memberships": [IndexModel([("group_id", ASCENDING), ("user_id", ASCENDING)], name="group_user", unique=True),
                    IndexModel([("user_id", ASCENDING)], name="user")],
    "invites": [IndexModel([("group_id", ASCENDING), ("email", ASCENDING)], name="group_email", unique=True),
                IndexModel([("id", ASCENDING)], name="id")],
    "quiz_results": [IndexModel([("group_id", ASCENDING), ("user_id", ASCENDING)], name="group_user", unique=True),
                     IndexModel([("user_id", ASCENDING)], name="user")],
    "assignments": [IndexModel([("group_id", ASCENDING), ("santa_id", ASCENDING)], name="group_santa", unique=True)],
    "wishes": [IndexModel([("user_id", ASCENDING), ("created_at", ASCENDING)], name="user_created"),
               IndexModel([("id", ASCENDING)], name="id")],
    "verdicts": [IndexModel([("user_id", ASCENDING), ("created_at", DESCENDING)], name="user_created")],
    "reminders": [IndexModel([("group_id", ASCENDING), ("target", ASCENDING), ("kind", ASCENDING)], name="target_kind")],
}


async def ensure_indexes() -> None:
    # One-off migration: the pre-per-group schema had a UNIQUE index on quiz_results.user_id,
    # which now needs to be replaced with the composite (group_id, user_id) unique index.
    # This drops the stale *index only* (no data), and only runs once per process start.
    try:
        info = await db.quiz_results.index_information()
        if "user" in info and info["user"].get("unique") and info["user"].get("key") == [("user_id", 1)]:
            await db.quiz_results.drop_index("user")
            logger.info("migrated: dropped legacy unique quiz_results.user_id index")
    except Exception as exc:  # noqa: BLE001
        logger.warning("quiz_results index migration skipped: %s", exc)
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:  # noqa: BLE001
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


app = FastAPI()
api = APIRouter(prefix="/api")

CURRENCIES = {"INR": "₹", "USD": "$", "GBP": "£", "EUR": "€"}
REMINDER_COOLDOWN = timedelta(minutes=10)
MIN_DRAW_MEMBERS = 3


def now() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    return dt.isoformat()


def new_id() -> str:
    return str(uuid.uuid4())


def initials(name: str) -> str:
    parts = [p for p in re.split(r"\s+", name.strip()) if p]
    if not parts:
        return "?"
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()


def public_user(u: dict) -> dict:
    return {"id": u["id"], "name": u["name"], "email": u["email"], "initials": initials(u["name"])}


def app_origin(request: Request) -> str:
    host = request.headers.get("x-forwarded-host") or request.headers.get("host") or ""
    host = host.split(",")[0].strip()
    return f"https://{host}" if host else ""


# ---------------------------------------------------------------- auth
class SignInIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    email: EmailStr


async def current_user(authorization: Optional[str] = Header(None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(401, "Please sign in first")
    token = authorization.split(" ", 1)[1].strip()
    sess = await db.sessions.find_one({"token": token}, {"_id": 0})
    if not sess or datetime.fromisoformat(sess["expires_at"]) < now():
        raise HTTPException(401, "Your session has expired. Please sign in again")
    user = await db.users.find_one({"id": sess["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(401, "Account not found")
    return user


@api.get("/")
async def root():
    return {"message": "Ho ho ho"}


@api.post("/auth/signin")
async def signin(body: SignInIn):
    email = body.email.lower().strip()
    name = body.name.strip()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        user = {"id": new_id(), "name": name, "email": email, "created_at": iso(now()), "demo": False}
        await db.users.insert_one(dict(user))
    elif user.get("name") != name:
        await db.users.update_one({"id": user["id"]}, {"$set": {"name": name}})
        user["name"] = name
    token = secrets.token_urlsafe(32)
    await db.sessions.insert_one({"token": token, "user_id": user["id"], "created_at": iso(now()),
                                  "expires_at": iso(now() + timedelta(days=30))})
    # link any pending invites for this email
    return {"token": token, "user": public_user(user)}


@api.get("/auth/me")
async def me(user=Depends(current_user)):
    return public_user(user)


@api.post("/auth/signout")
async def signout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.lower().startswith("bearer "):
        await db.sessions.delete_one({"token": authorization.split(" ", 1)[1].strip()})
    return {"ok": True}


# ---------------------------------------------------------------- quiz (per-group, written by the leader)
MIN_QUESTIONS = 3
MAX_QUESTIONS = 10
MIN_ANSWERS = 2
MAX_ANSWERS = 4


class QuizAnswerIn(BaseModel):
    text: str = Field(min_length=1, max_length=120)
    score: Literal[0, 1, 2]


class QuizQuestionIn(BaseModel):
    text: str = Field(min_length=1, max_length=160)
    answers: List[QuizAnswerIn]


class QuizSaveIn(BaseModel):
    questions: List[QuizQuestionIn]
    pass_pct: int = Field(ge=10, le=95, default=DEFAULT_PASS_PCT)


class QuizSubmitIn(BaseModel):
    answers: List[str]  # answer ids, one per question in order


def _validate_quiz_shape(questions: list) -> None:
    if not (MIN_QUESTIONS <= len(questions) <= MAX_QUESTIONS):
        raise HTTPException(400, f"A quiz has between {MIN_QUESTIONS} and {MAX_QUESTIONS} questions")
    for i, q in enumerate(questions, start=1):
        if not (MIN_ANSWERS <= len(q.answers) <= MAX_ANSWERS):
            raise HTTPException(400, f"Each question needs {MIN_ANSWERS}–{MAX_ANSWERS} answers")
        scores = [int(a.score) for a in q.answers]
        if 2 not in scores:
            raise HTTPException(400,
                f"Question {i}: Add at least one Nice answer so it's possible to be good.")
        if not any(s in (0, 1) for s in scores):
            raise HTTPException(400,
                f"Question {i}: Add at least one Meh or Naughty answer.")


def _normalise_quiz(body: QuizSaveIn) -> dict:
    """Store the quiz with stable ids so submissions can reference them."""
    _validate_quiz_shape(body.questions)
    questions = []
    for qi in body.questions:
        answers = [{"id": new_id(), "text": a.text.strip(), "score": int(a.score)} for a in qi.answers]
        questions.append({"id": new_id(), "text": qi.text.strip(), "answers": answers})
    return {"questions": questions, "pass_pct": int(body.pass_pct), "published": False,
            "locked": False, "updated_at": iso(now())}


def _quiz_max(quiz: dict) -> int:
    return sum(max(a["score"] for a in q["answers"]) for q in (quiz or {}).get("questions", []))


def _score_submission(quiz: dict, answer_ids: list[str]) -> tuple[int, int, str]:
    qs = quiz["questions"]
    if len(answer_ids) != len(qs):
        raise HTTPException(400, "Please answer every question")
    total = 0
    for q, chosen_id in zip(qs, answer_ids):
        ans = next((a for a in q["answers"] if a["id"] == chosen_id), None)
        if ans is None:
            raise HTTPException(400, "That answer doesn't match the question")
        total += int(ans["score"])
    maximum = _quiz_max(quiz)
    status = "good" if maximum and (total * 100) >= quiz["pass_pct"] * maximum else "bad"
    return total, maximum, status


def _member_view_quiz(quiz: dict, member_id: Optional[str] = None) -> dict:
    """Strip Santa's per-answer scoring before sending to members.

    When a member_id is supplied, the answers for each question are shuffled
    deterministically per (member, question) pair so the Nice answer isn't
    always first — but the member sees the same order every time they load
    the quiz. Tags are never exposed to members.
    """
    import hashlib
    questions_out = []
    for q in quiz["questions"]:
        answers = [{"id": a["id"], "text": a["text"]} for a in q["answers"]]
        if member_id:
            seed = int(hashlib.sha256(f"{member_id}:{q['id']}".encode()).hexdigest()[:12], 16)
            # Deterministic Fisher–Yates shuffle
            n = len(answers)
            for i in range(n - 1, 0, -1):
                seed = (seed * 1103515245 + 12345) & 0x7FFFFFFF
                j = seed % (i + 1)
                answers[i], answers[j] = answers[j], answers[i]
        questions_out.append({"id": q["id"], "text": q["text"], "answers": answers})
    return {"pass_pct": quiz["pass_pct"], "max": _quiz_max(quiz), "questions": questions_out}


def _leader_view_quiz(quiz: dict) -> dict:
    return {"pass_pct": quiz["pass_pct"], "max": _quiz_max(quiz),
            "published": bool(quiz.get("published")), "locked": bool(quiz.get("locked")),
            "updated_at": quiz.get("updated_at"),
            "questions": quiz["questions"]}


def quiz_result_public(r: Optional[dict]) -> Optional[dict]:
    if not r:
        return None
    return {"score": r["score"], "max": r["max"], "status": r["status"],
            "pass_pct": r.get("pass_pct"), "submitted_at": r["submitted_at"]}


EXAMPLE_QUIZ_RESPONSE = {
    "questions": [
        {"text": q["text"], "answers": [{"text": a["text"], "score": a["score"]} for a in q["answers"]]}
        for q in EXAMPLE_QUESTIONS
    ],
    "pass_pct": DEFAULT_PASS_PCT,
}


@api.get("/quiz/examples")
async def quiz_examples(user=Depends(current_user)):
    """Pre-fill payload for the 'Start from Santa's examples' button."""
    return EXAMPLE_QUIZ_RESPONSE


# ---------------------------------------------------------------- wishlist
class WishIn(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    note: str = Field(default="", max_length=200)


def wish_public(w: dict) -> dict:
    return {"id": w["id"], "title": w["title"], "note": w.get("note", ""), "created_at": w["created_at"]}


async def wishes_of(user_id: str) -> list:
    items = await db.wishes.find({"user_id": user_id}, {"_id": 0}).sort("created_at", 1).to_list(100)
    return [wish_public(w) for w in items]


@api.get("/wishlist")
async def wishlist_get(user=Depends(current_user)):
    return {"items": await wishes_of(user["id"])}


@api.post("/wishlist")
async def wishlist_add(body: WishIn, user=Depends(current_user)):
    if await db.wishes.count_documents({"user_id": user["id"]}) >= 20:
        raise HTTPException(400, "Twenty wishes is plenty, even for Santa")
    w = {"id": new_id(), "user_id": user["id"], "title": body.title.strip(), "note": body.note.strip(),
         "created_at": iso(now())}
    await db.wishes.insert_one(dict(w))
    return wish_public(w)


@api.delete("/wishlist/{wish_id}")
async def wishlist_delete(wish_id: str, user=Depends(current_user)):
    res = await db.wishes.delete_one({"id": wish_id, "user_id": user["id"]})
    if not res.deleted_count:
        raise HTTPException(404, "Wish not found")
    return {"ok": True}


# ---------------------------------------------------------------- groups
class GroupIn(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    budget: float = Field(gt=0, le=1_000_000)
    currency: Literal["INR", "USD", "GBP", "EUR"] = "INR"
    exchange_date: str = Field(min_length=8, max_length=10)  # YYYY-MM-DD


class JoinIn(BaseModel):
    code: str


class InviteIn(BaseModel):
    emails: List[EmailStr]


class RemindIn(BaseModel):
    kind: Literal["join", "quiz", "wishlist"]
    target_id: str  # user id (quiz/wishlist) or invite id (join)


class DrawIn(BaseModel):
    force: bool = False


def make_code() -> str:
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    return "".join(random.choice(alphabet) for _ in range(6))


async def unique_code() -> str:
    for _ in range(20):
        c = make_code()
        if not await db.groups.find_one({"invite_code": c}):
            return c
    raise HTTPException(500, "Could not create an invite code")


async def get_group_for_member(group_id: str, user: dict) -> dict:
    g = await db.groups.find_one({"id": group_id}, {"_id": 0})
    if not g:
        raise HTTPException(404, "Group not found")
    # Demo groups are private to the person who created them.
    if g.get("demo") and g["organiser_id"] != user["id"]:
        raise HTTPException(404, "Group not found")
    if not await db.memberships.find_one({"group_id": group_id, "user_id": user["id"]}):
        raise HTTPException(403, "You're not in this group")
    return g


async def get_group_for_organiser(group_id: str, user: dict) -> dict:
    g = await get_group_for_member(group_id, user)
    if g["organiser_id"] != user["id"]:
        raise HTTPException(403, "Only the organiser can do that")
    return g


def group_public(g: dict) -> dict:
    quiz = (g or {}).get("quiz") or {}
    return {"id": g["id"], "name": g["name"], "budget": g["budget"], "currency": g["currency"],
            "currency_symbol": CURRENCIES.get(g["currency"], ""), "exchange_date": g["exchange_date"],
            "invite_code": g["invite_code"], "organiser_id": g["organiser_id"], "demo": g.get("demo", False),
            "drawn": bool(g.get("drawn_at")), "drawn_at": g.get("drawn_at"), "created_at": g["created_at"],
            "quiz_published": bool(quiz.get("published")),
            "quiz_locked": bool(quiz.get("locked")),
            "quiz_question_count": len(quiz.get("questions", [])),
            "quiz_pass_pct": quiz.get("pass_pct"),
            "quiz_max": _quiz_max(quiz) if quiz else 0}


async def members_of(group_id: str) -> list:
    g = await db.groups.find_one({"id": group_id}, {"_id": 0}) or {}
    organiser_id = g.get("organiser_id")
    mems = await db.memberships.find({"group_id": group_id}, {"_id": 0}).sort("joined_at", 1).to_list(500)
    ids = [m["user_id"] for m in mems]
    users = {u["id"]: u for u in await db.users.find({"id": {"$in": ids}}, {"_id": 0}).to_list(500)}
    quizzes = {q["user_id"]: q for q in
               await db.quiz_results.find({"group_id": group_id, "user_id": {"$in": ids}}, {"_id": 0}).to_list(500)}
    wish_counts = {}
    async for row in db.wishes.aggregate([{"$match": {"user_id": {"$in": ids}}},
                                          {"$group": {"_id": "$user_id", "n": {"$sum": 1}}}]):
        wish_counts[row["_id"]] = row["n"]
    out = []
    for m in mems:
        u = users.get(m["user_id"])
        if not u:
            continue
        is_leader = u["id"] == organiser_id or m.get("role") == "organiser"
        q = quizzes.get(u["id"]) if not is_leader else None
        out.append({"id": u["id"], "name": u["name"], "initials": initials(u["name"]),
                    "role": m.get("role", "member"), "demo": u.get("demo", False),
                    "is_leader": is_leader,
                    "quiz_taken": True if is_leader else bool(q),
                    "quiz_score": None if is_leader else (q["score"] if q else None),
                    "quiz_max": None if is_leader else (q["max"] if q else None),
                    "quiz_status": "quizmaster" if is_leader else (q["status"] if q else None),
                    "wish_count": wish_counts.get(u["id"], 0), "joined_at": m["joined_at"]})
    return out


@api.post("/groups")
async def group_create(body: GroupIn, user=Depends(current_user)):
    try:
        datetime.strptime(body.exchange_date, "%Y-%m-%d")
    except ValueError:
        raise HTTPException(400, "Please pick an exchange date")
    g = {"id": new_id(), "name": body.name.strip(), "budget": round(body.budget, 2), "currency": body.currency,
         "exchange_date": body.exchange_date, "invite_code": await unique_code(), "organiser_id": user["id"],
         "demo": False, "drawn_at": None, "created_at": iso(now())}
    await db.groups.insert_one(dict(g))
    await db.memberships.insert_one({"group_id": g["id"], "user_id": user["id"], "role": "organiser",
                                     "joined_at": iso(now())})
    return group_public(g)


@api.get("/groups")
async def group_list(user=Depends(current_user)):
    mems = await db.memberships.find({"user_id": user["id"]}, {"_id": 0}).to_list(200)
    gids = [m["group_id"] for m in mems]
    groups = await db.groups.find({"id": {"$in": gids}}, {"_id": 0}).sort("created_at", -1).to_list(200)
    # Never list someone else's demo group.
    groups = [g for g in groups if not g.get("demo") or g["organiser_id"] == user["id"]]
    counts = {c["_id"]: c["n"] async for c in db.memberships.aggregate(
        [{"$match": {"group_id": {"$in": gids}}}, {"$group": {"_id": "$group_id", "n": {"$sum": 1}}}])}
    my_results = {r["group_id"]: r for r in await db.quiz_results.find(
        {"group_id": {"$in": gids}, "user_id": user["id"]},
        {"_id": 0, "group_id": 1, "status": 1, "score": 1, "max": 1}).to_list(200)}
    out = []
    for g in groups:
        gp = group_public(g)
        gp["member_count"] = counts.get(g["id"], 0)
        gp["is_organiser"] = g["organiser_id"] == user["id"]
        q = None if gp["is_organiser"] else my_results.get(g["id"])
        gp["my_quiz"] = {"status": q.get("status"), "score": q.get("score"), "max": q.get("max")} if q else None
        out.append(gp)
    has_demo = any(g.get("demo") for g in groups)
    return {"groups": out, "demo_unlocked": bool(user.get("demo_unlocked")) or has_demo}


@api.post("/demo/unlock")
async def demo_unlock(user=Depends(current_user)):
    """Opened /groups?demo=1: remember it so the demo card keeps showing for this person."""
    await db.users.update_one({"id": user["id"]}, {"$set": {"demo_unlocked": True}})
    return {"demo_unlocked": True}


@api.get("/groups/code/{code}")
async def group_by_code(code: str):
    g = await db.groups.find_one({"invite_code": code.strip().upper()}, {"_id": 0})
    # Demo invite codes behave like unknown codes for everyone (demo groups are private).
    if not g or g.get("demo"):
        raise HTTPException(404, "That code doesn't match any group. Check for typos?")
    org = await db.users.find_one({"id": g["organiser_id"]}, {"_id": 0})
    return {"id": g["id"], "name": g["name"], "organiser_name": org["name"] if org else "",
            "member_count": await db.memberships.count_documents({"group_id": g["id"]}),
            "budget": g["budget"], "currency": g["currency"], "currency_symbol": CURRENCIES.get(g["currency"], ""),
            "exchange_date": g["exchange_date"], "drawn": bool(g.get("drawn_at")), "demo": g.get("demo", False)}


@api.post("/groups/join")
async def group_join(body: JoinIn, user=Depends(current_user)):
    g = await db.groups.find_one({"invite_code": body.code.strip().upper()}, {"_id": 0})
    if not g:
        raise HTTPException(404, "That code doesn't match any group. Check for typos?")
    if g.get("demo") and g["organiser_id"] != user["id"]:
        raise HTTPException(404, "That code doesn't match any group. Check for typos?")
    existing = await db.memberships.find_one({"group_id": g["id"], "user_id": user["id"]})
    if existing:
        return {"group_id": g["id"], "already": True}
    if g.get("drawn_at"):
        raise HTTPException(409, "Names have already been drawn for this group. Ask the organiser nicely")
    await db.memberships.insert_one({"group_id": g["id"], "user_id": user["id"], "role": "member",
                                     "joined_at": iso(now())})
    await db.invites.update_one({"group_id": g["id"], "email": user["email"]},
                                {"$set": {"joined": True, "joined_user_id": user["id"]}})
    return {"group_id": g["id"], "already": False}


@api.get("/groups/{group_id}")
async def group_detail(group_id: str, user=Depends(current_user)):
    g = await get_group_for_member(group_id, user)
    members = await members_of(group_id)
    is_org = g["organiser_id"] == user["id"]
    data = group_public(g)
    data["members"] = members
    data["is_organiser"] = is_org
    data["min_members"] = MIN_DRAW_MEMBERS
    data["has_match"] = bool(await db.assignments.find_one({"group_id": group_id, "santa_id": user["id"]}))
    if is_org:
        invites = await db.invites.find({"group_id": group_id}, {"_id": 0}).sort("created_at", 1).to_list(500)
        reminders = await db.reminders.find({"group_id": group_id}, {"_id": 0}).to_list(2000)
        last = {}
        for r in reminders:
            k = f"{r['kind']}:{r['target']}"
            if k not in last or r["sent_at"] > last[k]:
                last[k] = r["sent_at"]
        data["invites"] = [{"id": i["id"], "email": i["email"], "joined": i.get("joined", False),
                            "demo": i.get("demo", False), "created_at": i["created_at"]} for i in invites]
        data["last_reminders"] = last
    return data


@api.get("/groups/{group_id}/quiz")
async def quiz_get(group_id: str, user=Depends(current_user)):
    """Leader sees the full quiz with scores; members see it without per-answer scoring, only after publish."""
    g = await get_group_for_member(group_id, user)
    is_leader = g["organiser_id"] == user["id"]
    quiz = (g or {}).get("quiz") or {}
    if is_leader:
        return {"is_leader": True, "has_quiz": bool(quiz.get("questions")),
                "quiz": _leader_view_quiz(quiz) if quiz.get("questions") else None,
                "example": EXAMPLE_QUIZ_RESPONSE}
    if not quiz.get("published"):
        return {"is_leader": False, "has_quiz": False, "quiz": None}
    submitted = await db.quiz_results.find_one({"group_id": group_id, "user_id": user["id"]}, {"_id": 0})
    return {"is_leader": False, "has_quiz": True, "quiz": _member_view_quiz(quiz, user["id"]),
            "my_result": quiz_result_public(submitted)}


@api.get("/quiz-templates")
async def quiz_templates(user=Depends(current_user)):
    """Seed library of question templates used by the leader's builder."""
    return {"categories": TEMPLATE_CATEGORIES, "templates": QUIZ_TEMPLATES}


@api.put("/groups/{group_id}/quiz")
async def quiz_save(group_id: str, body: QuizSaveIn, user=Depends(current_user)):
    g = await get_group_for_organiser(group_id, user)
    if g.get("drawn_at"):
        raise HTTPException(409, "Names are already drawn, so the quiz is final")
    existing = (g or {}).get("quiz") or {}
    if existing.get("locked"):
        raise HTTPException(409, "Someone's already taken this quiz, so it's locked")
    quiz = _normalise_quiz(body)
    # Preserve 'published' and 'locked' from prior state; a save is a draft/edit.
    quiz["published"] = bool(existing.get("published"))
    quiz["locked"] = bool(existing.get("locked"))
    quiz["created_at"] = existing.get("created_at") or iso(now())
    await db.groups.update_one({"id": group_id}, {"$set": {"quiz": quiz}})
    return {"ok": True, "quiz": _leader_view_quiz(quiz)}


@api.post("/groups/{group_id}/quiz/publish")
async def quiz_publish(group_id: str, user=Depends(current_user)):
    g = await get_group_for_organiser(group_id, user)
    quiz = (g or {}).get("quiz") or {}
    if not quiz.get("questions"):
        raise HTTPException(400, "Write at least one question before publishing")
    if quiz.get("published"):
        return {"ok": True, "quiz": _leader_view_quiz(quiz), "already": True}
    quiz["published"] = True
    quiz["published_at"] = iso(now())
    await db.groups.update_one({"id": group_id}, {"$set": {"quiz": quiz}})
    return {"ok": True, "quiz": _leader_view_quiz(quiz)}


@api.post("/groups/{group_id}/quiz/submit")
async def quiz_do_submit(group_id: str, body: QuizSubmitIn, user=Depends(current_user)):
    g = await get_group_for_member(group_id, user)
    if g["organiser_id"] == user["id"]:
        raise HTTPException(400, "The Quizmaster doesn't take their own quiz")
    quiz = (g or {}).get("quiz") or {}
    if not quiz.get("published"):
        raise HTTPException(400, "The Quizmaster hasn't published the quiz yet")
    if g.get("drawn_at"):
        raise HTTPException(409, "Names are already drawn, so the quiz is closed")
    if await db.quiz_results.find_one({"group_id": group_id, "user_id": user["id"]}):
        raise HTTPException(409, "Santa only checks once. Your answers are already sealed")
    score, maximum, status = _score_submission(quiz, body.answers)
    doc = {"group_id": group_id, "user_id": user["id"], "answers": body.answers,
           "score": score, "max": maximum, "pass_pct": quiz["pass_pct"], "status": status,
           "submitted_at": iso(now())}
    await db.quiz_results.insert_one(dict(doc))
    # Lock the quiz once anyone submits so the leader can no longer edit its questions.
    await db.groups.update_one({"id": group_id, "quiz.locked": False},
                                {"$set": {"quiz.locked": True}})
    return {"result": quiz_result_public(doc)}


@api.get("/groups/{group_id}/quiz/me")
async def quiz_mine(group_id: str, user=Depends(current_user)):
    await get_group_for_member(group_id, user)
    r = await db.quiz_results.find_one({"group_id": group_id, "user_id": user["id"]}, {"_id": 0})
    return {"result": quiz_result_public(r)}


@api.get("/groups/{group_id}/santas-list")
async def santas_list(group_id: str, user=Depends(current_user)):
    g = await get_group_for_member(group_id, user)
    members = await members_of(group_id)
    quiz = (g or {}).get("quiz") or {}
    max_score = _quiz_max(quiz) if quiz else 0
    good = [{"id": m["id"], "name": m["name"], "score": m["quiz_score"], "max": m["quiz_max"]}
            for m in members if m["quiz_status"] == "good"]
    bad = [{"id": m["id"], "name": m["name"], "score": m["quiz_score"], "max": m["quiz_max"]}
           for m in members if m["quiz_status"] == "bad"]
    quizmaster = [{"id": m["id"], "name": m["name"]} for m in members if m["is_leader"]]
    pending = [{"id": m["id"], "name": m["name"]}
               for m in members if not m["is_leader"] and not m["quiz_taken"]]
    good.sort(key=lambda x: -(x["score"] or 0))
    bad.sort(key=lambda x: -(x["score"] or 0))
    return {"group": group_public(g), "good": good, "bad": bad, "quizmaster": quizmaster,
            "pending": pending, "max": max_score, "pass_pct": quiz.get("pass_pct") if quiz else None,
            "quiz_published": bool(quiz.get("published")) if quiz else False}


@api.post("/groups/{group_id}/invites")
async def invites_add(group_id: str, body: InviteIn, request: Request, user=Depends(current_user)):
    g = await get_group_for_organiser(group_id, user)
    if g.get("drawn_at"):
        raise HTTPException(409, "Names are already drawn, so new people can't join")
    emails = list(dict.fromkeys(e.lower().strip() for e in body.emails))[:30]
    added, already_member, sent, failed = [], [], 0, 0
    for e in emails:
        u = await db.users.find_one({"email": e}, {"_id": 0})
        if u and await db.memberships.find_one({"group_id": group_id, "user_id": u["id"]}):
            already_member.append(e)
            continue
        if await db.invites.find_one({"group_id": group_id, "email": e}):
            continue
        inv = {"id": new_id(), "group_id": group_id, "email": e, "joined": False, "demo": False,
               "created_at": iso(now()), "invited_by": user["id"]}
        await db.invites.insert_one(dict(inv))
        added.append(e)
        try:
            await _send_reminder(request, g, user, "join", inv["id"], e, None)
            sent += 1
        except HTTPException as ex:
            logger.warning("invite email failed for %s: %s", e, ex.detail)
            failed += 1
    return {"added": added, "already_member": already_member, "emails_sent": sent, "emails_failed": failed}


@api.delete("/groups/{group_id}/invites/{invite_id}")
async def invites_delete(group_id: str, invite_id: str, user=Depends(current_user)):
    await get_group_for_organiser(group_id, user)
    await db.invites.delete_one({"group_id": group_id, "id": invite_id})
    return {"ok": True}


def _email_html(origin: str, heading: str, body_lines: list[str], cta_label: str, cta_path: str) -> str:
    paras = "".join(f'<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#3A0A12">{escape(l)}</p>'
                    for l in body_lines)
    link = f"{origin}{cta_path}"
    return (
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#5A0B16;padding:28px 0">'
        '<tr><td align="center">'
        '<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;'
        'background:#FBF4EA;border-radius:18px;border:2px dashed #E8B64C">'
        '<tr><td style="padding:30px 30px 8px;font-family:Georgia,serif">'
        f'<p style="margin:0 0 6px;font-family:Courier New,monospace;font-size:12px;letter-spacing:2px;color:#1F4A33">SECRET SANTA</p>'
        f'<h1 style="margin:0 0 18px;font-size:26px;color:#5A0B16">{escape(heading)}</h1>'
        f'{paras}'
        f'<p style="margin:22px 0 26px"><a href="{escape(link)}" style="display:inline-block;background:#C41E3A;'
        f'color:#FBF4EA;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">{escape(cta_label)}</a></p>'
        '<p style="margin:0 0 24px;font-size:12px;color:#5A0B16">Sent by Secret Santa on behalf of your group organiser. '
        'We never ask for passwords or payment details by email.</p>'
        '</td></tr></table></td></tr></table>'
    )


async def _send_reminder(request: Request, g: dict, organiser: dict, kind: str, target: str, email: str,
                         name: Optional[str]) -> str:
    last = await db.reminders.find_one({"group_id": g["id"], "target": target, "kind": kind},
                                       {"_id": 0}, sort=[("sent_at", -1)])
    if last and datetime.fromisoformat(last["sent_at"]) > now() - REMINDER_COOLDOWN:
        raise HTTPException(429, "Already nudged in the last 10 minutes. Give them a moment")
    origin = app_origin(request)
    gname, oname = g["name"], organiser["name"]
    hi = f"Hi {name}!" if name else "Hi there!"
    if kind == "join":
        subject = f"{oname} invited you to the {gname} Secret Santa"
        html = _email_html(origin, "You're invited to Secret Santa",
                           [hi, f"{oname} has started a Secret Santa for {gname} and saved you a stocking.",
                            f"Your invite code is {g['invite_code']}. Join, take the group's quiz and "
                            "write a wishlist before the names are drawn."],
                           "Join the group", f"/join/{g['invite_code']}")
    elif kind == "quiz":
        subject = f"Santa is waiting on your quiz ({gname})"
        html = _email_html(origin, "Santa's list isn't finished",
                           [hi, f"Everyone in {gname} is taking {oname}'s quiz before Santa draws names.",
                            "It takes a minute. Answer honestly: he knows about the biscuit."],
                           "Take the quiz", f"/groups/{g['id']}/quiz")
    else:
        subject = f"Your Secret Santa needs a hint ({gname})"
        html = _email_html(origin, "Your wishlist is looking empty",
                           [hi, f"Somebody in {gname} is about to buy you a present.",
                            "Add a few wishes so they don't panic-buy a candle. Only your Secret Santa will see them."],
                           "Write my wishlist", "/wishlist")
    email_id = await send_email(to=email, subject=subject, html=html)
    await db.reminders.insert_one({"group_id": g["id"], "target": target, "kind": kind, "sent_at": iso(now()),
                                   "by": organiser["id"], "email_id": email_id})
    return email_id or ""


@api.post("/groups/{group_id}/remind")
async def remind(group_id: str, body: RemindIn, request: Request, user=Depends(current_user)):
    g = await get_group_for_organiser(group_id, user)
    if body.kind == "join":
        inv = await db.invites.find_one({"group_id": group_id, "id": body.target_id}, {"_id": 0})
        if not inv:
            raise HTTPException(404, "Invite not found")
        if inv.get("joined"):
            raise HTTPException(409, "They've already joined")
        if inv.get("demo"):
            raise HTTPException(422, "This is a demo invite with no real inbox, so no email was sent")
        await _send_reminder(request, g, user, "join", inv["id"], inv["email"], None)
        return {"ok": True, "to": inv["email"]}
    if not await db.memberships.find_one({"group_id": group_id, "user_id": body.target_id}):
        raise HTTPException(404, "Member not found")
    target = await db.users.find_one({"id": body.target_id}, {"_id": 0})
    if body.kind == "quiz" and await db.quiz_results.find_one({"group_id": group_id, "user_id": target["id"]}):
        raise HTTPException(409, "They've already taken the quiz")
    if body.kind == "wishlist" and await db.wishes.find_one({"user_id": target["id"]}):
        raise HTTPException(409, "Their wishlist already has wishes")
    if target.get("demo"):
        raise HTTPException(422, f"{target['name']} is a demo member with no real inbox, so no email was sent")
    await _send_reminder(request, g, user, body.kind, target["id"], target["email"], target["name"])
    return {"ok": True, "to": target["name"]}


def derangement_cycle(ids: list[str]) -> dict:
    """Random single cycle: everyone gives to the next person; nobody draws themselves."""
    order = ids[:]
    random.SystemRandom().shuffle(order)
    return {order[i]: order[(i + 1) % len(order)] for i in range(len(order))}


@api.post("/groups/{group_id}/draw")
async def draw(group_id: str, body: DrawIn, user=Depends(current_user)):
    g = await get_group_for_organiser(group_id, user)
    if g.get("drawn_at"):
        raise HTTPException(409, "Names have already been drawn")
    if not (g.get("quiz") or {}).get("published"):
        raise HTTPException(409, "Publish the quiz first — Santa is still waiting")
    members = await members_of(group_id)
    if len(members) < MIN_DRAW_MEMBERS:
        raise HTTPException(400, f"You need at least {MIN_DRAW_MEMBERS} people for a proper Secret Santa")
    missing = [m for m in members if not m["is_leader"] and not m["quiz_taken"]]
    if missing and not body.force:
        raise HTTPException(409, f"{len(missing)} still need to take the quiz")
    # lock the group first so a double tap can't draw twice
    res = await db.groups.update_one({"id": group_id, "drawn_at": None}, {"$set": {"drawn_at": iso(now()),
                                                                                 "drawn_by": user["id"]}})
    if not res.modified_count:
        raise HTTPException(409, "Names have already been drawn")
    # Freeze the quiz: no further edits, late submissions won't count for this group's list view
    await db.groups.update_one({"id": group_id}, {"$set": {"quiz.locked": True}})
    pairs = derangement_cycle([m["id"] for m in members])
    by_id = {m["id"]: m for m in members}
    docs = []
    for santa, rec in pairs.items():
        r = by_id[rec]
        # leader = quizmaster = good; anyone missing (and force-drawn) also counts as good
        if r["is_leader"] or not r["quiz_taken"]:
            status, score, maximum = "good", None, None
        else:
            status, score, maximum = r["quiz_status"], r["quiz_score"], r["quiz_max"]
        docs.append({"group_id": group_id, "santa_id": santa, "recipient_id": rec,
                     "recipient_status": status, "recipient_score": score, "recipient_max": maximum,
                     "recipient_is_leader": r["is_leader"],
                     "waved_through": not r["is_leader"] and not r["quiz_taken"], "created_at": iso(now())})
    await db.assignments.insert_many(docs)
    # NOTE: the response never includes the pairs
    return {"ok": True, "drawn": True, "members": len(members), "waved_through": len(missing)}


@api.get("/groups/{group_id}/my-match")
async def my_match(group_id: str, user=Depends(current_user)):
    g = await get_group_for_member(group_id, user)
    if not g.get("drawn_at"):
        return {"drawn": False, "group": group_public(g)}
    a = await db.assignments.find_one({"group_id": group_id, "santa_id": user["id"]}, {"_id": 0})
    if not a:
        return {"drawn": True, "match": None, "group": group_public(g)}
    rec = await db.users.find_one({"id": a["recipient_id"]}, {"_id": 0})
    match = {"id": rec["id"], "name": rec["name"], "initials": initials(rec["name"]), "status": a["recipient_status"],
             "score": a["recipient_score"], "max": a.get("recipient_max"),
             "is_leader": a.get("recipient_is_leader", False),
             "waved_through": a.get("waved_through", False)}
    # Badge status uses the SAME logic as Santa's list (members_of quiz_status):
    # organiser -> "quizmaster", quiz taken -> "good"/"bad", otherwise "pending". Never defaults to good.
    mem = next((m for m in await members_of(group_id) if m["id"] == rec["id"]), None)
    if rec["id"] == g.get("organiser_id") or (mem and mem["is_leader"]):
        match["list_status"] = "quizmaster"
    elif mem and mem["quiz_status"] in ("good", "bad"):
        match["list_status"] = mem["quiz_status"]
    else:
        match["list_status"] = "pending"
    # Wishlist is visible to the assigned Santa for BOTH Good and Bad lists.
    # Good: it's the required source. Bad: it's optional, but still readable.
    match["wishlist"] = await wishes_of(rec["id"])
    match["ideas"] = [] if a["recipient_status"] == "good" else bad_list_ideas()
    # Claims this Santa has made against the recipient's wishes
    claims = await db.wish_claims.find(
        {"group_id": group_id, "santa_id": user["id"]}, {"_id": 0}
    ).to_list(100)
    match["claimed_wish_ids"] = [c["wish_id"] for c in claims]
    match["opened"] = bool(a.get("gift_opened_at"))
    return {"drawn": True, "match": match, "group": group_public(g)}


@api.post("/groups/{group_id}/gift-opened")
async def gift_opened(group_id: str, user=Depends(current_user)):
    """Record that this Santa has unwrapped their gift, so next visit it opens already revealed."""
    await get_group_for_member(group_id, user)
    a = await db.assignments.find_one({"group_id": group_id, "santa_id": user["id"]}, {"_id": 0})
    if not a:
        raise HTTPException(404, "No match found in this group")
    if not a.get("gift_opened_at"):
        await db.assignments.update_one(
            {"group_id": group_id, "santa_id": user["id"]},
            {"$set": {"gift_opened_at": datetime.now(timezone.utc).isoformat()}},
        )
    return {"ok": True, "opened": True}


# ---------------------------------------------------------------- wishlist claims ("I'll get this")
class ClaimIn(BaseModel):
    wish_id: str


async def _assert_santa_of(group_id: str, user: dict, wish_id: str) -> dict:
    """Confirm the user is the assigned Santa for the recipient who owns this wish."""
    a = await db.assignments.find_one(
        {"group_id": group_id, "santa_id": user["id"]}, {"_id": 0}
    )
    if not a:
        raise HTTPException(404, "No match found in this group")
    wish = await db.wishes.find_one({"id": wish_id}, {"_id": 0})
    if not wish:
        raise HTTPException(404, "Wish not found")
    if wish["user_id"] != a["recipient_id"]:
        raise HTTPException(403, "That wish isn't on your match's list")
    return a


@api.post("/groups/{group_id}/match/claim")
async def match_claim(group_id: str, body: ClaimIn, user=Depends(current_user)):
    await get_group_for_member(group_id, user)
    await _assert_santa_of(group_id, user, body.wish_id)
    doc = {"group_id": group_id, "santa_id": user["id"], "wish_id": body.wish_id,
           "created_at": iso(now())}
    await db.wish_claims.update_one(
        {"group_id": group_id, "santa_id": user["id"], "wish_id": body.wish_id},
        {"$setOnInsert": doc},
        upsert=True,
    )
    return {"ok": True, "claimed": True, "wish_id": body.wish_id}


@api.delete("/groups/{group_id}/match/claim/{wish_id}")
async def match_unclaim(group_id: str, wish_id: str, user=Depends(current_user)):
    await get_group_for_member(group_id, user)
    await _assert_santa_of(group_id, user, wish_id)
    await db.wish_claims.delete_one(
        {"group_id": group_id, "santa_id": user["id"], "wish_id": wish_id}
    )
    return {"ok": True, "claimed": False, "wish_id": wish_id}


# ---------------------------------------------------------------- demo
async def _seed_demo_members(g: dict, creator: dict) -> None:
    """Re-seeds the Design Team demo: adds seven demo members, fills their wishlists,
    and submits their quizzes against the group's example quiz."""
    quiz = (g or {}).get("quiz") or {}
    questions = quiz.get("questions", [])
    tag = creator["id"][:8]
    for i, m in enumerate(DEMO_MEMBERS):
        email = f"{m['name'].lower()}.{tag}@{DEMO_EMAIL_DOMAIN}"
        u = await db.users.find_one({"email": email}, {"_id": 0})
        if not u:
            u = {"id": new_id(), "name": m["name"], "email": email, "created_at": iso(now()), "demo": True}
            await db.users.insert_one(dict(u))
        await db.memberships.update_one(
            {"group_id": g["id"], "user_id": u["id"]},
            {"$setOnInsert": {"group_id": g["id"], "user_id": u["id"], "role": "member",
                              "joined_at": iso(now() + timedelta(seconds=i + 1))}}, upsert=True)
        await db.quiz_results.delete_many({"group_id": g["id"], "user_id": u["id"]})
        if questions:
            answer_ids = []
            total = 0
            for idx, q in zip(m["answers"], questions):
                idx = min(max(int(idx), 0), len(q["answers"]) - 1)
                chosen = q["answers"][idx]
                answer_ids.append(chosen["id"])
                total += int(chosen["score"])
            maximum = _quiz_max(quiz)
            status = "good" if maximum and (total * 100) >= quiz["pass_pct"] * maximum else "bad"
            await db.quiz_results.insert_one({
                "group_id": g["id"], "user_id": u["id"], "answers": answer_ids,
                "score": total, "max": maximum, "pass_pct": quiz["pass_pct"], "status": status,
                "submitted_at": iso(now()),
            })
        await db.wishes.delete_many({"user_id": u["id"]})
        for j, (title, note) in enumerate(m["wishes"]):
            await db.wishes.insert_one({"id": new_id(), "user_id": u["id"], "title": title, "note": note,
                                        "created_at": iso(now() + timedelta(seconds=j))})
    await db.invites.update_one(
        {"group_id": g["id"], "email": DEMO_PENDING_INVITE},
        {"$setOnInsert": {"id": new_id(), "group_id": g["id"], "email": DEMO_PENDING_INVITE, "joined": False,
                          "demo": True, "created_at": iso(now()), "invited_by": creator["id"]}}, upsert=True)


@api.post("/demo")
async def demo_start(user=Depends(current_user)):
    if not user.get("demo_unlocked"):
        await db.users.update_one({"id": user["id"]}, {"$set": {"demo_unlocked": True}})
    g = await db.groups.find_one({"organiser_id": user["id"], "demo": True}, {"_id": 0})
    if g:
        return group_public(g)
    exchange = now() + timedelta(days=21)
    # Build the example quiz up-front so seeded members can score against the same ids
    example_body = QuizSaveIn(
        questions=[QuizQuestionIn(text=q["text"], answers=[QuizAnswerIn(**a) for a in q["answers"]])
                   for q in EXAMPLE_QUESTIONS],
        pass_pct=DEFAULT_PASS_PCT,
    )
    quiz = _normalise_quiz(example_body)
    quiz["published"] = True
    quiz["published_at"] = iso(now())
    quiz["created_at"] = iso(now())
    g = {"id": new_id(), "name": "Design Team", "budget": 1000, "currency": "INR",
         "exchange_date": exchange.strftime("%Y-%m-%d"), "invite_code": await unique_code(),
         "organiser_id": user["id"], "demo": True, "drawn_at": None, "created_at": iso(now()),
         "quiz": quiz}
    await db.groups.insert_one(dict(g))
    await db.memberships.insert_one({"group_id": g["id"], "user_id": user["id"], "role": "organiser",
                                     "joined_at": iso(now())})
    await _seed_demo_members(g, user)
    # demo members have taken the quiz -> lock it so edits don't quietly re-score them
    await db.groups.update_one({"id": g["id"]}, {"$set": {"quiz.locked": True}})
    g = await db.groups.find_one({"id": g["id"]}, {"_id": 0})
    return group_public(g)


@api.post("/groups/{group_id}/reset-demo")
async def demo_reset(group_id: str, user=Depends(current_user)):
    g = await get_group_for_organiser(group_id, user)
    if not g.get("demo"):
        raise HTTPException(400, "Only the demo group can be reset")
    # narrowly scoped, explicit user action: wipe everything attached to THIS demo group only
    await db.assignments.delete_many({"group_id": group_id})
    await db.reminders.delete_many({"group_id": group_id})
    await db.quiz_results.delete_many({"group_id": group_id})
    # Re-publish the group's example quiz fresh
    example_body = QuizSaveIn(
        questions=[QuizQuestionIn(text=q["text"], answers=[QuizAnswerIn(**a) for a in q["answers"]])
                   for q in EXAMPLE_QUESTIONS],
        pass_pct=DEFAULT_PASS_PCT,
    )
    quiz = _normalise_quiz(example_body)
    quiz["published"] = True
    quiz["published_at"] = iso(now())
    quiz["locked"] = False
    await db.groups.update_one({"id": group_id},
                                {"$set": {"drawn_at": None, "drawn_by": None, "quiz": quiz}})
    # remove anyone who isn't the organiser or a seeded demo member
    mems = await db.memberships.find({"group_id": group_id}, {"_id": 0}).to_list(500)
    for m in mems:
        if m["user_id"] == user["id"]:
            continue
        u = await db.users.find_one({"id": m["user_id"]}, {"_id": 0})
        if not u or not u.get("demo"):
            await db.memberships.delete_one({"group_id": group_id, "user_id": m["user_id"]})
    await db.invites.delete_many({"group_id": group_id, "demo": {"$ne": True}})
    g = await db.groups.find_one({"id": group_id}, {"_id": 0})
    await _seed_demo_members(g, user)
    await db.groups.update_one({"id": group_id}, {"$set": {"quiz.locked": True}})
    return {"ok": True}


# ---------------------------------------------------------------- verdicts
CLUE_OPTIONS = ["Price tag still on", "Came in a gift bag", "Handwritten note", "Smells like a regift",
                "From my wishlist"]


class VerdictIn(BaseModel):
    description: str = Field(min_length=3, max_length=800)
    clues: List[str] = []
    image_base64: Optional[str] = None


def _thumb(image_b64: str) -> tuple[str, str]:
    """Returns (jpeg_b64_for_llm, small_thumb_b64)."""
    from PIL import Image
    raw = image_b64.split(",", 1)[1] if image_b64.startswith("data:") else image_b64
    data = base64.b64decode(raw)
    if len(data) > 8 * 1024 * 1024:
        raise HTTPException(413, "That photo is a bit big. Try one under 8 MB")
    try:
        im = Image.open(io.BytesIO(data))
        im = im.convert("RGB")
    except Exception:
        raise HTTPException(400, "Santa couldn't open that photo. Try a JPG or PNG")
    big = im.copy()
    big.thumbnail((1024, 1024))
    b1 = io.BytesIO()
    big.save(b1, "JPEG", quality=82)
    small = im.copy()
    small.thumbnail((360, 360))
    b2 = io.BytesIO()
    small.save(b2, "JPEG", quality=75)
    return base64.b64encode(b1.getvalue()).decode(), base64.b64encode(b2.getvalue()).decode()


def verdict_public(v: dict) -> dict:
    return {"id": v["id"], "description": v["description"], "clues": v["clues"], "score": v["score"],
            "headline": v["headline"], "reasoning": v["reasoning"], "sentence": v["sentence"],
            "photo": f"data:image/jpeg;base64,{v['thumb']}" if v.get("thumb") else None,
            "created_at": v["created_at"]}


SANTA_FAIL_MSG = "My elves dropped the scroll. Try again?"


@api.post("/verdicts")
async def verdict_create(body: VerdictIn, user=Depends(current_user)):
    """Always answers with JSON: {ok: true, ...verdict} or {ok: false, error, message}."""
    try:
        clues = [c for c in body.clues if c in CLUE_OPTIONS]
        llm_img, thumb = (None, None)
        if body.image_base64:
            try:
                llm_img, thumb = await asyncio.to_thread(_thumb, body.image_base64)
            except HTTPException as he:
                return JSONResponse({"ok": False, "error": "bad_photo", "message": he.detail}, status_code=200)
        try:
            result = await judge_gift(body.description, clues, llm_img)
        except Exception as e:  # noqa: BLE001
            logger.error("verdict LLM failed for user %s: %s", user["id"], e)
            return JSONResponse({"ok": False, "error": "santa_unavailable", "message": SANTA_FAIL_MSG}, status_code=200)
        v = {"id": new_id(), "user_id": user["id"], "description": body.description.strip(), "clues": clues,
             **result, "thumb": thumb, "created_at": iso(now())}
        await db.verdicts.insert_one(dict(v))
        return {"ok": True, **verdict_public(v)}
    except Exception as e:  # noqa: BLE001
        logger.exception("verdict endpoint crashed: %s", e)
        return JSONResponse({"ok": False, "error": "server_error", "message": SANTA_FAIL_MSG}, status_code=200)


@api.get("/verdicts")
async def verdict_list(user=Depends(current_user)):
    items = await db.verdicts.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"verdicts": [verdict_public(v) for v in items]}


@api.delete("/verdicts/{verdict_id}")
async def verdict_delete(verdict_id: str, user=Depends(current_user)):
    res = await db.verdicts.delete_one({"id": verdict_id, "user_id": user["id"]})
    if not res.deleted_count:
        raise HTTPException(404, "Verdict not found")
    return {"ok": True}


# ---------------------------------------------------------------- dashboard
@api.get("/me/overview")
async def overview(user=Depends(current_user)):
    return {"user": public_user(user),
            "wish_count": await db.wishes.count_documents({"user_id": user["id"]}),
            "verdict_count": await db.verdicts.count_documents({"user_id": user["id"]}),
            "group_count": await db.memberships.count_documents({"user_id": user["id"]})}


@app.get("/health")
async def health():
    return {"status": "ok"}


app.include_router(api)


@app.exception_handler(RequestValidationError)
async def on_validation_error(request: Request, exc: RequestValidationError):
    first = exc.errors()[0] if exc.errors() else {}
    field = ".".join(str(x) for x in first.get("loc", [])[1:])
    msg = "Describe the gift in a few more words." if field == "description" else "Something in that form doesn't look right."
    return JSONResponse({"ok": False, "detail": msg, "message": msg}, status_code=422)


@app.exception_handler(Exception)
async def on_unhandled(request: Request, exc: Exception):
    logger.exception("unhandled error on %s: %s", request.url.path, exc)
    return JSONResponse({"ok": False, "detail": "Something went wrong. Santa blames the elves.",
                         "message": "Something went wrong. Santa blames the elves."}, status_code=500)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def start_index_build():
    app.state.index_task = asyncio.create_task(ensure_indexes())


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
