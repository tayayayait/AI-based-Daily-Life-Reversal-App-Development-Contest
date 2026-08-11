import { createFileRoute } from "@tanstack/react-router";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Badge, Btn, Card, EmptyState } from "@/components/kit";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/shopping-list")({
  head: () => ({
    meta: [
      { title: "장보기 목록 — AI 스마트 냉장고 코치" },
      { name: "description", content: "식단에서 모인 부족 재료를 분류별로 확인하고 구매 후 재고에 반영하세요." },
      { property: "og:title", content: "장보기 목록" },
      { property: "og:description", content: "부족 재료를 분류별로 담고 구매 완료 시 재고로 옮기세요." },
    ],
  }),
  component: ShoppingListPage,
});

function ShoppingListPage() {
  const { shopping, updateShopping, removeShopping, addItem } = useStore();
  const isChecked = (status: string) => status === "직접 구매함";
  const checked = shopping.filter((s) => isChecked(s.status));
  const categories = Array.from(new Set(shopping.map((s) => s.category)));

  if (shopping.length === 0) {
    return (
      <AppShell title="장보기 목록">
        <EmptyState
          icon={<ShoppingCart size={48} aria-hidden />}
          title="장보기 목록이 비어 있어요"
          description="식단이나 레시피에서 부족한 재료를 담으면 이곳에 모여요."
        />
      </AppShell>
    );
  }

  return (
    <AppShell title="장보기 목록">
      <PageHeader title="장보기 목록" description={`총 ${shopping.length}개 · 선택 ${checked.length}개`} />
      <div className="flex flex-col gap-4 pb-24">
        {categories.map((category) => (
          <Card key={category}>
            <h2 className="text-[20px]">{category}</h2>
            <ul className="mt-2 flex flex-col gap-2">
              {shopping
                .filter((s) => s.category === category)
                .map((item) => (
                  <li key={item.id} className="border-border flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] border px-3 py-2">
                    <input
                      type="checkbox"
                      className="h-5 w-5"
                      checked={isChecked(item.status)}
                      aria-label={`${item.name} 구매 확인`}
                      onChange={() => updateShopping(item.id, { status: isChecked(item.status) ? "구매 필요" : "직접 구매함" })}
                    />
                    <span className="flex-1 text-[16px] font-semibold">{item.name}</span>
                    <span className="text-caption text-muted-foreground tnum">
                      {item.quantity}
                      {item.unit}
                    </span>
                    {item.sources.length > 0 && <Badge tone="info">{item.sources[0]}</Badge>}
                    <Btn size="sm" variant="ghost" onClick={() => removeShopping(item.id)}>
                      삭제
                    </Btn>
                  </li>
                ))}
            </ul>
          </Card>
        ))}
      </div>

      <div className="border-border bg-surface fixed bottom-[72px] left-0 right-0 z-20 flex items-center justify-between gap-3 border-t px-4 py-3 md:static md:rounded-[var(--radius-lg)] md:border">
        <Btn
          variant="secondary"
          onClick={() => {
            const listText = shopping
              .filter((s) => s.status !== "제외됨")
              .map((s) => `- ${s.name} ${s.quantity}${s.unit}`)
              .join("\n");
            navigator.clipboard.writeText(`[장보기 목록]\n${listText}`);
            toast.success("장보기 목록이 클립보드에 복사되었어요! 외부 장보기 앱에 붙여넣으세요.");
          }}
        >
          장보러 가기 (복사)
        </Btn>
        <Btn
          disabled={checked.length === 0}
          onClick={() => {
            checked.forEach((item) => {
              addItem({
                name: item.name,
                quantity: item.quantity,
                unit: item.unit,
                category: item.category,
                storage: "냉장",
                expiresAt: null,
              });
              removeShopping(item.id);
            });
            toast.success(`${checked.length}개를 재고에 추가했어요. 소비기한을 확인해 주세요.`);
          }}
        >
          재고에 추가 ({checked.length})
        </Btn>
      </div>
    </AppShell>
  );
}
