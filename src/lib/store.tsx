import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  AppNotification,
  Candidate,
  ChatMessage,
  InventoryItem,
  MealPlan,
  MealSlot,
  Profile,
  Recipe,
  ScanJob,
  ShelfId,
  ShoppingItem,
  Storage,
} from "./types";
import { defaultProfile, mockCandidates, seedRecipes, uid } from "./mock-data";
import { addDays, expiryState, todayISO, weekDays, weekStartOf } from "./date";
import { cleanCoachText, removeChatMessage as filterChatMessage } from "./chat";
import { generateJson } from "./gemini";
import {
  defaultShelfFor,
  moveInventoryItem as moveInventoryLayoutItem,
  normalizeInventoryLayout,
} from "./fridge-layout";
import {
  buildMealPlanPrompt,
  buildRecipeSuggestionPrompt,
  calculateShoppingNeeds,
  calculateShoppingNeedsForPlan,
  mealPlanResponseSchema,
  recipeSuggestionResponseSchema,
  validateMealPlanResponse,
  validateRecipeSuggestionResponse,
  type MealPlanGenerationOptions,
  type MealPlanGenerationResult,
} from "./meal-plan-ai";
import {
  createManualMealRecipe,
  mergeGeneratedMealPlan,
  removeMealEntry,
  setMealEntry,
} from "./meal-record";
import { useAuth } from "./auth";
import { hydrateUserState, serializeUserState } from "./app-state";
import { getUserStateRepository } from "./user-state-repository";

const LEGACY_STORAGE_KEY = "fridge-coach-state-v1";
const LEGACY_IMPORT_KEY = "fridge-coach-supabase-imported-v1";

/**
 * 표시용 이미지는 승인된 Supabase 카탈로그에서만 옵니다(ingredient-images.tsx).
 * 아이템에는 사용자가 직접 등록한 이미지만 남기고, 예전에 외부 검색으로 저장된
 * imageUrl 은 여기서 걷어냅니다. 검수되지 않은 이미지라 신뢰할 수 없습니다.
 */
function prepareInventory(items: readonly InventoryItem[]): InventoryItem[] {
  return normalizeInventoryLayout(
    items.map((item) => {
      const { imageSource: _previousSource, ...rest } = item;
      const userImageUrl = item.imageSource === "user" ? (item.imageUrl ?? null) : null;

      return {
        ...rest,
        shelfId: item.shelfId ?? defaultShelfFor(item.storage, item.category),
        imageUrl: userImageUrl,
        ...(userImageUrl ? { imageSource: "user" as const } : {}),
      };
    }),
  );
}

interface State {
  profile: Profile;
  inventory: InventoryItem[];
  scanJobs: ScanJob[];
  plans: MealPlan[];
  generatedRecipes: Recipe[];
  shopping: ShoppingItem[];
  notifications: AppNotification[];
  chat: ChatMessage[];
  loggedIn: boolean;
  recommendedRecipeIds: string[];
}

function initialState(): State {
  return {
    profile: { ...defaultProfile, onboardingCompleted: false },
    inventory: [],
    scanJobs: [],
    plans: [],
    generatedRecipes: [],
    shopping: [],
    notifications: [],
    chat: [],
    loggedIn: true,
    recommendedRecipeIds: [],
  };
}

function restoreState(source: unknown): State {
  const fallback = initialState();
  const restored = hydrateUserState(source, fallback);

  return {
    ...fallback,
    ...restored,
    inventory: prepareInventory(restored.inventory),
    chat: [],
    loggedIn: true,
  };
}

