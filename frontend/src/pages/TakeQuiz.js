import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { api, errMsg } from "@/lib/api";
import { Ornaments, SantaFrame, Spinner, WaxSeal } from "@/components/Decor";

const LETTERS = ["A", "B", "C", "D"];

function Result({ result, fresh, groupId, groupName }) {
  const good = result.status === "good";
  return (
    <div className="grid items-center gap-10 md:grid-cols-[auto_minmax(0,1fr)]" data-testid="quiz-result">
      <SantaFrame says={good ? "Ho ho! Good list. Your wishlist will be honoured." : "Oh dear. Bad list. Your Santa can still peek at your wishlist if they’re feeling kind."} mood={good ? "good" : "bad"} plaque="Verdict" />
      <div className="lace lace-ribbons flex flex-col items-center text-center">
        <span className="label-mono text-[color:var(--card-pine)]">{fresh ? "Sealed and delivered" : "Santa only checks once"}</span>
        <div className="my-8"><WaxSeal status={result.status} score={result.score} max={result.max} animate={fresh} testId="quiz-result-wax-seal" /></div>
        <h2 className="m-0 mt-4 text-3xl font-extrabold" data-testid="quiz-result-title">You’re on the {good ? "Good" : "Bad"} list</h2>
        <p className="m-0 mt-2 text-lg" data-testid="quiz-result-score">{result.score} out of {result.max} nice points.</p>
        <p className="font-script m-0 mt-3 text-4xl text-[color:var(--cream-text)]">Santa has checked it twice.</p>
        <p className="m-0 mt-4 max-w-md text-[.95rem] italic" data-testid="quiz-result-rule">{good ? "Your Santa shops from your wishlist." : "Your Santa can give you anything they like. Your wishlist is still there if they’re feeling kind."}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to={`/groups/${groupId}`} className="btn btn-red" data-testid="quiz-result-group-link">Back to {groupName || "the group"}</Link>
          <Link to={`/groups/${groupId}/santas-list`} className="btn btn-ghost" data-testid="quiz-result-list-link">See Santa’s list</Link>
          <Link to="/wishlist" className="btn btn-ghost" data-testid="quiz-result-wishlist-link">{good ? "Polish my wishlist" : "Add to my wishlist"}</Link>
        </div>
      </div>
    </div>
  );
}

