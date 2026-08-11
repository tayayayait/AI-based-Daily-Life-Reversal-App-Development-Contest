import { useIngredientVisual } from "@/lib/ingredient-images";
import type { InventoryItem } from "@/lib/types";

interface UrgentIngredientImageProps {
  item: InventoryItem;
}

export function UrgentIngredientImage({ item }: UrgentIngredientImageProps) {
  const visual = useIngredientVisual(item.name, item.category);

  return (
    <span
      className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[var(--radius-sm)]"
      style={{ backgroundColor: visual.tone }}
      aria-hidden
    >
      {visual.imageUrl ? (
        <img
          src={visual.imageUrl}
          alt=""
          loading="lazy"
          className="h-full w-full object-contain p-1"
        />
      ) : (
        <span className="text-[22px]">{visual.emoji}</span>
      )}
    </span>
  );
}
