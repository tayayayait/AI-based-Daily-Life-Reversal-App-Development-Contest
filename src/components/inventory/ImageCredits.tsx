import { collectAttributions } from "@/lib/ingredient-catalog";
import { useIngredientCatalog } from "@/lib/ingredient-images";
import { Card } from "@/components/kit";

/**
 * 재고 이미지의 저작자 표시 목록입니다.
 * Wikimedia Commons 이미지 상당수가 CC BY / CC BY-SA 라 출처 표기가 의무입니다.
 */
export function ImageCredits() {
  const { catalog, isLoading, error } = useIngredientCatalog();
  const credits = collectAttributions(catalog);

  if (isLoading) {
    return <p className="text-caption text-muted-foreground">이미지 출처를 불러오는 중입니다…</p>;
  }

  if (error) {
    return (
      <p className="text-caption text-muted-foreground">
        이미지 출처를 불러오지 못했습니다. 네트워크 상태를 확인해 주세요.
      </p>
    );
  }

  if (credits.length === 0) {
    return (
      <p className="text-caption text-muted-foreground">저작자 표시가 필요한 이미지가 없습니다.</p>
    );
  }

  return (
    <Card>
      <div className="flex flex-col gap-1">
        <h3 className="text-[15px] font-bold text-foreground">재료 이미지 출처</h3>
        <p className="text-caption text-muted-foreground">
          아래 이미지는 Wikimedia Commons 에서 가져왔으며 각 라이선스에 따라 저작자를 표시합니다. 총{" "}
          {credits.length}건. 서비스 표시에 맞게 크기를 조정하고 WebP로 변환했습니다.
        </p>
      </div>

      <ul className="mt-4 flex flex-col divide-y divide-border">
        {credits.map((entry) => (
          <li key={entry.key} className="flex items-center gap-3 py-2.5">
            <img
              src={entry.imageUrl}
              alt=""
              loading="lazy"
              className="h-10 w-10 shrink-0 rounded-lg object-contain"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-foreground">
                {entry.displayName}
              </p>
              <p className="truncate text-micro text-muted-foreground">
                {entry.attribution.author ?? "저작자 미상"}
                {entry.attribution.license ? ` · ${entry.attribution.license}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 gap-2 text-micro">
              {entry.attribution.sourceUrl && (
                <a
                  href={entry.attribution.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline-offset-2 hover:underline"
                >
                  원본
                </a>
              )}
              {entry.attribution.licenseUrl && (
                <a
                  href={entry.attribution.licenseUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary underline-offset-2 hover:underline"
                >
                  라이선스
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
