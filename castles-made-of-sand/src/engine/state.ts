// Création d'une partie : l'état de départ, entièrement sérialisable.

import { BACKGROUND } from "../content/backgrounds.ts";
import { BRANCH } from "../content/branches.ts";
import { BUSINESSES } from "../content/businesses.ts";
import { NPCS } from "../content/npcs.ts";
import { STAND } from "../content/stands.ts";
import { seedFrom } from "./rng.ts";
import type { FactionId, FactionState, GameState, Sex } from "./types.ts";
import { updateLocations } from "./world.ts";
import { initialKnowledge } from "./org.ts";

export const SAVE_VERSION = 1;

export interface Setup {
  seed?: number | string;
  name: string;
  sex: Sex;
  background: string;
  branch?: string;
  stand: string;
}

function faction(id: FactionId, strength: number, money: number, favor: number, rel: number, ambition: number): FactionState {
  return { id, strength, money, favor, rel, alive: true, heat: 10, ambition, notes: [] };
}

export function newGame(setup: Setup): GameState {
  const bg = BACKGROUND[setup.background];
  if (!bg) throw new Error(`origine inconnue : ${setup.background}`);
  const br = BRANCH[setup.branch ?? "quartiere"];
  if (!br) throw new Error(`branche inconnue : ${setup.branch}`);
  if (!STAND[setup.stand]?.playable) throw new Error(`Stand non jouable : ${setup.stand}`);
  const seed = typeof setup.seed === "number" ? setup.seed >>> 0 : seedFrom(String(setup.seed ?? `${setup.name}-${Date.now()}`));

  const gs: GameState = {
    version: SAVE_VERSION,
    seed,
    rng: seed || 1,
    day: 1,
    phase: 0,
    mode: { kind: "city" },
    player: {
      name: setup.name.trim() || "Inconnu",
      sex: setup.sex,
      background: bg.id,
      branch: br.id,
      stand: setup.stand,
      attrs: { ...bg.attrs },
      ferite: 0,
      spirito: 10,
      money: bg.money + (br.money ?? 0),
      rank: 0,
      district: br.district,
      marks: [],
      brothers: [],
      items: {},
      epithets: [],
      promises: [],
      jobsDone: 0,
      kills: 0,
      civiliansHarmed: 0,
      drugDeals: 0,
      protections: 0,
      gifts: 0,
      deceptions: 0,
      standWins: 0,
      xp: { forza: 0, astuzia: 0, carisma: 0, sangue: 0 },
      hidden: [],
      armed: "",
      lastHeal: 0,
    },
    rep: { rispetto: 5, onore: 0, paura: 0, favore: 10, sospetto: 0, calore: 5 },
    npcs: {},
    members: [],
    candidates: [],
    businesses: {},
    factions: {
      player: faction("player", 5, 0, 10, 100, 0),
      baba: faction("baba", 35, 30000, 45, 20, 40),
      limoncello: faction("limoncello", 45, 60000, 55, 0, 55),
      struffoli: faction("struffoli", 50, 40000, 60, 0, 35),
      pastiera: faction("pastiera", 45, 90000, 40, 0, 90),
      squadra: faction("squadra", 60, 20000, 70, -10, 60),
      narcos: faction("narcos", 20, 50000, 0, 0, 70),
    },
    deeds: [],
    known: {},
    secrets: {
      baba_droga: { id: "baba_droga", about: "baba", known: false, exposed: false, usedForBlackmail: false },
      limoncello_conti: { id: "limoncello_conti", about: "limoncello", known: false, exposed: false, usedForBlackmail: false },
      struffoli_sanita: { id: "struffoli_sanita", about: "struffoli", known: false, exposed: false, usedForBlackmail: false },
      pastiera_complotto: { id: "pastiera_complotto", about: "pastiera", known: false, exposed: false, usedForBlackmail: false },
      esposito_debiti: { id: "esposito_debiti", about: "esposito", known: false, exposed: false, usedForBlackmail: false },
      nicola_spaccio: { id: "nicola_spaccio", about: "nicola", known: false, exposed: false, usedForBlackmail: false },
    },
    jobs: [],
    scene: null,
    events: [],
    firedEvents: {},
    flags: { capoOf: br.capo },
    don: {
      fugo: "nessuno",
      fugoSince: 0,
      fugoDistrict: null,
      verificaDays: 0,
      verificaFound: 0,
      scapegoat: null,
      murolo: [],
      lastCouncilDay: 0,
      warnings: 0,
      fugoDefeated: false,
      fugoKilled: false,
      fugoSpared: false,
      mistaSent: false,
      audienceAsked: false,
      pardon: false,
      promotionsBlockedUntil: 0,
    },
    log: [],
    stats: { actions: 0, scenes: 0, fights: 0, talks: 0, endingsSeen: [] },
    idc: 0,
    weekIncome: 0,
    weekTributeDue: 0,
    history: [],
    silenced: {},
    scared: {},
    menu: null,
    spend: false,
  };

  for (const n of NPCS) {
    gs.npcs[n.id] = { id: n.id, alive: true, district: null, rel: bg.rel[n.id] ?? 0, fear: 0, silencedUntil: 0, status: [], met: false, memory: [] };
  }
  for (const b of BUSINESSES) {
    gs.businesses[b.id] = { id: b.id, protector: b.protector, prosperity: 70 + ((b.base * 7) % 25), sentiment: 0, paidThisWeek: false, pressure: 0, damaged: 0, owned: false };
  }
  if (bg.rep) for (const [k, v] of Object.entries(bg.rep)) (gs.rep as unknown as Record<string, number>)[k] += v;
  if (br.rep) for (const [k, v] of Object.entries(br.rep)) (gs.rep as unknown as Record<string, number>)[k] += v;
  for (const [id, v] of Object.entries(br.rel ?? {})) if (gs.npcs[id]) gs.npcs[id].rel += v;
  if (br.flag) gs.flags[br.flag] = true;
  gs.factions[br.capo].rel += 20;
  initialKnowledge(gs);
  updateLocations(gs);
  return gs;
}

/** Les parties sauvegardées avant l'arrivée d'un contenu : on complète ce qui manque. */
export function migrate(gs: GameState): void {
  if (!gs.player.branch) gs.player.branch = "quartiere";
  if (!gs.factions.narcos) gs.factions.narcos = faction("narcos", 20, 50000, 0, 0, 70);
  for (const n of NPCS) {
    if (!gs.npcs[n.id]) gs.npcs[n.id] = { id: n.id, alive: true, district: null, rel: 0, fear: 0, silencedUntil: 0, status: [], met: false, memory: [] };
  }
  if (!gs.known) {
    gs.known = {};
    initialKnowledge(gs);
  }
}
