import type {
  AppNotification,
  Candidate,
  InventoryItem,
  Profile,
  Recipe,
  ShoppingItem,
} from "./types";
import { addDays, todayISO } from "./date";

const t = todayISO();

let seq = 0;
export function uid(prefix = "id"): string {
  seq += 1;
  return `${prefix}_${Date.now().toString(36)}${seq}`;
}

function seedUid(prefix: string, index: number): string {
  return `${prefix}_${index + 1}`;
}

export const seedInventory: InventoryItem[] = [
  ["두부", 1, "모", -1, "냉장", "가공식품"],
  ["대파", 2, "대", 0, "냉장", "채소"],
  ["우유 1L", 1, "개", 1, "냉장", "유제품"],
  ["돼지고기 목살", 400, "g", 2, "냉장", "육류"],
  ["애호박", 1, "개", 3, "냉장", "채소"],
  ["달걀", 8, "개", 9, "냉장", "달걀"],
  ["양파", 3, "개", 14, "실온", "채소"],
  ["김치", 800, "g", 30, "냉장", "가공식품"],
  ["새우", 250, "g", 45, "냉동", "수산물"],
  ["고추장", 500, "g", null, "냉장", "양념"],
  ["사과", 4, "개", 6, "냉장", "과일"],
  ["감자", 5, "개", null, "실온", "채소"],
].map(([name, quantity, unit, offset, storage, category], index) => ({
  id: seedUid("inv", index),
  name: name as string,
  quantity: quantity as number,
  unit: unit as string,
  expiresAt: offset === null ? null : addDays(t, offset as number),
  storage: storage as InventoryItem["storage"],
  category: category as InventoryItem["category"],
  status: "보관 중" as const,
  addedAt: addDays(t, -3),
}));

