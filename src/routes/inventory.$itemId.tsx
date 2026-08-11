import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/AppShell";
import { Badge, Banner, Btn, Card, ExpiryBadge, Field, Modal, inputClass, selectClass } from "@/components/kit";
import { useStore } from "@/lib/store";
import { expiryState, expiryText, formatDate } from "@/lib/date";
import type { Category, Storage } from "@/lib/types";

export const Route = createFileRoute("/inventory/$itemId")({
  head: () => ({
    meta: [
      { title: "식재료 상세·수정 — AI 스마트 냉장고 코치" },
      {
        name: "description",
        content: "식재료의 수량, 소비기한, 보관 위치와 메모를 확인하고 수정합니다.",
      },
      { property: "og:title", content: "식재료 상세·수정" },
      { property: "og:description", content: "재고 항목의 수량과 소비기한을 안전하게 수정하세요." },
    ],
  }),
  component: ItemDetail,
});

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

function ItemDetail() {
  const { itemId } = Route.useParams();
  const { inventory, updateItem, removeItem } = useStore();
  const navigate = useNavigate();
  const item = inventory.find((i) => i.id === itemId);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!item) {
    return (
      <AppShell title="식재료 상세">
        <Banner tone="warning" title="식재료를 찾을 수 없어요">
          삭제되었거나 다른 계정의 항목일 수 있어요.
        </Banner>
        <div className="mt-4">
          <Btn onClick={() => navigate({ to: "/inventory" })}>냉장고로 돌아가기</Btn>
        </div>
      </AppShell>
    );
  }

  const state = expiryState(item.expiresAt);

  return (
    <AppShell title={item.name}>
      <Btn variant="ghost" size="sm" className="mb-2" onClick={() => navigate({ to: "/inventory" })}>
        <ArrowLeft size={18} aria-hidden />
        냉장고
      </Btn>
      <PageHeader
        title={item.name}
        description={
          <span className="tnum">
            {item.quantity}
            {item.unit} · {formatDate(item.expiresAt)} · {item.storage}
          </span>
        }
        actions={<ExpiryBadge state={state} text={expiryText(item.expiresAt)} />}
      />

      {state === "지남" && (
        <div className="mb-4">
          <Banner tone="danger" title="기록된 소비기한이 지났어요">
            식품 안전 여부는 서비스가 판단하지 않아요. 상태를 직접 확인한 뒤 폐기 또는 소진 처리해 주세요.
          </Banner>
        </div>
      )}

      <Card as="section" className="flex flex-col gap-4">
        <h2 className="text-[20px]">정보 수정</h2>
        <Field label="식재료 이름" required>
          <input className={inputClass} value={item.name} onChange={(e) => updateItem(item.id, { name: e.target.value })} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="수량" required>
            <input
              className={`${inputClass} tnum`}
              type="number"
              min={0}
              step="0.1"
              value={item.quantity}
              onChange={(e) => updateItem(item.id, { quantity: Number(e.target.value) })}
            />
          </Field>
          <Field label="단위" required>
            <select className={selectClass} value={item.unit} onChange={(e) => updateItem(item.id, { unit: e.target.value })}>
              {["개", "g", "ml", "모", "대", "팩", "봉", "장", "공기"].map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="소비기한" hint="날짜를 비우면 ‘날짜 없음’으로 저장돼요.">
          <input
            className={inputClass}
            type="date"
            value={item.expiresAt ?? ""}
            onChange={(e) => updateItem(item.id, { expiresAt: e.target.value || null })}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="보관 위치" required>
            <select
              className={selectClass}
              value={item.storage}
              onChange={(e) => updateItem(item.id, { storage: e.target.value as Storage })}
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
              value={item.category}
              onChange={(e) => updateItem(item.id, { category: e.target.value as Category })}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="메모">
          <input
            className={inputClass}
            value={item.memo ?? ""}
            placeholder="예: 개봉함"
            onChange={(e) => updateItem(item.id, { memo: e.target.value })}
          />
        </Field>
        <p className="text-caption text-muted-foreground">변경한 내용은 자동으로 저장돼요.</p>
      </Card>

      <Card as="section" className="mt-4 flex flex-wrap gap-2">
        <Btn
          variant="secondary"
          onClick={() => {
            updateItem(item.id, { status: "소진됨", quantity: 0 });
            toast.success("소진 처리했어요.");
            navigate({ to: "/inventory" });
          }}
        >
          소진 처리
        </Btn>
        <Btn
          variant="secondary"
          onClick={() => {
            updateItem(item.id, { status: "폐기함", quantity: 0 });
            toast.success("폐기 처리했어요.");
            navigate({ to: "/inventory" });
          }}
        >
          폐기 처리
        </Btn>
        <Btn variant="danger" onClick={() => setConfirmDelete(true)}>
          <Trash2 size={18} aria-hidden />
          삭제
        </Btn>
      </Card>

      <Card as="section" className="mt-4 flex flex-col gap-3">
        <h2 className="text-[20px]">변경 이력</h2>
        <ul className="flex flex-col gap-2">
          <li className="text-caption text-muted-foreground flex items-center justify-between border-b border-border pb-2">
            <span>{formatDate(item.addedAt)} · 등록됨</span>
            <Badge tone="info">사용자</Badge>
          </li>
          {item.status !== "보관 중" && (
            <li className="text-caption text-muted-foreground flex items-center justify-between border-b border-border pb-2">
              <span>{formatDate(new Date().toISOString())} · 상태 변경: {item.status}</span>
              <Badge tone="neutral">사용자</Badge>
            </li>
          )}
        </ul>
      </Card>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="식재료를 삭제할까요?"
        footer={
          <>
            <Btn variant="secondary" onClick={() => setConfirmDelete(false)}>
              취소
            </Btn>
            <Btn
              variant="danger"
              onClick={() => {
                removeItem(item.id);
                toast.success(`${item.name}을(를) 삭제했어요.`);
                navigate({ to: "/inventory" });
              }}
            >
              삭제
            </Btn>
          </>
        }
      >
        <p className="text-[16px]">
          {item.name} {item.quantity}
          {item.unit}이(가) 목록에서 완전히 사라져요. 이 작업은 되돌릴 수 없어요.
        </p>
      </Modal>
    </AppShell>
  );
}
