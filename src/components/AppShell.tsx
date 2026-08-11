import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Camera,
  CalendarDays,
  Home,
  LogOut,
  Refrigerator,
  Settings,
  ShoppingCart,
  Sparkles,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";

const nav = [
  { to: "/home", label: "홈", icon: Home },
  { to: "/inventory", label: "냉장고", icon: Refrigerator },
  { to: "/meal-plan", label: "식단", icon: CalendarDays },
  { to: "/shopping-list", label: "장보기", icon: ShoppingCart },
  { to: "/coach", label: "AI 코치", icon: Sparkles },
] as const;

function useActivePath() {
  return useRouterState({ select: (s) => s.location.pathname });
}

function isActive(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function AppShell({
  title,
  children,
  wide,
}: {
  title: string;
  children: ReactNode;
  wide?: boolean | undefined;
}) {
  const pathname = useActivePath();
  const navigate = useNavigate();
  const { notifications, profile } = useStore();
  const { signOut, user } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;

  const handleSignOut = async () => {
    if (isSigningOut) return;

    setIsSigningOut(true);
    try {
      await signOut();
      toast.success("로그아웃했어요.");
      navigate({ to: "/login", replace: true });
    } catch (error) {
      console.warn("로그아웃에 실패했습니다.", error);
      toast.error("로그아웃하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setIsSigningOut(false);
    }
  };

  useEffect(() => {
    if (typeof document !== "undefined" && title) {
      document.title = `${title} | 스마트 냉장고 레시피 코치`;
    }
  }, [title]);

  return (
    <div className="bg-background min-h-screen">
      <a
        href="#main"
        className="text-label bg-surface focus:border-border sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:border focus:px-3 focus:py-2"
      >
        본문으로 건너뛰기
      </a>

      {/* 1024px 이상: 좌측 사이드바 240px */}
      <aside className="border-border bg-surface fixed top-0 bottom-0 left-0 z-30 hidden w-60 flex-col border-r px-3 py-4 lg:flex">
        <Link to="/home" className="mb-6 flex items-center gap-2 px-2">
          <span className="bg-primary text-primary-foreground grid h-9 w-9 place-items-center rounded-[var(--radius-md)]">
            <Refrigerator size={20} aria-hidden />
          </span>
          <span className="text-[17px] leading-tight font-bold">
            스마트 냉장고
            <span className="text-muted-foreground block text-[12px] font-semibold">
              레시피 코치
            </span>
          </span>
        </Link>
        <nav aria-label="주요 메뉴" className="flex flex-col gap-1">
          {nav.map((item) => {
            const active = isActive(pathname, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex h-11 items-center gap-3 rounded-[var(--radius-md)] px-3 text-[15px]",
                  active
                    ? "bg-primary-softer text-primary-strong font-semibold"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                {active && (
                  <span
                    className="bg-primary absolute top-2 bottom-2 left-0 w-1 rounded-full"
                    aria-hidden
                  />
                )}
                <item.icon size={20} aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          <Link
            to="/scan"
            className="bg-primary text-primary-foreground flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] text-[15px] font-semibold"
          >
            <Camera size={20} aria-hidden />
            사진으로 등록
          </Link>
          <Link
            to="/settings/$section"
            params={{ section: "profile" }}
            className="text-muted-foreground hover:bg-muted flex h-11 items-center gap-3 rounded-[var(--radius-md)] px-3 text-[15px]"
          >
            <Settings size={20} aria-hidden />
            설정
          </Link>
        </div>
      </aside>

      {/* 768~1023px: 좌측 아이콘 레일 80px */}
      <aside className="border-border bg-surface fixed top-0 bottom-0 left-0 z-30 hidden w-20 flex-col items-center gap-1 border-r py-4 md:flex lg:hidden">
        <nav aria-label="주요 메뉴" className="flex flex-col items-center gap-1">
          {nav.map((item) => {
            const active = isActive(pathname, item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-14 w-16 flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] text-[11px] font-semibold",
                  active ? "bg-primary-softer text-primary-strong" : "text-muted-foreground",
                )}
              >
                <item.icon size={20} aria-hidden />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Link
          to="/settings/$section"
          params={{ section: "profile" }}
          aria-label="설정"
          className="text-muted-foreground mt-auto grid h-11 w-11 place-items-center rounded-[var(--radius-md)]"
        >
          <Settings size={20} aria-hidden />
        </Link>
      </aside>

      <div className="md:pl-20 lg:pl-60">
        <header className="border-border bg-surface/95 sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b px-4 backdrop-blur md:h-16">
          <div className="min-w-0">
            <p className="text-caption text-muted-foreground">{profile.nickname}님의 냉장고</p>
            <p className="truncate text-[15px] font-semibold md:text-[17px]">{title}</p>
          </div>
          <div className="flex items-center gap-1">
            <Link
              to="/notifications"
              aria-label={`알림 ${unread > 0 ? `읽지 않음 ${unread}개` : "없음"}`}
            >
              <span className="tap-target hover:bg-muted relative grid place-items-center rounded-[var(--radius-md)]">
                <Bell size={20} aria-hidden />
                {unread > 0 && (
                  <span className="bg-danger text-primary-foreground text-micro absolute top-1 right-1 grid h-5 min-w-5 place-items-center rounded-full px-1">
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </span>
            </Link>
            {user && (
              <button
                type="button"
                aria-label="로그아웃"
                title="로그아웃"
                onClick={handleSignOut}
                disabled={isSigningOut}
                className="tap-target hover:bg-muted grid place-items-center rounded-[var(--radius-md)] disabled:opacity-45"
              >
                <LogOut size={20} aria-hidden />
              </button>
            )}
          </div>
        </header>

        <main
          id="main"
          className={cn(
            "mx-auto px-4 pt-4 pb-28 md:pb-10",
            wide ? "max-w-[1440px]" : "max-w-[1120px]",
          )}
        >
          {children}
        </main>
      </div>

      {/* 320~767px: 하단 탭 + 가운데 촬영 버튼 */}
      <nav
        aria-label="주요 메뉴"
        className="border-border bg-surface fixed bottom-0 left-0 right-0 z-30 flex h-[72px] items-center justify-around border-t px-1 md:hidden"
      >
        {[nav[0], nav[1]].map((item) => (
          <TabLink
            key={item.to}
            to={item.to}
            label={item.label}
            icon={item.icon}
            pathname={pathname}
          />
        ))}
        <Link
          to="/scan"
          aria-label="냉장고 사진 촬영"
          className="bg-primary text-primary-foreground -mt-6 grid h-14 w-14 shrink-0 place-items-center rounded-full shadow-[var(--shadow-2)]"
        >
          <Camera size={24} aria-hidden />
        </Link>
        {[nav[2], nav[3]].map((item) => (
          <TabLink
            key={item.to}
            to={item.to}
            label={item.label}
            icon={item.icon}
            pathname={pathname}
          />
        ))}
      </nav>
    </div>
  );
}

function TabLink({
  to,
  label,
  icon: Icon,
  pathname,
}: {
  to: string;
  label: string;
  icon: typeof Home;
  pathname: string;
}) {
  const active = isActive(pathname, to);
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-14 w-16 flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] text-[11px]",
        active ? "text-primary-strong font-semibold" : "text-muted-foreground",
      )}
    >
      <Icon size={22} aria-hidden />
      {label}
    </Link>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode | undefined;
  actions?: ReactNode | undefined;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        {description && <p className="text-muted-foreground mt-1 text-[15px]">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
