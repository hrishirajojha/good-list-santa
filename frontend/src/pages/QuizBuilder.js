import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2, Wand2, Eye, Send } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { SantaFrame, Spinner, Ornaments } from "@/components/Decor";

const MIN_Q = 3;
const MAX_Q = 10;
const MIN_A = 2;
const MAX_A = 4;
const SCORE_LABEL = { 2: "Nice", 1: "Meh", 0: "Naughty" };
const SCORE_TONE = { 2: "pine", 1: "gold", 0: "red" };
const LETTERS = ["A", "B", "C", "D"];

function newQuestion() {
  return {
    text: "",
    answers: [
      { text: "", score: 2 },
      { text: "", score: 1 },
      { text: "", score: 0 },
    ],
  };
}

function quizMax(questions) {
  return questions.reduce(
    (sum, q) => sum + q.answers.reduce((m, a) => Math.max(m, Number(a.score) || 0), 0),
    0,
  );
}

function QuizPreview({ questions, passPct, groupName }) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState([]);
  const total = questions.length;
  if (!total) return null;
  const s = Math.min(step, total - 1);
  const q = questions[s];
  return (
    <div className="grid items-start gap-6 md:grid-cols-[auto_minmax(0,1fr)]" data-testid="quiz-preview">
      <SantaFrame says={`Six questions, written by you. Preview as members will see them.`} plaque="Preview" testId="quiz-preview-santa" />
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
  const [data, setData] = useState(null);           // { has_quiz, quiz, example, is_leader }
  const [questions, setQuestions] = useState([newQuestion(), newQuestion(), newQuestion()]);
  const [passPct, setPassPct] = useState(60);
  const [mode, setMode] = useState("edit");         // 'edit' | 'preview'
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    Promise.all([api.get(`/groups/${groupId}`), api.get(`/groups/${groupId}/quiz`)])
      .then(([g, q]) => {
        setGroup(g.data);
        setData(q.data);
        if (!q.data?.is_leader) {
          toast.error("Only the Quizmaster can edit the quiz.");
          nav(`/groups/${groupId}`, { replace: true });
          return;
        }
        if (q.data?.quiz?.questions?.length) {
          setQuestions(q.data.quiz.questions.map((qq) => ({
            text: qq.text,
            answers: qq.answers.map((a) => ({ text: a.text, score: Number(a.score) })),
          })));
          setPassPct(Number(q.data.quiz.pass_pct) || 60);
        }
      })
      .catch((e) => { toast.error(errMsg(e)); nav(`/groups/${groupId}`, { replace: true }); });
  }, [groupId, nav]);

  const max = useMemo(() => quizMax(questions), [questions]);
  const published = !!data?.quiz?.published;
  const locked = !!data?.quiz?.locked;

  if (!group || !data) return <div className="photo-bg photo-golden page"><Spinner label="Fetching your quill…" /></div>;

  const touch = () => setDirty(true);

  const loadExamples = () => {
    if (!data?.example) return;
    setQuestions(data.example.questions.map((q) => ({ text: q.text, answers: q.answers.map((a) => ({ ...a })) })));
    setPassPct(Number(data.example.pass_pct) || 60);
    touch();
    toast.success("Loaded Santa’s examples. Edit any of them.");
  };

  const addQuestion = () => { if (questions.length >= MAX_Q) return; setQuestions([...questions, newQuestion()]); touch(); };
  const removeQuestion = (i) => { if (questions.length <= MIN_Q) return; setQuestions(questions.filter((_, idx) => idx !== i)); touch(); };
  const updateQuestion = (i, patch) => { setQuestions(questions.map((q, idx) => (idx === i ? { ...q, ...patch } : q))); touch(); };
  const addAnswer = (qi) => { const q = questions[qi]; if (q.answers.length >= MAX_A) return; updateQuestion(qi, { answers: [...q.answers, { text: "", score: 1 }] }); };
  const removeAnswer = (qi, ai) => { const q = questions[qi]; if (q.answers.length <= MIN_A) return; updateQuestion(qi, { answers: q.answers.filter((_, idx) => idx !== ai) }); };
  const updateAnswer = (qi, ai, patch) => { const q = questions[qi]; updateQuestion(qi, { answers: q.answers.map((a, idx) => (idx === ai ? { ...a, ...patch } : a)) }); };

  const validate = () => {
    if (questions.length < MIN_Q || questions.length > MAX_Q) return `A quiz needs ${MIN_Q}–${MAX_Q} questions.`;
    for (const [i, q] of questions.entries()) {
      if (!q.text.trim()) return `Question ${i + 1} needs some text.`;
      if (q.answers.length < MIN_A || q.answers.length > MAX_A) return `Question ${i + 1} needs ${MIN_A}–${MAX_A} answers.`;
      for (const [j, a] of q.answers.entries()) {
        if (!a.text.trim()) return `Question ${i + 1}, answer ${LETTERS[j]} is empty.`;
      }
    }
    return null;
  };

  const save = async ({ thenPublish = false } = {}) => {
    const problem = validate();
    if (problem) { toast.error(problem); return; }
    setBusy(true);
    try {
      const body = { questions: questions.map((q) => ({ text: q.text.trim(), answers: q.answers.map((a) => ({ text: a.text.trim(), score: Number(a.score) })) })), pass_pct: passPct };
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
            <p className="m-0 mt-1 text-[color:var(--cream-text)]">For {group.name}. {locked ? "Someone’s already taken this quiz — you can’t edit it now." : (published ? "Already published. Edits publish immediately until the first person submits." : "Saved only when you say so.")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMode(mode === "edit" ? "preview" : "edit")} data-testid="quiz-preview-toggle"><Eye size={16} aria-hidden="true" /> {mode === "edit" ? "Preview" : "Back to edit"}</button>
            <Link to={`/groups/${groupId}`} className="btn btn-ghost btn-sm" data-testid="quiz-builder-back"><ArrowLeft size={16} aria-hidden="true" /> Back</Link>
          </div>
        </div>

        {mode === "preview" ? (
          <QuizPreview questions={questions} passPct={passPct} groupName={group.name} />
        ) : (
          <div className="grid gap-6">
            <div className="lace lace-ribbons">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="label-mono text-[color:var(--card-pine)]">Pass mark</span>
                  <h2 className="m-0 text-2xl font-extrabold" data-testid="quiz-pass-pct-value">{passPct}% to make the Good list</h2>
                  <p className="m-0 mt-1 text-sm italic">Max possible: {max} points. Needed: {Math.ceil((passPct * max) / 100)}.</p>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={loadExamples} disabled={locked} data-testid="quiz-load-examples"><Wand2 size={16} aria-hidden="true" /> Start from Santa’s examples</button>
              </div>
              <input type="range" min={10} max={95} step={5} value={passPct} onChange={(e) => { setPassPct(Number(e.target.value)); touch(); }} disabled={locked}
                className="mt-4 w-full accent-[color:var(--red)]" aria-label="Pass mark percentage" data-testid="quiz-pass-pct-slider" />
            </div>

            {questions.map((q, qi) => (
              <div key={qi} className="lace lace-ribbons" data-testid={`quiz-builder-question-${qi}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="label-mono text-[color:var(--card-pine)]">Question {qi + 1}</span>
                  <button type="button" className="link-btn text-[color:var(--red)]" onClick={() => removeQuestion(qi)} disabled={locked || questions.length <= MIN_Q} data-testid={`quiz-remove-question-${qi}`}><Trash2 size={14} aria-hidden="true" /> Remove</button>
                </div>
                <label className="mt-2 block">
                  <span className="sr-only">Question text</span>
                  <textarea className="ss-input ss-textarea" rows={2} maxLength={160} value={q.text} onChange={(e) => updateQuestion(qi, { text: e.target.value })} placeholder="What do they do when…?" disabled={locked} data-testid={`quiz-question-text-${qi}`} />
                </label>
                <div className="mt-4 flex flex-col gap-3">
                  {q.answers.map((a, ai) => (
                    <div key={ai} className="grid gap-2 sm:grid-cols-[2.4rem_minmax(0,1fr)_auto_auto] sm:items-center" data-testid={`quiz-answer-${qi}-${ai}`}>
                      <span className="label-mono text-center text-[color:var(--card-pine)]">{LETTERS[ai]}</span>
                      <input className="ss-input" maxLength={120} value={a.text} onChange={(e) => updateAnswer(qi, ai, { text: e.target.value })} placeholder="An answer members can tap" disabled={locked} data-testid={`quiz-answer-text-${qi}-${ai}`} />
                      <div role="group" aria-label="How Santa sees this answer" className="flex rounded-full border border-[color:var(--ink)]/20 bg-white/40 p-1">
                        {[2, 1, 0].map((s) => (
                          <button key={s} type="button"
                            className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full transition-colors ${a.score === s ? `bg-[color:var(--${SCORE_TONE[s]})] text-[color:var(--cream-text)]` : "text-[color:var(--ink)] hover:bg-black/5"}`}
                            onClick={() => updateAnswer(qi, ai, { score: s })}
                            aria-pressed={a.score === s}
                            disabled={locked}
                            data-testid={`quiz-answer-score-${qi}-${ai}-${SCORE_LABEL[s].toLowerCase()}`}>
                            {SCORE_LABEL[s]}
                          </button>
                        ))}
                      </div>
                      <button type="button" className="link-btn text-[color:var(--red)]" onClick={() => removeAnswer(qi, ai)} disabled={locked || q.answers.length <= MIN_A} data-testid={`quiz-remove-answer-${qi}-${ai}`} aria-label="Remove answer"><Trash2 size={14} /></button>
                    </div>
                  ))}
                  {q.answers.length < MAX_A && (
                    <button type="button" className="btn btn-ghost btn-sm self-start" onClick={() => addAnswer(qi)} disabled={locked} data-testid={`quiz-add-answer-${qi}`}><Plus size={14} aria-hidden="true" /> Add answer</button>
                  )}
                </div>
              </div>
            ))}

            {questions.length < MAX_Q && (
              <button type="button" className="btn btn-pine self-start" onClick={addQuestion} disabled={locked} data-testid="quiz-add-question"><Plus size={16} aria-hidden="true" /> Add question</button>
            )}
          </div>
        )}

        <div className="sticky bottom-4 mt-10 flex flex-wrap items-center justify-end gap-3 rounded-full bg-[color:var(--night)]/70 px-4 py-3 shadow-lg backdrop-blur">
          <span className="mr-auto text-sm italic text-[color:var(--cream-text)]">{dirty ? "Unsaved changes" : (published ? "Published" : "Saved")}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => save({ thenPublish: false })} disabled={busy || locked} data-testid="quiz-save-button">Save draft</button>
          <button type="button" className="btn btn-red" onClick={() => save({ thenPublish: true })} disabled={busy || locked} data-testid="quiz-publish-button"><Send size={16} aria-hidden="true" /> {published ? "Save & re-notify" : "Publish quiz"}</button>
        </div>
      </div>
    </div>
  );
}
