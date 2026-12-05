import test from "node:test";
import assert from "node:assert/strict";
import { questions, subjects } from "../lib/questions.mjs";
import {
  PASS_PERCENT,
  fallbackExplanation,
  hintFor,
  mulberry32,
  reviewQuiz,
  scoreQuiz,
  selectQuestions,
  shuffle,
  subjectBreakdown,
} from "../lib/quiz.mjs";
import { enrichmentConfig, explainWithFallback, extractText, buildRequestBody } from "../lib/enrich.mjs";

test("question bank has at least 25 valid questions across 3 subjects", () => {
  assert.equal(subjects.length, 3);
  assert.ok(questions.length >= 25);
  for (const q of questions) {
    assert.ok(subjects.some((s) => s.id === q.subject), `bad subject on ${q.id}`);
    assert.equal(q.options.length, 4);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4);
    assert.ok(q.explanation.length > 20);
    assert.ok(q.hints.length >= 2);
  }
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
  for (const s of subjects) {
    assert.ok(questions.filter((q) => q.subject === s.id).length >= 8);
  }
});

test("seeded shuffle is deterministic and keeps every item", () => {
  const a = shuffle([1, 2, 3, 4, 5, 6], 42);
  const b = shuffle([1, 2, 3, 4, 5, 6], 42);
  const c = shuffle([1, 2, 3, 4, 5, 6], 43);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.deepEqual([...a].sort((x, y) => x - y), [1, 2, 3, 4, 5, 6]);
  assert.ok(mulberry32(7)() >= 0 && mulberry32(7)() < 1);
});

test("selectQuestions filters subjects, respects the count and is reproducible", () => {
  const math = selectQuestions(questions, { subjects: ["mathematics"], count: 5, seed: 9 });
  assert.equal(math.length, 5);
  assert.ok(math.every((q) => q.subject === "mathematics"));
  assert.deepEqual(
    math.map((q) => q.id),
    selectQuestions(questions, { subjects: ["mathematics"], count: 5, seed: 9 }).map((q) => q.id)
  );

  const mixed = selectQuestions(questions, { count: 8, seed: 3 });
  assert.equal(mixed.length, 8);
  assert.equal(new Set(mixed.map((q) => q.id)).size, 8);

  const all = selectQuestions(questions, { count: 999, seed: 1 });
  assert.equal(all.length, questions.length);

  const clamped = selectQuestions(questions, { count: 0, seed: 1 });
  assert.equal(clamped.length, 1);

  const unknown = selectQuestions(questions, { subjects: ["chemistry"], count: 4, seed: 1 });
  assert.equal(unknown.length, 4);
});

test("scoreQuiz counts correct, incorrect and unanswered answers", () => {
  const paper = selectQuestions(questions, { count: 5, seed: 5 });
  const allCorrect = paper.map((q) => q.answer);
  const perfect = scoreQuiz(paper, allCorrect);
  assert.equal(perfect.correct, 5);
  assert.equal(perfect.percent, 100);
  assert.equal(perfect.passed, true);
  assert.equal(perfect.unanswered, 0);

  const withWrong = [...allCorrect];
  withWrong[0] = (paper[0].answer + 1) % 4;
  const oneWrong = scoreQuiz(paper, withWrong);
  assert.equal(oneWrong.correct, 4);
  assert.equal(oneWrong.incorrect, 1);
  assert.equal(oneWrong.percent, 80);

  const missing = [allCorrect[0], null, undefined, -1, 9];
  const partial = scoreQuiz(paper, missing);
  assert.equal(partial.correct, 1);
  assert.equal(partial.unanswered, 4);
  assert.equal(partial.percent, 20);
  assert.equal(partial.passed, false);
});

test("scoreQuiz handles an empty paper and per-subject totals", () => {
  const empty = scoreQuiz([], []);
  assert.equal(empty.total, 0);
  assert.equal(empty.percent, 0);
  assert.equal(empty.passed, false);

  const paper = [
    questions.find((q) => q.subject === "mathematics"),
    questions.find((q) => q.subject === "biology"),
    questions.find((q) => q.subject === "biology"),
  ];
  const score = scoreQuiz(paper, [paper[0].answer, paper[1].answer, null]);
  assert.equal(score.perSubject.mathematics.correct, 1);
  assert.equal(score.perSubject.biology.correct, 1);
  assert.equal(score.perSubject.biology.total, 2);
  const breakdown = subjectBreakdown(score);
  assert.equal(breakdown.find((b) => b.id === "biology").percent, 50);
  assert.equal(PASS_PERCENT, 60);
});

