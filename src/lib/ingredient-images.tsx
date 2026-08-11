import { createContext, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";

import {
  EMPTY_INGREDIENT_CATALOG,
  type IngredientAttribution,
  type IngredientCatalog,
} from "./ingredient-catalog";
import { getIngredientCatalogRepository } from "./ingredient-catalog-repository";
import {
  createIngredientImageRequestRepository,
  queueMissingIngredientImage,
  type IngredientImageRequestDatabase,
} from "./ingredient-image-request";
import { resolveIngredientVisual } from "./fridge-layout";
import { useAuth } from "./auth";
import { supabase } from "./supabase";
import type { Category } from "./types";

const imageRequestRepository = createIngredientImageRequestRepository(
  supabase as unknown as IngredientImageRequestDatabase,
);

interface CatalogContextValue {
  catalog: IngredientCatalog;
  isLoading: boolean;
  error: Error | null;
}

const IngredientCatalogContext = createContext<CatalogContextValue | null>(null);

/**
 * 승인된 이미지 카탈로그를 앱 시작 시 한 번만 읽어 메모리에 둡니다.
 * 카드가 렌더될 때마다 외부 API 를 호출하던 구조를 대체합니다.
 */
export function IngredientCatalogProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["ingredient-catalog"],
    queryFn: async () => {
      const repository = await getIngredientCatalogRepository();
      return repository.load();
    },
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
    refetchOnWindowFocus: false,
  });

  const value = useMemo<CatalogContextValue>(
    () => ({
      catalog: data ?? EMPTY_INGREDIENT_CATALOG,
      isLoading,
      error: error instanceof Error ? error : null,
    }),
    [data, isLoading, error],
  );

  return (
    <IngredientCatalogContext.Provider value={value}>{children}</IngredientCatalogContext.Provider>
  );
}

export function useIngredientCatalog(): CatalogContextValue {
  return (
    useContext(IngredientCatalogContext) ?? {
      catalog: EMPTY_INGREDIENT_CATALOG,
      isLoading: false,
      error: null,
    }
  );
}

export interface ResolvedIngredientVisual {
  /** 승인된 카탈로그에 있을 때만 채워집니다. 없으면 null → 이모지 fallback. */
  imageUrl: string | null;
  emoji: string;
  tone: string;
  attribution: IngredientAttribution | null;
}

/**
 * 재료명으로 표시할 이미지를 결정합니다. 네트워크 호출은 없습니다.
 * 카탈로그에 없으면 imageUrl 은 null 이고 호출부는 이모지를 그립니다.
 */
export function useIngredientVisual(name: string, category: Category): ResolvedIngredientVisual {
  const { catalog, isLoading, error } = useIngredientCatalog();
  const { user } = useAuth();

  const visual = useMemo(() => {
    const fallback = resolveIngredientVisual(name, category);
    const entry = catalog.lookup(name);

    return {
      imageUrl: entry?.imageUrl ?? null,
      emoji: entry?.emoji ?? fallback.emoji,
      tone: fallback.tone,
      attribution: entry?.attribution ?? null,
    };
  }, [catalog, name, category]);

  useEffect(() => {
    if (!user || isLoading || error || visual.imageUrl) return;

    void queueMissingIngredientImage(
      catalog,
      imageRequestRepository,
      user.id,
      name,
      category,
    ).catch((requestError: unknown) => {
      // 이미지 요청 실패는 재고 등록/표시를 막지 않습니다. 이모지 fallback을 유지합니다.
      console.warn("Missing ingredient image could not be queued", requestError);
    });
  }, [catalog, category, error, isLoading, name, user, visual.imageUrl]);

  return visual;
}
