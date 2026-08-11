type QueryError = { message: string } | null;

interface UserStateDatabase {
  from: (table: "user_app_states") => {
    select: (columns: string) => {
      eq: (
        column: string,
        value: string,
      ) => Promise<{
        data: { state: unknown } | Array<{ state: unknown }> | null;
        error: QueryError;
      }>;
    };
    upsert: (
      value: { user_id: string; state: unknown },
      options?: { onConflict: string },
    ) => Promise<{ error: QueryError }>;
  };
}

function throwIfError(error: QueryError): void {
  if (error) throw new Error(error.message);
}

export function createUserStateRepository(database: UserStateDatabase) {
  return {
    async load(userId: string): Promise<unknown | null> {
      const { data, error } = await database
        .from("user_app_states")
        .select("state")
        .eq("user_id", userId);
      throwIfError(error);

      const row = Array.isArray(data) ? data[0] : data;
      return row?.state ?? null;
    },

    async save(userId: string, state: unknown): Promise<void> {
      const { error } = await database
        .from("user_app_states")
        .upsert({ user_id: userId, state }, { onConflict: "user_id" });
      throwIfError(error);
    },
  };
}

export type UserStateRepository = ReturnType<typeof createUserStateRepository>;

export async function getUserStateRepository(): Promise<UserStateRepository> {
  const { supabase } = await import("./supabase");
  return createUserStateRepository(supabase as unknown as UserStateDatabase);
}