export const seedRecipes: Recipe[] = [
  {
    id: "kimchi-jjigae",
    title: "돼지고기 김치찌개",
    minutes: 30,
    servings: 2,
    difficulty: "쉬움",
    aiGenerated: true,
    reason: "오늘까지 먹어야 하는 대파와 김치, 목살을 함께 사용해요.",
    ingredients: [
      { name: "김치", quantity: 300, unit: "g" },
      { name: "돼지고기 목살", quantity: 300, unit: "g" },
      { name: "두부", quantity: 1, unit: "모" },
      { name: "대파", quantity: 1, unit: "대" },
      { name: "고추장", quantity: 15, unit: "g", substitute: "고춧가루 1큰술" },
      { name: "양파", quantity: 1, unit: "개" },
    ],
    steps: [
      "냄비에 목살을 넣고 중불에서 3분간 겉면이 하얗게 될 때까지 볶습니다.",
      "김치를 넣고 5분간 함께 볶아 김치의 신맛을 날립니다.",
      "물 500ml를 붓고 센 불로 끓입니다. 끓기 시작하면 중불로 낮춥니다.",
      "고추장과 채 썬 양파를 넣고 10분간 더 끓입니다.",
      "두부를 큼직하게 썰어 넣고 5분간 끓입니다.",
      "대파를 넣고 1분 더 끓인 뒤 간을 확인합니다.",
      "그릇에 담아 밥과 함께 냅니다. 고기는 속까지 익었는지 직접 확인해 주세요.",
    ],
    tags: ["임박 재료 활용", "한 냄비"],
    allergens: ["대두"],
  },
  {
    id: "tofu-steak",
    title: "두부 스테이크와 애호박 구이",
    minutes: 20,
    servings: 2,
    difficulty: "쉬움",
    aiGenerated: true,
    reason: "소비기한이 지난 재고를 제외하고도 20분 안에 만들 수 있어요.",
    ingredients: [
      { name: "두부", quantity: 1, unit: "모" },
      { name: "애호박", quantity: 1, unit: "개" },
      { name: "달걀", quantity: 1, unit: "개" },
      { name: "양파", quantity: 1, unit: "개" },
    ],
    steps: [
      "두부는 1.5cm 두께로 썰어 키친타월로 물기를 제거합니다.",
      "애호박과 양파는 1cm 두께로 둥글게 썹니다.",
      "달군 팬에 기름을 두르고 두부를 앞뒤로 각 3분씩 노릇하게 굽습니다.",
      "같은 팬에 채소를 넣고 4분간 굽습니다.",
      "접시에 담고 간장 소스를 곁들입니다.",
    ],
    tags: ["20분 이내", "채식 가능"],
    allergens: ["대두", "달걀"],
  },
  {
    id: "egg-milk-toast",
    title: "우유 프렌치토스트",
    minutes: 15,
    servings: 2,
    difficulty: "쉬움",
    aiGenerated: true,
    reason: "1일 남은 우유와 달걀을 먼저 소비할 수 있어요.",
    ingredients: [
      { name: "우유 1L", quantity: 150, unit: "ml" },
      { name: "달걀", quantity: 2, unit: "개" },
      { name: "식빵", quantity: 4, unit: "장" },
      { name: "버터", quantity: 10, unit: "g" },
    ],
    steps: [
      "달걀과 우유를 섞어 반죽물을 만듭니다.",
      "식빵을 반죽물에 30초간 충분히 적십니다.",
      "약불로 달군 팬에 버터를 녹이고 식빵을 앞뒤로 2분씩 굽습니다.",
      "사과를 얇게 썰어 함께 담아냅니다.",
    ],
    tags: ["아침", "15분 이내"],
    allergens: ["우유", "달걀", "밀"],
  },
  {
    id: "shrimp-fried-rice",
    title: "새우 달걀 볶음밥",
    minutes: 25,
    servings: 2,
    difficulty: "보통",
    aiGenerated: true,
    reason: "냉동 새우와 남은 채소를 한 번에 정리할 수 있어요.",
    ingredients: [
      { name: "새우", quantity: 200, unit: "g" },
      { name: "달걀", quantity: 2, unit: "개" },
      { name: "양파", quantity: 1, unit: "개" },
      { name: "대파", quantity: 1, unit: "대" },
      { name: "밥", quantity: 2, unit: "공기" },
    ],
    steps: [
      "새우는 찬물에 담가 해동하고 물기를 제거합니다.",
      "양파와 대파를 잘게 썹니다.",
      "센 불에서 대파를 볶아 향을 낸 뒤 새우를 넣고 3분간 볶습니다.",
      "달걀을 풀어 넣고 스크램블한 뒤 밥을 넣어 3분간 볶습니다.",
      "간장으로 간을 맞추고 접시에 담습니다.",
    ],
    tags: ["냉동 재료 활용"],
    allergens: ["새우", "달걀"],
  },
  {
    id: "potato-soup",
    title: "감자 양파 수프",
    minutes: 30,
    servings: 3,
    difficulty: "쉬움",
    aiGenerated: true,
    reason: "실온 보관 재료만으로 만들 수 있는 간편식이에요.",
    ingredients: [
      { name: "감자", quantity: 3, unit: "개" },
      { name: "양파", quantity: 1, unit: "개" },
      { name: "우유 1L", quantity: 200, unit: "ml" },
    ],
    steps: [
      "감자와 양파를 깍둑썰기 합니다.",
      "냄비에 재료와 물 400ml를 넣고 15분간 끓입니다.",
      "감자가 부드러워지면 으깨고 우유를 넣어 5분 더 끓입니다.",
      "소금과 후추로 간을 맞춥니다.",
    ],
    tags: ["간편식"],
    allergens: ["우유"],
  },
  {
    id: "apple-salad",
    title: "사과 두부 샐러드",
    minutes: 15,
    servings: 2,
    difficulty: "쉬움",
    aiGenerated: true,
    reason: "가열 없이 15분 안에 완성할 수 있어요.",
    ingredients: [
      { name: "사과", quantity: 1, unit: "개" },
      { name: "두부", quantity: 1, unit: "모" },
      { name: "양파", quantity: 1, unit: "개" },
    ],
    steps: [
      "사과는 얇게 슬라이스하고 찬물에 잠깐 담갔다 건집니다.",
      "두부는 깍둑썰어 끓는 물에 30초 데칩니다.",
      "양파는 얇게 썰어 찬물에 5분 담가 매운맛을 뺍니다.",
      "재료를 섞고 올리브오일과 식초로 드레싱합니다.",
    ],
    tags: ["가열 없음"],
    allergens: ["대두"],
  },
];

