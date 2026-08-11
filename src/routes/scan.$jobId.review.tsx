import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, ImageOff, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { AiLabel, Badge, Banner, Btn, Card, Chip, EmptyState, Field, inputClass, selectClass } from "@/components/kit";
import { useStore } from "@/lib/store";
import type { Storage } from "@/lib/types";

export const Route = createFileRoute("/scan/$jobId/review")({
  head: () => ({
    meta: [
      { title: "인식 결과 검수 — AI 스마트 냉장고 코치" },
      {
        name: "description",
        content: "AI가 찾은 식재료 후보의 이름, 수량, 소비기한을 확인하고 재고에 반영합니다.",
      },
      { property: "og:title", content: "인식 결과 검수" },
      { property: "og:description", content: "AI 결과는 초안입니다. 확인 후 재고에 반영하세요." },
    ],
  }),
  component: ReviewPage,
});

const storages: Storage[] = ["냉장", "냉동", "실온", "기타"];

function ReviewPage() {
  const { jobId } = Route.useParams();
  const { scanJobs, updateCandidate, addCandidate, commitScanJob } = useStore();
  const navigate = useNavigate();
  const job = scanJobs.find((j) => j.id === jobId);
  const [progress, setProgress] = useState(0);
  const [filter, setFilter] = useState<"전체" | "확인 필요" | "확인 완료" | "제외됨">("전체");

  useEffect(() => {
    if (progress >= 100) return;
    const timer = setTimeout(() => setProgress((p) => Math.min(100, p + 25)), 400);
    return () => clearTimeout(timer);
  }, [progress]);

  if (!job) {
    return (
      <AppShell title="인식 결과 검수">
        <Banner tone="warning" title="분석 작업을 찾을 수 없어요">
          작업이 만료되었을 수 있어요. 사진을 다시 선택해 주세요.
        </Banner>
        <div className="mt-4">
          <Btn onClick={() => navigate({ to: "/scan" })}>사진 다시 선택</Btn>
        </div>
      </AppShell>
    );
  }

  if (progress < 100) {
    return (
      <AppShell title="분석 중">
        <PageHeader title="사진을 분석하고 있어요" description="이 화면을 벗어나도 분석은 계속돼요." />
        <Card>
          <p className="text-label">2단계 분석 중 · {progress}%</p>
          <div className="bg-muted mt-2 h-2 overflow-hidden rounded-full" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <div className="bg-primary h-full transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-caption text-muted-foreground mt-3">사진 {job.photoCount}장에서 식재료를 찾고 있어요.</p>
        </Card>
      </AppShell>
    );
  }

  const total = job.candidates.filter((c) => !c.excluded).length;
  const reviewed = job.candidates.filter((c) => c.reviewed && !c.excluded).length;
  const visible = job.candidates.filter((c) => {
    if (filter === "확인 필요") return !c.reviewed && !c.excluded;
    if (filter === "확인 완료") return c.reviewed && !c.excluded;
    if (filter === "제외됨") return c.excluded;
    return true;
  });

  const save = () => {
    const pending = job.candidates.filter((c) => !c.excluded && !c.reviewed).length;
    if (pending > 0) {
      toast.error(`확인할 항목 ${pending}개가 남았어요.`);
      return;
    }
    const { added, merged } = commitScanJob(job.id);
    toast.success(`${added}개를 추가하고 ${merged}개를 합쳤어요.`);
    navigate({ to: "/inventory" });
  };

  return (
    <AppShell title="인식 결과 검수">
      <PageHeader
        title="인식 결과를 확인해 주세요"
        description={`${total}개의 식재료를 찾았어요. 이름과 수량, 날짜를 확인하면 재고에 반영됩니다.`}
        actions={<AiLabel>AI 초안</AiLabel>}
      />

      {job.candidates.length === 0 ? (
        <EmptyState
          icon={<ImageOff size={48} aria-hidden />}
          title="식재료를 찾지 못했어요"
          description="사진이 어둡거나 포장이 겹쳐 있으면 인식이 어려울 수 있어요."
          action={
            <>
              <Btn onClick={() => navigate({ to: "/scan" })}>다른 사진으로 다시 시도</Btn>
              <Btn variant="secondary" onClick={() => navigate({ to: "/inventory" })}>
                직접 추가
              </Btn>
            </>
          }
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p className="text-label tnum mr-2">확인 {reviewed} / 전체 {total}</p>
            {(["전체", "확인 필요", "확인 완료", "제외됨"] as const).map((f) => (
              <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
                {f}
              </Chip>
            ))}
            <Btn
              size="sm"
              variant="ghost"
              className="ml-auto text-xs"
              onClick={() => {
                job.candidates.forEach((c) => {
                  if (c.confidence === "high" && !c.excluded && c.name.trim() && (c.noDate || c.expiresAt)) {
                    updateCandidate(job.id, c.id, { reviewed: true });
                  }
                });
                toast.success("높은 확률 항목을 모두 확인했습니다.");
              }}
            >
              높은 확률 항목 모두 확인
            </Btn>
          </div>

          <ul className="flex flex-col gap-3">
            {visible.map((c) => (
              <Card as="li" key={c.id} className={c.excluded ? "opacity-60" : ""}>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Badge tone={c.reviewed ? "success" : "warning"}>{c.excluded ? "제외됨" : c.reviewed ? "확인 완료" : "검수 필요"}</Badge>
                  <Badge tone={c.confidence === "high" ? "success" : c.confidence === "medium" ? "info" : "neutral"}>
                    인식 정확도 {c.confidence === "high" ? "높음" : c.confidence === "medium" ? "보통" : "낮음"}
                  </Badge>
                  <Btn
                    size="sm"
                    variant="ghost"
                    className="ml-auto"
                    onClick={() => updateCandidate(job.id, c.id, { excluded: !c.excluded })}
                  >
                    {c.excluded ? "다시 포함" : "제외"}
                  </Btn>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="식재료 이름" required>
                    <input
                      className={inputClass}
                      value={c.name}
                      onChange={(e) => updateCandidate(job.id, c.id, { name: e.target.value, reviewed: false })}
                    />
                  </Field>
                  <Field label="수량과 단위" required>
                    <span className="flex gap-2">
                      <input
                        className={`${inputClass} tnum`}
                        type="number"
                        min={0}
                        step="0.1"
                        value={c.quantity}
                        onChange={(e) => updateCandidate(job.id, c.id, { quantity: Number(e.target.value) })}
                      />
                      <select
                        className={selectClass}
                        value={c.unit}
                        onChange={(e) => updateCandidate(job.id, c.id, { unit: e.target.value })}
                      >
                        {["개", "g", "ml", "모", "대", "팩", "봉", "장"].map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </span>
                  </Field>
                  <Field label="소비기한" required hint="모르면 아래 선택을 사용해 주세요.">
                    <input
                      className={inputClass}
                      type="date"
                      disabled={c.noDate}
                      value={c.expiresAt ?? ""}
                      onChange={(e) => updateCandidate(job.id, c.id, { expiresAt: e.target.value || null })}
                    />
                  </Field>
                  <Field label="보관 위치" required>
                    <select
                      className={selectClass}
                      value={c.storage}
                      onChange={(e) => updateCandidate(job.id, c.id, { storage: e.target.value as Storage })}
                    >
                      {storages.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                {c.altNames.length > 0 && (
                  <p className="text-caption text-muted-foreground mt-2">
                    다른 후보 이름: {c.altNames.join(", ")}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <label className="text-label flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="h-5 w-5"
                      checked={c.noDate}
                      onChange={(e) => updateCandidate(job.id, c.id, { noDate: e.target.checked, expiresAt: null })}
                    />
                    날짜를 모르겠어요
                  </label>
                  <Btn
                    size="sm"
                    variant={c.reviewed ? "secondary" : "primary"}
                    disabled={c.excluded || !c.name.trim() || (!c.noDate && !c.expiresAt)}
                    onClick={() => updateCandidate(job.id, c.id, { reviewed: !c.reviewed })}
                    className="ml-auto"
                  >
                    <CheckCircle2 size={18} aria-hidden />
                    {c.reviewed ? "확인 해제" : "확인"}
                  </Btn>
                </div>
              </Card>
            ))}
          </ul>

          <div className="mt-3">
            <Btn variant="secondary" onClick={() => addCandidate(job.id)}>
              <Plus size={18} aria-hidden />
              식재료 추가
            </Btn>
          </div>

          <div className="border-border bg-surface fixed bottom-[72px] left-0 right-0 z-20 flex items-center justify-between gap-3 border-t px-4 py-3 md:static md:mt-4 md:rounded-[var(--radius-lg)] md:border">
            <p className="text-caption tnum text-muted-foreground">검수 완료 {reviewed}/{total}</p>
            <Btn size="lg" onClick={save}>
              {total}개 재고에 반영
            </Btn>
          </div>
        </>
      )}
    </AppShell>
  );
}
