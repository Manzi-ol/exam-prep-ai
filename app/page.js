import { questions, subjects } from "../lib/questions.mjs";

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <p className="eyebrow">Revision that shows its work</p>
        <h1>Practise, score, understand the miss.</h1>
        <p className="lead">
          A compact question bank for Mathematics, Biology and Geography with
          explanations, staged hints and a scored review. No account, no network
          required. Optional AI explanations are off unless you enable them.
        </p>
        <div className="hero-actions">
          <a className="btn primary" href="/practice">Start a practice run</a>
          <a className="btn ghost" href="/bank">Browse all {questions.length} questions</a>
        </div>
      </section>

      <div className="stats">
        <div className="stat"><strong>{questions.length}</strong><span>Questions with explanations</span></div>
        <div className="stat"><strong>{subjects.length}</strong><span>Subjects</span></div>
        <div className="stat"><strong>60%</strong><span>Pass mark</span></div>
      </div>

      <div className="subject-grid">
        {subjects.map((s) => {
          const count = questions.filter((q) => q.subject === s.id).length;
          return (
            <article className="subject" key={s.id}>
              <span className="count">{count} questions</span>
              <h3>{s.name}</h3>
              <p>{s.description}</p>
              <a className="btn small ghost" href={`/practice?subject=${s.id}`}>Practise {s.short}</a>
            </article>
          );
        })}
      </div>
    </>
  );
}