test("reviewQuiz reports the chosen and correct text", () => {
  const q = questions[0];
  const review = reviewQuiz([q], [(q.answer + 1) % 4]);
  assert.equal(review.length, 1);
  assert.equal(review[0].correct, false);
  assert.equal(review[0].answerText, q.options[q.answer]);
  assert.equal(review[0].chosenText, q.options[(q.answer + 1) % 4]);
  assert.ok(review[0].explanation.length > 10);

  const unanswered = reviewQuiz([q], [null]);
  assert.equal(unanswered[0].chosen, null);
  assert.equal(unanswered[0].chosenText, "Not answered");
});

test("hints are deterministic, staged and never empty", () => {
  const q = questions[1];
  assert.equal(hintFor(q, 0), q.hints[0]);
  assert.equal(hintFor(q, 1), q.hints[1]);
  assert.equal(hintFor(q, 0), hintFor(q, 0));
  assert.ok(hintFor(q, 2).includes(q.options[0]));
  const derived = { ...q, hints: [] };
  assert.ok(hintFor(derived, 0).length > 10);
  assert.ok(fallbackExplanation(q).includes(q.options[q.answer]));
});

test("enrichment is disabled unless the key and the explicit flag are both set", () => {
  assert.equal(enrichmentConfig({}).enabled, false);
  assert.equal(enrichmentConfig({ OPENAI_API_KEY: "sk-test" }).enabled, false);
  assert.equal(enrichmentConfig({ ENABLE_OPENAI: "1" }).enabled, false);
  assert.equal(enrichmentConfig({ OPENAI_API_KEY: "sk-test", ENABLE_OPENAI: "0" }).enabled, false);
  const on = enrichmentConfig({ OPENAI_API_KEY: "sk-test", ENABLE_OPENAI: "1" });
  assert.equal(on.enabled, true);
  assert.equal(on.model, "gpt-4o-mini");
  assert.equal(on.baseUrl, "https://api.openai.com/v1");
  const custom = enrichmentConfig({
    OPENAI_API_KEY: "k",
    ENABLE_OPENAI: "true",
    OPENAI_MODEL: "gpt-4o-mini",
    OPENAI_BASE_URL: "https://example.test/v1/",
  });
  assert.equal(custom.baseUrl, "https://example.test/v1");
});

test("fallback explanation is returned without a key or a network call", async () => {
  let called = 0;
  const result = await explainWithFallback(questions[0], {
    env: {},
    fetchImpl: async () => { called += 1; throw new Error("should not run"); },
  });
  assert.equal(called, 0);
  assert.equal(result.source, "fallback");
  assert.equal(result.text, fallbackExplanation(questions[0]));
});

test("enabled enrichment falls back on HTTP errors and empty completions", async () => {
  const env = { OPENAI_API_KEY: "sk-test", ENABLE_OPENAI: "1" };
  const httpError = await explainWithFallback(questions[0], {
    env,
    fetchImpl: async () => ({ ok: false, status: 429 }),
  });
  assert.equal(httpError.source, "fallback");

  const empty = await explainWithFallback(questions[0], {
    env,
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ choices: [] }) }),
  });
  assert.equal(empty.source, "fallback");

  const broken = await explainWithFallback(questions[0], {
    env,
    fetchImpl: async () => { throw new Error("network down"); },
  });
  assert.equal(broken.source, "fallback");
});

test("enabled enrichment returns model text on a valid response", async () => {
  const env = { OPENAI_API_KEY: "sk-test", ENABLE_OPENAI: "1" };
  let seenUrl = "";
  let seenBody = null;
  const result = await explainWithFallback(questions[0], {
    env,
    fetchImpl: async (url, init) => {
      seenUrl = url;
      seenBody = JSON.parse(init.body);
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: "A model answer." } }] }) };
    },
  });
  assert.equal(result.source, "openai");
  assert.equal(result.text, "A model answer.");
  assert.equal(seenUrl, "https://api.openai.com/v1/chat/completions");
  assert.equal(seenBody.model, "gpt-4o-mini");
  assert.ok(seenBody.messages.length === 2);
  assert.equal(extractText({}), "");
  assert.equal(buildRequestBody(questions[0]).messages[1].content.includes("Correct answer"), true);
});