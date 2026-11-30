import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2, Eye, Send, Sparkles, Shuffle, Search, ArrowUp, ArrowDown, GripVertical, X } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { SantaFrame, Spinner, Ornaments } from "@/components/Decor";

const MIN_Q = 3;
const MAX_Q = 10;
const MIN_A = 2;
const MAX_A = 4;
const SCORE_LABEL = { 2: "Nice", 1: "Meh", 0: "Naughty" };
const SCORE_KEY = { 2: "nice", 1: "meh", 0: "naughty" };
const LETTERS = ["A", "B", "C", "D"];

function blankQuestion() {
  return {
    key: Math.random().toString(36).slice(2),
    sourceId: null,
    text: "",
    answers: [
      { text: "", score: 2 },
      { text: "", score: 1 },
    ],
  };
}

function templateToQuestion(t) {
  return {
    key: Math.random().toString(36).slice(2),
    sourceId: t.id,
    text: t.question,
    answers: t.answers.map((a) => ({ text: a.text, score: Number(a.score) })),
  };
}

function quizMax(questions) {
  return questions.reduce(
    (sum, q) => sum + q.answers.reduce((m, a) => Math.max(m, Number(a.score) || 0), 0),
    0,
  );
}

function validateQuestion(q) {
  if (!q.text.trim()) return "Give this question some text.";
  if (q.answers.length < MIN_A || q.answers.length > MAX_A) return `Needs ${MIN_A}–${MAX_A} answers.`;
  for (const [j, a] of q.answers.entries()) {
    if (!a.text.trim()) return `Answer ${LETTERS[j]} is empty.`;
  }
  const scores = q.answers.map((a) => Number(a.score));
  if (!scores.includes(2)) return "Add at least one Nice answer so it's possible to be good.";
  if (!scores.some((s) => s === 1 || s === 0)) return "Add at least one Meh or Naughty answer.";
  return null;
}

function ScoreChips({ value, onChange, disabled, testPrefix }) {
  return (
    <div role="group" aria-label="Tag this answer" className="score-chip-group">
      {[2, 1, 0].map((s) => (
        <button
          key={s}
          type="button"
          className="score-chip"
          data-score={SCORE_KEY[s]}
          data-testid={testPrefix ? `${testPrefix}-${SCORE_KEY[s]}` : undefined}
          aria-pressed={value === s}
          disabled={disabled}
          onClick={() => onChange(s)}
        >
          {SCORE_LABEL[s]}
        </button>
      ))}
    </div>
  );
}

