import { OptimisticSortingPlugin } from "@dnd-kit/dom/sortable";
import { DragDropProvider, type DragEndEvent, useDroppable } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { GripVertical, Pencil, Refrigerator, Snowflake, ThermometerSun } from "lucide-react";
import { useMemo } from "react";
import { expiryState, expiryText } from "@/lib/date";
import { useIngredientVisual } from "@/lib/ingredient-images";
import { normalizeInventoryLayout, SHELF_CONFIG, SHELF_ORDER } from "@/lib/fridge-layout";
import type { ExpiryState, InventoryItem, ShelfId, Storage } from "@/lib/types";

type MoveInput = {
  itemId: string;
  targetStorage: Storage;
  targetShelfId: ShelfId;
  targetIndex: number;
};

type VirtualFridgeProps = {
  items: InventoryItem[];
  visibleItemIds: ReadonlySet<string>;
  isOrganizing: boolean;
  onMove: (input: MoveInput) => void;
  onQuantityChange: (id: string, nextQuantity: number) => void;
  onItemOpen: (id: string) => void;
};

const fridgeShelfIds = SHELF_ORDER.filter((shelfId) => SHELF_CONFIG[shelfId].storage === "냉장");
const auxiliaryShelfIds = SHELF_ORDER.filter((shelfId) => SHELF_CONFIG[shelfId].storage !== "냉장");

const expiryTone: Record<ExpiryState, string> = {
  지남: "bg-[#fff0ed] text-[#c34735] ring-[#f5c3ba]",
  오늘까지: "bg-[#fff4df] text-[#a86004] ring-[#f4d69f]",
  임박: "bg-[#fff8df] text-[#947100] ring-[#ead99a]",
  여유: "bg-[#eaf9ef] text-[#16844a] ring-[#b8e3c9]",
  "날짜 없음": "bg-[#eef2f1] text-[#62716c] ring-[#d6dfdb]",
};

function isShelfId(value: string): value is ShelfId {
  return SHELF_ORDER.some((shelfId) => shelfId === value);
}

/**
 * OptimisticSortingPlugin은 드래그 중 실제 DOM 노드를 다른 선반으로 직접 옮긴다(insertAdjacentElement).
 * 이 화면은 위치를 드롭 시점에만 상태에 반영하므로, 플러그인이 옮겨 둔 노드를 React가 원래 부모에서
 * 지우려다 "Failed to execute 'removeChild' on 'Node'"로 화면 전체가 죽는다.
 * (https://github.com/clauderic/dnd-kit/issues/1940)
 * 플러그인을 빼면 DOM 소유권이 React에만 남고, 드롭 미리보기는 선반 하이라이트가 대신한다.
 */
type SortablePlugins = NonNullable<Parameters<typeof useSortable>[0]["plugins"]>;
const sortablePlugins: SortablePlugins = (defaults) =>
  defaults.filter((plugin) => plugin !== OptimisticSortingPlugin);

