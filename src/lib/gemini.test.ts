import assert from "node:assert/strict";
import * as gemini from "./gemini";
import { createGenerateContentRequest, extractGeminiText, parseGeminiJson } from "./gemini";

assert.equal(
  Object.getOwnPropertyDescriptor(gemini, "GEMINI_TIMEOUT_MS")?.value,
  90_000,
  "meal plan generation must allow the 90-second timeout specified for 7-day plans",
);

const request = createGenerateContentRequest("두부로 20분 요리 추천해줘", "냉장고 재고: 두부 1모");
const config = request.generationConfig as Record<string, unknown>;

assert.equal(config["responseMimeType"], undefined);
assert.equal(config["temperature"], undefined);
assert.deepEqual(request.contents, [
  { role: "user", parts: [{ text: "두부로 20분 요리 추천해줘" }] },
]);
assert.deepEqual(request.systemInstruction, {
  parts: [{ text: "냉장고 재고: 두부 1모" }],
});

const jsonRequest = createGenerateContentRequest("식단을 JSON으로 만들어줘", "JSON만 반환", {
  responseSchema: { type: "object", properties: { ok: { type: "boolean" } } },
});
assert.equal(jsonRequest.generationConfig.responseMimeType, "application/json");
assert.equal(
  jsonRequest.generationConfig.maxOutputTokens,
  16_384,
  "structured meal plans need enough output tokens to finish their JSON response",
);
assert.deepEqual(
  (jsonRequest.generationConfig as Record<string, unknown>)["thinkingConfig"],
  { thinkingLevel: "minimal" },
  "structured meal plans should reserve output tokens instead of using the default thinking level",
);
assert.deepEqual(jsonRequest.generationConfig.responseSchema, {
  type: "object",
  properties: { ok: { type: "boolean" } },
});
assert.deepEqual(parseGeminiJson<{ ok: boolean }>('```json\n{"ok":true}\n```'), { ok: true });

assert.equal(
  extractGeminiText({
    candidates: [{ content: { parts: [{ text: "첫 문장" }, { text: "두 번째 문장" }] } }],
  }),
  "첫 문장두 번째 문장",
);

console.log("Gemini text request and response parsing are correct");