function TemplateCard({ t, added, onAdd, locked = false }) {
  return (
    <article className={`tmpl-card ${added ? "is-added" : ""}`} data-testid={`template-${t.id}`}>
      <header className="tmpl-head">
        <span className="label-mono">{t.category}{t.favourite ? " ★" : ""}</span>
        {added ? (
          <span className="tmpl-added" aria-live="polite">Added ✓</span>
        ) : (
          <button type="button" className="btn btn-red btn-sm" onClick={() => onAdd(t)} disabled={locked} aria-disabled={locked || undefined} data-testid={`template-add-${t.id}`}>
            <Plus size={14} aria-hidden="true" /> Add
          </button>
        )}
      </header>
      <p className="tmpl-q">{t.question}</p>
      <ul className="tmpl-answers">
        {t.answers.map((a, i) => (
          <li key={i}>
            <span className="score-chip" data-score={SCORE_KEY[a.score]} aria-pressed="true">{SCORE_LABEL[a.score]}</span>
            <span className="tmpl-answer-text">{a.text}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}

function QuizPreview({ questions, passPct, groupName }) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState([]);
  const total = questions.length;
  if (!total) return <p className="italic">Add a question first to preview the quiz.</p>;
  const s = Math.min(step, total - 1);
  const q = questions[s];
  return (
    <div className="grid items-start gap-6 md:grid-cols-[auto_minmax(0,1fr)]" data-testid="quiz-preview">
      <SantaFrame says="Preview as members will see it — answers are shuffled per person." mood="meh" plaque="Preview" testId="quiz-preview-santa" />
      <div className="lace lace-ribbons">
        <div className="mb-4 flex flex-col items-center gap-2">
          <Ornaments total={total} current={s} answered={picked} />
          <span className="label-mono">Question {s + 1} of {total}</span>
          <span className="text-sm italic">Pass mark: {passPct}%</span>
        </div>
        <span className="label-mono text-[color:var(--card-pine)]">{groupName || "Your group"}</span>
        <h2 className="m-0 mt-2 text-[clamp(1.4rem,4vw,2rem)] font-extrabold leading-tight">{q.text || "(empty question)"}</h2>
        <div className="mt-5 flex flex-col gap-3" role="group" aria-label="Answers">
          {q.answers.map((a, i) => (
            <button key={i} type="button" className="option" aria-pressed={picked[s] === i}
              onClick={() => {
                const next = [...picked]; next[s] = i; setPicked(next);
                if (s < total - 1) setTimeout(() => setStep(s + 1), 400);
              }}>
              <span className="letter" aria-hidden="true">{LETTERS[i]}</span>
              <span>{a.text || "(empty answer)"}</span>
            </button>
          ))}
        </div>
        <div className="mt-6 flex items-center justify-between">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep(Math.max(0, s - 1))} disabled={s === 0}>
            <ArrowLeft size={16} aria-hidden="true" /> Back
          </button>
          <button type="button" className="btn btn-pine btn-sm" onClick={() => setStep(Math.min(total - 1, s + 1))} disabled={s === total - 1}>Next</button>
        </div>
      </div>
    </div>
  );
}

export default function QuizBuilder() {
  const { id: groupId } = useParams();
  const nav = useNavigate();
  const [group, setGroup] = useState(null);
  const [data, setData] = useState(null);
  const [templates, setTemplates] = useState(null);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [questions, setQuestions] = useState([]);
  const [passPct, setPassPct] = useState(60);
  const [mode, setMode] = useState("edit");
  const [mobileTab, setMobileTab] = useState("templates");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const dragFrom = useRef(null);

  useEffect(() => {
    Promise.all([api.get(`/groups/${groupId}`), api.get(`/groups/${groupId}/quiz`), api.get(`/quiz-templates`)])
      .then(([g, q, tpl]) => {
        setGroup(g.data);
        setData(q.data);
        setTemplates(tpl.data.templates);
        setCategories(tpl.data.categories);
        if (!q.data?.is_leader) {
          toast.error("Only the Quizmaster can edit the quiz.");
          nav(`/groups/${groupId}`, { replace: true });
          return;
        }
        if (q.data?.quiz?.questions?.length) {
          setQuestions(q.data.quiz.questions.map((qq) => ({
            key: Math.random().toString(36).slice(2),
            sourceId: qq.source_id || null,
            text: qq.text,
            answers: qq.answers.map((a) => ({ text: a.text, score: Number(a.score) })),
          })));
          setPassPct(Number(q.data.quiz.pass_pct) || 60);
        }
      })
      .catch((e) => { toast.error(errMsg(e)); nav(`/groups/${groupId}`, { replace: true }); });
  }, [groupId, nav]);

  const addedIds = useMemo(() => new Set(questions.map((q) => q.sourceId).filter(Boolean)), [questions]);
  const max = useMemo(() => quizMax(questions), [questions]);
  const published = !!data?.quiz?.published;
  const locked = !!data?.quiz?.locked;

  const touch = () => setDirty(true);

  if (!group || !data || !templates) return <div className="photo-bg photo-golden page"><Spinner label="Fetching your quill…" /></div>;

  const visibleTemplates = templates.filter((t) => {
    if (category !== "All" && t.category !== category) return false;
    if (search.trim()) {
      const needle = search.trim().toLowerCase();
      if (!t.question.toLowerCase().includes(needle)
          && !t.answers.some((a) => a.text.toLowerCase().includes(needle))) return false;
    }
    return true;
  });

  const addQuestionFromTemplate = (t) => {
    if (locked) return;
    if (questions.length >= MAX_Q) { toast.error(`Ten questions is the maximum.`); return; }
    if (addedIds.has(t.id)) return;
    setQuestions((qs) => [...qs, templateToQuestion(t)]);
    touch();
  };
  const addCustom = () => {
    if (locked) return;
    if (questions.length >= MAX_Q) { toast.error(`Ten questions is the maximum.`); return; }
    setQuestions((qs) => [...qs, blankQuestion()]);
    touch();
  };
  const removeQuestion = (i) => { setQuestions((qs) => qs.filter((_, idx) => idx !== i)); touch(); };
  const updateQuestion = (i, patch) => { setQuestions((qs) => qs.map((q, idx) => (idx === i ? { ...q, ...patch } : q))); touch(); };
  const addAnswer = (qi) => { const q = questions[qi]; if (q.answers.length >= MAX_A) return; updateQuestion(qi, { answers: [...q.answers, { text: "", score: 1 }] }); };
  const removeAnswer = (qi, ai) => { const q = questions[qi]; if (q.answers.length <= MIN_A) return; updateQuestion(qi, { answers: q.answers.filter((_, idx) => idx !== ai) }); };
  const updateAnswer = (qi, ai, patch) => { const q = questions[qi]; updateQuestion(qi, { answers: q.answers.map((a, idx) => (idx === ai ? { ...a, ...patch } : a)) }); };
  const moveQuestion = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= questions.length) return;
    const next = [...questions];
    [next[i], next[j]] = [next[j], next[i]];
    setQuestions(next);
    touch();
  };

  const quickFavourites = () => {
    if (locked) return;
    const favs = templates.filter((t) => t.favourite && !addedIds.has(t.id));
    const slots = MAX_Q - questions.length;
    const toAdd = favs.slice(0, Math.min(6, slots));
    if (!toAdd.length) { toast.message("All six classics are already in."); return; }
    setQuestions((qs) => [...qs, ...toAdd.map(templateToQuestion)]);
    touch();
    toast.success(`Added ${toAdd.length} of Santa's favourites.`);
  };
  const surpriseMe = () => {
    if (locked) return;
    const slots = MAX_Q - questions.length;
    if (slots <= 0) { toast.message("The quiz is already full."); return; }
    const byCat = {};
    for (const t of templates) {
      if (addedIds.has(t.id)) continue;
      (byCat[t.category] = byCat[t.category] || []).push(t);
    }
    const shuffle = (arr) => arr.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
    const cats = shuffle(Object.keys(byCat));
    const picks = [];
    const seen = new Set();
    for (const c of cats.slice(0, 5)) {
      const t = shuffle(byCat[c])[0];
      if (t) { picks.push(t); seen.add(t.id); }
    }
    const pool = shuffle(templates.filter((t) => !addedIds.has(t.id) && !seen.has(t.id)));
    for (const t of pool) {
      if (picks.length >= Math.min(6, slots)) break;
      picks.push(t);
    }
    if (!picks.length) { toast.message("No more templates to pick from."); return; }
    setQuestions((qs) => [...qs, ...picks.slice(0, slots).map(templateToQuestion)]);
    touch();
    toast.success(`Surprised with ${Math.min(picks.length, slots)} templates.`);
  };

  const onDragStart = (i) => (e) => { dragFrom.current = i; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); };
  const onDragOver = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; };
  const onDrop = (i) => (e) => {
    e.preventDefault();
    const from = dragFrom.current;
    if (from == null || from === i) return;
    const next = [...questions];
    const [moved] = next.splice(from, 1);
    next.splice(i, 0, moved);
    setQuestions(next);
    touch();
    dragFrom.current = null;
  };

  const problems = questions.map(validateQuestion);
  const anyProblem = problems.some(Boolean) || questions.length < MIN_Q || questions.length > MAX_Q;

  const save = async ({ thenPublish = false } = {}) => {
    if (questions.length < MIN_Q) { toast.error(`A quiz needs at least ${MIN_Q} questions.`); return; }
    if (questions.length > MAX_Q) { toast.error(`Ten questions is the maximum.`); return; }
    const bad = problems.findIndex(Boolean);
    if (bad >= 0) { toast.error(`Question ${bad + 1}: ${problems[bad]}`); return; }
    setBusy(true);
    try {
      const body = {
        questions: questions.map((q) => ({
          text: q.text.trim(),
          answers: q.answers.map((a) => ({ text: a.text.trim(), score: Number(a.score) })),
        })),
        pass_pct: passPct,
      };
      const r = await api.put(`/groups/${groupId}/quiz`, body);
      setData((d) => ({ ...d, has_quiz: true, quiz: r.data.quiz }));
      setDirty(false);
      if (thenPublish) {
        const p = await api.post(`/groups/${groupId}/quiz/publish`);
        setData((d) => ({ ...d, quiz: p.data.quiz }));
        toast.success("Quiz published. Members have been notified.");
        nav(`/groups/${groupId}`);
      } else {
        toast.success("Saved.");
      }
    } catch (e) {
      toast.error(errMsg(e));
    } finally { setBusy(false); }
  };

  return (
    <div className="photo-bg photo-golden page">
      <div className="page-inner">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="label-mono text-[color:var(--gold-soft)]">Quizmaster</span>
            <h1 className="font-script m-0 text-[clamp(2.8rem,8vw,4.6rem)] font-normal leading-[1.05] text-[color:var(--cream-text)]" data-testid="quiz-builder-title">Write the quiz</h1>
            <p className="m-0 mt-1 text-[color:var(--cream-text)]">For {group.name}. {locked ? "Someone’s already taken this quiz — you can’t edit it now." : (published ? "Already published. Edits publish immediately until the first person submits." : "Pick from Santa’s templates or write your own.")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode(mode === "edit" ? "preview" : "edit")} data-testid="quiz-preview-toggle">
              <Eye size={16} aria-hidden="true" /> {mode === "edit" ? "Preview" : "Back to edit"}
            </button>
            <Link to={`/groups/${groupId}`} className="btn btn-ghost btn-sm" data-testid="quiz-builder-back">
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </Link>
          </div>
        </div>

        {mode === "preview" ? (
          <QuizPreview questions={questions} passPct={passPct} groupName={group.name} />
        ) : (
          <>
          {/* Phones only: Templates / Your quiz as two tabs (hidden on desktop via CSS) */}
          <div className="qb-mobile-tabs" role="tablist" aria-label="Quiz builder sections">
            <button type="button" role="tab" aria-selected={mobileTab === "templates"} className="qb-mtab" data-active={mobileTab === "templates"} onClick={() => setMobileTab("templates")} data-testid="qb-tab-templates">Templates</button>
            <button type="button" role="tab" aria-selected={mobileTab === "mine"} className="qb-mtab" data-active={mobileTab === "mine"} onClick={() => setMobileTab("mine")} data-testid="qb-tab-mine">Your quiz ({questions.length})</button>
          </div>
          <div className="qb-grid" data-mtab={mobileTab}>
            {/* LEFT: template library */}
            <aside className="lace lace-ribbons qb-library" aria-labelledby="qb-lib-title" data-testid="quiz-library">
              <div className="qb-lib-head">
                <span className="label-mono text-[color:var(--card-pine)]">Question templates</span>
                <h2 id="qb-lib-title" className="m-0 text-xl font-extrabold">Pick ready-made questions</h2>
              </div>
              <div className="qb-quickstart">
                <button type="button" className="btn btn-red btn-sm" onClick={quickFavourites} disabled={locked} data-testid="quiz-favourites">
                  <Sparkles size={14} aria-hidden="true" /> Santa’s favourites
                </button>
                <button type="button" className="btn btn-pine btn-sm" onClick={surpriseMe} disabled={locked} data-testid="quiz-surprise">
                  <Shuffle size={14} aria-hidden="true" /> Surprise me
                </button>
              </div>
              <div className="qb-search">
                <Search size={16} aria-hidden="true" />
                <input
                  type="search"
                  className="qb-search-input"
                  placeholder="Search templates…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search templates"
                  data-testid="quiz-template-search"
                />
              </div>
              <div className="qb-cats" role="tablist" aria-label="Template categories">
                {["All", ...categories].map((c) => (
                  <button
                    key={c}
                    type="button"
                    role="tab"
                    aria-selected={category === c}
                    className="qb-cat"
                    data-active={category === c}
                    onClick={() => setCategory(c)}
                    data-testid={`quiz-cat-${c.toLowerCase().replace(/\s+|&/g, "-")}`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="qb-templates" data-testid="quiz-template-list">
                {visibleTemplates.length === 0 ? (
                  <p className="m-0 italic">No templates match that search.</p>
                ) : (
                  visibleTemplates.map((t) => (
                    <TemplateCard key={t.id} t={t} added={addedIds.has(t.id)} onAdd={addQuestionFromTemplate} locked={locked} />
                  ))
                )}
              </div>
            </aside>

            {/* RIGHT: user's chosen quiz */}
            <section className="qb-chosen" aria-labelledby="qb-mine-title">
              <div className="lace lace-ribbons">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <span className="label-mono text-[color:var(--card-pine)]">Your quiz</span>
                    <h2 id="qb-mine-title" className="m-0 text-2xl font-extrabold" data-testid="quiz-count">{questions.length} of {MAX_Q}</h2>
                    <p className="m-0 mt-1 text-sm italic">{MIN_Q}–{MAX_Q} questions. Pass mark: {passPct}% (needs {Math.ceil((passPct * max) / 100)} of {max}).</p>
                  </div>
                </div>
                <input type="range" min={10} max={95} step={5} value={passPct} onChange={(e) => { setPassPct(Number(e.target.value)); touch(); }} disabled={locked}
                  className="mt-4 w-full accent-[color:var(--red)]" aria-label="Pass mark percentage" data-testid="quiz-pass-pct-slider" />
              </div>

              {questions.length === 0 && (
                <div className="lace lace-sugar mt-4 text-center" data-testid="quiz-empty">
                  <p className="m-0 italic">Add a template from the left, or write your own.</p>
                </div>
              )}

              {questions.map((q, qi) => {
                const problem = problems[qi];
                return (
                  <article
                    key={q.key}
                    className="lace lace-ribbons mt-4 qb-question"
                    draggable={!locked}
                    onDragStart={onDragStart(qi)}
                    onDragOver={onDragOver}
                    onDrop={onDrop(qi)}
                    data-testid={`quiz-builder-question-${qi}`}
                  >
                    <div className="qb-question-head">
                      <span className="qb-grip" aria-hidden="true"><GripVertical size={16} /></span>
                      <span className="label-mono text-[color:var(--card-pine)]">Question {qi + 1}{q.sourceId ? " (from template)" : " (custom)"}</span>
                      <div className="qb-question-actions">
                        <button type="button" className="icon-btn" onClick={() => moveQuestion(qi, -1)} disabled={locked || qi === 0} aria-label="Move up" data-testid={`quiz-up-${qi}`}><ArrowUp size={14} /></button>
                        <button type="button" className="icon-btn" onClick={() => moveQuestion(qi, 1)} disabled={locked || qi === questions.length - 1} aria-label="Move down" data-testid={`quiz-down-${qi}`}><ArrowDown size={14} /></button>
                        <button type="button" className="icon-btn icon-btn-danger" onClick={() => removeQuestion(qi)} disabled={locked} aria-label="Remove question" data-testid={`quiz-remove-question-${qi}`}><X size={14} /></button>
                      </div>
                    </div>
                    <label className="mt-2 block">
                      <span className="sr-only">Question text</span>
                      <textarea className="ss-input ss-textarea" rows={2} maxLength={120} value={q.text} onChange={(e) => updateQuestion(qi, { text: e.target.value })} placeholder="What do they do when…?" disabled={locked} data-testid={`quiz-question-text-${qi}`} />
                    </label>
                    <div className="mt-3 flex flex-col gap-3">
                      {q.answers.map((a, ai) => (
                        <div key={ai} className="qb-answer-row" data-testid={`quiz-answer-${qi}-${ai}`}>
                          <span className="label-mono qb-letter">{LETTERS[ai]}</span>
                          <input className="ss-input" maxLength={60} value={a.text} onChange={(e) => updateAnswer(qi, ai, { text: e.target.value })} placeholder="An answer members can tap" disabled={locked} data-testid={`quiz-answer-text-${qi}-${ai}`} />
                          <ScoreChips value={a.score} onChange={(s) => updateAnswer(qi, ai, { score: s })} disabled={locked} testPrefix={`quiz-answer-score-${qi}-${ai}`} />
                          <button type="button" className="icon-btn icon-btn-danger" onClick={() => removeAnswer(qi, ai)} disabled={locked || q.answers.length <= MIN_A} data-testid={`quiz-remove-answer-${qi}-${ai}`} aria-label="Remove answer"><Trash2 size={14} /></button>
                        </div>
                      ))}
                      {q.answers.length < MAX_A && (
                        <button type="button" className="btn btn-ghost btn-sm self-start" onClick={() => addAnswer(qi)} disabled={locked} data-testid={`quiz-add-answer-${qi}`}><Plus size={14} aria-hidden="true" /> Add answer</button>
                      )}
                    </div>
                    {problem && (
                      <p className="qb-problem" role="alert" data-testid={`quiz-problem-${qi}`}>{problem}</p>
                    )}
                  </article>
                );
              })}

              {questions.length < MAX_Q && (
                <button type="button" className="btn btn-pine mt-4" onClick={addCustom} disabled={locked} data-testid="quiz-add-custom">
                  <Plus size={16} aria-hidden="true" /> Write my own question
                </button>
              )}
            </section>
          </div>
          </>
        )}

        {mode !== "preview" && (
        <div className="qb-savebar sticky bottom-4 mt-10 flex flex-wrap items-center justify-end gap-3 rounded-full bg-[color:var(--night)] px-4 py-3 shadow-lg">
          <span className="mr-auto text-sm italic text-[color:var(--cream-text)]">{dirty ? "Unsaved changes" : (published ? "Published" : "Saved")}{anyProblem && " · fix the questions marked in red before publishing"}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => save({ thenPublish: false })} disabled={busy || locked} data-testid="quiz-save-button">Save draft</button>
          <button type="button" className="btn btn-red" onClick={() => save({ thenPublish: true })} disabled={busy || locked || anyProblem} data-testid="quiz-publish-button"><Send size={16} aria-hidden="true" /> {published ? "Save & re-notify" : "Publish quiz"}</button>
        </div>
        )}
      </div>
    </div>
  );
}
