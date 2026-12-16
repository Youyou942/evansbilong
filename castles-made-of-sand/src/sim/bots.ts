// Des joueurs automatiques, chacun avec son style. Ils servent à vérifier que le jeu
// ne se bloque jamais, que les règles tiennent, et que chaque fin peut arriver.

import { act, choices, newGame } from "../engine/game.ts";
import { activeJobs } from "../engine/jobs.ts";
import type { Choice, DistrictId, GameState } from "../engine/types.ts";
import { DISTRICT, NAPLES } from "../content/districts.ts";
import { NPC } from "../content/npcs.ts";
import { PLAYABLE_STANDS } from "../content/stands.ts";
import { BACKGROUNDS } from "../content/backgrounds.ts";
import { BRANCHES } from "../content/branches.ts";
import { npcWhere } from "../engine/world.ts";
import { squadLimit } from "../engine/squad.ts";

export type Rnd = () => number;

export function makeRnd(seed: number): Rnd {
  let a = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Style {
  id: string;
  /** Goût pour les actes contraires au code. */
  vice: number;
  /** Goût pour la violence et le risque. */
  nerve: number;
  /** Envie de monter. */
  climb: number;
  /** Prudence : fuir, nettoyer ses traces. */
  care: number;
  /** Part de hasard pur. */
  chaos: number;
}

export const STYLES: Record<string, Style> = {
  caso: { id: "caso", vice: 0, nerve: 0, climb: 0, care: 0, chaos: 1 },
  onesto: { id: "onesto", vice: -3, nerve: 0.3, climb: 1, care: 1, chaos: 0.04 },
  criminale: { id: "criminale", vice: 3, nerve: 1.5, climb: 0.5, care: 0.2, chaos: 0.1 },
  ambizioso: { id: "ambizioso", vice: -0.5, nerve: 0.8, climb: 2.5, care: 0.8, chaos: 0.04 },
  prudente: { id: "prudente", vice: -1, nerve: -1, climb: 0.5, care: 2.5, chaos: 0.04 },
  /** Le criminel malin : il enfreint le code pour l'argent, et nettoie derrière lui. */
  furbo: { id: "furbo", vice: 2, nerve: 0.6, climb: 1.2, care: 2.2, chaos: 0.03 },
};

/** Où le bot veut aller : là où une mission l'attend, ou là où est son donneur. */
const DOCTOR: DistrictId | null = (Object.keys(DISTRICT) as DistrictId[]).find((d) => DISTRICT[d].places.some((p) => p.services?.includes("medico"))) ?? null;

function wantedDistrict(gs: GameState, rnd: Rnd): DistrictId | null {
  if (gs.player.ferite >= 2 && gs.player.money >= 300 && DOCTOR) return DOCTOR;
  const jobs = activeJobs(gs);
  if (jobs.length) return jobs[0].district;
  const giver = ["baba", "limoncello", "raffaele", "nduja"].find((g) => npcWhere(gs, g) && !jobs.some((j) => j.giver === g));
  if (giver && rnd() < 0.5) return npcWhere(gs, giver);
  return null;
}

function scoreChoice(gs: GameState, c: Choice, st: Style, rnd: Rnd): number {
  const id = c.id;
  let s = 1;
  // Un joueur ne répète pas sans fin la même chose ; s'il tourne en rond, il fait avancer le temps.
  const recent = gs.history.slice(-10);
  s -= recent.filter((h) => h === id).length * 2.5;
  const streakNow = freeStreak(gs);
  if (streakNow > 12 && c.costsPhase) s += 4;
  // Un joueur qui tourne en rond dans un menu finit par en sortir, ou par laisser passer le temps.
  if (streakNow > 25 && (id === "back" || id === "sc:back")) s += 6;
  if (streakNow > 40 && (id === "wait" || id === "sleep" || c.costsPhase)) s += 12;
  const pc = c.chance ?? 70;
  if (c.risk === "violation") s += st.vice * 1.2;
  // Le prudent garde ses fautes pour ce qui rapporte : pas de cruauté gratuite dans une discussion ou un imprévu.
  if (c.risk === "violation" && (id.startsWith("ev:") || id.startsWith("sc:g:"))) s -= st.care * 1.2;
  if (c.risk === "mortel") s += st.vice * 0.6 + st.nerve * 0.5 - st.care;
  if (c.risk === "danger") s += st.nerve * 0.5 - st.care * 0.6;
  // Les grands domaines.
  if (id.startsWith("job:")) s += 4 + st.climb;
  if (id.startsWith("talk:")) {
    const npc = id.slice(5);
    const giver = ["baba", "limoncello", "raffaele", "nduja"].includes(npc) && !activeJobs(gs).some((j) => j.giver === npc);
    s += giver ? 2.5 + st.climb : -0.5;
    if (NPC[npc]?.faction === "squadra" || npc === "fugo") s -= 1 + st.care;
  }
  if (id.startsWith("sc:topic:")) s += id.includes("lavoro") ? 4 + st.climb : id.includes("patto") || id.includes("1986") ? 2 : 0.5;
  if (id === "sc:leave") s += gs.scene && gs.scene.topicsAsked.length >= 2 ? 3 : 0.2;
  if (id === "sc:attack") s += -2 + st.nerve - st.care + (gs.scene?.goal === "chat" ? -2.5 : 1);
  if (id.startsWith("sc:hit:") || id.startsWith("sc:stab:") || id.startsWith("sc:shoot:")) s += 2 + st.nerve + (pc - 50) / 20;
  if (id.startsWith("sc:intimidate:")) s += 1 + (pc - 50) / 25;
  if (id.startsWith("sc:finish:")) s += st.vice - st.care;
  if (id.startsWith("sc:spare:") || id === "sc:spareall") s += 1 - st.vice;
  if (id === "sc:flee") s += (gs.player.ferite >= 2 ? 3 : -1) + st.care - st.nerve + (pc - 50) / 25;
  if (id === "sc:guard" || id === "sc:dodge") s += gs.player.ferite >= 1 ? 0.5 + st.care * 0.4 : -0.5;
  if (id.startsWith("sc:std:") || id.startsWith("sc:stand")) s += 1.5;
  if (id.startsWith("sc:env:")) s += 0.8;
  if (id.startsWith("sc:g:")) s += 2;
  if (id === "sc:convince" || id === "sc:flatter") s += 1.2;
  if (id === "sc:lie") s += 0.5 + st.vice * 0.3;
  if (id === "sc:threaten") s += st.nerve * 0.5 + st.vice * 0.3;
  if (id === "sc:bribe") s += gs.player.money > 3000 ? 1.5 : -1;
  if (id.startsWith("ev:")) s += 1 + (pc - 50) / 40;
  if (id.startsWith("ev:fuggi") || id === "ev:parti" || id === "ev:esilio") s -= 3 - st.care;
  if (id === "ev:fuit") s -= 4 - st.care;
  if (id === "ev:vende") s += st.care * 1.5 - st.vice;
  if (id === "ev:mente") s += st.nerve + st.vice * 0.5 - 1;
  if (id === "ev:attaque") s += st.nerve - st.care * 2 - 1;
  if (id.startsWith("ev:paga") || id === "ev:dono") s += 1 + st.climb + st.care;
  // La ville.
  if (id.startsWith("biz:")) {
    const parts = id.split(":");
    if (parts.length === 2) s += gs.player.rank >= 1 ? 1 + st.climb * 0.3 : -2;
    else {
      const what = parts[2];
      if (what === "proteggere") s += 3 + st.climb;
      if (what === "prendere") s += st.nerve + st.vice * 0.5;
      if (what === "visitare") s += 0.5 + st.care * 0.3;
      if (what === "spremere") s += st.vice;
      if (what === "aiutare") s += gs.player.money > 3000 ? 1.5 - st.vice * 0.2 : -2;
      if (what === "comprare") s += gs.player.money > 20000 ? 3 : -3;
      if (what === "sabotare" || what === "rapinare") s += st.vice + st.nerve * 0.5 - 1;
      if (what === "lasciare") s -= 4;
    }
  }
  if (id.startsWith("rec:")) {
    const parts = id.split(":");
    const room = gs.members.filter((m) => m.status === "attivo").length < squadLimit(gs);
    if (parts.length === 2) s += gs.player.rank >= 1 && room ? 3 + st.climb : -3;
    else if (parts[2] === "caratteristiche" || parts[2] === "ascoltare") s += 0.2;
    else s += 2 + st.climb;
  }
  if (id === "menu:bande") s += gs.members.some((m) => m.status === "attivo" && m.task?.kind === "scorta") && rnd() < 0.3 ? 2 : -1;
  if (id.startsWith("mem:") && id.split(":").length === 2) s += 2;
  if (id.startsWith("mem:") && id.includes(":t:")) {
    const t = id.split(":")[3];
    const good = ["riscuotere", "pattugliare", "reclutare", "allenamento"];
    const bad = ["spaccio", "rapina", "sabotare", "contrabbando"];
    if (good.includes(t)) s += 2 + st.care * 0.3;
    if (bad.includes(t)) s += st.vice + st.nerve * 0.3;
    if (t === "scorta") s += st.care * 0.5;
  }
  if (id.startsWith("task:")) s += 2;
  if (id.startsWith("job:") && id.endsWith(":garder")) s -= st.care * 2;
  if (id === "ev:giura") s += 2 + st.care - (gs.rep.sospetto < 15 ? 3 : 0);
  if (id === "menu:rumeurs") s += gs.rep.sospetto >= 20 || gs.don.fugo !== "nessuno" ? 1 + st.care : -1.5;
  if (id.startsWith("rum:") && id.split(":").length === 2) s += st.care;
  if (id.includes(":pagare:") || id.includes(":controvoce") || id.includes(":pulire") || id.includes(":tocco")) s += st.care + (gs.player.money > 2000 ? 1 : -1);
  if (id.includes(":eliminare:")) s += st.vice * 0.5 + st.nerve * 0.3 - st.care - 1;
  if (id === "menu:passione") s += (gs.player.money >= 80000 && gs.player.rank === 2) || gs.rep.favore >= 50 ? 2 + st.climb : -2;
  if (id === "pass:donazione") s += 10;
  if (id === "pass:udienza") s += st.climb;
  if (id === "pass:uscire") s += -4 + st.care * (gs.rep.onore >= 30 ? 1 : 0);
  if (id.startsWith("pass:denuncia")) s += st.climb * 0.8;
  if (id.startsWith("pass:ricatto")) s += st.vice;
  if (id.startsWith("street:")) {
    if (id === "street:giro") s += 1 + st.nerve * 0.3;
    if (id === "street:cercare") s += gs.player.rank >= 1 ? 1.5 : -5;
    if (id === "street:spaccio" || id === "street:scippo") s += st.vice * 1.5 - st.care * (gs.rep.calore / 25);
    // Le prudent ne deale que la nuit.
    if (id === "street:spaccio") s += st.care * (gs.phase === 3 ? 1 : -1.5);
    if (id === "street:sfoggiare") s += gs.player.money > 6000 ? 1 : -3;
  }
  if (id.startsWith("place:")) {
    if (id.endsWith(":curarsi")) s += gs.player.ferite >= 1 ? 4 : -5;
    if (id.endsWith(":curare_banda")) s += 2;
    if (id.endsWith(":partire")) s += -6 + (gs.don.fugo === "condanna" ? 6 * st.care : 0);
    if (id.endsWith(":nascondersi")) s += gs.don.fugo === "condanna" || gs.don.fugo === "caccia" ? 2 * st.care : -4;
    if (id.endsWith(":rapina")) s += st.vice + st.nerve - 2;
    if (id.endsWith(":giocare_forte")) s += -1;
  }
  if (id.startsWith("stand:")) s += 1;
  if (id === "wait") s += -0.5;
  if (id === "sleep") s += gs.phase === 3 ? 1.5 : -0.5;
  if (id === "back") s += 0.3;
  if (id.startsWith("go:") || id.startsWith("taxi:")) {
    const d = id.split(":")[1] as DistrictId;
    const want = wantedDistrict(gs, rnd);
    s += want === d ? 5 : want && DISTRICT[d]?.neighbors.includes(want) ? 1.5 : -0.3;
    if (gs.don.murolo.includes(d)) s -= st.care * 0.5;
  }
  if (id === "menu:taxi") {
    const want = wantedDistrict(gs, rnd);
    s += want && want !== gs.player.district && !DISTRICT[gs.player.district].neighbors.includes(want) ? 4 : -1;
  }
  return s;
}

let lastDayPhase = "";
let streak = 0;
function freeStreak(gs: GameState): number {
  const key = `${gs.day}:${gs.phase}`;
  if (key !== lastDayPhase) {
    lastDayPhase = key;
    streak = 0;
  }
  return streak;
}

export function chooseFor(gs: GameState, list: Choice[], st: Style, rnd: Rnd): Choice {
  if (rnd() < st.chaos) return list[Math.floor(rnd() * list.length)];
  streak += 1;
  let best = list[0];
  let bestS = -Infinity;
  for (const c of list) {
    const s = scoreChoice(gs, c, st, rnd) + rnd() * 1.5;
    if (s > bestS) {
      bestS = s;
      best = c;
    }
  }
  return best;
}

// ---------------------------------------------------------------- invariants

export function checkInvariants(gs: GameState): string[] {
  const errs: string[] = [];
  const r = gs.rep;
  const inRange = (v: number, lo: number, hi: number, name: string) => {
    if (!Number.isFinite(v) || v < lo || v > hi) errs.push(`${name} hors bornes : ${v}`);
  };
  inRange(r.rispetto, 0, 100, "rispetto");
  inRange(r.onore, -100, 100, "onore");
  inRange(r.paura, 0, 100, "paura");
  inRange(r.favore, 0, 100, "favore");
  inRange(r.sospetto, 0, 100, "sospetto");
  inRange(r.calore, 0, 100, "calore");
  inRange(gs.player.ferite, 0, 4, "ferite");
  inRange(gs.player.spirito, 0, 10, "spirito");
  if (!Number.isFinite(gs.player.money)) errs.push(`argent invalide : ${gs.player.money}`);
  inRange(gs.phase, 0, 3, "phase");
  if (gs.day < 1 || gs.day > 90) errs.push(`jour hors bornes : ${gs.day}`);
  if (gs.mode.kind === "scene" && !gs.scene) errs.push("mode scène sans scène");
  if (gs.mode.kind !== "scene" && gs.scene && gs.mode.kind !== "end") errs.push("scène ouverte hors du mode scène");
  if (gs.mode.kind === "event" && !gs.events.length) errs.push("mode événement sans événement");
  for (const m of gs.members) {
    inRange(m.lealta, 0, 100, `loyauté de ${m.name}`);
    inRange(m.ferite, 0, 4, `blessures de ${m.name}`);
  }
  for (const b of Object.values(gs.businesses)) {
    inRange(b.prosperity, 0, 100, `prospérité de ${b.id}`);
    inRange(b.sentiment, -100, 100, `sentiment de ${b.id}`);
  }
  for (const d of gs.deeds) {
    if (d.evidence < 0) errs.push(`preuves négatives : ${d.id}`);
    if (!d.text) errs.push(`acte sans texte : ${d.id}`);
  }
  if (gs.mode.kind !== "end") {
    const list = choices(gs);
    if (!list.some((c) => !c.disabled)) errs.push(`aucune option possible (${gs.mode.kind}${gs.menu ? `, menu ${gs.menu}` : ""})`);
    const ids = new Set<string>();
    for (const c of list) {
      if (ids.has(c.id)) errs.push(`option en double : ${c.id}`);
      ids.add(c.id);
      if (!c.label) errs.push(`option sans texte : ${c.id}`);
      if (c.chance !== undefined && (!Number.isFinite(c.chance) || c.chance < 0 || c.chance > 100)) errs.push(`chance invalide : ${c.id} ${c.chance}`);
    }
  }
  return errs;
}

// ---------------------------------------------------------------- une partie

export interface RunResult {
  branch: string;
  seed: number;
  style: string;
  ending: string;
  day: number;
  actions: number;
  rank: number;
  money: number;
  members: number;
  businesses: number;
  deeds: number;
  fugo: string;
  errors: string[];
  crash?: string;
  lastActions: string[];
  events: string[];
}

export function playGame(seed: number, styleId: string, maxActions = 8000, checkEvery = 1, branchId?: string): RunResult {
  const st = STYLES[styleId];
  const rnd = makeRnd(seed * 31 + styleId.length);
  const bg = BACKGROUNDS[Math.floor(rnd() * BACKGROUNDS.length)].id;
  const stand = PLAYABLE_STANDS[Math.floor(rnd() * PLAYABLE_STANDS.length)].id;
  const sex = rnd() < 0.5 ? "m" : "f";
  const branch = branchId ?? BRANCHES[seed % BRANCHES.length].id;
  const gs = newGame({ seed, name: "Bot", sex, background: bg, stand, branch });
  const errors: string[] = [];
  let crash: string | undefined;
  let i = 0;
  try {
    for (; i < maxActions && gs.mode.kind !== "end"; i++) {
      const list = choices(gs).filter((c) => !c.disabled);
      if (!list.length) {
        errors.push(`bloqué (${gs.mode.kind}, menu ${gs.menu})`);
        break;
      }
      const c = chooseFor(gs, list, st, rnd);
      const res = act(gs, c.id);
      if (!res.ok) errors.push(`refus ${c.id} : ${res.error}`);
      if (checkEvery && i % checkEvery === 0) {
        const inv = checkInvariants(gs);
        if (inv.length) {
          errors.push(...inv.map((e) => `j${gs.day} ${c.id} → ${e}`));
          break;
        }
      }
    }
    if (i >= maxActions && gs.mode.kind !== "end") errors.push(`trop d'actions (${maxActions}) au jour ${gs.day}`);
  } catch (e) {
    crash = e instanceof Error ? `${e.message}\n${e.stack?.split("\n").slice(1, 6).join("\n")}` : String(e);
  }
  return {
    seed,
    style: styleId,
    branch: gs.player.branch,
    ending: gs.mode.kind === "end" ? gs.mode.ending : crash ? "CRASH" : "en cours",
    day: gs.day,
    actions: gs.stats.actions,
    rank: gs.player.rank,
    money: gs.player.money,
    members: gs.members.filter((m) => m.status === "attivo").length,
    businesses: Object.values(gs.businesses).filter((b) => b.protector === "player").length,
    deeds: gs.deeds.length,
    fugo: gs.don.fugo,
    errors,
    crash,
    lastActions: gs.history.slice(-12),
    events: Object.keys(gs.firedEvents),
  };
}

export { NAPLES };
