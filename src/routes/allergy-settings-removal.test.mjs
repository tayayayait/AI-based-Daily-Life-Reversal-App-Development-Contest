import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

for (const routeFile of ["settings.$section.tsx", "onboarding.$step.tsx"]) {
  const source = readFileSync(new URL(`./${routeFile}`, import.meta.url), "utf8");

  assert.doesNotMatch(source, /label="알레르기 정보"/);
  assert.doesNotMatch(source, /const ALLERGIES\s*=/);
}

console.log("allergy selection is absent from settings and onboarding");
