import assert from "node:assert/strict";
import { createChatHistoryRepository, requireChatHistoryUser } from "./chat-history";

type TableCall = {
  table: string;
  method: "select" | "insert" | "delete";
  payload?: unknown;
  filters: Array<[string, string]>;
};

function createFakeDatabase(rows: Record<string, unknown[]> = {}) {
  const calls: TableCall[] = [];

  const from = (table: string) => ({
    select: (columns: string) => {
      const call: TableCall = { table, method: "select", payload: columns, filters: [] };
      calls.push(call);
      return {
        eq: (column: string, value: string) => {
          call.filters.push([column, value]);
          return {
            order: async () => ({ data: rows[table] ?? [], error: null }),
          };
        },
      };
    },
    insert: (payload: unknown) => {
      const call: TableCall = { table, method: "insert", payload, filters: [] };
      calls.push(call);
      return {
        select: () => ({
          single: async () => ({ data: rows[table]?.[0] ?? null, error: null }),
        }),
      };
    },
    delete: () => {
      const call: TableCall = { table, method: "delete", filters: [] };
      calls.push(call);
      return {
        eq: (column: string, value: string) => {
          call.filters.push([column, value]);
          return Promise.resolve({ error: null });
        },
      };
    },
  });

  return { calls, from };
}

const userId = "f493ffc0-e51c-4312-a845-0ce809b2132d";
const conversation = {
  id: "0e49977d-1669-4c29-8a4f-e7335a918c0e",
  title: "3일 안에 먹어야 할 재료 알려줘",
  created_at: "2026-08-10T00:00:00.000Z",
  updated_at: "2026-08-10T00:00:00.000Z",
};
const message = {
  id: "967f08a8-e2ea-456e-b489-fbc95d2e1a4c",
  conversation_id: conversation.id,
  role: "user",
  content: "3일 안에 먹어야 할 재료 알려줘",
  created_at: "2026-08-10T00:00:00.000Z",
};

{
  const user = { id: userId };
  const resolvedUser = await requireChatHistoryUser({
    getUser: async () => ({ data: { user }, error: null }),
  });

  assert.equal(resolvedUser.id, userId);
  await assert.rejects(
    () =>
      requireChatHistoryUser({
        getUser: async () => ({ data: { user: null }, error: null }),
      }),
    /로그인이 필요합니다/,
  );
  await assert.rejects(
    () =>
      requireChatHistoryUser({
        getUser: async () => ({ data: { user: { id: userId, is_anonymous: true } }, error: null }),
      }),
    /로그인이 필요합니다/,
  );
}

{
  const fake = createFakeDatabase({ coach_conversations: [conversation] });
  const repository = createChatHistoryRepository(fake);

  const conversations = await repository.listConversations(userId);

  assert.deepEqual(conversations, [
    {
      id: conversation.id,
      title: conversation.title,
      createdAt: conversation.created_at,
      updatedAt: conversation.updated_at,
    },
  ]);
  assert.deepEqual(fake.calls[0], {
    table: "coach_conversations",
    method: "select",
    payload: "id,title,created_at,updated_at",
    filters: [["user_id", userId]],
  });
}

{
  const fake = createFakeDatabase({ coach_conversations: [conversation] });
  const repository = createChatHistoryRepository(fake);

  const created = await repository.createConversation(userId, "  3일 안에 먹어야 할 재료 알려줘  ");

  assert.equal(created.id, conversation.id);
  assert.deepEqual(fake.calls[0], {
    table: "coach_conversations",
    method: "insert",
    payload: { user_id: userId, title: "3일 안에 먹어야 할 재료 알려줘" },
    filters: [],
  });
}

{
  const fake = createFakeDatabase({ coach_messages: [message] });
  const repository = createChatHistoryRepository(fake);

  const messages = await repository.listMessages(conversation.id);
  await repository.deleteMessage(message.id);
  await repository.deleteConversation(conversation.id);

  assert.deepEqual(messages, [
    {
      id: message.id,
      conversationId: conversation.id,
      role: "user",
      text: message.content,
      createdAt: message.created_at,
    },
  ]);
  assert.deepEqual(fake.calls.slice(1), [
    {
      table: "coach_messages",
      method: "delete",
      filters: [["id", message.id]],
    },
    {
      table: "coach_conversations",
      method: "delete",
      filters: [["id", conversation.id]],
    },
  ]);
}

console.log("Supabase chat history records are mapped and managed correctly");
