export type Storage = "냉장" | "냉동" | "실온" | "기타";

export type ShelfId =
  | "fridge-top"
  | "fridge-middle"
  | "fridge-bottom"
  | "fridge-drawer"
  | "freezer-main"
  | "pantry-main"
  | "other-main";

export type Category =
  "채소" | "과일" | "육류" | "수산물" | "유제품" | "달걀" | "양념" | "가공식품" | "기타";

export type ItemStatus = "보관 중" | "소진됨" | "폐기함";

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  /** YYYY-MM-DD 또는 null(날짜 없음) */
  expiresAt: string | null;
  storage: Storage;
  category: Category;
  status: ItemStatus;
  memo?: string;
  addedAt: string;
  version?: number;
  dateType?: "use_by" | "sell_by" | "best_before" | "unknown";
  source?: "vision" | "multimodal" | "manual" | "recipe_deduction";
  estimate?: boolean;
  imageUrl?: string | null;
  /**
   * 아이템에 직접 붙는 이미지는 사용자가 등록한 것만 남깁니다.
   * 그 밖의 재료 이미지는 승인된 카탈로그(ingredient_images)에서 조회합니다.
   */
  imageSource?: "user";
  shelfId?: ShelfId;
  sortOrder?: number;
}

export type ExpiryState = "지남" | "오늘까지" | "임박" | "여유" | "날짜 없음";

export interface Candidate {
  id: string;
  name: string;
  altNames: string[];
  quantity: number;
  unit: string;
  expiresAt: string | null;
  noDate: boolean;
  storage: Storage;
  category: Category;
  confidence: "high" | "medium" | "low";
  reviewed: boolean;
  excluded: boolean;
  memo?: string;
  fieldConfidence?: {
    name: number | null;
    quantity: number | null;
    expiryDate: number | null;
  };
  reviewStatus?: "unreviewed" | "needs_review" | "reviewed" | "excluded" | "merged";
  warnings?: string[];
}

export interface ScanJob {
  id: string;
  createdAt: string;
  photoCount: number;
  candidates: Candidate[];
  savedAt?: string;
}

export interface RecipeIngredient {
  name: string;
  quantity: number;
  unit: string;
  category?: Category;
  isPantryStaple?: boolean;
  substitute?: string;
}

export interface Recipe {
  id: string;
  title: string;
  minutes: number;
  servings: number;
  difficulty: "쉬움" | "보통" | "어려움";
  aiGenerated: boolean;
  reason: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
  allergens: string[];
  modelVersion?: string;
  generatedAt?: string;
}

export type MealSlot = "아침" | "점심" | "저녁" | "간식";

export type MealEntrySource = "ai" | "manual";

export interface MealEntry {
  /** YYYY-MM-DD */
  date: string;
  slot: MealSlot;
  recipeId: string;
  /** 기존에 저장된 기록은 manual로 간주합니다. */
  source?: MealEntrySource;
}

export interface MealPlan {
  weekStart: string;
  entries: MealEntry[];
  status: "저장됨" | "초안";
  servings?: number;
  maxCookMinutes?: number | null;
  priorityIngredientIds?: string[];
  excludedIngredientIds?: string[];
}

export type ShoppingStatus = "구매 필요" | "직접 구매함" | "전달됨" | "제외됨";

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: Category;
  status: ShoppingStatus;
  sources: string[];
  memo?: string;
  userAdjusted?: boolean;
  sourceRecipeIds?: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: string;
  actions?: { label: string; to: string }[];
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
  kind: "임박" | "식단" | "장보기" | "안내";
  to?: string;
}

export interface Profile {
  nickname: string;
  people: number;
  meals: MealSlot[];
  maxCookMinutes: 15 | 30 | 45 | 0;
  allergies: string[];
  excluded: string[];
  notifyExpiry: boolean;
  notifyPlan: boolean;
  fridgeName?: string;
  dietType?: "normal" | "vegetarian" | "vegan" | "low_carb" | "custom";
  preferredDays?: string[];
  soonDaysThreshold?: number;
  notifyTime?: string;
  onboardingCompleted?: boolean;
}

export interface ChangelogEntry {
  id: string;
  itemId: string;
  field: string;
  oldValue: string;
  newValue: string;
  source: "user" | "ai" | "system";
  reason?: string;
  createdAt: string;
}

export type ExternalServiceStatus =
  "disconnected" | "connecting" | "connected" | "token_expired" | "error";

export interface ExternalService {
  id: string;
  name: string;
  status: ExternalServiceStatus;
  lastSuccessAt?: string;
  accountDisplay?: string;
}
