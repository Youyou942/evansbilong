// Hasard à graine (mulberry32). L'état tient dans un entier : il est sauvegardé avec la partie,
// donc une partie se rejoue à l'identique et les tests sont reproductibles.

export interface RngHolder {
  rng: number;
}

export function nextFloat(h: RngHolder): number {
  h.rng = (h.rng + 0x6d2b79f5) | 0;
  let t = h.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Entier dans [min, max], bornes comprises. */
export function randInt(h: RngHolder, min: number, max: number): number {
  return min + Math.floor(nextFloat(h) * (max - min + 1));
}

/** Vrai avec une probabilité p (entre 0 et 1). */
export function chance(h: RngHolder, p: number): boolean {
  return nextFloat(h) < p;
}

/** Jet en pourcentage : vrai si le tirage (1 à 100) est inférieur ou égal à pct. */
export function rollPct(h: RngHolder, pct: number): { ok: boolean; roll: number; crit: boolean; fumble: boolean } {
  const roll = randInt(h, 1, 100);
  const ok = roll <= pct;
  return { ok, roll, crit: ok && roll <= Math.max(1, Math.floor(pct / 5)), fumble: !ok && roll >= 96 };
}

export function pick<T>(h: RngHolder, arr: readonly T[]): T {
  if (arr.length === 0) throw new Error("pick sur une liste vide");
  return arr[Math.floor(nextFloat(h) * arr.length)];
}

export function pickWeighted<T>(h: RngHolder, items: readonly { item: T; w: number }[]): T | null {
  const total = items.reduce((s, x) => s + Math.max(0, x.w), 0);
  if (total <= 0) return null;
  let r = nextFloat(h) * total;
  for (const x of items) {
    r -= Math.max(0, x.w);
    if (r < 0) return x.item;
  }
  return items[items.length - 1].item;
}

export function shuffle<T>(h: RngHolder, arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextFloat(h) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Transforme un texte (nom de partie) en graine. */
export function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}