function readLegacyState(): State | null {
  if (typeof window === "undefined" || localStorage.getItem(LEGACY_IMPORT_KEY)) return null;

  try {
    const raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    return raw ? restoreState(JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

interface StoreValue extends State {
  isUserStateReady: boolean;
  userStateError: string | null;
  recipes: Recipe[];
  recipeById: (id: string) => Recipe | undefined;
  activeInventory: InventoryItem[];
  setProfile: (patch: Partial<Profile>) => void;
  setRecommendedRecipeIds: (ids: string[]) => void;
  addItem: (item: Omit<InventoryItem, "id" | "addedAt" | "status">) => void;
  updateItem: (id: string, patch: Partial<InventoryItem>) => void;
  moveInventoryItem: (input: {
    itemId: string;
    targetStorage: Storage;
    targetShelfId: ShelfId;
    targetIndex: number;
  }) => void;
  removeItem: (id: string) => void;
  createScanJob: (photoCount: number) => string;
  updateCandidate: (jobId: string, candId: string, patch: Partial<Candidate>) => void;
  addCandidate: (jobId: string) => void;
  commitScanJob: (jobId: string) => { added: number; merged: number };
  planFor: (weekStart: string) => MealPlan | undefined;
  generatePlan: (
    weekStart: string,
    slots: MealSlot[],
    options?: MealPlanGenerationOptions,
  ) => Promise<MealPlanGenerationResult>;
  generateRecipeSuggestions: (count: number) => Promise<Recipe[]>;
  savePlan: (weekStart: string) => void;
  setMeal: (date: string, slot: MealSlot, recipeId: string) => void;
  addManualMeal: (date: string, slot: MealSlot, title: string) => void;
  removeMeal: (date: string, slot: MealSlot) => void;
  missingFor: (recipe: Recipe) => { name: string; need: number; have: number; unit: string }[];
  shoppingNeedsForPlan: (weekStart: string) => ReturnType<typeof calculateShoppingNeedsForPlan>;
  addShopping: (items: Omit<ShoppingItem, "id" | "status">[]) => number;
  updateShopping: (id: string, patch: Partial<ShoppingItem>) => void;
  removeShopping: (id: string) => void;
  consumeRecipe: (recipe: Recipe, uses: { name: string; quantity: number }[]) => void;
  markNotificationsRead: () => void;
  ask: (text: string) => void;
  addAssistantMessage: (text: string) => void;
  removeChatMessage: (id: string) => void;
  resetChat: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const [isUserStateReady, setIsUserStateReady] = useState(false);
  const [userStateError, setUserStateError] = useState<string | null>(null);
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;

  useEffect(() => {
    let cancelled = false;

    if (authLoading) {
      setIsUserStateReady(false);
      return () => {
        cancelled = true;
      };
    }

    if (!userId) {
      setState(initialState());
      setUserStateError(null);
      setIsUserStateReady(true);
      return () => {
        cancelled = true;
      };
    }

    setIsUserStateReady(false);
    setUserStateError(null);

    void (async () => {
      try {
        const repository = await getUserStateRepository();
        const remoteState = await repository.load(userId);
        const legacyState = remoteState ? null : readLegacyState();
        const nextState = remoteState ? restoreState(remoteState) : (legacyState ?? initialState());

        if (!remoteState) {
          await repository.save(userId, serializeUserState(nextState));
          if (legacyState && typeof window !== "undefined") {
            localStorage.setItem(LEGACY_IMPORT_KEY, userId);
          }
        }

        if (cancelled) return;
        setState(nextState);
        setIsUserStateReady(true);
      } catch (error) {
        if (cancelled) return;
        console.warn("Supabase user state could not be loaded", error);
        setUserStateError("내 데이터를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, userId]);

  useEffect(() => {
    if (!userId || !isUserStateReady || userStateError) return;

    let cancelled = false;
    const timeoutId = window.setTimeout(() => {
      void (async () => {
        try {
          const repository = await getUserStateRepository();
          await repository.save(userId, serializeUserState(state));
        } catch (error) {
          if (cancelled) return;
          console.warn("Supabase user state could not be saved", error);
          setUserStateError("변경한 데이터를 저장하지 못했어요. 네트워크를 확인해 주세요.");
        }
      })();
    }, 500);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [isUserStateReady, state, userId, userStateError]);

  const recipes = useMemo(
    () => [...seedRecipes, ...(state.generatedRecipes ?? [])],
    [state.generatedRecipes],
  );
  const recipeById = useCallback((id: string) => recipes.find((r) => r.id === id), [recipes]);

  const activeInventory = useMemo(
    () => state.inventory.filter((i) => i.status === "보관 중"),
    [state.inventory],
  );

  const setProfile = useCallback((patch: Partial<Profile>) => {
    setState((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  }, []);

  const setRecommendedRecipeIds = useCallback((ids: string[]) => {
    setState((s) => ({ ...s, recommendedRecipeIds: ids }));
  }, []);

  const addItem = useCallback((item: Omit<InventoryItem, "id" | "addedAt" | "status">) => {
    setState((s) => {
      const nextItem: InventoryItem = {
        ...item,
        id: uid("inv"),
        addedAt: todayISO(),
        status: "보관 중",
      };
      return { ...s, inventory: prepareInventory([...s.inventory, nextItem]) };
    });
  }, []);

  const updateItem = useCallback((id: string, patch: Partial<InventoryItem>) => {
    setState((s) => {
      const inventory = s.inventory.map((item) => {
        if (item.id !== id) return item;
        const storageChanged = patch.storage !== undefined && patch.storage !== item.storage;
        const imageNeedsRefresh =
          item.imageSource !== "user" && (patch.name !== undefined || patch.category !== undefined);

        const next: InventoryItem = { ...item, ...patch };

        // 보관 위치가 바뀌면 선반 배치를 잊고 normalizeInventoryLayout 이 다시 계산하게 둡니다.
        if (storageChanged) {
          delete next.shelfId;
          delete next.sortOrder;
        }
        // 이름·분류가 바뀌면 사용자 이미지가 아닌 한 이미지를 떼어냅니다.
        if (imageNeedsRefresh) next.imageUrl = null;

        return next;
      });
      return { ...s, inventory: prepareInventory(inventory) };
    });
  }, []);

  const moveInventoryItem = useCallback(
    (input: {
      itemId: string;
      targetStorage: Storage;
      targetShelfId: ShelfId;
      targetIndex: number;
    }) => {
      setState((s) => ({ ...s, inventory: moveInventoryLayoutItem(s.inventory, input) }));
    },
    [],
  );

  const removeItem = useCallback((id: string) => {
    setState((s) => ({ ...s, inventory: s.inventory.filter((i) => i.id !== id) }));
  }, []);

  const createScanJob = useCallback((photoCount: number) => {
    const id = uid("job");
    setState((s) => ({
      ...s,
      scanJobs: [
        {
          id,
          createdAt: new Date().toISOString(),
          photoCount,
          candidates: mockCandidates(photoCount),
        },
        ...s.scanJobs,
      ],
    }));
    return id;
  }, []);

  const updateCandidate = useCallback(
    (jobId: string, candId: string, patch: Partial<Candidate>) => {
      setState((s) => ({
        ...s,
        scanJobs: s.scanJobs.map((j) =>
          j.id === jobId
            ? {
                ...j,
                candidates: j.candidates.map((c) => (c.id === candId ? { ...c, ...patch } : c)),
              }
            : j,
        ),
      }));
    },
    [],
  );

  const addCandidate = useCallback((jobId: string) => {
    setState((s) => ({
      ...s,
      scanJobs: s.scanJobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              candidates: [
                ...j.candidates,
                {
                  id: uid("cand"),
                  name: "",
                  altNames: [],
                  quantity: 1,
                  unit: "개",
                  expiresAt: null,
                  noDate: false,
                  storage: "냉장" as const,
                  category: "기타" as const,
                  confidence: "low" as const,
                  reviewed: false,
                  excluded: false,
                },
              ],
            }
          : j,
      ),
    }));
  }, []);

  const commitScanJob = useCallback((jobId: string) => {
    let result = { added: 0, merged: 0 };
    setState((s) => {
      const job = s.scanJobs.find((j) => j.id === jobId);
      if (!job) return s;
      const inventory = [...s.inventory];
      let added = 0;
      let merged = 0;
      for (const c of job.candidates) {
        if (c.excluded || !c.name.trim()) continue;
        const idx = inventory.findIndex(
          (i) =>
            i.status === "보관 중" &&
            i.name === c.name &&
            i.storage === c.storage &&
            i.unit === c.unit &&
            i.expiresAt === (c.noDate ? null : c.expiresAt),
        );
        if (idx >= 0) {
          const found = inventory[idx];
          if (found) {
            inventory[idx] = { ...found, quantity: found.quantity + c.quantity };
            merged += 1;
            continue;
          }
        }
        inventory.push({
          id: uid("inv"),
          name: c.name,
          quantity: c.quantity,
          unit: c.unit,
          expiresAt: c.noDate ? null : c.expiresAt,
          storage: c.storage,
          category: c.category,
          status: "보관 중",
          ...(c.memo ? { memo: c.memo } : {}),
          addedAt: todayISO(),
        });
        added += 1;
      }
      result = { added, merged };
      return {
        ...s,
        inventory: prepareInventory(inventory),
        scanJobs: s.scanJobs.map((j) =>
          j.id === jobId ? { ...j, savedAt: new Date().toISOString() } : j,
        ),
      };
    });
    return result;
  }, []);

  const planFor = useCallback(
    (weekStart: string) => state.plans.find((p) => p.weekStart === weekStart),
    [state.plans],
  );

  const generatePlan = useCallback(
    async (
      weekStart: string,
      slots: MealSlot[],
      options: MealPlanGenerationOptions = {},
    ): Promise<MealPlanGenerationResult> => {
      if (slots.length === 0) throw new Error("포함할 끼니를 한 개 이상 선택해 주세요.");

      const input = {
        weekStart,
        slots,
        people: Math.min(12, Math.max(1, options.people ?? state.profile.people)),
        maxCookMinutes: options.maxCookMinutes ?? state.profile.maxCookMinutes,
        budget: options.budget ?? null,
        allergies: state.profile.allergies,
        excluded: state.profile.excluded,
        inventory: state.inventory,
      } as const;
      const { prompt, systemInstruction } = buildMealPlanPrompt(input);
      const payload = await generateJson<unknown>(
        prompt,
        systemInstruction,
        mealPlanResponseSchema,
      );
      const generated = validateMealPlanResponse(payload, input);
      const generatedAt = new Date().toISOString();
      const generatedRecipes = generated.recipes.map((recipe) => ({
        id: uid("recipe"),
        title: recipe.title,
        minutes: recipe.minutes,
        servings: recipe.servings,
        difficulty: recipe.difficulty,
        aiGenerated: true,
        reason: recipe.reason,
        ingredients: recipe.ingredients,
        steps: recipe.steps,
        tags: recipe.tags,
        allergens: recipe.allergens,
        modelVersion: "gemini-3.6-flash",
        generatedAt,
      }));
      const recipeIds = new Map(
        generated.recipes.map((recipe, index) => [recipe.key, generatedRecipes[index]!.id]),
      );
      const entries = generated.meals.map((meal) => ({
        date: meal.date,
        slot: meal.slot,
        recipeId: recipeIds.get(meal.recipeKey)!,
        source: "ai" as const,
      }));
      const shoppingNeeds = calculateShoppingNeeds(generated, state.inventory);
      const next: MealPlan = {
        weekStart,
        entries,
        status: "초안",
        servings: input.people,
        maxCookMinutes: input.maxCookMinutes,
      };

      setState((s) => ({
        ...s,
        generatedRecipes: [...(s.generatedRecipes ?? []), ...generatedRecipes],
        plans: mergeGeneratedMealPlan(s.plans, next),
      }));
      return { recipeCount: generatedRecipes.length, shoppingNeeds };
    },
    [state.inventory, state.profile],
  );

  const generateRecipeSuggestions = useCallback(
    async (count: number): Promise<Recipe[]> => {
      const input = {
        count,
        people: state.profile.people,
        maxCookMinutes: state.profile.maxCookMinutes,
        allergies: state.profile.allergies,
        excluded: state.profile.excluded,
        inventory: state.inventory,
        avoidTitles: recipes.map((r) => r.title),
      };
      const { prompt, systemInstruction } = buildRecipeSuggestionPrompt(input);
      const payload = await generateJson<unknown>(
        prompt,
        systemInstruction,
        recipeSuggestionResponseSchema,
      );
      const generated = validateRecipeSuggestionResponse(payload, input);
      const generatedAt = new Date().toISOString();
      const newRecipes: Recipe[] = generated.map((recipe) => ({
        id: uid("recipe"),
        title: recipe.title,
        minutes: recipe.minutes,
        servings: recipe.servings,
        difficulty: recipe.difficulty,
        aiGenerated: true,
        reason: recipe.reason,
        ingredients: recipe.ingredients,
        steps: recipe.steps,
        tags: recipe.tags,
        allergens: recipe.allergens,
        modelVersion: "gemini-3.6-flash",
        generatedAt,
      }));

      setState((s) => ({
        ...s,
        generatedRecipes: [...(s.generatedRecipes ?? []), ...newRecipes],
      }));
      return newRecipes;
    },
    [state.inventory, state.profile, recipes],
  );

  const savePlan = useCallback((weekStart: string) => {
    setState((s) => ({
      ...s,
      plans: s.plans.map((p) => (p.weekStart === weekStart ? { ...p, status: "저장됨" } : p)),
    }));
  }, []);

  const setMeal = useCallback((date: string, slot: MealSlot, recipeId: string) => {
    setState((s) => ({ ...s, plans: setMealEntry(s.plans, date, slot, recipeId) }));
  }, []);

  const addManualMeal = useCallback((date: string, slot: MealSlot, title: string) => {
    const name = title.trim();
    if (!name) throw new Error("직접 기록할 메뉴 이름을 입력해 주세요.");

    setState((s) => {
      const recipe = createManualMealRecipe(uid("recipe"), name, s.profile.people);
      return {
        ...s,
        generatedRecipes: [...(s.generatedRecipes ?? []), recipe],
        plans: setMealEntry(s.plans, date, slot, recipe.id),
      };
    });
  }, []);

  const removeMeal = useCallback((date: string, slot: MealSlot) => {
    setState((s) => ({ ...s, plans: removeMealEntry(s.plans, date, slot) }));
  }, []);

  const missingFor = useCallback(
    (recipe: Recipe) =>
      recipe.ingredients
        .map((g) => {
          const have = state.inventory
            .filter(
              (i) =>
                i.status === "보관 중" &&
                i.name === g.name &&
                i.unit === g.unit &&
                expiryState(i.expiresAt) !== "지남" &&
                !g.isPantryStaple,
            )
            .reduce((sum, i) => sum + i.quantity, 0);
          return { name: g.name, need: g.quantity, have, unit: g.unit };
        })
        .filter((row) => row.have < row.need),
    [state.inventory],
  );

  const shoppingNeedsForPlan = useCallback(
    (weekStart: string) =>
      calculateShoppingNeedsForPlan(
        state.plans.find((plan) => plan.weekStart === weekStart),
        recipes,
        state.inventory,
      ),
    [recipes, state.inventory, state.plans],
  );

  const addShopping = useCallback((items: Omit<ShoppingItem, "id" | "status">[]) => {
    let count = 0;
    setState((s) => {
      const next = [...s.shopping];
      for (const item of items) {
        const idx = next.findIndex((x) => x.name === item.name && x.unit === item.unit);
        const found = idx >= 0 ? next[idx] : undefined;
        if (found) {
          next[idx] = {
            ...found,
            quantity: found.userAdjusted ? found.quantity : found.quantity + item.quantity,
            sources: Array.from(new Set([...found.sources, ...item.sources])),
          };
        } else {
          next.push({ ...item, id: uid("shop"), status: "구매 필요" });
          count += 1;
        }
      }
      return { ...s, shopping: next };
    });
    return count;
  }, []);

  const updateShopping = useCallback((id: string, patch: Partial<ShoppingItem>) => {
    setState((s) => ({
      ...s,
      shopping: s.shopping.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }));
  }, []);

  const removeShopping = useCallback((id: string) => {
    setState((s) => ({ ...s, shopping: s.shopping.filter((x) => x.id !== id) }));
  }, []);

  const consumeRecipe = useCallback(
    (_recipe: Recipe, uses: { name: string; quantity: number }[]) => {
      setState((s) => {
        const inventory = s.inventory.map((i) => ({ ...i }));
        for (const use of uses) {
          let remaining = use.quantity;
          for (const item of inventory) {
            if (remaining <= 0) break;
            if (item.status !== "보관 중" || item.name !== use.name) continue;
            const take = Math.min(item.quantity, remaining);
            item.quantity = Number((item.quantity - take).toFixed(2));
            remaining -= take;
            if (item.quantity <= 0) item.status = "소진됨";
          }
        }
        return { ...s, inventory };
      });
    },
    [],
  );

  const markNotificationsRead = useCallback(() => {
    setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const ask = useCallback((text: string) => {
    const nextText = text.trim();
    if (!nextText) return;

    setState((s) => ({
      ...s,
      chat: [
        ...s.chat,
        {
          id: uid("msg"),
          role: "user",
          text: nextText,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }, []);

  const addAssistantMessage = useCallback((text: string) => {
    const nextText = cleanCoachText(text);
    if (!nextText) return;

    setState((s) => ({
      ...s,
      chat: [
        ...s.chat,
        {
          id: uid("msg"),
          role: "assistant",
          text: nextText,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }, []);

  const removeChatMessage = useCallback((id: string) => {
    setState((s) => ({ ...s, chat: filterChatMessage(s.chat, id) }));
  }, []);

  const resetChat = useCallback(() => setState((s) => ({ ...s, chat: [] })), []);

  const value: StoreValue = {
    ...state,
    isUserStateReady,
    userStateError,
    recipes,
    recipeById,
    activeInventory,
    setProfile,
    setRecommendedRecipeIds,
    addItem,
    updateItem,
    moveInventoryItem,
    removeItem,
    createScanJob,
    updateCandidate,
    addCandidate,
    commitScanJob,
    planFor,
    generatePlan,
    generateRecipeSuggestions,
    savePlan,
    setMeal,
    addManualMeal,
    removeMeal,
    missingFor,
    shoppingNeedsForPlan,
    addShopping,
    updateShopping,
    removeShopping,
    consumeRecipe,
    markNotificationsRead,
    ask,
    addAssistantMessage,
    removeChatMessage,
    resetChat,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore는 StoreProvider 안에서만 사용할 수 있습니다.");
  return ctx;
}

export const helpers = { weekStartOf, addDays, weekDays };
