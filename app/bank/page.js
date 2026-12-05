"use client";

import { useMemo, useState } from "react";
import { questions, subjects } from "../../lib/questions.mjs";

const LETTERS = ["A", "B", "C", "D"];

export default function BankPage() {
  const [subject, setSubject] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return questions.filter((item) => {
      if (subject !== "all" && item.subject !== subject) return false;
      if (!q) return true;
      return [item.prompt, item.topic, item.explanation].join(" ").toLowerCase().includes(q);
    });
  }, [subject, query]);

  return (
    <>
      <div className="hero">
        <p className="eyebrow">Question bank</p>
        <h1>All {questions.length} questions</h1>
        <p className="lead">
          Every question includes its explanation. Open a card to check the
          answer after you have thought it through.
        </p>
      </div>

      <div className="panel" style={{ display: "grid", gridTemplateColumns: "1fr 220px", gap: 12, marginBottom: 20 }}>
        <div className="field">
          <label htmlFor="q">Search</label>
          <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cell, lake, percentage..." />
        </div>
        <div className="field">
          <label htmlFor="subject">Subject</label>
          <select id="subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="all">All subjects</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
      </div>

      <p style={{ color: "var(--muted)", fontSize: 14 }}>{filtered.length} shown</p>

      {filtered.length === 0 ? (
        <div className="empty">
          <h3>Nothing matches</h3>
          <p>Try a shorter search term or another subject.</p>
        </div>
      ) : (
        filtered.map((q) => (
          <details className="bank-item" key={q.id}>
            <summary>
              <span>{q.prompt}</span>
              <span className="chip">{subjects.find((s) => s.id === q.subject)?.short}</span>
            </summary>
            <div className="bank-body">
              <ol type="A">
                {q.options.map((option, i) => (
                  <li key={option} className={i === q.answer ? "correct" : ""}>
                    {option}{i === q.answer ? " (correct)" : ""}
                  </li>
                ))}
              </ol>
              <div className="answer">
                <strong style={{ color: "var(--ink)" }}>Why:</strong> {q.explanation}
              </div>
              <p style={{ marginBottom: 0 }}>
                Hints: {q.hints.map((h, i) => <span key={h}>{i > 0 ? " / " : ""}{h}</span>)}
              </p>
            </div>
          </details>
        ))
      )}
    </>
  );
}