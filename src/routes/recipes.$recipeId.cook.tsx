import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Clock, ExternalLink, Youtube, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Banner, Btn, Card, IconBtn, Modal, inputClass } from "@/components/kit";
import { findRecipeVideo, getRecipeVideoSearch, type RecipeVideo } from "@/lib/recipe-video";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/recipes/$recipeId/cook")({
  head: () => ({
    meta: [
      { title: "조리 모드 — AI 스마트 냉장고 코치" },
      { name: "description", content: "한 단계씩 크게 보여 주는 조리 모드로 요리하고 사용한 재료를 재고에서 차감합니다." },
      { property: "og:title", content: "조리 모드" },
      { property: "og:description", content: "단계별 조리 안내와 완료 후 재고 차감." },
    ],
  }),
  component: CookMode,
});

function CookMode() {
  const { recipeId } = Route.useParams();
  const { recipeById, consumeRecipe } = useStore();
  const navigate = useNavigate();
  const recipe = recipeById(recipeId);
  const [index, setIndex] = useState(0);
  const [doneOpen, setDoneOpen] = useState(false);
  const [uses, setUses] = useState<Record<string, number>>({});
  const [wakeLock, setWakeLock] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);
  const [recipeVideo, setRecipeVideo] = useState<RecipeVideo | null>(null);

  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          toast.success("⏰ 타이머가 완료되었어요!");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds]);

  useEffect(() => {
    if (!recipe) return;

    let isCurrent = true;
    findRecipeVideo(recipe.title)
      .then((result) => {
        if (isCurrent) setRecipeVideo(result.video);
      })
      .catch(() => {
        if (isCurrent) setRecipeVideo(null);
      });

    return () => {
      isCurrent = false;
    };
  }, [recipe?.title]);

  const toggleWakeLock = async () => {
    if ("wakeLock" in navigator) {
      try {
        if (!wakeLock) {
          await navigator.wakeLock.request("screen");
          setWakeLock(true);
          toast.success("화면 켜짐 유지를 활성화했어요.");
        } else {
          setWakeLock(false);
          toast.info("화면 켜짐 유지를 해제했어요.");
        }
      } catch {
        toast.error("화면 켜짐 유지를 지원하지 않는 브라우저입니다.");
      }
    } else {
      toast.error("이 브라우저에서는 화면 켜짐 유지를 지원하지 않아요.");
    }
  };

  if (!recipe) {
    return (
      <div className="p-4">
        <Banner tone="warning" title="레시피를 찾을 수 없어요" />
      </div>
    );
  }

  const step = recipe.steps[index]!;
  const last = index === recipe.steps.length - 1;
  const video = getRecipeVideoSearch(recipe.title);

  return (
    <div className="bg-background min-h-screen">
      <header className="border-border bg-surface flex h-14 items-center justify-between border-b px-4">
        <IconBtn label="조리 모드 닫기" onClick={() => navigate({ to: "/recipes/$recipeId", params: { recipeId } })}>
          <X size={20} aria-hidden />
        </IconBtn>
        <p className="text-label tnum">
          {index + 1}/{recipe.steps.length}
        </p>
        <a
          href={recipeVideo?.watchUrl ?? video.searchUrl}
          target="_blank"
          rel="noreferrer"
          className="text-primary-strong inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-[13px] font-semibold hover:bg-primary-softer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          aria-label={recipeVideo ? `${recipeVideo.title} 유튜브에서 보기` : `${video.query} 유튜브에서 검색하기`}
        >
          <Youtube size={17} aria-hidden />
          영상
          <ExternalLink size={13} aria-hidden />
        </a>
      </header>

      <main className="mx-auto max-w-[720px] px-4 py-6 pb-32">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h1>{recipe.title}</h1>
          <button
            type="button"
            onClick={toggleWakeLock}
            className={cn(
              "text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors",
              wakeLock
                ? "bg-primary-softer text-primary-strong border-primary"
                : "bg-surface text-muted-foreground border-border"
            )}
          >
            {wakeLock ? "💡 화면 켜짐 유지 중" : "💡 화면 켜짐 유지하기"}
          </button>
        </div>

        <Card className="mt-4">
          <p className="text-caption text-muted-foreground">이 단계에서 쓰는 재료</p>
          <p className="tnum mt-1 text-[15px]">
            {recipe.ingredients.map((g) => `${g.name} ${g.quantity}${g.unit}`).join(" · ")}
          </p>
        </Card>

        <p className="mt-6 text-[20px] leading-[1.6]">{step}</p>

        {/* 타이머 컨트롤 */}
        <div className="mt-8 rounded-[var(--radius-md)] border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <span className="text-label flex items-center gap-2">
              <Clock size={18} aria-hidden />
              조리 타이머
            </span>
            <span className="tnum text-xl font-bold font-mono">
              {String(Math.floor(timerSeconds / 60)).padStart(2, "0")}:
              {String(timerSeconds % 60).padStart(2, "0")}
            </span>
          </div>
          <div className="mt-3 flex gap-2">
            <Btn
              size="sm"
              variant={timerRunning ? "secondary" : "primary"}
              onClick={() => setTimerRunning(!timerRunning)}
            >
              {timerRunning ? "일시정지" : "타이머 시작"}
            </Btn>
            <Btn
              size="sm"
              variant="ghost"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(180);
              }}
            >
              초기화
            </Btn>
          </div>
        </div>
      </main>

      <div className="border-border bg-surface fixed bottom-0 left-0 right-0 flex gap-3 border-t px-4 py-3">
        <Btn variant="secondary" size="lg" className="flex-1" disabled={index === 0} onClick={() => setIndex(index - 1)}>
          이전
        </Btn>
        <Btn
          size="lg"
          className="flex-1"
          onClick={() => {
            if (last) {
              setUses(Object.fromEntries(recipe.ingredients.map((g) => [g.name, g.quantity])));
              setDoneOpen(true);
            } else setIndex(index + 1);
          }}
        >
          {last ? "요리 완료" : "다음"}
        </Btn>
      </div>

      <Modal
        open={doneOpen}
        onClose={() => setDoneOpen(false)}
        title="사용한 재료를 확인해 주세요"
        footer={
          <>
            <Btn variant="secondary" onClick={() => setDoneOpen(false)}>
              나중에
            </Btn>
            <Btn
              onClick={() => {
                consumeRecipe(
                  recipe,
                  Object.entries(uses).map(([name, quantity]) => ({ name, quantity })),
                );
                toast.success("재고에서 사용량을 차감했어요.");
                navigate({ to: "/inventory" });
              }}
            >
              재고에서 차감
            </Btn>
          </>
        }
      >
        <ul className="flex flex-col gap-3">
          {recipe.ingredients.map((g) => (
            <li key={g.name} className="flex items-center gap-3">
              <span className="flex-1 text-[16px]">{g.name}</span>
              <input
                aria-label={`${g.name} 사용량`}
                className={`${inputClass} tnum w-24`}
                type="number"
                min={0}
                step="0.1"
                value={uses[g.name] ?? 0}
                onChange={(e) => setUses((prev) => ({ ...prev, [g.name]: Number(e.target.value) }))}
              />
              <span className="text-caption text-muted-foreground w-10">{g.unit}</span>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
