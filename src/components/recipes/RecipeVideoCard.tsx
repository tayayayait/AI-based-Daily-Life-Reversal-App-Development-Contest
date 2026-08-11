import { ExternalLink, PlayCircle, Youtube } from "lucide-react";
import { useEffect, useState } from "react";
import { Card } from "@/components/kit";
import {
  findRecipeVideo,
  getRecipeEmbedUrl,
  getRecipeVideoSearch,
  type RecipeVideo,
} from "@/lib/recipe-video";

interface RecipeVideoCardProps {
  recipeTitle: string;
}

export function RecipeVideoCard({ recipeTitle }: RecipeVideoCardProps) {
  const fallbackSearch = getRecipeVideoSearch(recipeTitle);
  const [video, setVideo] = useState<RecipeVideo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;

    setIsLoading(true);
    findRecipeVideo(recipeTitle)
      .then((result) => {
        if (isCurrent) setVideo(result.video);
      })
      .catch(() => {
        if (isCurrent) setVideo(null);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [recipeTitle]);

  return (
    <Card className="mb-4 overflow-hidden border-primary/20 bg-primary-softer/40 p-0">
      <div className="flex items-start gap-3 p-4">
        <div className="bg-primary text-primary-foreground grid h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-md)] shadow-sm">
          <PlayCircle size={24} aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[20px]">요리 영상과 함께 만들기</h2>
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white">
              YOUTUBE
            </span>
          </div>
          <p className="text-muted-foreground mt-1 text-[15px] leading-6">
            <strong className="text-foreground">{recipeTitle}</strong> 조리 영상을 자동으로 찾아볼
            수 있어요. 새 탭에서 영상을 켜 두고 레시피를 따라 해보세요.
          </p>
          {video ? (
            <div className="mt-3 overflow-hidden rounded-[var(--radius-md)] border border-primary/15 bg-surface">
              <iframe
                className="aspect-video w-full"
                src={getRecipeEmbedUrl(video.id)}
                title={`${video.title} 조리 영상`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
              <div className="flex flex-wrap items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-semibold">{video.title}</p>
                  <p className="text-caption text-muted-foreground mt-0.5">{video.channelTitle}</p>
                </div>
                <a
                  href={video.watchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary-strong inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold"
                >
                  YouTube에서 보기
                  <ExternalLink size={14} aria-hidden />
                </a>
              </div>
            </div>
          ) : (
            <a
              href={fallbackSearch.searchUrl}
              target="_blank"
              rel="noreferrer"
              className="border-primary text-primary-strong bg-surface mt-3 inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] border px-3 text-[14px] font-semibold transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              aria-label={`${fallbackSearch.query} 유튜브에서 검색하기`}
            >
              <Youtube size={17} aria-hidden />
              {isLoading ? "관련 영상 찾는 중" : "관련 영상 검색하기"}
              <ExternalLink size={15} aria-hidden />
            </a>
          )}
        </div>
      </div>
      <p className="border-primary/15 bg-surface/70 border-t px-4 py-2 text-[12px] text-muted-foreground">
        검색어: {fallbackSearch.query}
      </p>
    </Card>
  );
}
