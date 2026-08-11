import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Chip, EmptyState } from "@/components/kit";
import { Bell, Clock, ChefHat, Info, ShoppingBag } from "lucide-react";
import { useState, ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { AppNotification } from "@/lib/types";

export const Route = createFileRoute("/notifications")({
  component: NotificationsPage,
});

const TABS = ["전체", "소비기한", "분석·식단", "시스템"];

type NotiKind = "임박" | "식단" | "장보기" | "안내";

function getTabForKind(kind: NotiKind): string {
  if (kind === "임박") return "소비기한";
  if (kind === "식단") return "분석·식단";
  return "시스템";
}

function getIconForKind(kind: NotiKind): ReactNode {
  switch (kind) {
    case "임박":
      return <Clock size={20} className="text-warning" />;
    case "식단":
      return <ChefHat size={20} className="text-primary-strong" />;
    case "장보기":
      return <ShoppingBag size={20} className="text-info" />;
    case "안내":
    default:
      return <Info size={20} className="text-muted-foreground" />;
  }
}

function formatRelativeTime(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 60) return `${Math.max(1, diffMins)}분 전`;
  if (diffHours < 24) return `${diffHours}시간 전`;
  if (diffDays === 1) return "어제";
  if (diffDays < 7) return `${diffDays}일 전`;
  return dateStr.slice(0, 10);
}

function groupNotifications(notis: AppNotification[]) {
  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);
  
  const groups: { [key: string]: AppNotification[] } = {
    오늘: [],
    "이번 주": [],
    이전: [],
  };

  for (const n of notis) {
    const dStr = n.createdAt.slice(0, 10);
    const d = new Date(n.createdAt);
    const diffDays = Math.floor((today.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));

    if (dStr === todayStr) {
      groups.오늘.push(n);
    } else if (diffDays < 7) {
      groups["이번 주"].push(n);
    } else {
      groups.이전.push(n);
    }
  }

  return groups;
}

function NotificationsPage() {
  const { notifications, markNotificationsRead } = useStore();
  const [activeTab, setActiveTab] = useState("전체");
  const navigate = useNavigate();

  const filtered = notifications.filter((n) => activeTab === "전체" || getTabForKind(n.kind as NotiKind) === activeTab);
  filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const groups = groupNotifications(filtered);

  return (
    <AppShell title="알림">
      <div className="mb-6 flex items-end justify-between">
        <PageHeader title="알림" />
        <button
          onClick={markNotificationsRead}
          className="mb-2 text-sm font-medium text-primary hover:text-primary-strong"
        >
          모두 읽음
        </button>
      </div>

      <div className="scrollbar-hide mb-6 -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
        {TABS.map((tab) => (
          <Chip key={tab} active={activeTab === tab} onClick={() => setActiveTab(tab)}>
            {tab}
          </Chip>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Bell size={40} className="text-border" />}
          title="새 알림이 없어요"
          description="중요한 소식이 생기면 이곳에서 알려드릴게요."
        />
      ) : (
        <div className="flex flex-col gap-8 pb-8">
          {(["오늘", "이번 주", "이전"] as const).map((groupName) => {
            const list = groups[groupName] ?? [];
            if (list.length === 0) return null;

            return (
              <div key={groupName} className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-muted-foreground px-1">{groupName}</h3>
                <div className="flex flex-col gap-2">
                  {list.map((noti) => (
                    <div
                      key={noti.id}
                      onClick={() => {
                        if (noti.to) navigate({ to: noti.to });
                      }}
                      className={cn(
                        "relative flex cursor-pointer gap-4 rounded-[var(--radius-md)] border p-4 transition-colors",
                        noti.read
                          ? "border-border bg-surface hover:bg-muted"
                          : "border-primary-softer bg-primary-softer/30 hover:bg-primary-softer/50",
                        noti.to && "active:scale-[0.98]"
                      )}
                    >
                      {!noti.read && (
                        <div className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-md bg-primary" />
                      )}
                      <div className="mt-1 shrink-0">{getIconForKind(noti.kind as NotiKind)}</div>
                      <div className="flex flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-foreground">{noti.title}</span>
                          <span className="shrink-0 text-xs text-muted-foreground mt-[2px]">
                            {formatRelativeTime(noti.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">{noti.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
