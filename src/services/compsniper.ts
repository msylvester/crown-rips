const API_KEY = process.env.EXPO_PUBLIC_COMPSNIPER_API_KEY;
const BASE_URL = 'https://api.compsniper.com/v1/scrape';

// Validated card number for each ex, 30th Celebration (2026): Mewtwo ex and Mew ex
// are the Special Illustration Rare prints (151/128, 152/128), NOT the Futuristic
// Rare prints (157/128, 158/128) — the SIR median matched the target FMV, the
// Futuristic Rare median was ~30% off. See HANDOFF.md.
export interface CardQuery {
  /** e.g. "Charizard", "Mewtwo ex" */
  name: string;
  /** e.g. "4/102", "151/128" */
  number: string;
  /** e.g. "30th Celebration Classic Collection", "30th Celebration" */
  set: string;
}

export interface FMVResult {
  fmv: number;
  sampleSize: number;
  currency: string;
}

// Drops graded-slab and lot listings so a PSA/CGC sale never inflates a raw FMV —
// CompSniper's own recommended pattern (see compsniper.com/guides/pokemon-card-sold-prices).
const EXCLUDE_GRADED_AND_LOTS = '-psa -bgs -cgc -graded -lot';

export function buildScrapeKeyword(card: CardQuery): string {
  return `${card.name} ${card.number} ${card.set} ${EXCLUDE_GRADED_AND_LOTS}`;
}

export function extractFMV(json: {
  summary?: { median?: number; count?: number; currency?: string };
}): FMVResult {
  const summary = json.summary;
  if (!summary || typeof summary.median !== 'number') {
    throw new Error('CompSniper response had no price summary');
  }
  return {
    fmv: summary.median,
    sampleSize: summary.count ?? 0,
    currency: summary.currency ?? 'USD',
  };
}

/**
 * Fair Market Value for a raw (ungraded) card: median sold price of the last
 * ~100 matching eBay sales, graded slabs and lots excluded. Called directly
 * from the app with the `cs_live_...` key — no backend proxy (per the task).
 */
export async function getCardFMV(card: CardQuery): Promise<FMVResult> {
  if (!API_KEY) {
    throw new Error('EXPO_PUBLIC_COMPSNIPER_API_KEY is not set');
  }

  const url = new URL(BASE_URL);
  url.searchParams.set('keyword', buildScrapeKeyword(card));
  url.searchParams.set('count', '100');
  url.searchParams.set('bestOfferPrice', 'true');

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${API_KEY}` },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(`CompSniper ${res.status}: ${body.error ?? res.statusText}`);
  }

  return extractFMV(await res.json());
}
