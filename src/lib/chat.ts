import type { ChatMessage } from "./types";

/** Gemini가 반환하는 Markdown 장식을 채팅 화면에 맞는 일반 텍스트로 정리합니다. */
export function cleanCoachText(text: string): string {
  return text
    .replace(/\*\*/g, "")
    .replace(/__(.*?)__/gs, "$1")
    .replace(/^\s*#{1,6}\s*/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*---+\s*$/gm, "")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function removeChatMessage(chat: ChatMessage[], messageId: string): ChatMessage[] {
  return chat.filter((message) => message.id !== messageId);
}