export const seedShopping: ShoppingItem[] = [
  {
    id: "shop_1",
    name: "식빵",
    quantity: 1,
    unit: "봉",
    category: "가공식품",
    status: "구매 필요",
    sources: ["우유 프렌치토스트"],
  },
  {
    id: "shop_2",
    name: "버터",
    quantity: 100,
    unit: "g",
    category: "유제품",
    status: "구매 필요",
    sources: ["우유 프렌치토스트"],
  },
];

export const seedNotifications: AppNotification[] = [
  {
    id: "noti_1",
    title: "오늘까지 먹어야 할 재료가 있어요",
    body: "대파 2대의 소비기한이 오늘까지입니다.",
    createdAt: t,
    read: false,
    kind: "임박",
    to: "/inventory",
  },
  {
    id: "noti_2",
    title: "이번 주 식단을 만들어 보세요",
    body: "보유 재료 12개로 저녁 식단을 추천할 수 있어요.",
    createdAt: t,
    read: false,
    kind: "식단",
    to: "/meal-plan",
  },
  {
    id: "noti_3",
    title: "장보기 목록에 2개 항목이 있어요",
    body: "식빵, 버터가 부족합니다.",
    createdAt: addDays(t, -1),
    read: true,
    kind: "장보기",
    to: "/shopping-list",
  },
];

export const defaultProfile: Profile = {
  nickname: "지현",
  people: 2,
  meals: ["아침", "저녁"],
  maxCookMinutes: 30,
  allergies: [],
  excluded: ["고수"],
  notifyExpiry: true,
  notifyPlan: true,
};

/** 사진 인식 결과를 흉내내는 로컬 후보 생성기 (상세서 9.6) */
export function mockCandidates(photoCount: number): Candidate[] {
  const pool: Omit<Candidate, "id" | "reviewed" | "excluded">[] = [
    {
      name: "방울토마토",
      altNames: ["토마토", "대추방울토마토"],
      quantity: 1,
      unit: "팩",
      expiresAt: addDays(t, 5),
      noDate: false,
      storage: "냉장",
      category: "채소",
      confidence: "high",
    },
    {
      name: "플레인 요거트",
      altNames: ["요거트", "떠먹는 요거트"],
      quantity: 4,
      unit: "개",
      expiresAt: addDays(t, 2),
      noDate: false,
      storage: "냉장",
      category: "유제품",
      confidence: "high",
    },
    {
      name: "닭가슴살",
      altNames: ["닭고기"],
      quantity: 500,
      unit: "g",
      expiresAt: addDays(t, 1),
      noDate: false,
      storage: "냉장",
      category: "육류",
      confidence: "medium",
    },
    {
      name: "파프리카",
      altNames: ["피망", "빨간 파프리카"],
      quantity: 2,
      unit: "개",
      expiresAt: null,
      noDate: true,
      storage: "냉장",
      category: "채소",
      confidence: "low",
    },
    {
      name: "대파",
      altNames: ["쪽파"],
      quantity: 1,
      unit: "대",
      expiresAt: addDays(t, 4),
      noDate: false,
      storage: "냉장",
      category: "채소",
      confidence: "medium",
    },
    {
      name: "슬라이스 치즈",
      altNames: ["치즈"],
      quantity: 10,
      unit: "장",
      expiresAt: addDays(t, 20),
      noDate: false,
      storage: "냉장",
      category: "유제품",
      confidence: "high",
    },
  ];
  const count = Math.min(pool.length, 2 + photoCount);
  return pool.slice(0, count).map((c) => ({ ...c, id: uid("cand"), reviewed: false, excluded: false }));
}
