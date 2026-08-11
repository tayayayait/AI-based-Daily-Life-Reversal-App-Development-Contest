import { createIngredientCatalog, type IngredientCatalog } from "./ingredient-catalog";
import { INGREDIENT_CATALOG_ENTRIES } from "./ingredient-catalog.generated";

/**
 * 빌드 시점에 구운 카탈로그를 그대로 씁니다. 네트워크 왕복이 없습니다.
 *
 * 이 데이터는 런타임에 바뀌지 않습니다. 재료를 추가하려면 검수를 거쳐
 * publish-static.mjs 를 다시 돌리고 배포하면 됩니다. 재배포 없이 카탈로그를
 * 고쳐야 하는 상황이면 Supabase 쪽(createIngredientCatalogRepository)을 쓰세요.
 */
export function createStaticIngredientCatalogRepository() {
  const catalog = createIngredientCatalog(INGREDIENT_CATALOG_ENTRIES);

  return {
    async load(): Promise<IngredientCatalog> {
      return catalog;
    },
  };
}
