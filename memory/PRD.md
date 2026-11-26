# Secret Santa — PRD

## Problem
Office Secret Santa web app, mobile-first, luxurious handmade Christmas scrapbook look (palette/fonts/textures supplied). Scroll-scrubbed snow-globe intro, groups + private draw, Santa's Good/Bad list quiz, wishlists, AI gift verdict with shareable card.

## User choices
- Draw locked until all quizzes done, with per-person "Send reminder"; "Draw anyway" confirmation; missing quizzes count as Good; list status snapshotted at draw.
- Quiz: one go only.
- Share: 1080x1350 PNG; native share sheet with files, else Download image + Copy link.
- Demo mode: "Design Team" (You + 7 seeded), Reset demo.
- Phones: fallback to 1080x1920 all-keyframe portrait film if 4K is slow (>4s) or stutters. Reduced motion respected.
- Currency per group (INR/USD/GBP/EUR). Reminder emails (join/quiz/wishlist). Verdict history per person. Footer "Built with Emergent". Accessibility (focus ring, contrast, decorative video).

## Architecture
- Backend FastAPI (`server.py`, `santa_ai.py` Claude Sonnet 4.6 via Emergent LLM key, `mailer.py` Emergent managed email, `quiz_data.py`, `demo_data.py`). Mongo collections: users, sessions, groups, memberships, invites, quiz_results, assignments, wishes, verdicts, reminders.
- Frontend React (CRA) pages: Landing (Intro + Home), SignIn, Groups, GroupDetail, DrawPage, JoinPage, Wishlist, Quiz, SantasList, Judge. Assets in /public/{textures,images,videos}.

## Implemented (2026-11-26)
- All of the above, v1.

## Backlog
- P1: Real-device check of intro on iPhone Safari + Android Chrome (user).
- P2: Leave group / remove member; organiser edit of budget/date.
