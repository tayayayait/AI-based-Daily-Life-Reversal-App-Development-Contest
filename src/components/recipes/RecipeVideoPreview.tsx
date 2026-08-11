import { PlayCircle, Youtube } from "lucide-react";
import { useEffect, useState } from "react";
import { findRecipeVideo, getRecipeEmbedUrl, type RecipeVideo } from "@/lib/recipe-video";

interface RecipeVideoPreviewProps {
  recipeTitle: string;
}

export function RecipeVideoPreview({ recipeTitle }: RecipeVideoPreviewProps) {
  const [video, setVideo] = useState<RecipeVideo | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    let isCurrent = true;

    setVideo(null);
    setIsPlaying(false);
    findRecipeVideo(recipeTitle)
      .then((result) => {
        if (isCurrent) setVideo(result.video);
      })
      .catch(() => {
        if (isCurrent) setVideo(null);
      });

    return () => {
      isCurrent = false;
    };
  }, [recipeTitle]);

  return (
    <div className="bg-primary-softer relative mb-3 aspect-video overflow-hidden rounded-[var(--radius-md)]">
      {mounted && video && isPlaying ? (
        <iframe
          className="h-full w-full"
          src={getRecipeEmbedUrl(video.id, { autoplay: true })}
          title={`${video.title} 조리 영상`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      ) : mounted && video ? (
        <button
          type="button"
          onClick={() => setIsPlaying(true)}
          className="group absolute inset-0 h-full w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
          aria-label={`${video.title} 영상 재생`}
        >
          <img
            src={video.thumbnailUrl}
            alt=""
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <span
            className="absolute inset-0 bg-black/20 transition-colors group-hover:bg-black/35"
            aria-hidden
          />
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-transform group-hover:scale-110">
              <PlayCircle size={25} fill="currentColor" strokeWidth={1.8} />
            </span>
          </span>
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-1 text-[11px] font-semibold text-white">
            <Youtube size={13} aria-hidden />
            영상 재생
          </span>
        </button>
      ) : (
        <div className="grid h-full place-items-center" aria-label="관련 요리 영상 불러오는 중">
          <Youtube size={26} className="text-primary" aria-hidden />
        </div>
      )}
    </div>
  );
}
