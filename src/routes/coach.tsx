import { createFileRoute } from "@tanstack/react-router";
import {
  Cloud,
  History,
  Loader2,
  MessageCircle,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { AiLabel, Btn, Chip, EmptyState, IconBtn, Modal, inputClass } from "@/components/kit";
import {
  type ChatConversation,
  type ChatHistoryRepository,
  type StoredChatMessage,
  initializeChatHistory,
} from "@/lib/chat-history";
import { cleanCoachText, removeChatMessage } from "@/lib/chat";
import { buildCoachSystemInstruction } from "@/lib/coach-context";
import { todayISO, weekStartOf } from "@/lib/date";
import { generateText, isGeminiConfigured } from "@/lib/gemini";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/lib/types";

export const Route = createFileRoute("/coach")({
  head: () => ({
    meta: [
      { title: "AI 코치 | 스마트 냉장고" },
      {
        name: "description",
        content: "냉장고 재료와 식단을 바탕으로 대화하고, AI 코치 기록을 관리하세요.",
      },
      { property: "og:title", content: "AI 코치" },
      { property: "og:description", content: "냉장고 기반 AI 레시피 코치" },
    ],
  }),
  component: CoachPage,
});

const prompts = [
  "3일 안에 먹어야 할 재료 알려줘",
  "재료로 20분 요리 추천해줘",
  "이번 주 장보기 목록 줄여줘",
  "오늘 저녁 메뉴 바꿔줘",
];

function CoachPage() {
  const { activeInventory, plans, profile, recipes } = useStore();
  const [text, setText] = useState("");
  const [useInventory, setUseInventory] = useState(true);
  const [usePlan, setUsePlan] = useState(true);
  const [loading, setLoading] = useState(false);
  const [historyReady, setHistoryReady] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [session, setSession] = useState<{
    userId: string;
    repository: ChatHistoryRepository;
  } | null>(null);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [chat, setChat] = useState<StoredChatMessage[]>([]);
  const endOfChatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const nextSession = await initializeChatHistory();
        const savedConversations = await nextSession.repository.listConversations(
          nextSession.userId,
        );
        if (cancelled) return;

        setSession(nextSession);
        setConversations(savedConversations);
        // 처음 진입하면 항상 새 대화 화면으로 시작하고,
        // 이전 대화는 왼쪽 목록에서 선택했을 때만 불러온다.
        setActiveConversationId(null);
        setChat([]);
        setHistoryReady(true);
      } catch (error) {
        if (cancelled) return;
        console.warn("AI 코치 대화 기록을 불러오지 못했습니다.", error);
        setHistoryError("대화 기록 저장소에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    endOfChatRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat.length, loading]);

  const selectConversation = async (conversation: ChatConversation) => {
    if (!session || conversation.id === activeConversationId) return;

    try {
      const messages = await session.repository.listMessages(conversation.id);
      setActiveConversationId(conversation.id);
      setChat(messages);
      setHistoryOpen(false);
    } catch (error) {
      console.warn("AI 코치 대화를 불러오지 못했습니다.", error);
      toast.error("선택한 대화를 불러오지 못했어요.");
    }
  };

  const startNewConversation = () => {
    setActiveConversationId(null);
    setChat([]);
    setText("");
    setHistoryOpen(false);
  };

  const bumpConversation = (conversationId: string) => {
    setConversations((current) => {
      const conversation = current.find((item) => item.id === conversationId);
      if (!conversation) return current;

      return [
        { ...conversation, updatedAt: new Date().toISOString() },
        ...current.filter((item) => item.id !== conversationId),
      ];
    });
  };

  const saveAssistantMessage = async (
    currentSession: NonNullable<typeof session>,
    conversationId: string,
    answer: string,
  ) => {
    try {
      const saved = await currentSession.repository.appendMessage({
        conversationId,
        userId: currentSession.userId,
        role: "assistant",
        text: cleanCoachText(answer),
      });
      setChat((current) => [...current, saved]);
      bumpConversation(conversationId);
    } catch (error) {
      console.warn("AI 코치 답변을 저장하지 못했습니다.", error);
      toast.error("AI 답변을 기록에 저장하지 못했어요.");
    }
  };

  const submit = async (value: string) => {
    if (!value.trim() || loading) return;
    if (!session) {
      toast.error(historyError ?? "대화 기록을 준비하는 중이에요. 잠시만 기다려 주세요.");
      return;
    }

    const userPrompt = value.trim();
    const previousHistory = chat
      .slice(-6)
      .map(
        (message) =>
          `${message.role === "user" ? "사용자" : "AI 코치"}: ${
            message.role === "assistant" ? cleanCoachText(message.text) : message.text
          }`,
      )
      .join("\n");

    let conversationId = activeConversationId;
    try {
      if (!conversationId) {
        const conversation = await session.repository.createConversation(
          session.userId,
          userPrompt,
        );
        conversationId = conversation.id;
        setActiveConversationId(conversation.id);
        setConversations((current) => [conversation, ...current]);
      }

      const savedUserMessage = await session.repository.appendMessage({
        conversationId,
        userId: session.userId,
        role: "user",
        text: userPrompt,
      });
      setChat((current) => [...current, savedUserMessage]);
      bumpConversation(conversationId);
      setText("");
    } catch (error) {
      console.warn("AI 코치 질문을 저장하지 못했습니다.", error);
      toast.error("질문을 대화 기록에 저장하지 못했어요. 다시 시도해 주세요.");
      return;
    }

    if (!isGeminiConfigured()) {
      await saveAssistantMessage(
        session,
        conversationId,
        "Gemini API 키가 설정되지 않아 답변을 불러오지 못했어요. 설정을 확인해 주세요.",
      );
      return;
    }

    setLoading(true);
    try {
      const currentPlan = plans.find((plan) => plan.weekStart === weekStartOf(todayISO()));
      const systemInstruction = buildCoachSystemInstruction({
        profile,
        inventory: activeInventory,
        plan: currentPlan,
        recipes,
        useInventory,
        usePlan,
      });
      const prompt = previousHistory
        ? `이전 대화:\n${previousHistory}\n\n새 질문:\n${userPrompt}`
        : userPrompt;
      const answer = await generateText(prompt, systemInstruction);
      await saveAssistantMessage(session, conversationId, answer);
    } catch (error) {
      console.warn("Gemini API 호출 실패:", error);
      await saveAssistantMessage(
        session,
        conversationId,
        "지금은 AI 답변을 불러오지 못했어요. 잠시 후 다시 질문해 주세요.",
      );
      toast.error("Gemini 연결에 실패했어요. API 키와 네트워크를 확인해 주세요.");
    } finally {
      setLoading(false);
    }
  };

  const deleteMessage = async (messageId: string) => {
    if (!session) return;
    const previousChat = chat;
    setChat((current) => removeChatMessage(current, messageId) as StoredChatMessage[]);

    try {
      await session.repository.deleteMessage(messageId);
      toast.success("메시지를 삭제했어요.");
    } catch (error) {
      console.warn("AI 코치 메시지를 삭제하지 못했습니다.", error);
      setChat(previousChat);
      toast.error("메시지를 삭제하지 못했어요.");
    }
  };

  const deleteConversation = async (conversationId: string) => {
    if (!session) return;
    const previousConversations = conversations;
    const previousChat = chat;
    const previousActiveConversationId = activeConversationId;
    setConversations((current) =>
      current.filter((conversation) => conversation.id !== conversationId),
    );
    if (conversationId === activeConversationId) {
      setActiveConversationId(null);
      setChat([]);
    }

    try {
      await session.repository.deleteConversation(conversationId);
      toast.success("대화를 삭제했어요.");
    } catch (error) {
      console.warn("AI 코치 대화를 삭제하지 못했습니다.", error);
      setConversations(previousConversations);
      setActiveConversationId(previousActiveConversationId);
      setChat(previousChat);
      toast.error("대화를 삭제하지 못했어요.");
    }
  };

  const requestClearChat = () => {
    if (conversations.length > 0) setClearOpen(true);
  };

  const clearAllChat = async () => {
    if (!session) return;
    try {
      await session.repository.deleteAllConversations(session.userId);
      setConversations([]);
      setActiveConversationId(null);
      setChat([]);
      setClearOpen(false);
      toast.success("모든 대화 기록을 삭제했어요.");
    } catch (error) {
      console.warn("AI 코치 대화 기록을 전체 삭제하지 못했습니다.", error);
      toast.error("대화 기록을 전체 삭제하지 못했어요.");
    }
  };

  const historyUnavailable = Boolean(historyError);

  return (
    <AppShell title="AI 코치">
      <PageHeader
        title="AI 레시피 코치"
        description="냉장고 재료와 저장한 식단을 바탕으로 답해 드려요."
        actions={
          <div className="flex items-center gap-2">
            <AiLabel />
            <Btn
              variant="secondary"
              size="sm"
              onClick={() => setHistoryOpen((open) => !open)}
              className="lg:hidden"
            >
              <History size={16} aria-hidden />
              내역
            </Btn>
            {conversations.length > 0 && (
              <Btn variant="secondary" size="sm" onClick={requestClearChat}>
                <Trash2 size={16} aria-hidden />
                전체 삭제
              </Btn>
            )}
          </div>
        }
      />

      <section className="surface-card overflow-hidden rounded-[var(--radius-xl)]">
        <div className="border-border bg-[linear-gradient(135deg,rgba(236,253,243,0.95),rgba(255,255,255,0.8))] border-b px-4 py-4 md:px-6 md:py-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="bg-primary text-primary-foreground grid h-9 w-9 place-items-center rounded-[var(--radius-md)] shadow-[var(--shadow-1)]">
                <MessageCircle size={18} aria-hidden />
              </span>
              <div>
                <p className="text-label">냉장고 상담 기록</p>
                <p className="text-caption text-muted-foreground">
                  {historyReady
                    ? chat.length > 0
                      ? `${chat.length}개 메시지가 저장되어 있어요.`
                      : "새 대화를 시작해 보세요."
                    : "저장된 대화를 불러오는 중이에요."}
                </p>
              </div>
            </div>
            <span className="text-caption text-muted-foreground inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-white/75 px-3 py-1.5">
              <Cloud size={14} className="text-primary" aria-hidden />
              Supabase 저장
            </span>
          </div>
        </div>

        {historyUnavailable && (
          <div className="border-danger/25 bg-danger-bg text-danger border-b px-4 py-3 text-sm md:px-6">
            {historyError}
          </div>
        )}

        <div className="bg-background/45 lg:flex lg:min-h-[540px]">
          <aside
            className={cn(
              "border-border bg-surface border-b lg:block lg:w-72 lg:shrink-0 lg:border-r lg:border-b-0",
              historyOpen ? "block" : "hidden",
            )}
            aria-label="AI 코치 대화 기록"
          >
            <div className="border-border flex items-center justify-between gap-2 border-b px-3 py-3">
              <div>
                <p className="text-label">대화 내역</p>
                <p className="text-caption text-muted-foreground">
                  {conversations.length}개의 대화
                </p>
              </div>
              <Btn
                size="sm"
                onClick={startNewConversation}
                disabled={!historyReady}
                aria-label="새 대화 시작"
              >
                <MessageSquarePlus size={16} aria-hidden />새 대화
              </Btn>
            </div>

            <div className="max-h-64 overflow-y-auto p-2 lg:max-h-[470px]">
              {!historyReady && !historyError ? (
                <div className="flex items-center gap-2 px-3 py-4 text-sm text-muted-foreground">
                  <Loader2 size={16} className="animate-spin" aria-hidden />
                  기록을 불러오는 중
                </div>
              ) : conversations.length === 0 ? (
                <p className="px-3 py-4 text-sm leading-6 text-muted-foreground">
                  저장된 대화가 없어요. 첫 질문을 보내면 이곳에 쌓여요.
                </p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {conversations.map((conversation) => {
                    const active = conversation.id === activeConversationId;
                    return (
                      <li key={conversation.id} className="group relative">
                        <button
                          type="button"
                          onClick={() => void selectConversation(conversation)}
                          className={cn(
                            "w-full rounded-[var(--radius-md)] px-3 py-2.5 pr-10 text-left transition-colors",
                            active
                              ? "bg-primary-softer text-primary-strong"
                              : "text-foreground hover:bg-muted",
                          )}
                        >
                          <span className="block truncate text-sm font-semibold">
                            {conversation.title}
                          </span>
                          <span className="text-caption text-muted-foreground mt-0.5 block">
                            {formatConversationDate(conversation.updatedAt)}
                          </span>
                        </button>
                        <IconBtn
                          type="button"
                          label={`'${conversation.title}' 대화 삭제`}
                          className="text-muted-foreground hover:bg-danger-bg hover:text-danger absolute top-1/2 right-1 h-8 w-8 -translate-y-1/2 rounded-full"
                          onClick={(event) => {
                            event.stopPropagation();
                            void deleteConversation(conversation.id);
                          }}
                        >
                          <Trash2 size={14} aria-hidden />
                        </IconBtn>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          <div className="min-w-0 flex-1 p-3 md:p-6">
            <div className="mx-auto flex max-w-3xl flex-col gap-3">
              {!historyReady && !historyError ? (
                <EmptyState
                  icon={<Loader2 size={38} className="animate-spin" aria-hidden />}
                  title="대화 기록을 준비하고 있어요"
                  description="저장된 상담을 불러온 뒤 바로 이어서 대화할 수 있어요."
                />
              ) : chat.length === 0 ? (
                <EmptyState
                  icon={<MessageCircle size={42} aria-hidden />}
                  title="아직 대화가 없어요"
                  description="아래 추천 질문을 누르거나 냉장고에 대해 자유롭게 물어보세요."
                />
              ) : (
                chat.map((message) => (
                  <ChatBubble key={message.id} message={message} onDelete={deleteMessage} />
                ))
              )}
              <div ref={endOfChatRef} aria-hidden />
            </div>
          </div>
        </div>
      </section>

      <div className="border-border bg-surface fixed bottom-[72px] left-0 right-0 z-20 border-t px-4 py-3 md:static md:mt-4 md:rounded-[var(--radius-lg)] md:border md:p-4">
        <div className="mx-auto max-w-3xl">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-caption text-muted-foreground mr-1">참고 문맥:</span>
            <Chip active={useInventory} onClick={() => setUseInventory(!useInventory)}>
              현재 재고 {useInventory ? "✓" : ""}
            </Chip>
            <Chip active={usePlan} onClick={() => setUsePlan(!usePlan)}>
              이번 주 식단 {usePlan ? "✓" : ""}
            </Chip>
          </div>

          {loading && (
            <p
              className="text-caption text-primary-strong mb-2 flex items-center gap-1.5"
              aria-live="polite"
            >
              <Loader2 size={15} className="animate-spin" aria-hidden />
              냉장고 정보를 확인해 답변을 준비하고 있어요.
            </p>
          )}

          <div className="mb-2 flex gap-2 overflow-x-auto pb-1">
            {prompts.map((prompt) => (
              <Chip key={prompt} onClick={() => void submit(prompt)} disabled={loading || !session}>
                {prompt}
              </Chip>
            ))}
          </div>

          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void submit(text);
            }}
          >
            <input
              className={inputClass}
              aria-label="질문 입력"
              placeholder={
                historyUnavailable ? "대화 기록 연결을 다시 확인해 주세요." : "무엇이든 물어보세요"
              }
              value={text}
              disabled={loading || !session}
              onChange={(event) => setText(event.target.value)}
            />
            <Btn type="submit" disabled={!text.trim() || loading || !session}>
              {loading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} aria-hidden />
              )}
              보내기
            </Btn>
          </form>
          <p className="text-micro text-muted-foreground mt-2">
            질문과 답변은 내 Supabase 대화 기록에 자동으로 저장돼요.
          </p>
        </div>
      </div>

      <Modal
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        title="모든 대화 기록을 삭제할까요?"
        footer={
          <>
            <Btn variant="secondary" onClick={() => setClearOpen(false)}>
              취소
            </Btn>
            <Btn variant="danger" onClick={() => void clearAllChat()}>
              전체 삭제
            </Btn>
          </>
        }
      >
        <p className="text-[15px] leading-7 text-muted-foreground">
          저장된 대화 {conversations.length}개와 그 안의 모든 메시지가 Supabase에서 삭제됩니다.
          삭제한 기록은 복구할 수 없어요.
        </p>
      </Modal>
    </AppShell>
  );
}

function ChatBubble({
  message,
  onDelete,
}: {
  message: ChatMessage;
  onDelete: (id: string) => void;
}) {
  const isUser = message.role === "user";
  const messageText = isUser ? message.text : cleanCoachText(message.text);

  return (
    <article className={isUser ? "ml-auto w-fit max-w-[88%]" : "mr-auto w-full max-w-[88%]"}>
      <div
        className={
          isUser
            ? "border-primary/20 bg-primary-softer rounded-[20px] rounded-br-[6px] border px-4 py-3 shadow-[var(--shadow-1)]"
            : "border-border bg-surface rounded-[20px] rounded-bl-[6px] border px-4 py-3 shadow-[var(--shadow-1)] md:px-5 md:py-4"
        }
      >
        <div className="mb-1 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-caption text-muted-foreground">{isUser ? "나" : "AI 코치"}</span>
            {!isUser && (
              <span className="text-micro text-primary-strong rounded-[var(--radius-pill)] bg-primary-softer px-2 py-0.5">
                재고 반영
              </span>
            )}
          </div>
          <IconBtn
            type="button"
            label={`${isUser ? "질문" : "답변"} 메시지 삭제`}
            className="text-muted-foreground h-8 w-8 min-h-8 min-w-8 rounded-full hover:bg-danger-bg hover:text-danger"
            onClick={() => onDelete(message.id)}
          >
            <Trash2 size={15} aria-hidden />
          </IconBtn>
        </div>
        <p className="whitespace-pre-wrap text-[15px] leading-7 md:text-[16px]">{messageText}</p>
      </div>
    </article>
  );
}

function formatConversationDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ko-KR", { month: "short", day: "numeric" }).format(date);
}
