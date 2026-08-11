export interface UserAppStateShape {
  profile: object;
  inventory: unknown[];
  scanJobs: unknown[];
  plans: unknown[];
  generatedRecipes: unknown[];
  shopping: unknown[];
  notifications: unknown[];
  recommendedRecipeIds: unknown[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asArray<T>(value: unknown, fallback: T[]): T[] {
  return Array.isArray(value) ? (value as T[]) : fallback;
}

function withoutAllergySettings(profile: object): object {
  return { ...profile, allergies: [] };
}

export function serializeUserState<T extends UserAppStateShape>(state: T): UserAppStateShape {
  return {
    profile: withoutAllergySettings(state.profile),
    inventory: state.inventory,
    scanJobs: state.scanJobs,
    plans: state.plans,
    generatedRecipes: state.generatedRecipes,
    shopping: state.shopping,
    notifications: state.notifications,
    recommendedRecipeIds: state.recommendedRecipeIds,
  };
}

export function hydrateUserState<T extends UserAppStateShape>(source: unknown, fallback: T): T {
  const input = asRecord(source);
  if (!input) {
    return { ...fallback, profile: withoutAllergySettings(fallback.profile) } as T;
  }

  return {
    ...fallback,
    profile: withoutAllergySettings({
      ...fallback.profile,
      ...(asRecord(input.profile) ?? {}),
    }),
    inventory: asArray(input.inventory, fallback.inventory),
    scanJobs: asArray(input.scanJobs, fallback.scanJobs),
    plans: asArray(input.plans, fallback.plans),
    generatedRecipes: asArray(input.generatedRecipes, fallback.generatedRecipes),
    shopping: asArray(input.shopping, fallback.shopping),
    notifications: asArray(input.notifications, fallback.notifications),
    recommendedRecipeIds: asArray(input.recommendedRecipeIds, fallback.recommendedRecipeIds),
  } as T;
}
