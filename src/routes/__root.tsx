import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  Navigate,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportAppError } from "../lib/error-reporting";
import { AuthProvider, useAuth } from "../lib/auth";
import { StoreProvider, useStore } from "../lib/store";
import { IngredientCatalogProvider } from "../lib/ingredient-images";

function NotFoundComponent() {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-foreground text-7xl font-bold">404</h1>
        <h2 className="text-foreground mt-4 text-xl font-semibold">페이지를 찾을 수 없어요</h2>
        <p className="text-muted-foreground mt-2 text-sm">
          주소가 바뀌었거나 삭제된 화면일 수 있어요.
        </p>
        <div className="mt-6">
          <Link
            to="/home"
            className="bg-primary text-primary-foreground hover:bg-primary-strong inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors"
          >
            홈으로 가기
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportAppError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-foreground text-xl font-semibold tracking-tight">
          화면을 불러오지 못했어요
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          잠시 후 다시 시도해 주세요. 입력한 내용은 저장되어 있을 수 있어요.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="bg-primary text-primary-foreground hover:bg-primary-strong inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors"
          >
            다시 시도
          </button>
          <a
            href="/home"
            className="border-input bg-background text-foreground hover:bg-accent inline-flex items-center justify-center rounded-md border px-4 py-2 text-sm font-medium transition-colors"
          >
            홈으로 가기
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "오늘의 냉장고 — AI 스마트 냉장고 & 레시피 코치" },
      {
        name: "description",
        content:
          "사진으로 냉장고 재고를 등록하고, 임박 재료로 주간 식단과 레시피, 장보기 목록까지 관리하는 AI 코치 서비스입니다.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      {
        rel: "stylesheet",
        href: "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css",
      },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "shortcut icon", href: "/favicon.svg" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StoreProvider>
          <IngredientCatalogProvider>
            <AppAccessGate>
              {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
              <Outlet />
            </AppAccessGate>
            <Toaster position="top-center" richColors />
          </IngredientCatalogProvider>
        </StoreProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function AppAccessGate({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { user, loading: authLoading } = useAuth();
  const { profile, isUserStateReady, userStateError } = useStore();
  const isLoginRoute = pathname === "/login";
  const isOnboardingRoute = pathname.startsWith("/onboarding/");

  if (authLoading) return <AppLoadingScreen />;

  if (!user) {
    return isLoginRoute ? children : <Navigate to="/login" replace />;
  }

  if (!isUserStateReady) return <AppLoadingScreen />;

  if (userStateError) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center px-4">
        <div className="border-border bg-surface w-full max-w-md rounded-[var(--radius-lg)] border p-6 text-center shadow-[var(--shadow-1)]">
          <h1 className="text-lg font-bold text-foreground">데이터를 준비하지 못했어요</h1>
          <p className="text-muted-foreground mt-2 text-sm">{userStateError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-primary text-primary-foreground hover:bg-primary-strong mt-5 rounded-[var(--radius-md)] px-4 py-2 text-sm font-semibold"
          >
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  if (isLoginRoute) return <Navigate to="/home" replace />;

  if (!profile.onboardingCompleted && !isOnboardingRoute) {
    return <Navigate to="/onboarding/profile" replace />;
  }

  if (profile.onboardingCompleted && isOnboardingRoute) {
    return <Navigate to="/home" replace />;
  }

  return children;
}

function AppLoadingScreen() {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="text-center">
        <span
          className="border-primary border-r-transparent mx-auto block h-8 w-8 animate-spin rounded-full border-2"
          aria-label="로딩 중"
        />
        <p className="text-muted-foreground mt-3 text-sm">
          내 데이터를 안전하게 불러오는 중이에요.
        </p>
      </div>
    </div>
  );
}
