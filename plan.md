# Secret Santa — plan

## 1) Objectives
- Deliver a mobile-first, luxurious “Christmas scrapbook” Secret Santa web app (React + FastAPI + MongoDB).
- Prove the two risky integrations work early: (1) Claude Sonnet JSON verdict (text + optional image), (2) Emergent managed email reminders.
- Implement the core Secret Santa flows: scroll-scrub intro, groups + private draw, quiz (Good/Bad list snapshot at draw), wishlists (privacy rules), AI verdict + shareable 1080×1350 card, demo mode seed/reset.
- Ship accessible UI (keyboard focus, contrast, reduce-motion) and good mobile performance (video fallback).

## 2) Implementation Steps

### Phase 1 — Core POC (integration proof, isolated)
**User stories**
1. As a user, I can submit a gift description + clue chips and get a strict JSON verdict from Santa.
2. As a user, I can include an optional photo and still get a valid JSON verdict.
3. As an organiser, I can trigger a reminder email to a specific member and see success/failure.
4. As a developer, I can run a single script to validate LLM + email before building UI.
5. As a developer, I can detect and handle invalid/malformed model output safely.

**Steps**
- Save image testing rules to `/app/image_testing.md` (already done).
- Create `/app/backend/test_core.py` that:
  - Loads `.env` (`EMERGENT_LLM_KEY`, `EMERGENT_EMAIL_KEY`, `EMAIL_FROM_NAME=Secret Santa`).
  - Calls `emergentintegrations.llm.chat.LlmChat` with Anthropic Claude Sonnet (pick one supported model, e.g. `claude-sonnet-4-6` or user-confirmed) and prompts for **STRICT JSON only**: `{score:int 0-10, headline:str, reasoning:[str,str], sentence:str}`.
  - Tests 2 cases: text-only + text-with-image (base64 PNG/JPEG/WEBP from existing assets).
  - Validates JSON parse + schema; retries once with “fix JSON” prompt if needed.
  - Sends a test reminder email to `delivered@resend.dev` using server-side HTML template and `_assert_safe_email` guard.
- Run the script; iterate prompt/schema until consistently valid.
- Check in a small “POC result” note (expected outputs + how to run).

**Exit criteria (must pass before Phase 2)**
- LLM returns parseable schema-valid JSON in both cases.
- Email send returns an id (202) and guardrails pass.

---

### Phase 2 — V1 App Development (MVP app around proven core)
**User stories**
1. As a visitor, I see the scroll-scrub intro and can enter the app smoothly.
2. As a user, I can create/join a group with budget + currency + date and see members.
3. As a member, I can take the 6-question quiz (one attempt) and see Good/Bad result.
4. As an organiser, I can run the draw; I only see my own assignment, not the full mapping.
5. As a member, I can manage my wishlist; only my assigned Santa can view it if I’m Good at draw time.

**Backend (FastAPI + Mongo)**
- Data models/collections (minimal fields, indexed):
  - `users` (name, email)
  - `sessions` (token, user_id, expires)
  - `groups` (name, budget_amount, currency, exchange_date, organiser_user_id, invite_code, demo:boolean)
  - `memberships` (group_id, user_id, role, invitee_email?, joined_at)
  - `quiz_results` (group_id, user_id, answers, score, status, submitted_at) — enforce one submission.
  - `draws` (group_id, drawn_at, drawn_by_user_id, overrides_used, snapshot_missing_as_good:boolean)
  - `list_snapshots` (group_id, draw_id, user_id, status_at_draw:good/bad)
  - `assignments` (group_id, draw_id, santa_user_id, recipient_user_id) — only query “my assignment”.
  - `wishlists` (group_id, user_id, items[])
  - `verdicts` (user_id, created_at, input, output_json)
- Auth (simple, minimal): name+email sign-in -> create session token; frontend stores token; backend checks Bearer.
- Core endpoints (MVP):
  - Auth: `POST /auth/signin`, `POST /auth/signout`, `GET /me`
  - Groups: create, join via code, group summary, membership list
  - Quiz: get questions, submit (single attempt), results
  - Santa’s list page data: good list, bad list, missing list
  - Draw:
    - Pre-check who is missing quiz; default lock.
    - `POST /groups/{id}/draw` with `force=true/false`; if force and missing>0 => treat missing as Good; write snapshot rows.
    - Generate assignments with constraints (no self, full cycle) and store; ensure organiser cannot fetch full mapping.
  - Wishlist: CRUD for my wishlist; view recipient wishlist only if recipient is Good at draw and requester is their assigned Santa.
  - Verdicts: `POST /verdicts` calls proven LLM flow; `GET /verdicts/history`.
