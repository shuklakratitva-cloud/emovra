import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useLang } from "../i18n.jsx";

export default function Training({ passedAt, onPassed }) {
  const [data, setData] = useState(null);
  const [step, setStep] = useState(0); // 0..lessons-1 = lessons, lessons = quiz
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { t, lang } = useLang();

  useEffect(() => {
    api(`/volunteer/training?lang=${lang === "hi" ? "hi" : "en"}`).then(setData).catch((e) => setErr(e.message));
  }, [lang]);

  if (err) return <div className="alert err">{err}</div>;
  if (!data) return <p className="muted">{t("Loading training…")}</p>;

  const total = data.lessons.length;
  const inQuiz = step >= total;

  async function submit() {
    setBusy(true);
    setErr("");
    try {
      const r = await api("/volunteer/training/submit", { method: "POST", body: { answers } });
      setResult(r);
      if (r.passed) onPassed?.(r);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="main-head">
        <div>
          <h1>{t("Training")}</h1>
          <p className="muted" style={{ margin: "6px 0 0" }}>
            {passedAt
              ? t("Done on {date}. Read it again any time.", { date: new Date(passedAt).toLocaleDateString() })
              : t("Five short lessons and an 8-question quiz. Pass it to start taking tickets. About 10 minutes.")}
          </p>
        </div>
        {passedAt && <span className="tag green">{t("Passed")}</span>}
      </div>

      <div className="steps-bar" aria-label={t("Progress")}>
        {data.lessons.map((l, i) => (
          <button key={l.id} className={`dot ${i === step ? "on" : i < step ? "done" : ""}`} onClick={() => { setStep(i); setResult(null); }}>
            {i + 1}
          </button>
        ))}
        <button className={`dot quiz ${inQuiz ? "on" : ""}`} onClick={() => setStep(total)}>{t("Quiz")}</button>
      </div>

      {!inQuiz ? (
        <div className="card lesson">
          <span className="small muted">{t("Lesson {n} of {total}", { n: step + 1, total })}</span>
          <h2 className="serif" style={{ fontSize: 30, margin: "4px 0 12px" }}>{data.lessons[step].title}</h2>
          <ul>
            {data.lessons[step].points.map((p, i) => <li key={i}>{p}</li>)}
          </ul>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18 }}>
            <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>{t("Back")}</button>
            <button className="btn" onClick={() => setStep(step + 1)}>{step + 1 === total ? t("Start the quiz") : t("Next")}</button>
          </div>
        </div>
      ) : (
        <div className="card">
          <h2 className="serif" style={{ fontSize: 30, margin: "0 0 4px" }}>{t("Quiz")}</h2>
          <p className="small muted" style={{ marginTop: 0 }}>{t("Get {pass} of {total} right to pass. You can retry as many times as you like.", { pass: data.passMark, total: data.questions.length })}</p>
          {err && <div className="alert err">{err}</div>}
          {data.questions.map((q, i) => {
            const wrong = result && result.wrong.includes(i);
            return (
              <fieldset key={i} className={`question ${wrong ? "wrong" : result ? "right" : ""}`}>
                <legend><b>{i + 1}.</b> {q.q}</legend>
                {q.options.map((o, j) => (
                  <label key={j} className={`option ${answers[i] === j ? "picked" : ""}`}>
                    <input
                      type="radio"
                      name={`q${i}`}
                      checked={answers[i] === j}
                      onChange={() => { const a = [...answers]; a[i] = j; setAnswers(a); setResult(null); }}
                    />
                    {o}
                  </label>
                ))}
                {wrong && <div className="small" style={{ color: "var(--red)" }}>{t("Not quite — look back at the lessons.")}</div>}
              </fieldset>
            );
          })}
          {result && (
            <div className={`alert ${result.passed ? "ok" : "err"}`}>
              {result.passed
                ? result.pointsEarned
                  ? t("You got {score}/{total}. You passed and earned {points} points. You can take tickets now.", { score: result.score, total: result.total, points: result.pointsEarned })
                  : t("You got {score}/{total}. You passed. You can take tickets now.", { score: result.score, total: result.total })
                : t("You got {score}/{total}. You need {pass}. Check the ones marked and try again.", { score: result.score, total: result.total, pass: data.passMark })}
            </div>
          )}
          <button className="btn block" disabled={busy || answers.filter((a) => a !== undefined).length < data.questions.length} onClick={submit}>
            {busy ? t("Checking…") : t("Check my answers")}
          </button>
        </div>
      )}
    </>
  );
}
