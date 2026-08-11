import assert from "node:assert/strict";
import { cleanCoachText, removeChatMessage } from "./chat";
import type { ChatMessage } from "./types";

const markdownResponse = `### 추천 메뉴
**두부 김치 볶음**
* **보유 재료:** 두부, 김치
> 소비기한을 확인하세요.
*(알레르기 재료는 제외했어요.)*
---
안전하게 조리하세요.`;

const cleaned = cleanCoachText(markdownResponse);
assert.doesNotMatch(cleaned, /\*\*/);
assert.doesNotMatch(cleaned, /^>/m);
assert.doesNotMatch(cleaned, /\*\([^\n]+\)\*/);
assert.doesNotMatch(cleaned, /^#/m);
assert.doesNotMatch(cleaned, /^---+$/m);
assert.match(cleaned, /두부 김치 볶음/);
assert.match(cleaned, /• 보유 재료:/);

const chat: ChatMessage[] = [
  { id: "user-1", role: "user", text: "두부 요리 추천해줘", createdAt: "2026-08-09T08:00:00.000Z" },
  {
    id: "assistant-1",
    role: "assistant",
    text: "두부 요리를 추천해요.",
    createdAt: "2026-08-09T08:00:02.000Z",
  },
];

assert.deepEqual(removeChatMessage(chat, "assistant-1"), [chat[0]]);
assert.deepEqual(removeChatMessage(chat, "missing"), chat);

console.log("coach text is cleaned and chat messages can be removed");
