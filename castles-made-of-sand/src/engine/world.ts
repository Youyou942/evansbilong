// Requêtes sur le monde : qui est où, qui protège quoi, comment nommer les choses.

import { BUSINESS, BUSINESSES } from "../content/businesses.ts";
import { DISTRICT, placeDef } from "../content/districts.ts";
import { NPC, NPCS } from "../content/npcs.ts";
import type { DistrictId, FactionId, GameState, Light, Member, Phase, ScenePlace } from "./types.ts";
import { clamp, isDaylight } from "./util.ts";

export const RANKS = ["Recrue", "Soldat", "Chef d'équipe", "Capo", "Conseiller"] as const;
export const SQUAD_LIMIT = [0, 2, 5, 10, 15];
export const TRIBUTE_RATE = [0.3, 0.3, 0.25, 0.2, 0.15];

export const FACTION_NAME: Record<FactionId, string> = {
  player: "ta bande",
  baba: "les hommes de Babà",
  limoncello: "les hommes de Limoncello",
  struffoli: "les hommes de Struffoli",
  pastiera: "les hommes du Professeur",
  squadra: "l'équipe d'assassins",
  narcos: "la cellule de Tartufo",
  vertice: "le sommet de Passione",
  polizia: "la police",
  civili: "les gens",
  egitto: "les gens du pays",
  spw: "la Fondation Speedwagon",
  none: "personne",
};

export const FACTION_CAPO: Partial<Record<FactionId, string>> = {
  baba: "baba",
  limoncello: "limoncello",
  struffoli: "struffoli",
  pastiera: "pastiera",
  squadra: "nduja",
  narcos: "tartufo",
};

export const RIVALS: FactionId[] = ["baba", "limoncello", "struffoli", "pastiera"];

export function npcVisible(gs: GameState, id: string): boolean {
  const d = NPC[id];
  if (!d) return false;
  const st = gs.npcs[id];
  if (!st || !st.alive || st.away) return false;
  if (st.status.includes("arrestato")) return false;
  if (d.hiddenUntil && !gs.flags[d.hiddenUntil]) return false;
  return true;
}

/** Où se trouve un personnage à ce moment de la journée. */
export function npcWhere(gs: GameState, id: string, phase: Phase = gs.phase): DistrictId | null {
  if (!npcVisible(gs, id)) return null;
  const over = gs.flags[`loc_${id}`];
  if (typeof over === "string" && over) return over as DistrictId;
  const d = NPC[id];
  return d.schedule[phase] ?? null;
}

export function npcsHere(gs: GameState): string[] {
  const here = gs.player.district;
  return NPCS.filter((n) => npcWhere(gs, n.id) === here).map((n) => n.id);
}

export function updateLocations(gs: GameState): void {
  for (const n of NPCS) {
    const st = gs.npcs[n.id];
    if (st) st.district = npcWhere(gs, n.id);
  }
}

export function isAlive(gs: GameState, id: string): boolean {
  return !!gs.npcs[id]?.alive;
}

export function lightOf(indoor: boolean, features: string[], phase: Phase): Light {
  if (features.includes("noir")) return "buio";
  if (!indoor) return isDaylight(phase) ? "sole" : "penombra";
  const windows = features.some((f) => f === "volets" || f === "fenetres" || f === "vitres" || f === "vitraux" || f === "rideaux");
  if (!windows) return "buio";
  return isDaylight(phase) ? "penombra" : "buio";
}

export function placeFor(gs: GameState, placeId: string): ScenePlace {
  const p = placeDef(placeId);
  const district = gs.player.district;
  if (!p) return streetPlace(gs, district);
  return {
    district,
    label: p.name,
    indoor: p.indoor,
    light: lightOf(p.indoor, p.features, gs.phase),
    crowd: gs.phase === 3 ? Math.max(0, p.crowd - 2) : p.crowd,
    features: [...p.features],
  };
}