- Reminders (server-side templates only):
  - Store invitee emails per membership record (organiser-managed).
  - `POST /groups/{id}/remind` for specific member+type (join / wishlist / quiz); organiser-only; rate limit.

**Frontend (React CRA + router)**
- Global styling:
  - Load Google Fonts (Pinyon Script, Fraunces, DM Mono).
  - Define palette tokens; lace-edged card component; scalloped edges + dashed stitch.
  - Background tiling utilities for provided textures.
  - Footer everywhere: “Built with Emergent”.
- Routes:
  - `/` Landing: implement intro **matching intro-reference.html behavior** (blob fetch + progress, scroll scrub, typed text tied to scroll, Enter scrolls to home). Mark video `aria-hidden`.
  - Home: 3 choice cards + menu link to “Santa’s list”; add “How it works” stamp section.
  - Group create/join + group dashboard:
    - Member stockings + status.
    - Draw section: locked by default; list missing quiz with “Send reminder”; “Draw anyway” confirmation.
    - Draw results view: gift-wall grid; tap to reveal “You’re Santa for X” (only for current user).
  - Quiz: 1 question per screen, ornament progress dots, back button, Santa bubble reacts.
  - Wishlist: “Dear Santa…” add/remove items.
  - Judge my gift: form + clue chips + optional image; result card w/ Santa frame.
  - Verdict history page.
- Share card:
  - Render 1080×1350 PNG via `canvas` (or html-to-image) using same styling tokens; include site URL.
  - Use Web Share API w/ files when available; else show “Download image” + “Copy link”.
- Mobile perf:
  - If portrait 4K blob load exceeds ~4s or playback seeking stutters, switch to `videos/intro-portrait-1080.mp4` (keep originals untouched).
  - Respect `prefers-reduced-motion`: no easing/typing; show final text immediately.

**End of Phase 2 testing**
- Run backend + frontend; do 1 end-to-end pass: sign-in -> create group -> join -> quiz -> draw -> assignment -> wishlist visibility rules -> judge gift -> share fallback.
- Call testing agent to validate UI flows + accessibility basics + mobile viewport behavior.

---

### Phase 3 — Feature completion + demo mode + hardening
**User stories**
1. As a creator, I can enter demo mode and film every screen without setup.
2. As an organiser, I can reset demo data in one click.
3. As a member, I can’t change quiz answers after submission.
4. As a user, I can view verdict history per person reliably.
5. As a team, we can trust privacy: organiser can’t see pairings.

**Steps**
- Demo mode:
  - Seed “Design Team” group with 8 members + wishlists + quiz results + (optional) a completed draw; organiser gets “Reset demo”.
- Privacy/permissions audit:
  - Ensure no endpoint can return full assignment mapping; only “my recipient” allowed.
- Reminder email polish:
  - Implement 3 reminder templates (join / wishlist / quiz) with first-party HTTPS links only.
  - Add rate limiting and logging for organiser actions.
- Visual polish pass:
  - Stockings, gift-wall papers, wax seals, parchment scroll, velvet frame.
- Call testing agent: full regression incl. quiz lock, draw snapshot behavior, reminder triggers.

---

### Phase 4 — Launch readiness
**User stories**
1. As a mobile user, the landing intro loads reliably and doesn’t freeze.
2. As an accessibility user, I can navigate every action with keyboard + visible focus.
3. As an organiser, I can confidently run draw even with missing quizzes (with warning).
4. As a member, I understand why a wishlist is locked/unlocked.
5. As the owner, I can monitor failures (LLM/email) with clear errors.

**Steps**
- Cross-device checks (iOS Safari + Android Chrome focus: scroll intro, video switching, share).
- Error states: LLM failure, email billing limits, missing permissions.
- Final UI copy pass: witty, not mean.

## 3) Next Actions
1. Confirm which Claude model to use (recommended: `anthropic/claude-sonnet-5-5` if allowed, else `claude-sonnet-4-6`).
2. Implement `/app/backend/test_core.py` for LLM JSON + email send and run until stable.
3. Generate `intro-portrait-1080.mp4` in `/app/frontend/public/videos/` (fallback only; keep 4K originals).
4. After POC passes, build Phase 2 backend endpoints + minimal UI skeleton, then add the intro + visuals.

