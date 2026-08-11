import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Camera,
  LayoutGrid,
  List,
  MoreVertical,
  PlusCircle,
  Refrigerator,
  Search,
  Tag as TagIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AppShell, PageHeader } from "@/components/AppShell";
import { VirtualFridge } from "@/components/fridge/VirtualFridge";
import {
  Badge,
  Btn,
  Card,
  Chip,
  EmptyState,
  ExpiryBadge,
  Field,
  IconBtn,
  Modal,
  inputClass,
  selectClass,
} from "@/components/kit";
import { useStore } from "@/lib/store";
import { expiryState, expiryText, formatDate } from "@/lib/date";
import type { Category, ExpiryState, Storage } from "@/lib/types";

const searchSchema = z.object({
  q: z.string().optional(),
  expiry: z.string().optional(),
  storage: z.string().optional(),
  sort: z.string().optional(),
});

export const Route = createFileRoute("/inventory/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "냉장고 재고 관리 — AI 스마트 냉장고 코치" },
      {
        name: "description",
        content: "보유 식재료를 소비기한, 보관 위치, 카테고리별로 살펴보고 수량을 바로 수정하세요.",
      },
      { property: "og:title", content: "냉장고 재고 관리" },
      {
        property: "og:description",
        content: "소비기한 빠른 순으로 정리된 냉장고 재고 목록과 직접 추가 기능.",
      },
    ],
  }),
  component: InventoryPage,
});

const expiryFilters: ExpiryState[] = ["지남", "오늘까지", "임박", "여유", "날짜 없음"];
const storages: Storage[] = ["냉장", "냉동", "실온", "기타"];
const categories: Category[] = [
  "채소",
  "과일",
  "육류",
  "수산물",
  "유제품",
  "달걀",
  "양념",
  "가공식품",
  "기타",
];

type ViewMode = "fridge" | "tag" | "list" | "card";

