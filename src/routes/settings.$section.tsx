import { createFileRoute, Navigate, Link, useNavigate } from "@tanstack/react-router";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Btn, Card, Chip, Field, inputClass } from "@/components/kit";
import {
  User,
  ChefHat,
  Bell,
  Link2,
  Shield,
  X,
  Plus,
  Minus,
  Plug,
  Sparkles,
  Image as ImageIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { isGeminiConfigured } from "@/lib/gemini";
import { ImageCredits } from "@/components/inventory/ImageCredits";

const SECTIONS = [
  { id: "profile", label: "기본 정보", icon: User },
  { id: "diet", label: "식사 설정", icon: ChefHat },
  { id: "notifications", label: "알림 설정", icon: Bell },
  { id: "integrations", label: "연결 및 AI", icon: Link2 },
  { id: "privacy", label: "보안 및 계정", icon: Shield },
  { id: "credits", label: "이미지 출처", icon: ImageIcon },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

export const Route = createFileRoute("/settings/$section")({
  component: SettingsPage,
});

function SettingsPage() {
  const { section } = Route.useParams();

  if (!SECTIONS.some((s) => s.id === section)) {
    return <Navigate to="/settings/profile" replace />;
  }

  return (
    <AppShell title="설정">
      <PageHeader title="설정" />
      <div className="flex flex-col md:flex-row gap-8">
        {/* Mobile Nav */}
        <div className="md:hidden scrollbar-hide -mx-4 flex overflow-x-auto px-4 pb-2">
          <div className="flex gap-2">
            {SECTIONS.map((s) => (
              <Link
                key={s.id}
                to="/settings/$section"
                params={{ section: s.id }}
                className={cn(
                  "shrink-0 rounded-[var(--radius-pill)] border px-4 py-2 text-sm font-semibold transition-colors",
                  section === s.id
                    ? "border-primary bg-primary-softer text-primary-strong"
                    : "border-border bg-surface text-muted-foreground hover:bg-muted",
                )}
              >
                {s.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Desktop Sidebar */}
        <div className="hidden md:flex w-60 flex-col gap-1 shrink-0">
          {SECTIONS.map((s) => {
            const active = section === s.id;
            return (
              <Link
                key={s.id}
                to="/settings/$section"
                params={{ section: s.id }}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-[var(--radius-md)] px-3 text-[15px] transition-colors",
                  active
                    ? "bg-primary-softer text-primary-strong font-semibold"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                <s.icon size={20} />
                {s.label}
              </Link>
            );
          })}
        </div>

        {/* Content Area */}
        <div className="flex-1 max-w-[720px] pb-12">
          {section === "profile" && <ProfileSection />}
          {section === "diet" && <DietSection />}
          {section === "notifications" && <NotificationsSection />}
          {section === "integrations" && <IntegrationsSection />}
          {section === "privacy" && <PrivacySection />}
          {section === "credits" && <ImageCredits />}
        </div>
      </div>
    </AppShell>
  );
}

// -- Sections --

function ProfileSection() {
  const { profile, setProfile } = useStore();
  const [nickname, setNickname] = useState(profile.nickname);
  const [fridgeName, setFridgeName] = useState(profile.fridgeName ?? "");
  const [people, setPeople] = useState(profile.people);

  const handleSave = () => {
    setProfile({ nickname, fridgeName, people });
    toast.success("기본 정보가 저장되었습니다.");
  };

  return (
    <Card className="flex flex-col gap-6">
      <h2 className="text-xl font-bold">기본 정보</h2>

      <Field label="표시 이름">
        <input
          type="text"
          className={inputClass}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
        />
      </Field>

      <Field label="냉장고 이름">
        <input
          type="text"
          className={inputClass}
          value={fridgeName}
          onChange={(e) => setFridgeName(e.target.value)}
        />
      </Field>

      <Field label="기본 식사 인원">
        <div className="flex items-center gap-4">
          <Btn
            variant="secondary"
            size="sm"
            className="w-10 px-0"
            onClick={() => setPeople(Math.max(1, people - 1))}
            disabled={people <= 1}
          >
            <Minus size={16} />
          </Btn>
          <span className="w-8 text-center text-lg font-semibold">{people}</span>
          <Btn
            variant="secondary"
            size="sm"
            className="w-10 px-0"
            onClick={() => setPeople(Math.min(12, people + 1))}
            disabled={people >= 12}
          >
            <Plus size={16} />
          </Btn>
        </div>
      </Field>

      <div className="mt-4 flex justify-end">
        <Btn onClick={handleSave}>저장하기</Btn>
      </div>
    </Card>
  );
}

const DIET_TYPES = [
  { id: "normal", label: "일반식" },
  { id: "vegetarian", label: "채식" },
  { id: "vegan", label: "비건" },
  { id: "low_carb", label: "저탄수" },
  { id: "custom", label: "직접 설정" },
] as const;

function DietSection() {
  const { profile, setProfile } = useStore();
  const [excludeInput, setExcludeInput] = useState("");

  const handleAddExclude = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && excludeInput.trim()) {
      e.preventDefault();
      const val = excludeInput.trim();
      if (!profile.excluded.includes(val)) {
        setProfile({ excluded: [...profile.excluded, val] });
        toast.success("제외 재료가 추가되었습니다.");
      }
      setExcludeInput("");
    }
  };

  const removeExclude = (val: string) => {
    setProfile({ excluded: profile.excluded.filter((e) => e !== val) });
  };

  return (
    <Card className="flex flex-col gap-6">
      <h2 className="text-xl font-bold">식사 설정</h2>

      <Field label="식단 유형">
        <div className="flex flex-wrap gap-2 mt-2">
          {DIET_TYPES.map((type) => (
            <Chip
              key={type.id}
              active={profile.dietType === type.id}
              onClick={() => setProfile({ dietType: type.id })}
            >
              {type.label}
            </Chip>
          ))}
        </div>
      </Field>

      <Field label="먹지 않는 재료" hint="엔터 키를 눌러 추가하세요.">
        <div className="flex flex-col gap-2 mt-1">
          <input
            type="text"
            className={inputClass}
            value={excludeInput}
            onChange={(e) => setExcludeInput(e.target.value)}
            onKeyDown={handleAddExclude}
            placeholder="예: 오이, 가지"
          />
          {profile.excluded.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {profile.excluded.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-border bg-surface px-3 py-1 text-sm text-foreground"
                >
                  {item}
                  <button
                    type="button"
                    onClick={() => removeExclude(item)}
                    className="ml-1 text-muted-foreground hover:text-foreground"
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </Field>

      <Field label="1회 최대 조리 시간">
        <div className="flex flex-wrap gap-2 mt-2">
          {([15, 30, 45, 0] as const).map((mins) => (
            <Chip
              key={mins}
              active={profile.maxCookMinutes === mins}
              onClick={() => setProfile({ maxCookMinutes: mins })}
            >
              {mins === 0 ? "제한 없음" : `${mins}분`}
            </Chip>
          ))}
        </div>
      </Field>
    </Card>
  );
}

function NotificationsSection() {
  const { profile, setProfile } = useStore();

  return (
    <Card className="flex flex-col gap-6">
      <h2 className="text-xl font-bold">알림 설정</h2>

      <div className="flex flex-col gap-6 border-b border-border pb-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-base font-semibold text-foreground">소비기한 임박 알림</span>
            <span className="text-sm text-muted-foreground">
              유통기한이 다가오는 재료를 알려드려요.
            </span>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={profile.notifyExpiry}
              onChange={(e) => setProfile({ notifyExpiry: e.target.checked })}
            />
            <div className="peer h-6 w-11 rounded-full bg-border after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border after:bg-surface after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-strong"></div>
          </label>
        </div>

        {profile.notifyExpiry && (
          <div className="flex flex-col gap-3">
            <Field label="임박 기준">
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="1"
                  max="7"
                  className="flex-1 accent-primary"
                  value={profile.soonDaysThreshold ?? 3}
                  onChange={(e) => setProfile({ soonDaysThreshold: Number(e.target.value) })}
                />
                <span className="w-12 text-right font-semibold">
                  {profile.soonDaysThreshold ?? 3}일 전
                </span>
              </div>
            </Field>

            <Field label="알림 시간">
              <input
                type="time"
                className={inputClass}
                value={profile.notifyTime ?? "09:00"}
                onChange={(e) => setProfile({ notifyTime: e.target.value })}
              />
            </Field>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pb-2">
        <div className="flex flex-col">
          <span className="text-base font-semibold text-foreground">식단 리마인더</span>
          <span className="text-sm text-muted-foreground">계획된 식단을 잊지 않게 알려드려요.</span>
        </div>
        <label className="relative inline-flex cursor-pointer items-center">
          <input
            type="checkbox"
            className="peer sr-only"
            checked={profile.notifyPlan}
            onChange={(e) => setProfile({ notifyPlan: e.target.checked })}
          />
          <div className="peer h-6 w-11 rounded-full bg-border after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-border after:bg-surface after:transition-all after:content-[''] peer-checked:bg-primary peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary-strong"></div>
        </label>
      </div>
    </Card>
  );
}

function IntegrationsSection() {
  const geminiConfigured = isGeminiConfigured();

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-info-bg text-info">
            <Plug size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold">장보기 서비스</h3>
            <p className="text-sm text-muted-foreground">연결 안 됨</p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          온라인 마트 계정을 연결하면 부족한 재료를 터치 한 번으로 장바구니에 담을 수 있어요.
        </p>
        <div className="mt-2 flex">
          <Btn variant="secondary">계정 연결하기</Btn>
        </div>
      </Card>

      <Card className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-primary-softer text-primary-strong">
            <Sparkles size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold">AI 분석</h3>
            <p
              className={cn(
                "text-sm font-semibold",
                geminiConfigured ? "text-success" : "text-warning",
              )}
            >
              {geminiConfigured ? "Gemini 연결됨" : "Gemini API 키 필요"}
            </p>
          </div>
        </div>
        <p className="text-sm text-muted-foreground">
          사진 인식과 식단 추천을 위해 Gemini AI를 사용합니다. 설정된 API 키를 통해 안전하게
          통신합니다.
        </p>
      </Card>
    </div>
  );
}

function PrivacySection() {
  const { inventory, plans, shopping, profile } = useStore();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);

    try {
      await signOut();
      toast.success("로그아웃되었습니다.");
      void navigate({ to: "/login", replace: true });
    } catch (error) {
      console.error("Supabase 로그아웃에 실패했습니다.", error);
      toast.error("로그아웃하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      setIsSigningOut(false);
    }
  };

  const handleDownload = () => {
    const exportData = {
      profile,
      inventory,
      plans,
      shopping,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fridge-coach-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("백업 데이터 파일을 다운로드했습니다.");
  };

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">개인정보 및 보안</h2>

        <div className="flex flex-col gap-1 border-b border-border pb-4">
          <h3 className="font-semibold">사진 보관 안내</h3>
          <p className="text-sm text-muted-foreground">
            업로드한 냉장고 사진은 재고 분석에만 사용되며, 필요한 처리 후 별도로 보관하지 않습니다.
          </p>
        </div>

        <div className="flex flex-col gap-1 border-b border-border pb-4">
          <h3 className="font-semibold">AI 분석 사용 안내</h3>
          <p className="text-sm text-muted-foreground">
            AI 추천에 필요한 최소한의 식재료 목록만 분석에 사용합니다.
          </p>
        </div>

        <div className="flex flex-col gap-3 border-b border-border pb-4">
          <h3 className="font-semibold">데이터 다운로드</h3>
          <p className="text-sm text-muted-foreground">
            현재 계정에 저장된 냉장고 재고, 식단 계획, 장보기 목록을 JSON 파일로 내려받을 수
            있습니다.
          </p>
          <div>
            <Btn variant="secondary" onClick={handleDownload}>
              데이터 다운로드 (JSON)
            </Btn>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-2">
          <h3 className="font-semibold">로그아웃</h3>
          <p className="text-sm text-muted-foreground">
            로그아웃해도 Supabase에 저장된 계정과 데이터는 삭제되지 않으며, 다시 로그인하면 그대로
            확인할 수 있습니다.
          </p>
          <div>
            <Btn variant="secondary" onClick={() => void handleSignOut()} disabled={isSigningOut}>
              {isSigningOut ? "로그아웃 중..." : "로그아웃"}
            </Btn>
          </div>
        </div>
      </Card>
    </div>
  );
}
