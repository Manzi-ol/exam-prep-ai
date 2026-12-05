import { questions, subjects } from "./questions.mjs";

export const PASS_PERCENT = 60;
export const BEST_SCORE_KEY = "exam-prep-best-score-v1";

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, seed = 1) {
  const copy = [...list];
  const random = mulberry32(seed);
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function selectQuestions(bank = questions, options = {}) {
  const { subjects: subjectIds = [], count = 10, seed = 1 } = options;
  const wanted = subjectIds.filter((id) => subjects.some((s) => s.id === id));
  const pool = wanted.length ? bank.filter((q) => wanted.includes(q.subject)) : bank;
  const requested = Number(count);
  const safeCount = Number.isFinite(requested) ? requested : 10;
  const limit = Math.max(1, Math.min(safeCount, pool.length));
  return shuffle(pool, Number(seed) || 1).slice(0, limit);
}

export function scoreQuiz(quizQuestions, answers) {
  const perSubject = {};
  let correct = 0;
  let answered = 0;

  quizQuestions.forEach((q, index) => {
    if (!perSubject[q.subject]) {
      perSubject[q.subject] = { total: 0, correct: 0, answered: 0 };
    }
    const bucket = perSubject[q.subject];
    bucket.total += 1;
    const choice = Array.isArray(answers) ? answers[index] : undefined;
    const hasAnswer = Number.isInteger(choice) && choice >= 0 && choice < q.options.length;
    if (hasAnswer) {
      bucket.answered += 1;
      answered += 1;
    }
    if (hasAnswer && choice === q.answer) {
      bucket.correct += 1;
      correct += 1;
    }
  });

  const total = quizQuestions.length;
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  return {
    total,
    correct,
    incorrect: answered - correct,
    unanswered: total - answered,
    answered,
    percent,
    passed: total > 0 && percent >= PASS_PERCENT,
    perSubject,
  };
}

export function reviewQuiz(quizQuestions, answers) {
  return quizQuestions.map((q, index) => {
    const choice = Array.isArray(answers) ? answers[index] : null;
    const hasAnswer = Number.isInteger(choice) && choice >= 0 && choice < q.options.length;
    return {
      id: q.id,
      prompt: q.prompt,
      subject: q.subject,
      options: q.options,
      chosen: hasAnswer ? choice : null,
      chosenText: hasAnswer ? q.options[choice] : "Not answered",
      answer: q.answer,
      answerText: q.options[q.answer],
      correct: hasAnswer && choice === q.answer,
      explanation: q.explanation,
    };
  });
}

export function hintFor(question, step = 0) {
  const level = Math.max(0, Math.min(Number(step) || 0, 2));
  if (level === 0 && question.hints && question.hints[0]) return question.hints[0];
  if (level === 1 && question.hints && question.hints[1]) return question.hints[1];
  const letters = ["A", "B", "C", "D"];
  const optionList = question.options.map((opt, i) => `${letters[i] || i + 1}. ${opt}`).join(" ");
  if (level >= 2) {
    return `Compare the options directly: ${optionList} Use the explanation in the review to confirm why one fits best.`;
  }
  return `This is a ${question.difficulty || "standard"} ${question.topic || "general"} question. Read every option before choosing.`;
}

export function fallbackExplanation(question) {
  const letters = ["A", "B", "C", "D"];
  const letter = letters[question.answer] || String(question.answer + 1);
  return `${question.explanation} Correct option: ${letter}. ${question.options[question.answer]}`;
}

export function scoreMessage(percent, total) {
  if (total === 0) return "No questions selected.";
  if (percent >= 85) return "Excellent. You are ready for the exam.";
  if (percent >= 60) return "A solid pass. Review the missed questions to push higher.";
  return "Below the pass mark. Rework the explanations and try again.";
}

export function subjectBreakdown(score) {
  return subjects
    .filter((s) => score.perSubject[s.id])
    .map((s) => ({
      id: s.id,
      name: s.name,
      ...score.perSubject[s.id],
      percent:
        score.perSubject[s.id].total === 0
          ? 0
          : Math.round((score.perSubject[s.id].correct / score.perSubject[s.id].total) * 100),
    }));
}