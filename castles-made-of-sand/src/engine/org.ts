// Ce que le joueur sait de l'organigramme de Passione : qui il a vu, de qui on lui a parlé.

import { BRANCH } from "../content/branches.ts";
import { NPC } from "../content/npcs.ts";
import { ORG, ORG_BY_ID, ORG_TEAMS, type OrgEntry } from "../content/org.ts";
import type { GameState } from "./types.ts";
import { log } from "./util.ts";

/** 0 inconnu, 1 entendu parler, 2 vu. */
export function knowLevel(gs: GameState, e: OrgEntry): number {
  let k = gs.known?.[e.id] ?? 0;
  if (e.npc && gs.npcs[e.npc]?.met) k = 2;
  return k;
}

function teamName(e: OrgEntry): string {
  return ORG_TEAMS.find((t) => t.id === e.team)?.name ?? e.team;
}

/** On te parle de quelqu'un : il apparaît dans l'organigramme. */
export function hear(gs: GameState, id: string, quiet = false): boolean {
  const e = ORG_BY_ID[id];
  if (!e || knowLevel(gs, e) >= 1) return false;
  gs.known[id] = 1;
  if (!quiet) log(gs, "sys", `Organigramme : ${e.name} — ${teamName(e).toLowerCase()}.`);
  return true;
}

/** Tu l'as vu de tes yeux. */
export function see(gs: GameState, id: string): void {
  gs.known[id] = 2;
}

function canTell(tag: string, npcId: string): boolean {
  const d = NPC[npcId];
  if (tag === "*" || tag === npcId) return true;
  if (!d) return false;
  if (tag === "passione") return d.passione;
  if (tag === "civili") return d.civilian;
  return false;
}

/** Ce qu'un personnage peut t'apprendre que tu ne sais pas encore (les siens d'abord). */
export function tellableBy(gs: GameState, npcId: string): OrgEntry[] {
  const own = ORG.find((e) => e.npc === npcId)?.team;
  const list = ORG.filter((e) => e.npc !== npcId && knowLevel(gs, e) === 0 && e.told.some((t) => canTell(t, npcId)));
  return list.sort((a, b) => Number(b.team === own) - Number(a.team === own));
}

/** Ce que tout le monde sait à Naples, et ce que ton origine et ta branche t'ont appris. */
export function initialKnowledge(gs: GameState): void {
  for (const e of ORG) {
    if (e.told.includes("*")) gs.known[e.id] = 1;
    if (e.told.includes(gs.player.background)) gs.known[e.id] = Math.max(gs.known[e.id] ?? 0, 1);
  }
  const br = BRANCH[gs.player.branch];
  if (br) see(gs, br.chief);
  if (gs.player.branch === "squadra") for (const id of ["risotto", "prosciutto", "ghiaccio", "granita", "calamaro"]) hear(gs, id, true);
  if (gs.player.branch === "droga") for (const id of ["porcino", "cardoncello", "kocaqi", "struffoli"]) hear(gs, id, true);
  if (gs.player.branch === "quartiere") hear(gs, "nicola", true);
  if (gs.player.branch === "porto") hear(gs, "pastiera", true);
}

/** Un homme de ta bande qui a connu la vieille garde parle. */
export function memberTells(gs: GameState, traits: string[]): void {
  for (const t of traits) for (const e of ORG) if (e.told.includes(t)) hear(gs, e.id);
}
