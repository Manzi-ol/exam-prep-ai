# Exam Prep AI

> Project #82 - [Manzi's 100 GitHub Projects Roadmap](https://github.com/Manzi-ol)

A focused practice app for secondary-school revision. It ships with 27
questions across Mathematics, Biology and Geography, timed practice runs,
scoring, answer review and a deterministic hint generator. An optional OpenAI
explanation layer is used only when it is explicitly enabled.

## Features

- 27 curated questions, each with four options, a written explanation and two
  authored hints
- Subject selection and question-count control
- Deterministic question selection (seeded shuffle), so a run is reproducible
- Live progress, scoring by subject, pass mark at 60 percent
- Full review after submitting: your answer, the correct answer and explanation
- Rule-based hints that never need a network call
- Best score saved in localStorage
- Optional `OPENAI_API_KEY` enrichment behind an explicit `ENABLE_OPENAI=1` flag
- Tests for selection, scoring, hints and the enrichment fallback

## Install and run

```bash
npm install
npm run dev
```

Open http://localhost:3000, choose subjects and start a quiz.

```bash
npm run build
npm start
```

## Test

```bash
npm test
```

## Optional AI enrichment

The app works fully offline. To enable richer explanations, set both variables
before starting the server:

```bash
OPENAI_API_KEY=sk-...
ENABLE_OPENAI=1
npm run dev
```

Without `ENABLE_OPENAI=1` the key is ignored. If the API call fails, times out
or returns an unexpected shape, the route falls back to the local explanation.
The key is only read on the server inside `app/api/explain/route.js`.

## Project layout

| Path | Purpose |
|------|---------|
| `app/page.js` | Landing page with subjects and question-bank stats |
| `app/practice/page.js` | Quiz runner, scoring and review |
| `app/bank/page.js` | Browsable question bank with explanations |
| `app/api/explain/route.js` | Server route for optional AI enrichment |
| `lib/questions.mjs` | Question bank and subject metadata |
| `lib/quiz.mjs` | Selection, scoring, hints and review helpers |
| `lib/enrich.mjs` | Config gate, fallback and optional API call |
| `tests/quiz.test.mjs` | Node test suite |

## How it works

1. `selectQuestions` filters the bank by subject and applies a seeded
   mulberry32 shuffle, so the same seed always produces the same paper.
2. The practice page stores answers in an array indexed like the paper. On
   submit, `scoreQuiz` computes totals, a per-subject breakdown and the pass
   state; `reviewQuiz` joins each question to the chosen option.
3. Hints are generated from authored hint text plus deterministic rules about
   the topic and option set. No model is required.
4. `explainWithFallback` checks `enrichmentConfig` first. Only when both the
   key and the enable flag are present does it call the API; every error path
   returns the local explanation with `source: "fallback"`.

## Roadmap

Project #82, Phase 5: Flagship products, in Manzi's
[100 GitHub Projects](https://github.com/Manzi-ol) roadmap.

---

Built by [Manzi](https://github.com/Manzi-ol).

## Deploy

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Manzi-ol/exam-prep-ai)

The repo ships a `render.yaml` blueprint, a `Procfile`, and a `Dockerfile`, so it can run on any container host:

```bash
docker build -t exam-prep-ai .
docker run -p 3000:3000 -e PORT=3000 exam-prep-ai
```