export function streetPlace(gs: GameState, district: DistrictId): ScenePlace {
  const d = DISTRICT[district];
  const p = d.places.find((x) => !x.indoor) ?? d.places[0];
  return {
    district,
    label: p.name,
    indoor: p.indoor,
    light: lightOf(p.indoor, p.features, gs.phase),
    crowd: gs.phase === 3 ? Math.max(0, p.crowd - 2) : p.crowd,
    features: [...p.features],
  };
}

export function activeMembers(gs: GameState): Member[] {
  return gs.members.filter((m) => m.status === "attivo");
}

export function memberById(gs: GameState, id: string): Member | undefined {
  return gs.members.find((m) => m.id === id);
}

export function playerBusinesses(gs: GameState): string[] {
  return BUSINESSES.filter((b) => gs.businesses[b.id]?.protector === "player").map((b) => b.id);
}

export function factionBusinesses(gs: GameState, f: FactionId): string[] {
  return BUSINESSES.filter((b) => gs.businesses[b.id]?.protector === f).map((b) => b.id);
}

export function businessesIn(district: DistrictId): string[] {
  return BUSINESSES.filter((b) => b.district === district).map((b) => b.id);
}

export function relNpc(gs: GameState, id: string, delta: number): void {
  const st = gs.npcs[id];
  if (st) st.rel = clamp(st.rel + delta, -100, 100);
}

export function fearNpc(gs: GameState, id: string, delta: number): void {
  const st = gs.npcs[id];
  if (st) st.fear = clamp(st.fear + delta, 0, 100);
}

export function relFaction(gs: GameState, f: FactionId, delta: number): void {
  const st = gs.factions[f];
  if (st) st.rel = clamp(st.rel + delta, -100, 100);
}

export function npcName(id: string): string {
  return NPC[id]?.short ?? id;
}

/** Nom lisible d'une personne qui sait quelque chose. */
export function knowerName(gs: GameState, k: string): string {
  if (k === "don") return "le Boss";
  if (k === "police") return "la police";
  if (k === "player") return "toi";
  if (k.startsWith("street:")) return `la rue (${DISTRICT[k.slice(7)]?.name ?? k.slice(7)})`;
  if (k.startsWith("c:")) return `des passants (${DISTRICT[k.slice(2)]?.name ?? k.slice(2)})`;
  if (k.startsWith("f:")) return FACTION_NAME[k.slice(2) as FactionId] ?? k;
  if (k.startsWith("b:")) {
    const b = BUSINESS[k.slice(2)];
    return b ? `${b.owner} (${b.name})` : k;
  }
  if (k.startsWith("m:")) {
    const m = memberById(gs, k.slice(2));
    return m ? `${m.name}, de ta bande` : "un de tes hommes";
  }
  if (k.startsWith("x:")) return k.slice(2).split("|")[0];
  return npcName(k);
}

/** District où un « sachant » peut être trouvé maintenant (pour lui parler). */
export function knowerDistrict(gs: GameState, k: string): DistrictId | null {
  if (k.startsWith("b:")) return BUSINESS[k.slice(2)]?.district ?? null;
  if (k.startsWith("street:") || k.startsWith("c:")) return null;
  if (k.startsWith("m:") || k.startsWith("f:") || k === "don" || k === "police" || k.startsWith("x:")) return null;
  return npcWhere(gs, k);
}

export function districtName(id: DistrictId): string {
  return DISTRICT[id]?.name ?? id;
}

export function inEgypt(gs: GameState): boolean {
  return !!DISTRICT[gs.player.district]?.abroad;
}

export function capoOf(district: DistrictId): FactionId {
  return DISTRICT[district]?.capo ?? "none";
}

/** Le capo à qui le joueur rend des comptes. */
export function myCapo(gs: GameState): FactionId {
  return gs.player.rank >= 3 ? "vertice" : ((gs.flags.capoOf as FactionId) || "baba");
}
