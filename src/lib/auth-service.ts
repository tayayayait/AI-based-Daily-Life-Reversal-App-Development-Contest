interface AuthError {
  message: string;
}

interface AuthResponse {
  data: {
    user: unknown | null;
    session?: unknown | null;
  };
  error: AuthError | null;
}

export interface PasswordAuthClient {
  signInWithPassword: (credentials: { email: string; password: string }) => Promise<AuthResponse>;
  signUp: (credentials: {
    email: string;
    password: string;
    options: { emailRedirectTo: string };
  }) => Promise<AuthResponse>;
}

export interface SessionAuthClient {
  setSession: (tokens: { access_token: string; refresh_token: string }) => Promise<AuthResponse>;
}

export interface ReviewerCredentials {
  email: string;
  password: string;
}

export interface AuthSessionTokens {
  accessToken: string;
  refreshToken: string;
}

export function reviewerCredentialsFromEnvironment(
  environment: Record<string, string | undefined>,
): ReviewerCredentials | null {
  const email = environment["SUPABASE_REVIEWER_EMAIL"]?.trim();
  const password = environment["SUPABASE_REVIEWER_PASSWORD"];

  if (!email || !password) return null;
  return { email, password };
}

function requireSuccess(response: AuthResponse): AuthResponse["data"] {
  if (response.error) throw new Error(response.error.message);
  return response.data;
}

function sessionTokens(session: unknown): AuthSessionTokens | null {
  if (!session || typeof session !== "object") return null;

  const { access_token: accessToken, refresh_token: refreshToken } = session as Record<
    string,
    unknown
  >;
  if (typeof accessToken !== "string" || typeof refreshToken !== "string") return null;

  return { accessToken, refreshToken };
}

export async function signInWithEmailPassword(
  auth: PasswordAuthClient,
  email: string,
  password: string,
): Promise<void> {
  requireSuccess(
    await auth.signInWithPassword({
      email: email.trim(),
      password,
    }),
  );
}

export async function signInForReviewer(
  auth: PasswordAuthClient,
  email: string,
  password: string,
): Promise<AuthSessionTokens> {
  const data = requireSuccess(
    await auth.signInWithPassword({
      email: email.trim(),
      password,
    }),
  );
  const tokens = sessionTokens(data.session);

  if (!tokens) throw new Error("심사 계정 세션을 만들지 못했습니다.");
  return tokens;
}

export async function restoreSessionTokens(
  auth: SessionAuthClient,
  tokens: AuthSessionTokens,
): Promise<void> {
  requireSuccess(
    await auth.setSession({
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
    }),
  );
}

export async function signUpWithEmailPassword(
  auth: PasswordAuthClient,
  email: string,
  password: string,
  emailRedirectTo: string,
): Promise<{ requiresEmailConfirmation: boolean }> {
  const data = requireSuccess(
    await auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo },
    }),
  );

  return { requiresEmailConfirmation: !data.session };
}
