// Réputation, honneur, surnoms, menace, et jets du joueur.

import { rollPct } from "./rng.ts";
import type { Attr, GameState, Rep } from "./types.ts";
import { activeMembers, playerBusinesses } from "./world.ts";
import { bound, clamp, g, log, signed } from "./util.ts";

export const AXES: { id: keyof Rep; name: string; min: number; max: number }[] = [
  { id: "rispetto", name: "Respect", min: 0, max: 100 },
  { id: "onore", name: "Honneur", min: -100, max: 100 },
  { id: "paura", name: "Peur", min: 0, max: 100 },
  { id: "favore", name: "Faveur", min: 0, max: 100 },
  { id: "sospetto", name: "Soupçon", min: 0, max: 100 },
  { id: "calore", name: "Police", min: 0, max: 100 },
];

export const ATTR_NAME: Record<Attr, string> = {
  forza: "Force",
  astuzia: "Ruse",
  carisma: "Charisme",
  sangue: "Sang-froid",
};

/** Change un axe de réputation et l'écrit dans le récit. */
export function addRep(gs: GameState, axis: keyof Rep, delta: number, why = "", quiet = false): number {
  const def = AXES.find((a) => a.id === axis)!;
  const before = gs.rep[axis];
  const after = clamp(Math.round(before + delta), def.min, def.max);
  gs.rep[axis] = after;
  const d = after - before;
  if (d !== 0 && !quiet) {
    const bad = axis === "sospetto" || axis === "calore" ? d > 0 : d < 0;
    log(gs, bad ? "loss" : "gain", `${def.name} ${signed(d)}${why ? ` — ${why}` : ""}`);
  }
  return d;
}

export function addMoney(gs: GameState, delta: number, why = "", quiet = false): void {
  gs.player.money = Math.round(gs.player.money + delta);
  if (!quiet && delta !== 0) {
    const v = Math.abs(Math.round(delta)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    log(gs, delta > 0 ? "gain" : "loss", `${delta > 0 ? "+" : "−"}${v} €${why ? ` — ${why}` : ""}`);
  }
}

/** Chance d'un jet du joueur, bornée entre 5 et 95 %. */
export function chanceOf(gs: GameState, attr: Attr, difficulty = 0, mods = 0): number {
  const a = gs.player.attrs[attr];
  return bound(30 + a * 12 - difficulty - gs.player.ferite * 8 + mods);
}

/** Lance un jet ; l'expérience vient en réussissant comme en échouant. */
export function test(gs: GameState, attr: Attr, pct: number): { ok: boolean; crit: boolean; fumble: boolean } {
  const r = rollPct(gs, pct);
  gainXp(gs, attr, r.ok ? 1 : 1);
  return { ok: r.ok, crit: r.crit, fumble: r.fumble };
}

export function gainXp(gs: GameState, attr: Attr, n: number): void {
  const p = gs.player;
  if (p.attrs[attr] >= 5) return;
  p.xp[attr] += n;
  const need = p.attrs[attr] * 8;
  if (p.xp[attr] >= need) {
    p.xp[attr] -= need;
    p.attrs[attr] += 1;
    log(gs, "gain", `${ATTR_NAME[attr]} passe à ${p.attrs[attr]}.`);
  }
}

// ---------------------------------------------------------------- surnoms

interface EpithetDef {
  id: string;
  m: string;
  f: string;
  when: (gs: GameState) => boolean;
  desc: string;
}

export const EPITHETS: EpithetDef[] = [
  { id: "protettore", m: "le Protecteur", f: "la Protectrice", desc: "Tu protèges les faibles. Les quartiers t'aiment.", when: (gs) => gs.player.protections >= 3 && gs.rep.onore >= 25 },
  { id: "macellaio", m: "le Boucher", f: "la Bouchère", desc: "Tu fais couler le sang. On baisse les yeux quand tu passes.", when: (gs) => gs.player.kills >= 3 || gs.player.civiliansHarmed >= 3 },
  { id: "spacciatore", m: "le Dealer", f: "la Dealeuse", desc: "Tu vends ce que Giorno a interdit. Ça se sait.", when: (gs) => gs.player.drugDeals >= 3 },
  { id: "infame", m: "l'Infâme", f: "l'Infâme", desc: "Tu as trahi. Personne ne l'oublie.", when: (gs) => !!gs.flags.infame },
  { id: "generoso", m: "le Généreux", f: "la Généreuse", desc: "Tu donnes. Les pauvres prient pour toi.", when: (gs) => gs.player.gifts >= 3 },
  { id: "volpe", m: "le Renard", f: "la Renarde", desc: "Tu mens, tu manœuvres, tu t'en sors.", when: (gs) => gs.player.deceptions >= 4 },
  { id: "senzapaura", m: "il Senza Peur", f: "la Senza Peur", desc: "Tu as tenu tête à des porteurs de Stand.", when: (gs) => gs.player.standWins >= 3 },
  { id: "fedele", m: "le Fidèle", f: "la Fidèle", desc: "Le Boss peut compter sur toi.", when: (gs) => gs.rep.favore >= 60 && gs.day >= 14 && !gs.deeds.some((d) => d.actor !== "x" && d.rule && d.knownBy.includes("don")) },
];

export function epithetLabel(gs: GameState, id: string): string {
  const e = EPITHETS.find((x) => x.id === id);
  return e ? g(gs.player.sex, e.m, e.f) : id;
}

/** Le surnom qu'on te donne : le dernier gagné. */
export function currentEpithet(gs: GameState): string | null {
  const ep = gs.player.epithets;
  return ep.length ? epithetLabel(gs, ep[ep.length - 1]) : null;
}

export function checkEpithets(gs: GameState): void {
  for (const e of EPITHETS) {
    if (gs.player.epithets.includes(e.id)) continue;
    if (e.when(gs)) {
      gs.player.epithets.push(e.id);
      log(gs, "title", `On commence à t'appeler « ${g(gs.player.sex, e.m, e.f)} ». ${e.desc}`);
    }
  }
}

// ---------------------------------------------------------------- menace

export const RANK_CAPACITY = [12, 28, 55, 95, 140];

export function powerBreakdown(gs: GameState): { label: string; v: number }[] {
  const ms = activeMembers(gs);
  const out = [
    { label: "hommes", v: ms.length * 6 },
    { label: "porteurs de Stand dans ta bande", v: ms.filter((m) => m.stand).length * 12 },
    { label: "commerces", v: playerBusinesses(gs).length * 3 },
    { label: "argent", v: Math.min(30, Math.floor(Math.max(0, gs.player.money) / 4000)) },
    { label: "respect et peur", v: Math.round(gs.rep.rispetto / 5 + gs.rep.paura / 8) },
  ];
  if (gs.flags.arrowKnownByDon) out.push({ label: "une Flèche", v: 50 });
  return out;
}

export function power(gs: GameState): number {
  return powerBreakdown(gs).reduce((s, x) => s + x.v, 0);
}

/** Ce que Giorno voit : puissance au-delà du rang, plus le soupçon, moins la faveur. */
export function minaccia(gs: GameState): number {
  const over = power(gs) - RANK_CAPACITY[gs.player.rank];
  return clamp(Math.round(Math.max(0, over) * 1.2 + gs.rep.sospetto * 0.8 - gs.rep.favore * 0.5), 0, 100);
}
