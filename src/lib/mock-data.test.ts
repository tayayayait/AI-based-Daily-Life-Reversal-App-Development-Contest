import assert from "node:assert/strict";
import { seedInventory, seedNotifications, seedShopping } from "./mock-data";

assert.deepEqual(
  seedInventory.map(({ id }) => id),
  Array.from({ length: 12 }, (_, index) => `inv_${index + 1}`),
);
assert.deepEqual(
  seedShopping.map(({ id }) => id),
  ["shop_1", "shop_2"],
);
assert.deepEqual(
  seedNotifications.map(({ id }) => id),
  ["noti_1", "noti_2", "noti_3"],
);

console.log("seed IDs are deterministic");
