import { questions } from "./questions.mjs";

export function getQuestion(id) {
  return questions.find((q) => q.id === id) || null;
}