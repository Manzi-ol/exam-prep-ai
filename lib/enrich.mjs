import { fallbackExplanation } from "./quiz.mjs";

export const DEFAULT_MODEL = "gpt-4o-mini";
export const DEFAULT_BASE_URL = "https://api.openai.com/v1";
export const DEFAULT_TIMEOUT_MS = 8000;

export function enrichmentConfig(env = {}) {
  const apiKey = env.OPENAI_API_KEY || "";
  const flag = String(env.ENABLE_OPENAI || "").toLowerCase();
  const explicitlyEnabled = flag === "1" || flag === "true" || flag === "yes";
  return {
    enabled: Boolean(apiKey && explicitlyEnabled),
    apiKey,
    model: env.OPENAI_MODEL || DEFAULT_MODEL,
    baseUrl: (env.OPENAI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, ""),
    reason: !apiKey
      ? "missing OPENAI_API_KEY"
      : !explicitlyEnabled
      ? "OPENAI enrichment not explicitly enabled"
      : "enabled",
  };
}

export function buildRequestBody(question, model = DEFAULT_MODEL) {
  return {
    model,
    temperature: 0.2,
    max_tokens: 220,
    messages: [
      {
        role: "system",
        content:
          "You are a patient secondary-school tutor. Explain the answer in at most three sentences. Use plain ASCII text and no markdown.",
      },
      {
        role: "user",
        content:
          `Subject: ${question.subject}\nTopic: ${question.topic}\nQuestion: ${question.prompt}\n` +
          `Options: ${question.options.join(" | ")}\nCorrect answer: ${question.options[question.answer]}\n` +
          `Draft explanation: ${question.explanation}`,
      },
    ],
  };
}

export function extractText(payload) {
  if (!payload || !Array.isArray(payload.choices) || payload.choices.length === 0) return "";
  const message = payload.choices[0] && payload.choices[0].message;
  const content = message && message.content;
  return typeof content === "string" ? content.trim() : "";
}

export async function explainWithFallback(question, options = {}) {
  const env = options.env || {};
  const config = enrichmentConfig(env);
  const fallback = fallbackExplanation(question);

  if (!config.enabled) {
    return { text: fallback, source: "fallback", reason: config.reason };
  }

  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    return { text: fallback, source: "fallback", reason: "fetch unavailable" };
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutMs = Number(options.timeoutMs) || DEFAULT_TIMEOUT_MS;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetchImpl(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify(buildRequestBody(question, config.model)),
      signal: controller ? controller.signal : undefined,
    });
    if (!response || !response.ok) {
      return { text: fallback, source: "fallback", reason: `HTTP ${response ? response.status : "error"}` };
    }
    const payload = await response.json();
    const text = extractText(payload);
    if (!text) {
      return { text: fallback, source: "fallback", reason: "empty completion" };
    }
    return { text, source: "openai", model: config.model };
  } catch (err) {
    return { text: fallback, source: "fallback", reason: "request failed" };
  } finally {
    if (timer) clearTimeout(timer);
  }
}