/**
 * Google Gemini API 클라이언트
 * 식재료 사진 인식(멀티모달)과 AI 코치 텍스트 생성에 사용합니다.
 */

const GEMINI_MODEL = "gemini-3.6-flash";
const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";
export const GEMINI_TIMEOUT_MS = 90_000;

export interface GeminiMessage {
  role: "user" | "model";
  parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }>;
}

export interface GenerateContentRequest {
  contents: [{ role: "user"; parts: [{ text: string }] }];
  generationConfig: {
    maxOutputTokens: number;
    responseMimeType?: string;
    responseSchema?: Record<string, unknown>;
    thinkingConfig?: { thinkingLevel: "minimal" };
  };
  systemInstruction?: { parts: [{ text: string }] };
}

export interface GenerateContentOptions {
  responseSchema?: Record<string, unknown>;
}

function getGeminiApiKey(): string {
  const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;
  return env?.["VITE_GEMINI_API_KEY"]?.trim() ?? "";
}

export function isGeminiConfigured(): boolean {
  return Boolean(getGeminiApiKey());
}

export function createGenerateContentRequest(
  prompt: string,
  systemInstruction?: string,
  options?: GenerateContentOptions,
): GenerateContentRequest {
  const body: GenerateContentRequest = {
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: {
      maxOutputTokens: 8192,
    },
  };

  if (systemInstruction?.trim()) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  if (options?.responseSchema) {
    body.generationConfig.maxOutputTokens = 16_384;
    body.generationConfig.thinkingConfig = { thinkingLevel: "minimal" };
    body.generationConfig.responseMimeType = "application/json";
    body.generationConfig.responseSchema = options.responseSchema;
  }

  return body;
}

export function extractGeminiText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const candidates = (payload as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates)) return "";

  return candidates
    .flatMap((candidate) => {
      if (!candidate || typeof candidate !== "object") return [];
      const content = (candidate as { content?: unknown }).content;
      if (!content || typeof content !== "object") return [];
      const parts = (content as { parts?: unknown }).parts;
      return Array.isArray(parts) ? parts : [];
    })
    .map((part) => {
      if (!part || typeof part !== "object") return "";
      const text = (part as { text?: unknown }).text;
      return typeof text === "string" ? text : "";
    })
    .join("");
}

async function requestGemini(body: object): Promise<unknown> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error("Gemini API 키가 설정되지 않았습니다.");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const response = await fetch(`${GEMINI_BASE_URL}/models/${GEMINI_MODEL}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`Gemini API 오류: ${response.status} - ${errorBody.slice(0, 240)}`);
    }

    return await response.json();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Gemini 응답 시간이 초과되었습니다.");
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Gemini API에 일반 텍스트 응답을 요청합니다. */
export async function generateText(prompt: string, systemInstruction?: string): Promise<string> {
  const data = await requestGemini(createGenerateContentRequest(prompt, systemInstruction));
  const text = extractGeminiText(data).trim();
  if (!text) throw new Error("Gemini 응답이 비어 있습니다.");
  return text;
}

export function parseGeminiJson<T>(text: string): T {
  const trimmed = text.trim();
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const firstObject = withoutFence.search(/\{|\[/);
  const lastObject = Math.max(withoutFence.lastIndexOf("}"), withoutFence.lastIndexOf("]"));
  const candidate =
    firstObject >= 0 && lastObject >= firstObject
      ? withoutFence.slice(firstObject, lastObject + 1)
      : withoutFence;

  try {
    return JSON.parse(candidate) as T;
  } catch {
    throw new Error("Gemini가 올바른 JSON 식단을 반환하지 않았습니다.");
  }
}

export async function generateJson<T>(
  prompt: string,
  systemInstruction: string,
  responseSchema: Record<string, unknown>,
): Promise<T> {
  const data = await requestGemini(
    createGenerateContentRequest(prompt, systemInstruction, { responseSchema }),
  );
  const text = extractGeminiText(data).trim();
  if (!text) throw new Error("Gemini 식단 응답이 비어 있습니다.");
  return parseGeminiJson<T>(text);
}

/** Gemini API에 이미지 + 텍스트 멀티모달 요청을 보냅니다. */
export async function analyzeImage(
  imageBase64: string,
  mimeType: string,
  prompt: string,
): Promise<string> {
  const data = await requestGemini({
    contents: [
      {
        role: "user",
        parts: [{ inlineData: { mimeType, data: imageBase64 } }, { text: prompt }],
      },
    ],
    generationConfig: {
      maxOutputTokens: 4096,
      responseMimeType: "application/json",
    },
    systemInstruction: {
      parts: [
        {
          text: `당신은 냉장고 사진에서 식재료를 식별하는 전문가입니다.
응답은 반드시 다음 JSON 배열 형식으로 반환합니다:
[
  {
    "name": "식재료 한국어 이름",
    "altNames": ["대안 이름1", "대안 이름2"],
    "quantity": 숫자,
    "unit": "개|g|kg|ml|L|팩|봉|병|모|줌|적당량",
    "confidence": 0.0~1.0,
    "expiryDate": "YYYY-MM-DD 또는 null",
    "storage": "냉장|냉동|실온|기타",
    "category": "채소|과일|육류|수산물|유제품|달걀|양념|가공식품|기타"
  }
]
- 사진에서 확인할 수 없는 수량은 estimate=true로 표시
- 날짜를 읽을 수 없으면 expiryDate: null
- 식품이 아닌 물체는 포함하지 마세요`,
        },
      ],
    },
  });

  return extractGeminiText(data).trim() || "[]";
}