function InventoryPage() {
  const { activeInventory, updateItem, moveInventoryItem, addItem } = useStore();
  const navigate = useNavigate({ from: "/inventory" });
  const search = Route.useSearch();
  const [addOpen, setAddOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("fridge");

  const q = search.q ?? "";
  const expiryFilter = search.expiry;
  const storageFilter = search.storage;
  const sort = search.sort ?? (viewMode === "fridge" ? "manual" : "expiry");

  const setSearch = (patch: Record<string, string | undefined>) =>
    navigate({ search: (prev: Record<string, unknown>) => ({ ...prev, ...patch }) });

  const items = useMemo(() => {
    const filtered = activeInventory.filter((item) => {
      if (q && !item.name.includes(q)) return false;
      if (expiryFilter && expiryState(item.expiresAt) !== expiryFilter) return false;
      if (storageFilter && item.storage !== storageFilter) return false;
      return true;
    });
    const rank = (iso: string | null) => (iso === null ? "9999-99-99" : iso);
    return filtered.sort((a, b) => {
      if (sort === "manual") {
        const shelfA = a.shelfId ?? "other-main";
        const shelfB = b.shelfId ?? "other-main";
        if (shelfA !== shelfB) return shelfA.localeCompare(shelfB);
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      }
      if (sort === "recent") return b.addedAt.localeCompare(a.addedAt);
      if (sort === "name") return a.name.localeCompare(b.name, "ko");
      if (sort === "quantity") return a.quantity - b.quantity;
      return rank(a.expiresAt).localeCompare(rank(b.expiresAt));
    });
  }, [activeInventory, q, expiryFilter, storageFilter, sort]);

  const soonCount = activeInventory.filter((i) =>
    ["오늘까지", "임박"].includes(expiryState(i.expiresAt)),
  ).length;
  const filterCount = [expiryFilter, storageFilter].filter(Boolean).length;
  const isOrganizing = !q && !expiryFilter && !storageFilter && sort === "manual";
  const visibleItemIds = useMemo(() => new Set(items.map((item) => item.id)), [items]);

  const changeQuantity = (id: string, next: number) => {
    if (next <= 0) {
      updateItem(id, { quantity: 0, status: "소진됨" });
      toast.success("소진 처리했어요.");
      return;
    }
    updateItem(id, { quantity: Number(next.toFixed(2)) });
  };

  const changeViewMode = (nextViewMode: ViewMode) => {
    setViewMode(nextViewMode);
    if (nextViewMode === "fridge" && sort !== "manual") setSearch({ sort: "manual" });
  };

  const handleMove = (input: Parameters<typeof moveInventoryItem>[0]) => {
    const item = activeInventory.find((candidate) => candidate.id === input.itemId);
    moveInventoryItem(input);
    if (item) toast.success(`${item.name} 위치를 ${input.targetStorage} 보관함으로 옮겼어요.`);
  };

  return (
    <AppShell title="냉장고">
      <PageHeader
        title="냉장고"
        description={`보관 중 ${activeInventory.length}개 · 3일 안에 ${soonCount}개`}
        actions={
          <>
            <Btn onClick={() => navigate({ to: "/scan" })}>
              <Camera size={20} aria-hidden />
              사진으로 추가
            </Btn>
            <Btn variant="secondary" onClick={() => setAddOpen(true)}>
              <PlusCircle size={20} aria-hidden />
              직접 추가
            </Btn>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3">
        <div className="relative">
          <Search
            size={20}
            aria-hidden
            className="text-placeholder pointer-events-none absolute top-1/2 left-3 -translate-y-1/2"
          />
          <input
            type="search"
            aria-label="식재료 검색"
            placeholder="식재료 이름으로 검색"
            className={`${inputClass} pl-10`}
            value={q}
            onChange={(e) => setSearch({ q: e.target.value || undefined })}
          />
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <Chip
            active={!expiryFilter && !storageFilter}
            onClick={() => setSearch({ expiry: undefined, storage: undefined })}
          >
            전체
          </Chip>
          {expiryFilters.map((state) => (
            <Chip
              key={state}
              active={expiryFilter === state}
              onClick={() => setSearch({ expiry: expiryFilter === state ? undefined : state })}
            >
              {state}
            </Chip>
          ))}
          {storages.map((storage) => (
            <Chip
              key={storage}
              active={storageFilter === storage}
              onClick={() =>
                setSearch({ storage: storageFilter === storage ? undefined : storage })
              }
            >
              {storage}
            </Chip>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
          <p className="text-caption text-muted-foreground tnum">
            결과 {items.length}개{filterCount > 0 && ` · 필터 ${filterCount}`}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {/* 보기 모드 선택 토글 */}
            <div className="flex items-center gap-1 rounded-full border border-border p-1 bg-surface-muted">
              <button
                type="button"
                aria-label="가상 냉장고 보기"
                onClick={() => changeViewMode("fridge")}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-full transition-all ${
                  viewMode === "fridge"
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Refrigerator size={13} aria-hidden />
                가상 냉장고
              </button>
              <button
                type="button"
                aria-label="글자 태그 형식 보기"
                onClick={() => changeViewMode("tag")}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-full transition-all ${
                  viewMode === "tag"
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <TagIcon size={13} aria-hidden />
                글자 태그
              </button>
              <button
                type="button"
                aria-label="한 줄 리스트 형식 보기"
                onClick={() => changeViewMode("list")}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-full transition-all ${
                  viewMode === "list"
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <List size={13} aria-hidden />
                리스트
              </button>
              <button
                type="button"
                aria-label="카드 형식 보기"
                onClick={() => changeViewMode("card")}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs rounded-full transition-all ${
                  viewMode === "card"
                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid size={13} aria-hidden />
                카드
              </button>
            </div>

            {filterCount > 0 && (
              <Btn
                size="sm"
                variant="ghost"
                onClick={() => setSearch({ expiry: undefined, storage: undefined })}
              >
                필터 초기화
              </Btn>
            )}

            <label className="text-label flex items-center gap-1.5">
              <span className="sr-only">정렬</span>
              <select
                className={`${selectClass} h-9 w-[8.5rem] text-[13px]`}
                value={sort}
                onChange={(e) => setSearch({ sort: e.target.value })}
              >
                <option value="manual">직접 정리 순</option>
                <option value="expiry">소비기한 순</option>
                <option value="recent">최근 추가 순</option>
                <option value="name">가나다순</option>
                <option value="quantity">수량 적은 순</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Refrigerator size={48} aria-hidden />}
          title={activeInventory.length ? "조건에 맞는 재료가 없어요" : "냉장고가 비어 있어요"}
          description={
            activeInventory.length
              ? "검색어나 필터를 바꿔 보세요."
              : "사진 한 장으로 여러 식재료를 한 번에 등록할 수 있어요."
          }
          action={
            activeInventory.length ? (
              <Btn variant="secondary" onClick={() => navigate({ search: {} })}>
                전체 초기화
              </Btn>
            ) : (
              <Btn onClick={() => navigate({ to: "/scan" })}>첫 사진 등록하기</Btn>
            )
          }
        />
      ) : viewMode === "fridge" ? (
        <VirtualFridge
          items={activeInventory}
          visibleItemIds={visibleItemIds}
          isOrganizing={isOrganizing}
          onMove={handleMove}
          onQuantityChange={changeQuantity}
          onItemOpen={(itemId) => navigate({ to: "/inventory/$itemId", params: { itemId } })}
        />
      ) : viewMode === "tag" ? (
        /* 1. 글자 태그 칩 중심 뷰 (이미지 없음, 다량의 재료에 최적화) */
        <div className="flex flex-wrap gap-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="group border-border bg-card hover:border-primary/50 flex items-center gap-2 rounded-full border px-3 py-1.5 shadow-xs transition-all hover:shadow-sm"
            >
              <Link
                to="/inventory/$itemId"
                params={{ itemId: item.id }}
                className="text-[15px] font-medium text-foreground hover:text-primary transition-colors"
              >
                {item.name}
              </Link>

              <ExpiryBadge state={expiryState(item.expiresAt)} text={expiryText(item.expiresAt)} />

              <div className="bg-muted/70 flex items-center rounded-full px-1.5 py-0.5">
                <button
                  type="button"
                  aria-label={`${item.name} 수량 감소`}
                  onClick={() => changeQuantity(item.id, item.quantity - 1)}
                  className="text-muted-foreground hover:text-foreground hover:bg-background h-5 w-5 grid place-items-center rounded-full text-xs transition-colors"
                >
                  −
                </button>
                <span className="tnum px-1.5 text-xs font-semibold">
                  {item.quantity}
                  <span className="text-[11px] font-normal text-muted-foreground">{item.unit}</span>
                </span>
                <button
                  type="button"
                  aria-label={`${item.name} 수량 증가`}
                  onClick={() => changeQuantity(item.id, item.quantity + 1)}
                  className="text-muted-foreground hover:text-foreground hover:bg-background h-5 w-5 grid place-items-center rounded-full text-xs transition-colors"
                >
                  +
                </button>
              </div>

              <IconBtn
                label={`${item.name} 상세`}
                className="h-6 w-6 text-muted-foreground hover:text-foreground"
                onClick={() => navigate({ to: "/inventory/$itemId", params: { itemId: item.id } })}
              >
                <MoreVertical size={14} aria-hidden />
              </IconBtn>
            </div>
          ))}
        </div>
      ) : viewMode === "list" ? (
        /* 2. 한 줄 리스트 뷰 (이미지 없음, 가로 깔끔 정렬) */
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <Card
              as="li"
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 p-3 sm:px-4"
            >
              <div className="min-w-0 flex-1 flex items-center gap-3">
                <Link
                  to="/inventory/$itemId"
                  params={{ itemId: item.id }}
                  className="truncate text-[16px] font-semibold hover:text-primary transition-colors"
                >
                  {item.name}
                </Link>
                <ExpiryBadge
                  state={expiryState(item.expiresAt)}
                  text={expiryText(item.expiresAt)}
                />
                <span className="text-caption text-muted-foreground hidden sm:inline-block">
                  {item.storage} · {item.category}
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-caption text-muted-foreground tnum hidden md:inline-block">
                  {formatDate(item.expiresAt)}
                </span>
                <span className="border-border flex items-center gap-1 rounded-full border bg-background px-1">
                  <IconBtn
                    label={`${item.name} 수량 줄이기`}
                    className="h-8 w-8 text-xs"
                    onClick={() => changeQuantity(item.id, item.quantity - 1)}
                  >
                    −
                  </IconBtn>
                  <span className="tnum text-label min-w-[3.5rem] text-center text-xs">
                    {item.quantity}
                    {item.unit}
                  </span>
                  <IconBtn
                    label={`${item.name} 수량 늘리기`}
                    className="h-8 w-8 text-xs"
                    onClick={() => changeQuantity(item.id, item.quantity + 1)}
                  >
                    +
                  </IconBtn>
                </span>
                <IconBtn
                  label={`${item.name} 더보기`}
                  onClick={() =>
                    navigate({ to: "/inventory/$itemId", params: { itemId: item.id } })
                  }
                >
                  <MoreVertical size={18} aria-hidden />
                </IconBtn>
              </div>
            </Card>
          ))}
        </ul>
      ) : (
        /* 3. 카드 뷰 (이미지 완전히 배제한 깔끔한 텍스트 카드) */
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <Card as="li" key={item.id} className="flex flex-col justify-between gap-3 p-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to="/inventory/$itemId"
                    params={{ itemId: item.id }}
                    className="truncate text-[17px] font-bold hover:text-primary transition-colors"
                  >
                    {item.name}
                  </Link>
                  <IconBtn
                    label={`${item.name} 더보기`}
                    onClick={() =>
                      navigate({ to: "/inventory/$itemId", params: { itemId: item.id } })
                    }
                  >
                    <MoreVertical size={18} aria-hidden />
                  </IconBtn>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <ExpiryBadge
                    state={expiryState(item.expiresAt)}
                    text={expiryText(item.expiresAt)}
                  />
                  <span className="text-caption text-muted-foreground">
                    {item.storage} · {item.category}
                  </span>
                </div>
                <p className="text-caption text-muted-foreground tnum mt-1">
                  소비기한: {formatDate(item.expiresAt)}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border/50 pt-2.5">
                <span className="text-caption text-muted-foreground">보유 수량</span>
                <span className="border-border flex items-center gap-1 rounded-full border bg-background px-1">
                  <IconBtn
                    label={`${item.name} 수량 줄이기`}
                    className="h-8 w-8 text-xs"
                    onClick={() => changeQuantity(item.id, item.quantity - 1)}
                  >
                    −
                  </IconBtn>
                  <span className="tnum text-label min-w-[3.5rem] text-center text-xs">
                    {item.quantity}
                    {item.unit}
                  </span>
                  <IconBtn
                    label={`${item.name} 수량 늘리기`}
                    className="h-8 w-8 text-xs"
                    onClick={() => changeQuantity(item.id, item.quantity + 1)}
                  >
                    +
                  </IconBtn>
                </span>
              </div>
            </Card>
          ))}
        </ul>
      )}

      <AddItemModal open={addOpen} onClose={() => setAddOpen(false)} onSubmit={addItem} />
    </AppShell>
  );
}

function AddItemModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: ReturnType<typeof useStore>["addItem"];
}) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState("개");
  const [expiresAt, setExpiresAt] = useState("");
  const [noDate, setNoDate] = useState(false);
  const [storage, setStorage] = useState<Storage>("냉장");
  const [category, setCategory] = useState<Category>("기타");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    if (!name.trim()) {
      setError("식재료 이름을 입력해 주세요.");
      return;
    }
    if (!noDate && !expiresAt) {
      setError("소비기한을 입력하거나 ‘날짜를 모르겠어요’를 선택해 주세요.");
      return;
    }
    onSubmit({
      name: name.trim(),
      quantity: Number(quantity) || 1,
      unit,
      expiresAt: noDate ? null : expiresAt,
      storage,
      category,
    });
    toast.success(`${name.trim()}을(를) 재고에 추가했어요.`);
    setName("");
    setQuantity("1");
    setExpiresAt("");
    setNoDate(false);
    setError(null);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="식재료 직접 추가"
      footer={
        <>
          <Btn variant="secondary" onClick={onClose}>
            취소
          </Btn>
          <Btn onClick={submit}>재고에 추가</Btn>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label="식재료 이름" required error={error && !name.trim() ? error : undefined}>
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 애호박"
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="수량" required>
            <input
              className={`${inputClass} tnum`}
              type="number"
              min={0}
              step="0.1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </Field>
          <Field label="단위" required>
            <select className={selectClass} value={unit} onChange={(e) => setUnit(e.target.value)}>
              {["개", "g", "ml", "모", "대", "팩", "봉", "장", "공기"].map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="소비기한" required error={error && !noDate && !expiresAt ? error : undefined}>
          <input
            className={inputClass}
            type="date"
            value={expiresAt}
            disabled={noDate}
            onChange={(e) => setExpiresAt(e.target.value)}
          />
        </Field>
        <label className="text-label flex items-center gap-2">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={noDate}
            onChange={(e) => {
              setNoDate(e.target.checked);
              if (e.target.checked) setExpiresAt("");
            }}
          />
          날짜를 모르겠어요
        </label>
        <div className="grid grid-cols-2 gap-3">
          <Field label="보관 위치" required>
            <select
              className={selectClass}
              value={storage}
              onChange={(e) => setStorage(e.target.value as Storage)}
            >
              {storages.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="카테고리">
            <select
              className={selectClass}
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Badge tone="info">
          승인된 이미지는 이름에 맞춰 자동 적용해요. 이미지가 없으면 카테고리 아이콘으로 표시하고
          검수 대기열에 등록해 이후 승인된 이미지로 교체해요. 유통기한은 참고 정보이며 섭취 가능
          여부를 보증하지 않아요.
        </Badge>
      </div>
    </Modal>
  );
}