export function VirtualFridge({
  items,
  visibleItemIds,
  isOrganizing,
  onMove,
  onQuantityChange,
  onItemOpen,
}: VirtualFridgeProps) {
  const laidOutItems = useMemo(
    () =>
      normalizeInventoryLayout(items).sort((a, b) => {
        if (a.shelfId !== b.shelfId) {
          return SHELF_ORDER.indexOf(a.shelfId) - SHELF_ORDER.indexOf(b.shelfId);
        }
        return a.sortOrder - b.sortOrder;
      }),
    [items],
  );

  const allItemsByShelf = useMemo(() => {
    const next = Object.fromEntries(SHELF_ORDER.map((shelfId) => [shelfId, []])) as Record<
      ShelfId,
      InventoryItem[]
    >;
    for (const item of laidOutItems) next[item.shelfId].push(item);
    return next;
  }, [laidOutItems]);

  const visibleItemsByShelf = useMemo(() => {
    const next = Object.fromEntries(SHELF_ORDER.map((shelfId) => [shelfId, []])) as Record<
      ShelfId,
      InventoryItem[]
    >;
    for (const shelfId of SHELF_ORDER) {
      next[shelfId] = allItemsByShelf[shelfId].filter((item) => visibleItemIds.has(item.id));
    }
    return next;
  }, [allItemsByShelf, visibleItemIds]);

  const handleDragEnd = (event: DragEndEvent) => {
    if (!isOrganizing || event.canceled) return;

    const sourceId = event.operation.source ? String(event.operation.source.id) : null;
    const targetId = event.operation.target ? String(event.operation.target.id) : null;
    if (!sourceId || !targetId) return;

    const targetItem = laidOutItems.find((item) => item.id === targetId);
    const targetShelfId = targetItem?.shelfId ?? (isShelfId(targetId) ? targetId : null);
    if (!targetShelfId) return;

    const targetItems = allItemsByShelf[targetShelfId];
    const targetIndex = targetItem
      ? Math.max(
          0,
          targetItems.findIndex((item) => item.id === targetItem.id),
        )
      : targetItems.length;

    onMove({
      itemId: sourceId,
      targetStorage: SHELF_CONFIG[targetShelfId].storage,
      targetShelfId,
      targetIndex,
    });
  };

  return (
    <DragDropProvider onDragEnd={handleDragEnd}>
      <section
        aria-label="내 가상 냉장고"
        className="relative isolate overflow-hidden rounded-[38px] bg-[linear-gradient(135deg,#f8ffff_0%,#c9d8dc_27%,#93a8ae_54%,#dcebed_76%,#f7ffff_100%)] p-[3px] shadow-[0_26px_55px_rgba(20,55,63,0.2)]"
      >
        <div className="relative overflow-hidden rounded-[35px] border border-white/90 bg-[#e8f3f4]">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(ellipse_at_20%_0%,rgba(255,255,255,0.92),transparent_62%)]"
          />

          <header className="relative flex flex-col gap-3 border-b border-[#b7ced3] bg-[linear-gradient(108deg,rgba(255,255,255,0.95),rgba(226,246,244,0.88)_52%,rgba(226,241,249,0.94))] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[16px] border border-white/90 bg-[linear-gradient(145deg,#159555,#08783f)] text-white shadow-[0_5px_10px_rgba(19,102,70,0.28)]">
                <Refrigerator size={21} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-micro font-bold tracking-[0.13em] text-[#3b7780]">INSIDE VIEW</p>
                <h2 className="mt-0.5 text-[18px] font-bold tracking-[-0.03em] text-foreground">
                  내 가상 냉장고
                </h2>
                <p className="mt-0.5 text-caption text-muted-foreground">
                  식재료의 점 여섯 개를 잡아 원하는 선반으로 옮겨 보세요.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="inline-flex items-center gap-1.5 rounded-[12px] border border-[#b8d6db] bg-white/80 px-2.5 py-1.5 text-micro font-semibold text-[#2d6874] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                <Snowflake size={13} aria-hidden /> 2–5°C
              </span>
              <span
                className={`rounded-full px-2.5 py-1.5 text-micro font-semibold ${
                  isOrganizing ? "bg-[#e5faeb] text-[#157743]" : "bg-white/75 text-muted-foreground"
                }`}
              >
                {isOrganizing ? "정리 모드" : "필터 보기"}
              </span>
            </div>
          </header>

          <div className="relative grid gap-3 p-3 sm:p-4 xl:grid-cols-[minmax(0,1.72fr)_minmax(17rem,0.78fr)]">
            <section
              aria-label="냉장실 내부"
              className="relative overflow-hidden rounded-[29px] border border-[#aebfc4] bg-[linear-gradient(110deg,#c8d9dc_0%,#f8ffff_8%,#e9f7f7_51%,#bdd2d6_100%)] p-2 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.62),inset_0_10px_20px_rgba(52,94,101,0.08)] sm:p-3"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-3 left-2 w-2 rounded-full bg-[linear-gradient(90deg,#91aab0,#eef9fa_50%,#8fa8ae)] opacity-80"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-3 right-2 w-2 rounded-full bg-[linear-gradient(90deg,#8fa8ae,#eef9fa_50%,#91aab0)] opacity-80"
              />

              <div className="relative px-3 pb-2 pt-1 sm:px-4">
                <div className="flex items-center justify-between gap-3 border-b border-[#b7d3d5] pb-2.5">
                  <div>
                    <p className="text-micro font-bold tracking-[0.12em] text-[#31737d]">
                      REFRIGERATOR
                    </p>
                    <h3 className="mt-0.5 text-[17px] font-bold tracking-[-0.02em] text-foreground">
                      냉장실
                    </h3>
                  </div>
                  <span className="rounded-full border border-[#b9d8da] bg-white/75 px-2.5 py-1 text-micro font-semibold text-[#37717b]">
                    FRESH ZONE
                  </span>
                </div>

                <div className="mt-2.5 space-y-2.5">
                  {fridgeShelfIds.map((shelfId) => (
                    <FridgeShelf
                      key={shelfId}
                      shelfId={shelfId}
                      items={visibleItemsByShelf[shelfId]}
                      isOrganizing={isOrganizing}
                      onQuantityChange={onQuantityChange}
                      onItemOpen={onItemOpen}
                    />
                  ))}
                </div>
              </div>
            </section>

            <aside className="grid content-start gap-3 sm:grid-cols-2 xl:grid-cols-1">
              {auxiliaryShelfIds.map((shelfId) => (
                <FridgeShelf
                  key={shelfId}
                  shelfId={shelfId}
                  items={visibleItemsByShelf[shelfId]}
                  isOrganizing={isOrganizing}
                  onQuantityChange={onQuantityChange}
                  onItemOpen={onItemOpen}
                  compact
                />
              ))}
            </aside>
          </div>

          <footer className="relative flex flex-col gap-1 border-t border-[#b7ced3] bg-white/65 px-4 py-3 text-caption text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <span>선반 위 식재료를 바로 정리하고 수량도 빠르게 조절할 수 있어요.</span>
            <span className="text-[#37717b]">이미지 없음 → 검수 대기열 자동 등록</span>
          </footer>
        </div>
      </section>
    </DragDropProvider>
  );
}

function FridgeShelf({
  shelfId,
  items,
  isOrganizing,
  onQuantityChange,
  onItemOpen,
  compact = false,
}: {
  shelfId: ShelfId;
  items: InventoryItem[];
  isOrganizing: boolean;
  onQuantityChange: (id: string, nextQuantity: number) => void;
  onItemOpen: (id: string) => void;
  compact?: boolean;
}) {
  const shelf = SHELF_CONFIG[shelfId];
  const { ref, isDropTarget } = useDroppable({
    id: shelfId,
    type: "shelf",
    accept: "ingredient",
    disabled: !isOrganizing,
  });
  const isDrawer = shelfId === "fridge-drawer";
  const isFreezer = shelf.storage === "냉동";
  const isPantry = shelf.storage === "실온";
  const isOther = shelf.storage === "기타";
  const compartmentTheme = isDrawer
    ? "border-[#90c9a5] bg-[linear-gradient(145deg,#d8f1dd_0%,#f6fff7_46%,#bee1c7_100%)]"
    : isFreezer
      ? "border-[#94c8e5] bg-[linear-gradient(145deg,#bee9ff_0%,#f6fdff_48%,#d4eeff_100%)]"
      : isPantry
        ? "border-[#d9c291] bg-[linear-gradient(145deg,#fff0ca_0%,#fffdf5_48%,#f3ddb0_100%)]"
        : isOther
          ? "border-[#c8d0d0] bg-[linear-gradient(145deg,#eef5f4_0%,#ffffff_48%,#e0e9e7_100%)]"
          : "border-[#bfd4d6] bg-[linear-gradient(145deg,#f8ffff_0%,#eaf7f7_48%,#d7ebec_100%)]";

  return (
    <section
      ref={ref}
      aria-label={`${shelf.title} 수납 영역`}
      className={`relative isolate overflow-hidden rounded-[20px] border transition-[box-shadow,transform] duration-200 ${compartmentTheme} ${
        compact ? "min-h-[205px]" : isDrawer ? "min-h-[174px]" : "min-h-[156px]"
      } ${
        isDropTarget
          ? "-translate-y-0.5 shadow-[0_0_0_3px_rgba(18,141,79,0.32),0_16px_24px_rgba(33,111,80,0.17)]"
          : "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-8px_13px_rgba(46,91,94,0.06)]"
      }`}
    >
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 top-0 h-8 opacity-65 ${
          isFreezer
            ? "bg-[linear-gradient(180deg,rgba(255,255,255,0.9),rgba(255,255,255,0))]"
            : "bg-[linear-gradient(180deg,rgba(255,255,255,0.75),rgba(255,255,255,0))]"
        }`}
      />
      {isDrawer ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-2 bottom-1 top-[35px] rounded-t-[18px] border border-white/75 bg-[#d9f4df]/45 shadow-[inset_0_8px_14px_rgba(68,130,83,0.1)]"
        />
      ) : null}

      <div className="relative flex items-start justify-between gap-2 px-3 pb-1.5 pt-3 sm:px-3.5">
        <div className="min-w-0">
          <p className="text-micro font-bold tracking-[0.08em] text-[#4b6970]">{shelf.zoneLabel}</p>
          <h3 className="mt-0.5 text-[15px] font-bold tracking-[-0.02em] text-foreground">
            {shelf.title}
          </h3>
        </div>
        <div className="flex items-center gap-1.5">
          {isFreezer ? (
            <Snowflake size={16} aria-hidden className="text-[#1979b7]" />
          ) : isPantry ? (
            <ThermometerSun size={16} aria-hidden className="text-[#b66a00]" />
          ) : null}
          <span className="rounded-full bg-white/70 px-2 py-0.5 text-micro font-semibold text-[#3e6763] ring-1 ring-white/90">
            {items.length}개
          </span>
        </div>
      </div>

      <div className={`relative px-2.5 pb-[14px] ${compact ? "min-h-[148px]" : "min-h-[105px]"}`}>
        <div
          className={`relative z-10 flex min-h-[105px] items-end gap-2 overflow-x-auto px-1 pb-[7px] pt-1.5 [scrollbar-width:thin] ${
            compact ? "min-h-[145px]" : ""
          }`}
        >
          {items.length ? (
            items.map((item, index) => (
              <IngredientObject
                key={item.id}
                item={item}
                index={index}
                shelfId={shelfId}
                disabled={!isOrganizing}
                onQuantityChange={onQuantityChange}
                onItemOpen={onItemOpen}
              />
            ))
          ) : (
            <div className="flex min-h-[78px] flex-1 items-center justify-center px-3 text-center">
              <span className="rounded-full bg-white/45 px-3 py-1.5 text-caption text-[#5b7475] ring-1 ring-white/80">
                {isOrganizing ? "여기에 놓기" : shelf.helper}
              </span>
            </div>
          )}
        </div>

        {isDrawer ? (
          <>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-2 bottom-0 z-20 h-[14px] rounded-t-[7px] border border-[#91bf9b] bg-[linear-gradient(180deg,#effff1,#a9d9b2)] shadow-[0_-2px_5px_rgba(58,124,70,0.12)]"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-[3px] left-1/2 z-20 h-[3px] w-12 -translate-x-1/2 rounded-full bg-[#6fa17b]/65"
            />
          </>
        ) : (
          <>
            <div
              aria-hidden
              className={`pointer-events-none absolute inset-x-2 bottom-[5px] h-[8px] rounded-t-[4px] border-t border-white/95 shadow-[0_3px_4px_rgba(32,78,82,0.28)] ${
                isFreezer
                  ? "bg-[linear-gradient(180deg,#e6faff,#8bc8e9)]"
                  : isPantry
                    ? "bg-[linear-gradient(180deg,#fff5d8,#d8ba7b)]"
                    : "bg-[linear-gradient(180deg,#ffffff,#9dc2c7)]"
              }`}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-4 bottom-[3px] h-px bg-white/85"
            />
          </>
        )}
      </div>

      {isDropTarget ? (
        <p className="pointer-events-none absolute right-3 top-3 rounded-full bg-primary px-2 py-1 text-micro font-bold text-primary-foreground shadow-sm">
          여기로 옮기기
        </p>
      ) : null}
    </section>
  );
}

function IngredientObject({
  item,
  index,
  shelfId,
  disabled,
  onQuantityChange,
  onItemOpen,
}: {
  item: InventoryItem;
  index: number;
  shelfId: ShelfId;
  disabled: boolean;
  onQuantityChange: (id: string, nextQuantity: number) => void;
  onItemOpen: (id: string) => void;
}) {
  const { ref, handleRef, isDragging, isDropTarget } = useSortable({
    id: item.id,
    index,
    group: shelfId,
    type: "ingredient",
    disabled,
    plugins: sortablePlugins,
  });
  const state = expiryState(item.expiresAt);

  return (
    <article
      ref={ref}
      className={`group relative flex h-[121px] w-[112px] shrink-0 flex-col items-center justify-end transition-[opacity,transform,filter] duration-200 sm:w-[104px] ${
        disabled ? "" : "hover:-translate-y-1"
      } ${isDragging ? "scale-95 opacity-25" : ""} ${isDropTarget ? "-translate-y-1" : ""}`}
    >
      <button
        ref={handleRef}
        type="button"
        disabled={disabled}
        aria-label={`${item.name} 위치 이동`}
        className="touch-none absolute right-0 top-0 z-30 grid h-7 w-6 cursor-grab place-items-center rounded-md bg-white/70 text-[#557174] shadow-sm ring-1 ring-white/90 transition-colors hover:bg-white hover:text-foreground active:cursor-grabbing disabled:cursor-default disabled:opacity-35 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <GripVertical size={16} aria-hidden />
      </button>

      <button
        type="button"
        onClick={() => onItemOpen(item.id)}
        className="relative z-10 flex h-[78px] w-[78px] items-end justify-center rounded-[25px] outline-none transition-transform focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        aria-label={`${item.name} 상세 보기`}
      >
        <span
          aria-hidden
          className="absolute bottom-[4px] h-[10px] w-[58px] rounded-[100%] bg-[#38595e]/20 blur-[1px]"
        />
        <IngredientImage item={item} />
      </button>

      <span
        title={item.name}
        className="relative z-20 -mt-2 max-w-[108px] truncate rounded-[7px] border border-white/90 bg-white/90 px-1.5 py-[3px] text-center text-[11px] font-bold leading-none text-foreground shadow-[0_2px_4px_rgba(41,74,74,0.12)] sm:max-w-[100px]"
      >
        {item.name}
      </span>

      <div className="relative z-20 mt-1 flex items-center gap-1">
        <ExpiryMarker state={state} text={expiryText(item.expiresAt)} />
        <span className="flex h-[22px] items-center overflow-hidden rounded-full bg-white/82 text-[10px] font-semibold text-foreground ring-1 ring-white/95">
          <button
            type="button"
            aria-label={`${item.name} 수량 줄이기`}
            onClick={() => onQuantityChange(item.id, item.quantity - 1)}
            className="grid h-full w-[18px] place-items-center text-[#597174] transition-colors hover:bg-white hover:text-foreground"
          >
            −
          </button>
          <span className="tnum max-w-[36px] truncate px-0.5">{`${item.quantity}${item.unit}`}</span>
          <button
            type="button"
            aria-label={`${item.name} 수량 늘리기`}
            onClick={() => onQuantityChange(item.id, item.quantity + 1)}
            className="grid h-full w-[18px] place-items-center text-[#597174] transition-colors hover:bg-white hover:text-foreground"
          >
            +
          </button>
        </span>
      </div>

      <button
        type="button"
        aria-label={`${item.name} 수정`}
        onClick={() => onItemOpen(item.id)}
        className="absolute bottom-[25px] left-0 z-30 grid h-6 w-6 place-items-center rounded-full bg-white/80 text-[#557174] shadow-sm ring-1 ring-white/90 transition-colors hover:bg-white hover:text-foreground sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
      >
        <Pencil size={11} aria-hidden />
      </button>
    </article>
  );
}

function IngredientImage({ item }: { item: InventoryItem }) {
  const visual = useIngredientVisual(item.name, item.category);

  return (
    <span
      className="relative grid h-[70px] w-[70px] place-items-center overflow-hidden rounded-[23px] border border-white/85 shadow-[0_7px_12px_rgba(36,78,80,0.16),inset_0_1px_0_rgba(255,255,255,0.85)]"
      style={{ backgroundColor: visual.tone }}
    >
      {visual.imageUrl ? (
        <img
          src={visual.imageUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-contain p-1.5 drop-shadow-[0_5px_4px_rgba(35,65,63,0.12)]"
        />
      ) : (
        <span className="text-[31px]" aria-hidden>
          {visual.emoji}
        </span>
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-2 bottom-1 h-2 rounded-[100%] bg-white/35 blur-[2px]"
      />
    </span>
  );
}

function ExpiryMarker({ state, text }: { state: ExpiryState; text: string }) {
  const compactText = text === "날짜 없음" ? "미정" : text.replace(" 남음", "");

  return (
    <span
      title={`소비기한 ${text}`}
      className={`inline-flex h-[22px] max-w-[48px] items-center gap-1 truncate rounded-full px-1.5 text-[10px] font-bold ring-1 ${expiryTone[state]}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      <span className="truncate">{compactText}</span>
    </span>
  );
}
