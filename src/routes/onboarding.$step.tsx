import { createFileRoute, useNavigate, Navigate } from "@tanstack/react-router";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { Btn, Chip, Field, inputClass, Banner } from "@/components/kit";
import { Info, Plus, Minus, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/onboarding/$step")({
  component: OnboardingPage,
});

const STEPS = ["profile", "diet", "notifications"] as const;
type Step = (typeof STEPS)[number];

const DAYS = ["월", "화", "수", "목", "금", "토", "일"];
const DIET_TYPES = [
  { id: "normal", label: "일반식" },
  { id: "vegetarian", label: "채식" },
  { id: "vegan", label: "비건" },
  { id: "low_carb", label: "저탄수" },
  { id: "custom", label: "직접 설정" },
] as const;

function OnboardingPage() {
  const { step } = Route.useParams();
  const navigate = useNavigate();
  const { profile, setProfile } = useStore();

  const currentStepIndex = STEPS.indexOf(step as Step);
  if (currentStepIndex === -1) {
    return <Navigate to="/onboarding/profile" replace />;
  }

  const goNext = () => {
    if (currentStepIndex < STEPS.length - 1) {
      navigate({ to: `/onboarding/${STEPS[currentStepIndex + 1]}` });
    } else {
      setProfile({ onboardingCompleted: true });
      toast.success("온보딩을 완료했습니다!");
      navigate({ to: "/home" });
    }
  };

  const goPrev = () => {
    if (currentStepIndex > 0) {
      navigate({ to: `/onboarding/${STEPS[currentStepIndex - 1]}` });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background pb-24 md:pb-12 pt-12">
      <div className="mx-auto w-full max-w-[640px] px-6">
        <h1 className="sr-only">온보딩</h1>
        {/* Progress Stepper */}
        <div className="mb-12 flex items-center justify-between">
          {["기본 정보", "식사 설정", "알림"].map((label, i) => (
            <div key={label} className="flex flex-col items-center gap-2">
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-colors",
                  i <= currentStepIndex
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface text-muted-foreground border border-border"
                )}
              >
                {i + 1}
              </div>
              <span
                className={cn(
                  "text-xs font-medium",
                  i <= currentStepIndex ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {label}
              </span>
            </div>
          ))}
          {/* Connector lines (simplified visually) */}
          <div className="absolute left-0 right-0 top-[60px] -z-10 mx-[15%] h-[2px] bg-border md:top-[60px]" />
        </div>

        {/* Form Content */}
        <div className="flex flex-col gap-8">
          {step === "profile" && <ProfileStep />}
          {step === "diet" && <DietStep />}
          {step === "notifications" && <NotificationsStep />}
        </div>

        {/* Footer Actions */}
        <div className="fixed bottom-0 left-0 right-0 border-t border-border bg-background p-4 md:static md:mt-12 md:border-t-0 md:bg-transparent md:p-0">
          <div className="mx-auto flex max-w-[640px] gap-3">
            {currentStepIndex > 0 && (
              <Btn variant="secondary" onClick={goPrev} className="flex-1">
                이전
              </Btn>
            )}
            <Btn onClick={goNext} className="flex-1">
              {currentStepIndex === STEPS.length - 1 ? "시작하기" : "다음"}
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileStep() {
  const { profile, setProfile } = useStore();

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <h2 className="text-2xl font-bold text-foreground">기본 정보</h2>
      
      <Field label="냉장고 이름">
        <input
          type="text"
          className={inputClass}
          value={profile.fridgeName ?? "우리 집 냉장고"}
          onChange={(e) => setProfile({ fridgeName: e.target.value })}
          maxLength={30}
          placeholder="우리 집 냉장고"
        />
      </Field>

      <Field label="기본 식사 인원">
        <div className="flex items-center gap-4">
          <Btn
            variant="secondary"
            size="sm"
            className="w-10 px-0"
            onClick={() => setProfile({ people: Math.max(1, profile.people - 1) })}
            disabled={profile.people <= 1}
            aria-label="인원 감소"
          >
            <Minus size={16} />
          </Btn>
          <span className="w-8 text-center text-lg font-semibold">{profile.people}</span>
          <Btn
            variant="secondary"
            size="sm"
            className="w-10 px-0"
            onClick={() => setProfile({ people: Math.min(12, profile.people + 1) })}
            disabled={profile.people >= 12}
            aria-label="인원 증가"
          >
            <Plus size={16} />
          </Btn>
        </div>
      </Field>

      <Field label="주로 요리하는 날" hint="선택 사항입니다. 식단 추천 시 참고합니다.">
        <div className="flex flex-wrap gap-2 mt-2">
          {DAYS.map((day) => {
            const active = profile.preferredDays?.includes(day) ?? false;
            return (
              <Chip
                key={day}
                active={active}
                onClick={() => {
                  const days = profile.preferredDays ?? [];
                  setProfile({
                    preferredDays: active ? days.filter((d) => d !== day) : [...days, day],
                  });
                }}
              >
                {day}
              </Chip>
            );
          })}
        </div>
      </Field>
    </div>
  );
}

function DietStep() {
  const { profile, setProfile } = useStore();
  const [excludeInput, setExcludeInput] = useState("");

  const handleAddExclude = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && excludeInput.trim()) {
      e.preventDefault();
      const val = excludeInput.trim();
      if (!profile.excluded.includes(val)) {
        setProfile({ excluded: [...profile.excluded, val] });
      }
      setExcludeInput("");
    }
  };

  const removeExclude = (val: string) => {
    setProfile({ excluded: profile.excluded.filter((e) => e !== val) });
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <h2 className="text-2xl font-bold text-foreground">식사 설정</h2>

      <Banner tone="info" title="AI 추천은 실수를 할 수 있어요. 식품 라벨과 실제 재료를 반드시 확인해 주세요." />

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
                    aria-label={`${item} 삭제`}
                  >
                    <X size={14} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </Field>

      <Field label="식단 유형">
        <div className="flex flex-wrap gap-2 mt-2">
          {DIET_TYPES.map((type) => (
            <Chip
              key={type.id}
              active={profile.dietType === type.id}
              onClick={() => setProfile({ dietType: type.id as any })}
            >
              {type.label}
            </Chip>
          ))}
        </div>
      </Field>

      <Field label="1회 최대 조리 시간">
        <div className="flex flex-wrap gap-2 mt-2">
          {[15, 30, 45, 0].map((mins) => (
            <Chip
              key={mins}
              active={profile.maxCookMinutes === mins}
              onClick={() => setProfile({ maxCookMinutes: mins as any })}
            >
              {mins === 0 ? "제한 없음" : `${mins}분`}
            </Chip>
          ))}
        </div>
      </Field>
    </div>
  );
}

function NotificationsStep() {
  const { profile, setProfile } = useStore();

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <h2 className="text-2xl font-bold text-foreground">알림 설정</h2>

      <div className="flex flex-col gap-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-base font-semibold text-foreground">소비기한 임박 알림</span>
            <span className="text-sm text-muted-foreground">유통기한이 다가오는 재료를 알려드려요.</span>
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
          <div className="animate-in fade-in slide-in-from-top-1 flex flex-col gap-3 border-t border-border pt-6 duration-200">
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
                <span className="w-12 text-right font-semibold">{profile.soonDaysThreshold ?? 3}일 전</span>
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

      <div className="flex flex-col gap-6 rounded-[var(--radius-lg)] border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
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
      </div>

      <p className="text-center text-sm text-muted-foreground mt-4">
        알림은 브라우저 설정에서 언제든 변경할 수 있어요.
      </p>
    </div>
  );
}