## 4) Success Criteria
- POC: LLM returns strict schema-valid JSON (text + optional image) and reminder email sends successfully via Emergent proxy.
- V1: Users can sign in, create/join group, take quiz once, organiser can draw (with override), each member only sees their own recipient, wishlist visibility matches Good/Bad snapshot rules.
- Verdict: Users can generate verdict, view history, and export/share a 1080×1350 PNG with correct fallbacks.
- UX: Landing scroll intro matches reference behavior; mobile fallback works; reduce-motion respected.
- Quality: No endpoint leaks full assignment mapping; accessibility and contrast checks pass; footer present on all pages.

## Gift overlay switch (Status: COMPLETED)
- Draw page now opens the user-supplied /gift.html (unchanged copy in frontend/public) in a full-screen iframe portalled to <body>, with name/first/list/wish/ideas/opened query params.
- postMessage: gift-opened -> POST /api/groups/:id/gift-opened (assignment.gift_opened_at; my-match returns match.opened); gift-close and Esc close the overlay.
- Old React UnwrapGift component and its CSS removed.
- Card buttons hidden until reveal via a style injected from DrawPage on iframe load (gift.html itself untouched).
- Verified in emulated desktop 1366x800 and phone 390x844; backend verified by testing agent iteration 16. Real-device testing not done.
- Production (good-list-santa.emergent.host) needs a redeploy to pick up these changes.

## Unwrap sounds (Status: COMPLETED in preview)
- /app/frontend/src/lib/giftSounds.js: Web Audio synthesised ribbon rustle (bow drag), untie swoosh (#gift gains "untied"), paper tear crackles (paper drag) and a ~1 s tear run for "Tear it for me". Attached from DrawPage on iframe load; gift.html untouched; cleaned up when the overlay closes.
- Verified trigger counts in emulated desktop; audio itself not listened to (headless). Needs redeploy for production.

## Embossed wallpaper (Status: COMPLETED in preview)
- .photo-bg: #3F0A14 + /backgrounds/bg-embossed-burgundy.png, repeat, 560px (phones too), scroll; one soft glow (radial 70%/60% at 50% 30%, rgba(110,22,38,.45)) behind headings.
- Removed bg-burgundy-motifs* files/vars, knit-band.png, .knit-divider CSS and both Home dividers; sections spaced 96px (.section-gap). Header knit trim kept.
- House keeps plain radial glow; gift.html's faint .unwrap-pattern hidden via style injected from DrawPage (file untouched).
- Snow: 30 flakes, opacity 25–50%.
- Contrast: axe 0 violations (wallpaper nodes "incomplete"); worst-case pixel math cream 10.7:1, gold-soft 9.0:1, gold 6.6:1.

## Phase: Bug-fix batch (10 items) — Status: Implemented, verifying with testing agent
1 Judge: share card returns Blob (canvas.toBlob); guarded createObjectURL; ErrorBoundary around verdict (fallback = text-only verdict) and share dialog; v.clues hardened.
2 Gift badge: backend my-match returns list_status (same as Santa's list: quizmaster/good/bad/pending); DrawPage sets #status text in iframe (Quizmaster / On the Good list / On the Bad list / Not judged yet). gift.html unchanged.
3 Santa's list: Quizmaster heading + crown #6B4E0E; pending excludes quizmaster (frontend filter + backend leader also by role organiser).
4 Match wishlist: subtitle "Pick something from their wishlist."; organiser empty state "Drop them a hint."
5 Wishlist: /groups now returns my_quiz; button -> /groups/:id/quiz, result "Bad list · 1/6", Quizmaster for organiser, /groups when several groups.
6 Toasts bottom-center. 7 Bow: transparent hit rect injected into #bowG. 8 Group closed card self-start. 9 Stocking first names + title. 10 Footer link exact URL.

## Phase: Closed badge + stocking name tags — Status: COMPLETED (iteration_22)
- GroupDetail header: .closed-badge with Lock icon "Group closed · names drawn" when g.drawn.
- Stockings are buttons with shadcn Popover (side=bottom) showing full name on tap/click; title attr for desktop hover; keyboard focus ring.

## Phase: Pre-redeploy hardening — Status: COMPLETED (deployment_agent: no blockers)
- backend/.env EMAIL_FROM_NAME quoted; GET /health added; /api/groups N+1 removed; httpx + pillow pinned; mailer uses INTEGRATION_PROXY_URL.
- Intro: 4K landscape (gitignored, not shipped) falls back to 1080p; non-video responses treated as failure.
- User must click Deploy/Redeploy in Emergent to publish.
