import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  restoreSessionTokens,
  signInWithEmailPassword,
  signUpWithEmailPassword,
  type AuthSessionTokens,
  type PasswordAuthClient,
  type SessionAuthClient,
} from "./auth-service";
import { supabase } from "./supabase";

interface AuthValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithSessionTokens: (tokens: AuthSessionTokens) => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ requiresEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

function accountUser(session: Session | null): User | null {
  const user = session?.user ?? null;
  return user?.is_anonymous ? null : user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) console.warn("Supabase 세션을 확인하지 못했습니다.", error);
      setSession(data.session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailPassword(supabase.auth as unknown as PasswordAuthClient, email, password);
  }, []);

  const signInWithSessionTokens = useCallback(async (tokens: AuthSessionTokens) => {
    await restoreSessionTokens(supabase.auth as unknown as SessionAuthClient, tokens);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const emailRedirectTo = typeof window === "undefined" ? "" : window.location.origin;
    return signUpWithEmailPassword(
      supabase.auth as unknown as PasswordAuthClient,
      email,
      password,
      emailRedirectTo,
    );
  }, []);

  const signOut = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      session,
      user: accountUser(session),
      loading,
      signIn,
      signInWithSessionTokens,
      signUp,
      signOut,
    }),
    [loading, session, signIn, signInWithSessionTokens, signOut, signUp],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth는 AuthProvider 안에서만 사용할 수 있습니다.");
  return context;
}
