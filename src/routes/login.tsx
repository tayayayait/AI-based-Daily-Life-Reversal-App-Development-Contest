import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { LockKeyhole, Mail, Refrigerator } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Btn, Card, Field, inputClass } from "@/components/kit";
import { useAuth } from "@/lib/auth";
import { requestReviewerSession } from "@/lib/reviewer-session.functions";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

type AuthMode = "sign-in" | "sign-up";
type ReviewerLoginState = "checking" | "unavailable";

function LoginPage() {
  const navigate = useNavigate();
  const { user, loading, signIn, signInWithSessionTokens, signUp } = useAuth();
  const requestSession = useServerFn(requestReviewerSession);
  const reviewerLoginRequested = useRef(false);
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);
  const [reviewerLoginState, setReviewerLoginState] = useState<ReviewerLoginState>("checking");

  useEffect(() => {
    if (user) {
      navigate({ to: "/home", replace: true });
    }
  }, [navigate, user]);

  useEffect(() => {
    if (loading || user || reviewerLoginRequested.current) return;

    reviewerLoginRequested.current = true;
    void (async () => {
      try {
        const result = await requestSession();
        if (result.status === "not-configured") {
          setReviewerLoginState("unavailable");
          return;
        }

        await signInWithSessionTokens(result.tokens);
      } catch {
        setReviewerLoginState("unavailable");
      }
    })();
  }, [loading, requestSession, signInWithSessionTokens, user]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setConfirmationMessage(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim();

    if (!normalizedEmail || !password) {
      toast.error("이메일과 비밀번호를 모두 입력해 주세요.");
      return;
    }

    if (mode === "sign-up" && password.length < 6) {
      toast.error("비밀번호는 6자 이상으로 입력해 주세요.");
      return;
    }

    setIsSubmitting(true);
    setConfirmationMessage(null);

    try {
      if (mode === "sign-in") {
        await signIn(normalizedEmail, password);
        toast.success("로그인했어요.");
        navigate({ to: "/home", replace: true });
        return;
      }

      const result = await signUp(normalizedEmail, password);
      if (result.requiresEmailConfirmation) {
        setConfirmationMessage(
          "인증 메일을 보냈어요. 받은 편지함의 링크를 연 뒤, 이 화면에서 로그인해 주세요.",
        );
        toast.success("인증 메일을 보냈어요.");
        return;
      }

      toast.success("가입이 완료되었어요.");
      navigate({ to: "/onboarding/profile", replace: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : "인증을 완료하지 못했어요.";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isBusy = loading || isSubmitting;
  const isSignIn = mode === "sign-in";

  if (reviewerLoginState === "checking") {
    return <ReviewerLoginLoading />;
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-background md:justify-center">
      <Card className="flex w-full flex-col px-6 pt-8 pb-12 shadow-none md:max-w-[440px] md:rounded-[var(--radius-lg)] md:p-8 md:shadow-[var(--shadow-1)]">
        <div className="flex flex-col items-center">
          <span className="bg-primary text-primary-foreground grid h-12 w-12 place-items-center rounded-[var(--radius-md)]">
            <Refrigerator size={26} aria-hidden />
          </span>
          <div className="mt-3 text-center">
            <p className="text-xl font-bold text-foreground">스마트 냉장고</p>
            <p className="text-caption mt-1 text-muted-foreground">레시피 코치</p>
          </div>
        </div>

        <div className="mt-10 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isSignIn ? "다시 만나서 반가워요" : "내 냉장고를 시작해 볼까요?"}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {isSignIn
              ? "저장한 냉장고, 식단, 장보기 기록을 이어서 관리하세요."
              : "이메일 계정으로 나만의 냉장고와 식단 기록을 안전하게 저장해요."}
          </p>
        </div>

        <p className="bg-primary-softer text-primary-strong mt-6 rounded-[var(--radius-md)] px-3 py-3 text-center text-sm">
          자동 로그인 설정을 찾지 못해 일반 로그인 화면을 표시합니다.
        </p>

        <form className="mt-8 flex flex-col gap-4" onSubmit={handleSubmit}>
          <Field label="이메일" required>
            <span className="relative block">
              <Mail
                size={18}
                aria-hidden
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
              />
              <input
                className={`${inputClass} pl-10`}
                type="email"
                name="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="name@example.com"
                disabled={isBusy}
                required
              />
            </span>
          </Field>

          <Field
            label="비밀번호"
            hint={isSignIn ? undefined : "6자 이상으로 설정해 주세요."}
            required
          >
            <span className="relative block">
              <LockKeyhole
                size={18}
                aria-hidden
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
              />
              <input
                className={`${inputClass} pl-10`}
                type="password"
                name="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={isSignIn ? "current-password" : "new-password"}
                placeholder="비밀번호 입력"
                disabled={isBusy}
                minLength={isSignIn ? undefined : 6}
                required
              />
            </span>
          </Field>

          {confirmationMessage && (
            <p className="bg-primary-softer text-primary-strong rounded-[var(--radius-md)] px-3 py-3 text-sm">
              {confirmationMessage}
            </p>
          )}

          <Btn type="submit" size="lg" className="mt-2 w-full" disabled={isBusy}>
            {isSubmitting ? "처리 중..." : isSignIn ? "이메일로 로그인" : "이메일로 회원가입"}
          </Btn>
        </form>

        <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
          {isSignIn ? "아직 계정이 없으신가요?" : "이미 계정이 있으신가요?"}{" "}
          <button
            type="button"
            className="text-primary-strong font-semibold underline underline-offset-2 disabled:opacity-45"
            onClick={() => switchMode(isSignIn ? "sign-up" : "sign-in")}
            disabled={isBusy}
          >
            {isSignIn ? "회원가입" : "로그인"}
          </button>
        </div>

        <p className="mt-8 text-center text-xs leading-5 text-muted-foreground">
          로그인하면 개인별 냉장고, 식단, 장보기와 AI 코치 기록이 Supabase에 저장됩니다.
        </p>
      </Card>
    </div>
  );
}

function ReviewerLoginLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6">
      <Card className="flex w-full max-w-[360px] flex-col items-center px-6 py-10 text-center shadow-[var(--shadow-1)]">
        <span className="bg-primary text-primary-foreground grid h-12 w-12 place-items-center rounded-[var(--radius-md)]">
          <Refrigerator size={26} aria-hidden />
        </span>
        <h1 className="mt-5 text-xl font-bold text-foreground">심사 화면을 준비하고 있어요</h1>
        <span
          className="border-primary border-r-transparent mt-5 block h-7 w-7 animate-spin rounded-full border-2"
          aria-label="자동 로그인 중"
        />
        <p className="mt-4 text-sm text-muted-foreground">
          잠시만 기다리면 바로 서비스를 보여드릴게요.
        </p>
      </Card>
    </div>
  );
}