export default function TakeQuiz() {
  const { id: groupId } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState(null); // { quiz, my_result, is_leader, has_quiz }
  const [group, setGroup] = useState(null);
  const [fresh, setFresh] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [says, setSays] = useState("Answer honestly. The Quizmaster drew these up themselves.");
  const [busy, setBusy] = useState(false);
  const advanceRef = useRef(null);
  const headingRef = useRef(null);

  useEffect(() => {
    Promise.all([api.get(`/groups/${groupId}/quiz`), api.get(`/groups/${groupId}`)])
      .then(([q, g]) => {
        setData(q.data);
        setGroup(g.data);
        if (q.data?.quiz?.questions?.length) setAnswers(Array(q.data.quiz.questions.length).fill(null));
        if (q.data?.is_leader) {
          toast.info("The Quizmaster doesn’t take their own quiz.");
          nav(`/groups/${groupId}`, { replace: true });
        }
      })
      .catch((e) => {
        toast.error(errMsg(e));
        nav(`/groups/${groupId}`, { replace: true });
      });
    return () => clearTimeout(advanceRef.current);
  }, [groupId, nav]);

  useEffect(() => { headingRef.current?.focus({ preventScroll: true }); }, [step]);

  if (!data || !group) return <div className="photo-bg photo-velvet page"><Spinner label="Santa is sharpening his quill…" /></div>;
  const quiz = data.quiz;

  if (!quiz || !data.has_quiz) {
    return (
      <div className="photo-bg photo-velvet page">
        <div className="page-inner">
          <div className="lace lace-ribbons mx-auto max-w-lg text-center">
            <h1 className="font-script m-0 text-5xl text-[color:var(--cream-text)]">Waiting for the quiz</h1>
            <p className="m-0 mt-3">The Quizmaster hasn’t published the quiz yet. Come back once they have.</p>
            <Link to={`/groups/${groupId}`} className="btn btn-red mt-6" data-testid="quiz-back-to-group">Back to the group</Link>
          </div>
        </div>
      </div>
    );
  }

  if (data.my_result) {
    return (
      <div className="photo-bg photo-velvet page">
        <div className="page-inner">
          <Result result={data.my_result} fresh={fresh} groupId={groupId} groupName={group.name} />
        </div>
      </div>
    );
  }

  const total = quiz.questions.length;
  const q = quiz.questions[step];
  const hasText = !!(q && (q.text || "").trim());
  const choose = (ansIdx) => {
    const next = [...answers];
    next[step] = ansIdx;
    setAnswers(next);
    setSays("Noted.");
    clearTimeout(advanceRef.current);
    advanceRef.current = setTimeout(() => setStep((s) => Math.min(total, s + 1)), 650);
  };
  const skip = () => {
    const next = [...answers];
    // Skipping a missing question picks the lowest-scoring answer (Meh/Naughty) so nothing is lost.
    next[step] = 0;
    setAnswers(next);
    clearTimeout(advanceRef.current);
    setStep((s) => Math.min(total, s + 1));
  };
  const back = () => {
    clearTimeout(advanceRef.current);
    setStep((s) => Math.max(0, s - 1));
    setSays("Changed your mind? Allowed. For now.");
  };
  const submit = async () => {
    setBusy(true);
    try {
      const answerIds = answers.map((idx, i) => quiz.questions[i].answers[idx].id);
      const r = await api.post(`/groups/${groupId}/quiz/submit`, { answers: answerIds });
      setData((d) => ({ ...d, my_result: r.data.result }));
      setFresh(true);
    } catch (e) {
      toast.error(errMsg(e));
      if (e?.response?.status === 409) {
        const r = await api.get(`/groups/${groupId}/quiz/me`);
        if (r.data?.result) setData((d) => ({ ...d, my_result: r.data.result }));
      }
    } finally {
      setBusy(false);
    }
  };

  const leader = (group.members || []).find((m) => m.is_leader);
  const leaderFirst = leader ? (leader.name || "").split(/\s+/)[0] : "";

  return (
    <div className="photo-bg photo-velvet page">
      <div className="page-inner">
        <div className="grid items-start gap-10 md:grid-cols-[auto_minmax(0,1fr)]">
          <SantaFrame
            says={step === total ? "That’s all of them. Ready to submit? I only check once." : says}
            mood="meh"
            plaque="Quizmaster"
            className="md:sticky md:top-28"
            testId="quiz-santa"
          />
          <section className="lace lace-ribbons" aria-labelledby="q-head" data-testid="quiz-card">
            <div className="mb-6 flex flex-col items-center gap-1 text-center">
              <Ornaments total={total} current={step} answered={answers} />
              <span className="label-mono mt-1" data-testid="quiz-step-label">
                {step < total ? `Question ${step + 1} of ${total}` : `All ${total} answered`}
              </span>
              {leader && (
                <p className="quiz-written-by" data-testid="quiz-written-by">
                  Written by {leaderFirst}, your Quizmaster
                </p>
              )}
              <p className="quiz-group-sub" data-testid="quiz-group-sub">{group.name}’s quiz</p>
            </div>
            {step < total ? (
              <div key={step} className="fade-up">
                {hasText ? (
                  <h2
                    id="q-head"
                    ref={headingRef}
                    tabIndex={-1}
                    className="quiz-question outline-none"
                    data-testid="quiz-question"
                  >{q.text}</h2>
                ) : (
                  <div className="quiz-missing" data-testid="quiz-question-missing">
                    <h2 className="quiz-question" ref={headingRef} tabIndex={-1} id="q-head">This question went missing in the post. Skip it?</h2>
                    <button type="button" className="btn btn-ghost btn-sm mt-3" onClick={skip} data-testid="quiz-skip-missing">Skip this question</button>
                  </div>
                )}
                {hasText && (
                  <div className="quiz-answers flex flex-col gap-3" role="group" aria-label="Answers">
                    {q.answers.map((a, i) => (
                      <button key={a.id} type="button" className="option" aria-pressed={answers[step] === i} onClick={() => choose(i)} data-testid={`quiz-option-${LETTERS[i].toLowerCase()}`}>
                        <span className="letter" aria-hidden="true">{LETTERS[i]}</span>
                        <span>{a.text}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="fade-up text-center">
                <h1 id="q-head" ref={headingRef} tabIndex={-1} className="m-0 text-3xl font-extrabold outline-none">Seal your fate?</h1>
                <p className="m-0 mt-3 text-lg">One go only. Once it’s sealed, Santa won’t take questions.</p>
                <button className="btn btn-red mt-6" onClick={submit} disabled={busy || answers.some((a) => a == null)} data-testid="quiz-submit-button">{busy ? "Melting the wax…" : "Submit to Santa"}</button>
              </div>
            )}
            <div className="mt-8 flex items-center justify-between">
              <button type="button" className="btn btn-ghost btn-sm" onClick={back} disabled={step === 0} data-testid="quiz-back-button"><ArrowLeft size={16} aria-hidden="true" /> Back</button>
              {step < total && answers[step] != null && (
                <button type="button" className="btn btn-pine btn-sm" onClick={() => { clearTimeout(advanceRef.current); setStep(step + 1); }} data-testid="quiz-next-button">Next</button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
