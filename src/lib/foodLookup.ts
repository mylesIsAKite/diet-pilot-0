// Diet Pilot 0 — Food lookup (type-to-search + barcode) via the free Open Food Facts API,
// with a built-in common-foods list so search is instant and keeps working offline.

export interface FoodLookupItem {
  id: string;
  name: string;
  brand?: string;
  /** Human label for the portion the macros describe, e.g. "1 serving (170 g)" or "100 g". */
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  source: "local" | "openfoodfacts";
  barcode?: string;
}

interface LocalFood {
  name: string;
  aliases?: string[];
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

/** Everyday foods with typical nutrition per listed serving. */
export const COMMON_FOODS: LocalFood[] = [
  { name: "Greek Yogurt", aliases: ["yogurt", "greek yoghurt"], servingLabel: "1 cup (245 g)", calories: 220, proteinG: 22, carbsG: 8, fatG: 5 },
  { name: "Chicken Breast", aliases: ["chicken"], servingLabel: "6 oz cooked (170 g)", calories: 280, proteinG: 52, carbsG: 0, fatG: 6 },
  { name: "Banana", servingLabel: "1 medium (118 g)", calories: 105, proteinG: 1.3, carbsG: 27, fatG: 0.4 },
  { name: "Fairlife Protein Shake", aliases: ["fairlife", "core power", "protein shake", "shake"], servingLabel: "1 bottle (414 ml)", calories: 170, proteinG: 26, carbsG: 6, fatG: 4.5 },
  { name: "Eggs", aliases: ["egg"], servingLabel: "2 large", calories: 140, proteinG: 12, carbsG: 1, fatG: 10 },
  { name: "Oatmeal", aliases: ["oats", "porridge"], servingLabel: "1 cup cooked (234 g)", calories: 160, proteinG: 6, carbsG: 27, fatG: 3 },
  { name: "White Rice", aliases: ["rice"], servingLabel: "1 cup cooked (158 g)", calories: 205, proteinG: 4, carbsG: 45, fatG: 0.4 },
  { name: "Brown Rice", servingLabel: "1 cup cooked (195 g)", calories: 215, proteinG: 5, carbsG: 45, fatG: 1.6 },
  { name: "Salmon", servingLabel: "6 oz cooked (170 g)", calories: 350, proteinG: 40, carbsG: 0, fatG: 20 },
  { name: "Ground Turkey (93% lean)", aliases: ["turkey"], servingLabel: "4 oz cooked (113 g)", calories: 170, proteinG: 22, carbsG: 0, fatG: 9 },
  { name: "Lean Ground Beef (90% lean)", aliases: ["beef", "ground beef"], servingLabel: "4 oz cooked (113 g)", calories: 200, proteinG: 23, carbsG: 0, fatG: 11 },
  { name: "Tuna", aliases: ["canned tuna"], servingLabel: "1 can in water (142 g)", calories: 150, proteinG: 33, carbsG: 0, fatG: 1 },
  { name: "Cottage Cheese", servingLabel: "1 cup (226 g)", calories: 180, proteinG: 24, carbsG: 8, fatG: 5 },
  { name: "Whole Milk", aliases: ["milk"], servingLabel: "1 cup (244 ml)", calories: 150, proteinG: 8, carbsG: 12, fatG: 8 },
  { name: "Almond Milk (unsweetened)", aliases: ["almond milk"], servingLabel: "1 cup (240 ml)", calories: 35, proteinG: 1, carbsG: 1, fatG: 3 },
  { name: "Peanut Butter", servingLabel: "2 tbsp (32 g)", calories: 190, proteinG: 7, carbsG: 7, fatG: 16 },
  { name: "Whole Wheat Bread", aliases: ["bread", "toast"], servingLabel: "1 slice (43 g)", calories: 110, proteinG: 5, carbsG: 20, fatG: 1.5 },
  { name: "Sweet Potato", servingLabel: "1 medium (114 g)", calories: 100, proteinG: 2, carbsG: 24, fatG: 0 },
  { name: "Potato", servingLabel: "1 medium (173 g)", calories: 160, proteinG: 4, carbsG: 37, fatG: 0 },
  { name: "Pasta", aliases: ["spaghetti", "noodles"], servingLabel: "1 cup cooked (140 g)", calories: 220, proteinG: 8, carbsG: 43, fatG: 1.3 },
  { name: "Black Beans", aliases: ["beans"], servingLabel: "1 cup (172 g)", calories: 225, proteinG: 15, carbsG: 41, fatG: 0.9 },
  { name: "Broccoli", servingLabel: "1 cup chopped (91 g)", calories: 30, proteinG: 2.5, carbsG: 6, fatG: 0.3 },
  { name: "Apple", servingLabel: "1 medium (182 g)", calories: 95, proteinG: 0.5, carbsG: 25, fatG: 0.3 },
  { name: "Blueberries", aliases: ["berries"], servingLabel: "1 cup (148 g)", calories: 85, proteinG: 1, carbsG: 21, fatG: 0.5 },
  { name: "Strawberries", servingLabel: "1 cup (152 g)", calories: 50, proteinG: 1, carbsG: 12, fatG: 0.5 },
  { name: "Avocado", servingLabel: "1/2 avocado (100 g)", calories: 160, proteinG: 2, carbsG: 9, fatG: 15 },
  { name: "Almonds", aliases: ["nuts"], servingLabel: "1 oz (28 g)", calories: 165, proteinG: 6, carbsG: 6, fatG: 14 },
  { name: "Cheddar Cheese", aliases: ["cheese"], servingLabel: "1 slice (28 g)", calories: 115, proteinG: 7, carbsG: 0.4, fatG: 9 },
  { name: "Tofu (firm)", aliases: ["tofu"], servingLabel: "1/2 cup (126 g)", calories: 90, proteinG: 10, carbsG: 2, fatG: 5 },
  { name: "Shrimp", servingLabel: "4 oz cooked (113 g)", calories: 110, proteinG: 23, carbsG: 0, fatG: 1 },
  { name: "Protein Bar", servingLabel: "1 bar (60 g)", calories: 210, proteinG: 20, carbsG: 22, fatG: 7 },
  { name: "Flour Tortilla", aliases: ["tortilla", "wrap"], servingLabel: "1 large (49 g)", calories: 140, proteinG: 4, carbsG: 24, fatG: 3.5 },
  { name: "Quinoa", servingLabel: "1 cup cooked (185 g)", calories: 220, proteinG: 8, carbsG: 39, fatG: 3.5 },
  { name: "Orange", servingLabel: "1 medium (131 g)", calories: 60, proteinG: 1, carbsG: 15, fatG: 0 },
  { name: "Hummus", servingLabel: "2 tbsp (30 g)", calories: 70, proteinG: 2, carbsG: 4, fatG: 5 },
];

const round1 = (n: number) => Math.round(n * 10) / 10;

function localToItem(f: LocalFood, i: number): FoodLookupItem {
  return {
    id: `local-${i}-${f.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: f.name,
    servingLabel: f.servingLabel,
    calories: Math.round(f.calories),
    proteinG: round1(f.proteinG),
    carbsG: round1(f.carbsG),
    fatG: round1(f.fatG),
    source: "local",
  };
}

/** Instant search over the built-in common foods. Prefix matches rank first. */
export function searchLocalFoods(query: string, limit = 6): FoodLookupItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const scored: { item: FoodLookupItem; score: number }[] = [];
  COMMON_FOODS.forEach((f, i) => {
    const names = [f.name, ...(f.aliases ?? [])].map((n) => n.toLowerCase());
    let best = 0;
    for (const n of names) {
      if (n === q) best = Math.max(best, 100);
      else if (n.startsWith(q)) best = Math.max(best, 80);
      else if (n.includes(q)) best = Math.max(best, 60);
      else if (words.every((w) => n.includes(w))) best = Math.max(best, 50);
      else if (words.some((w) => w.length >= 3 && n.includes(w))) best = Math.max(best, 20);
    }
    if (best > 0) scored.push({ item: localToItem(f, i), score: best });
  });
  return scored
    .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
    .slice(0, limit)
    .map((s) => s.item);
}

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

interface OffProduct {
  code?: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string | string[];
  serving_size?: string;
  nutriments?: Record<string, unknown>;
}

/**
 * Turn one Open Food Facts product into a lookup item.
 * Prefers per-serving values; falls back to per 100 g. Returns null when there is no usable calorie value.
 */
export function parseOffProduct(raw: unknown): FoodLookupItem | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as OffProduct;
  const name = (p.product_name_en || p.product_name || "").trim();
  if (!name) return null;
  const n = p.nutriments ?? {};
  const servingKcal = num(n["energy-kcal_serving"]);
  const per100Kcal =
    num(n["energy-kcal_100g"]) ??
    (num(n["energy_100g"]) !== null && String(n["energy_unit"] ?? "kcal") === "kJ"
      ? Math.round((num(n["energy_100g"]) as number) / 4.184)
      : num(n["energy_100g"]));
  const useServing = servingKcal !== null;
  const calories = useServing ? servingKcal : per100Kcal;
  if (calories === null) return null;
  const suffix = useServing ? "_serving" : "_100g";
  const macro = (key: string) => round1(num(n[`${key}${suffix}`]) ?? 0);
  const brandRaw = Array.isArray(p.brands) ? p.brands.join(", ") : p.brands;
  // Search hits tag brands with a language prefix such as "xx:Chobani".
  const brand = (brandRaw ?? "").split(",")[0]?.replace(/^[a-z]{2}:/i, "").trim() || undefined;
  const serving = (p.serving_size ?? "").trim();
  return {
    id: `off-${p.code ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: brand && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${name}` : name,
    brand,
    servingLabel: useServing ? (serving ? `1 serving (${serving})` : "1 serving") : "100 g",
    calories: Math.round(calories),
    proteinG: macro("proteins"),
    carbsG: macro("carbohydrates"),
    fatG: macro("fat"),
    source: "openfoodfacts",
    barcode: p.code,
  };
}

/** Parse an Open Food Facts search response (cgi/search.pl or v2 search). */
export function parseOffSearchResponse(json: unknown, limit = 6): FoodLookupItem[] {
  if (!json || typeof json !== "object") return [];
  const obj = json as { products?: unknown; hits?: unknown };
  const list = Array.isArray(obj.products) ? obj.products : Array.isArray(obj.hits) ? obj.hits : [];
  const out: FoodLookupItem[] = [];
  const seen = new Set<string>();
  for (const raw of list) {
    const item = parseOffProduct(raw);
    if (!item) continue;
    const key = item.name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

export type BarcodeLookupResult =
  | { ok: true; item: FoodLookupItem }
  | { ok: false; reason: "invalid" | "not_found" | "no_nutrition" };

/** Normalize a typed or scanned barcode to digits only; valid lengths are 8, 12, 13, or 14. */
export function normalizeBarcode(input: string): string | null {
  const digits = (input ?? "").replace(/[^0-9]/g, "");
  return [8, 12, 13, 14].includes(digits.length) ? digits : null;
}

/** Parse an Open Food Facts product-by-barcode response. */
export function parseOffBarcodeResponse(json: unknown, barcode: string): BarcodeLookupResult {
  if (!json || typeof json !== "object") return { ok: false, reason: "not_found" };
  const obj = json as { status?: unknown; product?: unknown };
  if (Number(obj.status) !== 1 || !obj.product) return { ok: false, reason: "not_found" };
  const product = { code: barcode, ...(obj.product as object) } as OffProduct;
  const item = parseOffProduct(product);
  if (!item) {
    const name = (product.product_name_en || product.product_name || "").trim();
    return { ok: false, reason: name ? "no_nutrition" : "not_found" };
  }
  return { ok: true, item: { ...item, barcode } };
}

/** Merge local results first, then online results, without duplicate names. */
export function mergeFoodResults(local: FoodLookupItem[], online: FoodLookupItem[], limit = 10): FoodLookupItem[] {
  const out: FoodLookupItem[] = [];
  const seen = new Set<string>();
  for (const item of [...local, ...online]) {
    const key = item.name.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

const SEARCH_URLS = [
  "https://world.openfoodfacts.org/cgi/search.pl",
  "https://us.openfoodfacts.org/cgi/search.pl",
];

async function readJson(res: Response): Promise<unknown> {
  if (!res.ok) throw new Error(`Search failed (${res.status})`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("json")) throw new Error("Search returned a non-JSON response");
  return res.json();
}

/**
 * Search Open Food Facts. Uses the newer search service first (more reliable),
 * then falls back to the classic search endpoints. Throws only if all fail,
 * in which case the UI keeps showing the built-in common foods.
 */
export async function fetchOffSearch(query: string, signal?: AbortSignal, limit = 6): Promise<FoodLookupItem[]> {
  let lastError: unknown = null;
  try {
    const params = new URLSearchParams({ q: query, page_size: String(limit * 2) });
    const res = await fetch(`https://search.openfoodfacts.org/search?${params.toString()}`, { signal });
    const items = parseOffSearchResponse(await readJson(res), limit);
    if (items.length > 0) return items;
  } catch (err) {
    if (signal?.aborted) throw err;
    lastError = err;
  }
  const params = new URLSearchParams({
    search_terms: query,
    search_simple: "1",
    action: "process",
    json: "1",
    page_size: String(limit * 2),
    fields: "code,product_name,product_name_en,brands,serving_size,nutriments",
  });
  for (const base of SEARCH_URLS) {
    try {
      const res = await fetch(`${base}?${params.toString()}`, { signal });
      return parseOffSearchResponse(await readJson(res), limit);
    } catch (err) {
      if (signal?.aborted) throw err;
      lastError = err;
    }
  }
  throw lastError ?? new Error("Search unavailable");
}

export async function fetchOffBarcode(barcode: string, signal?: AbortSignal): Promise<BarcodeLookupResult> {
  const code = normalizeBarcode(barcode);
  if (!code) return { ok: false, reason: "invalid" };
  const fields = "code,product_name,product_name_en,brands,serving_size,nutriments";
  let lastError: unknown = null;
  for (const host of ["https://world.openfoodfacts.org", "https://us.openfoodfacts.org"]) {
    try {
      const res = await fetch(`${host}/api/v2/product/${code}.json?fields=${fields}`, { signal });
      if (res.status === 404) return { ok: false, reason: "not_found" };
      if (!res.ok) throw new Error(`Lookup failed (${res.status})`);
      return parseOffBarcodeResponse(await res.json(), code);
    } catch (err) {
      if (signal?.aborted) throw err;
      lastError = err;
    }
  }
  throw lastError ?? new Error("Lookup unavailable");
}
