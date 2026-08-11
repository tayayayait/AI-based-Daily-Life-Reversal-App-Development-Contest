import type { ChatMessage } from "./types";

export interface ChatConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoredChatMessage extends ChatMessage {
  conversationId: string;
}

interface ChatHistoryAuth {
  getUser: () => Promise<{
    data: { user: { id: string; is_anonymous?: boolean } | null };
    error: { message: string } | null;
  }>;
}

type QueryResult<T> = Promise<{ data: T | null; error: { message: string } | null }>;

interface ChatHistoryDatabase {
  from: (table: "coach_conversations" | "coach_messages") => {
    select: (columns: string) => {
      eq: (
        column: string,
        value: string,
      ) => {
        order: (column: string, options?: { ascending?: boolean }) => QueryResult<unknown[]>;
      };
    };
    insert: (values: unknown) => {
      select: () => {
        single: () => QueryResult<unknown>;
      };
    };
    delete: () => {
      eq: (column: string, value: string) => Promise<{ error: { message: string } | null }>;
    };
  };
}

interface ConversationRow {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  role: ChatMessage["role"];
  content: string;
  created_at: string;
}

function throwIfError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function toConversation(row: ConversationRow): ChatConversation {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toMessage(row: MessageRow): StoredChatMessage {
  return {
    id: row.id,
    conversationId: row.conversation_id,
    role: row.role,
    text: row.content,
    createdAt: row.created_at,
  };
}

export function conversationTitle(text: string): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  return normalized.length > 42 ? `${normalized.slice(0, 42).trimEnd()}…` : normalized;
}

export function createChatHistoryRepository(database: ChatHistoryDatabase) {
  return {
    async listConversations(userId: string): Promise<ChatConversation[]> {
      const { data, error } = await database
        .from("coach_conversations")
        .select("id,title,created_at,updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });
      throwIfError(error);
      return ((data as ConversationRow[] | null) ?? []).map(toConversation);
    },

    async createConversation(userId: string, openingMessage: string): Promise<ChatConversation> {
      const { data, error } = await database
        .from("coach_conversations")
        .insert({ user_id: userId, title: conversationTitle(openingMessage) })
        .select()
        .single();
      throwIfError(error);
      if (!data) throw new Error("대화 기록을 만들지 못했어요.");
      return toConversation(data as ConversationRow);
    },

    async listMessages(conversationId: string): Promise<StoredChatMessage[]> {
      const { data, error } = await database
        .from("coach_messages")
        .select("id,conversation_id,role,content,created_at")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      throwIfError(error);
      return ((data as MessageRow[] | null) ?? []).map(toMessage);
    },

    async appendMessage(input: {
      conversationId: string;
      userId: string;
      role: ChatMessage["role"];
      text: string;
    }): Promise<StoredChatMessage> {
      const { data, error } = await database
        .from("coach_messages")
        .insert({
          conversation_id: input.conversationId,
          user_id: input.userId,
          role: input.role,
          content: input.text,
        })
        .select()
        .single();
      throwIfError(error);
      if (!data) throw new Error("메시지를 저장하지 못했어요.");
      return toMessage(data as MessageRow);
    },

    async deleteMessage(messageId: string): Promise<void> {
      const { error } = await database.from("coach_messages").delete().eq("id", messageId);
      throwIfError(error);
    },

    async deleteConversation(conversationId: string): Promise<void> {
      const { error } = await database
        .from("coach_conversations")
        .delete()
        .eq("id", conversationId);
      throwIfError(error);
    },

    async deleteAllConversations(userId: string): Promise<void> {
      const { error } = await database.from("coach_conversations").delete().eq("user_id", userId);
      throwIfError(error);
    },
  };
}

export type ChatHistoryRepository = ReturnType<typeof createChatHistoryRepository>;

export async function requireChatHistoryUser(auth: ChatHistoryAuth): Promise<{ id: string }> {
  const current = await auth.getUser();
  if (current.data.user && !current.data.user.is_anonymous) return current.data.user;
  if (current.error && current.error.message !== "Auth session missing!") {
    throw new Error(current.error.message);
  }
  throw new Error("대화 기록을 보려면 로그인이 필요합니다.");
}

export async function initializeChatHistory(): Promise<{
  userId: string;
  repository: ChatHistoryRepository;
}> {
  const { supabase } = await import("./supabase");
  const user = await requireChatHistoryUser(supabase.auth);

  return {
    userId: user.id,
    repository: createChatHistoryRepository(supabase as unknown as ChatHistoryDatabase),
  };
}
