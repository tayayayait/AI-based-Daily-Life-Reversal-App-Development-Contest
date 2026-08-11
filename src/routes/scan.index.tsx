import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, ImagePlus, Info, ShieldCheck, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Badge, Banner, Btn, Card, IconBtn } from "@/components/kit";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/scan/")({
  head: () => ({
    meta: [
      { title: "냉장고 사진으로 등록 — AI 스마트 냉장고 코치" },
      {
        name: "description",
        content: "냉장고 사진을 최대 5장까지 올리면 AI가 식재료 후보를 찾아 검수 화면으로 안내합니다.",
      },
      { property: "og:title", content: "냉장고 사진으로 등록" },
      { property: "og:description", content: "사진 한 장으로 여러 식재료를 한 번에 등록하세요." },
    ],
  }),
  component: ScanPage,
});

interface Photo {
  id: string;
  name: string;
  url: string;
  size: number;
  quality: "좋음" | "어두움" | "흔들림" | "해상도 부족";
}

const MAX_SIZE = 15 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/heic"];

function ScanPage() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [tipsOpen, setTipsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { createScanJob } = useStore();
  const navigate = useNavigate();

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const next: Photo[] = [];
    for (const file of Array.from(files)) {
      if (photos.length + next.length >= 5) break;
      if (file.size > MAX_SIZE) {
        setError("사진이 15MB보다 커요. 더 작은 사진을 선택해 주세요.");
        continue;
      }
      if (file.type && !ALLOWED.includes(file.type)) {
        setError("이 파일 형식은 분석할 수 없어요. JPG, PNG, WebP, HEIC를 선택해 주세요.");
        continue;
      }
      if (photos.some((p) => p.name === file.name && p.size === file.size)) {
        toast("이미 선택한 사진이에요.");
        continue;
      }
      next.push({
        id: `${file.name}-${file.size}-${next.length}`,
        name: file.name,
        url: URL.createObjectURL(file),
        size: file.size,
        quality: file.size < 60_000 ? "해상도 부족" : "좋음",
      });
    }
    if (next.length) setPhotos((prev) => [...prev, ...next]);
  };

  const analyzable = photos.filter((p) => p.quality !== "해상도 부족");

  const startAnalyze = () => {
    const jobId = createScanJob(analyzable.length || 1);
    navigate({ to: "/scan/$jobId/review", params: { jobId } });
  };

  return (
    <AppShell title="사진으로 등록">
      <PageHeader
        title="냉장고 사진으로 등록"
        description="1단계 사진 선택 → 2단계 분석 → 3단계 결과 검수"
      />

      <ol className="mb-4 flex items-center gap-2" aria-label="진행 단계">
        {["사진 선택", "분석", "결과 검수"].map((step, index) => (
          <li key={step} className="flex flex-1 items-center gap-2">
            <span
              className={`text-label grid h-8 w-8 place-items-center rounded-full ${
                index === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
              aria-current={index === 0 ? "step" : undefined}
            >
              {index + 1}
            </span>
            <span className={`text-label ${index === 0 ? "text-foreground" : "text-muted-foreground"}`}>
              {step}
            </span>
          </li>
        ))}
      </ol>

      {error && (
        <div className="mb-4">
          <Banner tone="danger" title={error}>
            해당 사진만 제외했어요. 다른 사진을 선택해 주세요.
          </Banner>
        </div>
      )}

      <Card as="section">
        {photos.length === 0 ? (
          <div className="bg-primary-softer grid place-items-center rounded-[var(--radius-md)] px-4 py-10 text-center">
            <Camera size={48} aria-hidden className="text-primary" />
            <p className="mt-3 text-[17px] font-semibold">냉장고 문을 열고 한 칸씩 찍어 주세요</p>
            <p className="text-caption text-muted-foreground mt-1 max-w-sm">
              밝은 곳에서 라벨이 보이도록 찍으면 인식률이 높아져요. 최대 5장까지 올릴 수 있어요.
            </p>
          </div>
        ) : (
          <div>
            <div className="bg-muted overflow-hidden rounded-[var(--radius-md)]">
              <img
                src={photos[0]!.url}
                alt="선택한 냉장고 사진 미리보기"
                className="max-h-[480px] w-full object-cover"
              />
            </div>
            <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {photos.map((photo) => (
                <li key={photo.id} className="relative shrink-0">
                  <img
                    src={photo.url}
                    alt={`${photo.name} 썸네일`}
                    className="h-[72px] w-[72px] rounded-[var(--radius-sm)] object-cover"
                  />
                  <IconBtn
                    label={`${photo.name} 삭제`}
                    className="bg-surface absolute -top-2 -right-2 h-11 w-11 rounded-full shadow-[var(--shadow-1)]"
                    onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                  >
                    <Trash2 size={16} aria-hidden />
                  </IconBtn>
                  <span className="mt-1 block text-center">
                    <Badge tone={photo.quality === "좋음" ? "success" : "warning"}>{photo.quality}</Badge>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => onFiles(e.target.files)}
        />

        <div className="mt-4 flex flex-wrap gap-2">
          <Btn onClick={() => inputRef.current?.click()}>
            <Camera size={20} aria-hidden />
            사진 촬영
          </Btn>
          <Btn variant="secondary" onClick={() => inputRef.current?.click()}>
            <ImagePlus size={20} aria-hidden />
            앨범에서 선택
          </Btn>
          {photos.length > 0 && (
            <Btn variant="ghost" onClick={() => setPhotos([])}>
              모두 지우기
            </Btn>
          )}
        </div>
      </Card>

      <Card as="section" className="mt-4">
        <button
          type="button"
          className="text-label flex w-full items-center justify-between"
          aria-expanded={tipsOpen}
          onClick={() => setTipsOpen(!tipsOpen)}
        >
          촬영 팁 보기
          <span aria-hidden>{tipsOpen ? "−" : "+"}</span>
        </button>
        {tipsOpen && (
          <ul className="text-muted-foreground mt-3 list-disc pl-5 text-[15px]">
            <li>냉장고 조명을 켜고 그림자를 줄여 주세요.</li>
            <li>포장이 겹치면 앞쪽 재료만 인식될 수 있어요.</li>
            <li>날짜가 적힌 라벨은 따로 한 장 더 찍어 주세요.</li>
          </ul>
        )}
      </Card>

      <p className="text-caption text-muted-foreground mt-4 flex items-start gap-2">
        <ShieldCheck size={16} aria-hidden className="mt-[2px]" />
        사진은 식재료 분석에 사용되며 위치 정보는 제거됩니다.
      </p>

      <div className="border-border bg-surface fixed bottom-[72px] left-0 right-0 z-20 flex items-center justify-between gap-3 border-t px-4 py-3 md:static md:mt-4 md:rounded-[var(--radius-lg)] md:border">
        <p className="text-caption text-muted-foreground flex items-center gap-1">
          <Info size={14} aria-hidden />
          {photos.length}/5장 선택
        </p>
        <Btn size="lg" disabled={analyzable.length === 0} onClick={startAnalyze}>
          {analyzable.length || 0}장 분석하기
        </Btn>
      </div>
    </AppShell>
  );
}
