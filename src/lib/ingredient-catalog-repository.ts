import {
  createIngredientCatalog,
  parseIngredientCatalogRows,
  type IngredientCatalog,
} from "./ingredient-catalog";

const BUCKET = "ingredient-images";

type QueryError = { message: string } | null;

interface CatalogDatabase {
  from: (table: "ingredient_images") => {
    select: (columns: string) => {
      eq: (column: string, value: string) => Promise<{ data: unknown[] | null; error: QueryError }>;
    };
  };
  storage: {
    from: (bucket: string) => {
      getPublicUrl: (path: string) => { data: { publicUrl: string } };
    };
  };
}

/**
 * 승인된 재고 이미지 카탈로그를 한 번에 읽어옵니다.
 *
 * RLS 가 status = 'approved' 행만 노출하지만, 정책이 바뀌더라도 미검수 이미지가
 * 화면에 뜨지 않도록 쿼리에서도 같은 조건을 겁니다.
 */
export function createIngredientCatalogRepository(database: CatalogDatabase) {
  return {
    async load(): Promise<IngredientCatalog> {
      const { data, error } = await database
        .from("ingredient_images")
        .select(
          "key, display_name, category, emoji, storage_path, source, source_url, original_url, author, license, license_url, attribution_required, attribution_text, ingredient_aliases(alias)",
        )
        .eq("status", "approved");

      if (error) throw new Error(error.message);

      const rows = (data ?? []).map((raw) => {
        const row = raw as Record<string, unknown>;
        const rawPath = row["storage_path"];
        const storagePath = typeof rawPath === "string" ? rawPath : "";
        const rawAliases = row["ingredient_aliases"];
        const aliasRows = Array.isArray(rawAliases) ? rawAliases : [];

        return {
          ...row,
          image_url: storagePath
            ? database.storage.from(BUCKET).getPublicUrl(storagePath).data.publicUrl
            : null,
          aliases: aliasRows
            .map((entry) => (entry as { alias?: unknown })?.alias)
            .filter((alias): alias is string => typeof alias === "string"),
        };
      });

      return createIngredientCatalog(parseIngredientCatalogRows(rows));
    },
  };
}

export type IngredientCatalogRepository = ReturnType<typeof createIngredientCatalogRepository>;

/**
 * 기본은 빌드 시점에 구운 정적 카탈로그입니다. 앱이 뜰 때 네트워크를 타지 않습니다.
 * VITE_INGREDIENT_CATALOG_SOURCE=supabase 를 주면 예전처럼 DB 에서 읽습니다.
 * (재배포 없이 카탈로그를 고쳐야 할 때만 필요합니다.)
 *
 * 어느 쪽도 정적 import 하지 않습니다. 쓰지 않는 경로는 번들에 들어가지 않습니다.
 */
export async function getIngredientCatalogRepository(): Promise<IngredientCatalogRepository> {
  if (import.meta.env["VITE_INGREDIENT_CATALOG_SOURCE"] === "supabase") {
    const { supabase } = await import("./supabase");
    return createIngredientCatalogRepository(supabase as unknown as CatalogDatabase);
  }

  const { createStaticIngredientCatalogRepository } = await import("./ingredient-catalog-static");
  return createStaticIngredientCatalogRepository();
}
