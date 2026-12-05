"use client";

import { useEffect, useMemo, useState } from "react";
import { questions, subjects } from "../../lib/questions.mjs";
import {
  BEST_SCORE_KEY,
  reviewQuiz,
  scoreMessage,
  scoreQuiz,
  selectQuestions,
  subjectBreakdown,
} from "../../lib/quiz.mjs";

const LETTERS = ["A", "B", "C", "D"];

export default function PracticePage() {
  const [stage, setStage] = useState("setup");
  const [chosenSubjects, setChosenSubjects] = useState(["mathematics", "biology"]);
  const [count, setCount] = useState(10);
  const [paper, setPaper] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [index, setIndex] = useState(0);
  const [hintStep, setHintStep] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [seed, setSeed] = useState(1);
  const [best, setBest] = useState(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BEST_SCORE_KEY);
      if (raw) setBest(JSON.parse(raw));
    } catch (err) {
      setBest(null);
    }
  }, []);

  const score = useMemo(
    () => (stage === "review" ? scoreQuiz(paper, answers) : null),
    [stage, paper, answers]
  );
  const review = useMemo(
    () => (stage === "review" ? reviewQuiz(paper, answers) : []),
    [stage, paper, answers]
  );

  function toggleSubject(id) {
    setChosenSubjects((current) =>
      current.includes(id) ? current.filter((s) => s !== id) : [...current, id]
    );
  }

  function start() {
    const nextSeed = seed + 1;
    const chosen = selectQuestions(questions, {
      subjects: chosenSubjects,
      count,
      seed: nextSeed,
    });
    setSeed(nextSeed);
    setPaper(chosen);
    setAnswers(new Array(chosen.length).fill(null));
    setIndex(0);
    setHintStep(0);
    setShowHint(false);
    setStage("quiz");
  }

  function answer(optionIndex) {
    setAnswers((current) => {
      const next = [...current];
      next[index] = optionIndex;
      return next;
    });
  }

  function submit() {
    const result = scoreQuiz(paper, answers);
    const record = { percent: result.percent, correct: result.correct, total: result.total, at: new Date().toISOString() };
    try {
      const previous = window.localStorage.getItem(BEST_SCORE_KEY);
      const parsed = previous ? JSON.parse(previous) : null;
      if (!parsed || record.percent >= parsed.percent) {
        window.localStorage.setItem(BEST_SCORE_KEY, JSON.stringify(record));
        setBest(record);
      }
    } catch (err) {
      /* storage is optional */
    }
    setStage("review");
  }

  function restart() {
    setStage("setup");
    setPaper([]);
    setAnswers([]);
    setIndex(0);
  }

  if (stage === "setup") {
    const pool = chosenSubjects.length
      ? questions.filter((q) => chosenSubjects.includes(q.subject)).length
      : questions.length;
    return (
      <>
        <div className="hero">
          <p className="eyebrow">Practice run</p>
          <h1>Set up your paper</h1>
          <p className="lead">
            Pick one or more subjects and a question count. The selector uses a
            seeded shuffle, so every run is a fresh but reproducible paper.
          </p>
        </div>

        <div className="panel setup">
          <div>
            <div className="field" style={{ marginBottom: 10 }}>
              <label>Subjects</label>
            </div>
            <div className="check-row">
              {subjects.map((s) => (
                <label className="check" key={s.id}>
                  <input
                    type="checkbox"
                    checked={chosenSubjects.includes(s.id)}
                    onChange={() => toggleSubject(s.id)}
                  />
                  {s.name}
                </label>
              ))}
            </div>
          </div>

          <div className="field" style={{ maxWidth: 240 }}>
            <label htmlFor="count">Number of questions</label>
            <select id="count" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {[5, 10, 15, 20, 27].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          <p style={{ color: "var(--muted)", margin: 0, fontSize: 14 }}>
            {pool} question{pool === 1 ? "" : "s"} available in the selected set.
            {best ? ` Best score so far: ${best.percent}% (${best.correct}/${best.total}).` : ""}
          </p>

          <div>
            <button
              type="button"
              className="btn primary"
              onClick={start}
              disabled={chosenSubjects.length === 0}
            >
              Start practice
            </button>
          </div>
        </div>
      </>
    );
  }

  if (stage === "quiz") {
    const q = paper[index];
    const selected = answers[index];
    const answeredCount = answers.filter((a) => Number.isInteger(a)).length;
    return (
      <>
        <div className="quiz-top">
          <span>Question {index + 1} of {paper.length}</span>
          <span>{answeredCount} answered</span>
        </div>
        <div className="progress">
          <span style={{ width: `${((index + 1) / paper.length) * 100}%` }} />
        </div>

        <div className="question">
          <div className="meta">
            <span className="chip accent">{subjects.find((s) => s.id === q.subject)?.name || q.subject}</span>
            <span className="chip">{q.topic}</span>
            <span className="chip">{q.difficulty}</span>
          </div>
          <h2>{q.prompt}</h2>
          <div className="options">
            {q.options.map((option, i) => (
              <button
                type="button"
                key={option}
                className={selected === i ? "option selected" : "option"}
                onClick={() => answer(i)}
              >
                <span className="letter">{LETTERS[i]}</span>
                <span>{option}</span>
              </button>
            ))}
          </div>

          {showHint ? <div className="hint">{q.hints[Math.min(hintStep, 2)] || "Read each option and eliminate one that cannot fit."}</div> : null}

          <div className="actions">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn ghost small" disabled={index === 0} onClick={() => { setIndex(index - 1); setShowHint(false); }}>
                Previous
              </button>
              <button
                type="button"
                className="btn ghost small"
                onClick={() => {
                  if (showHint && hintStep < 2) setHintStep(hintStep + 1);
                  setShowHint(true);
                }}
              >
                {showHint ? "Next hint" : "Show hint"}
              </button>
            </div>
            {index < paper.length - 1 ? (
              <button type="button" className="btn primary" onClick={() => { setIndex(index + 1); setShowHint(false); }}>
                Next question
              </button>
            ) : (
              <button type="button" className="btn primary" onClick={submit}>Finish and score</button>
            )}
          </div>
        </div>

        <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 14 }}>
          Questions can be left unanswered; they count as incorrect in the score.
        </p>
      </>
    );
  }

  const breakdown = subjectBreakdown(score);
  return (
    <>
      <div className="panel">
        <div className="score-hero">
          <div className={score.passed ? "score-ring pass" : "score-ring fail"}>
            <div style={{ textAlign: "center" }}>
              <strong>{score.percent}%</strong>
              <span>{score.passed ? "Passed" : "Below pass"}</span>
            </div>
          </div>
          <div>
            <h1 style={{ fontSize: 30, marginBottom: 8 }}>{scoreMessage(score.percent, score.total)}</h1>
            <p style={{ color: "var(--muted)", margin: "0 0 10px" }}>
              {score.correct} correct out of {score.total}. {score.incorrect} incorrect and {score.unanswered} unanswered.
            </p>
            <div className="breakdown">
              {breakdown.map((b) => (
                <span className="chip" key={b.id}>{b.name}: {b.correct}/{b.total} ({b.percent}%)</span>
              ))}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" className="btn primary" onClick={restart}>New practice run</button>
          <a className="btn ghost" href="/bank">Review the bank</a>
        </div>
      </div>

      <h2 style={{ marginTop: 30, fontSize: 20 }}>Answer review</h2>
      <div className="review">
        {review.map((r, i) => (
          <article className={r.correct ? "review-card ok" : "review-card bad"} key={r.id}>
            <h3>{i + 1}. {r.prompt}</h3>
            <p>Your answer: <strong>{r.chosenText}</strong></p>
            <p>Correct answer: <strong>{r.answerText}</strong></p>
            <p>{r.explanation}</p>
          </article>
        ))}
      </div>
    </>
  );
}