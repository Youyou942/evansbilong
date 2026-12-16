// Les actes et les rumeurs (bible §5.4) : chaque acte notable laisse une trace —
// qui l'a fait, où, quand, qui l'a vu, quelle règle il viole, quelles preuves restent.
// Ceux qui savent en parlent ; la rumeur gagne la rue, les capi, la police, le Boss.

import { BUSINESS } from "../content/businesses.ts";
import { DISTRICT } from "../content/districts.ts";
import { NPC } from "../content/npcs.ts";
import { addRep, checkEpithets } from "./rep.ts";
import { chance, pick } from "./rng.ts";
import type { CodeRule, Deed, DeedKind, DistrictId, FactionId, GameState, Rep } from "./types.ts";
import { activeMembers, knowerName, memberById, relFaction } from "./world.ts";
import { addUnique, clamp, log, nid } from "./util.ts";

export const RULE_NAME: Record<CodeRule, string> = {
  droga: "pas de drogue",
  innocenti: "on ne touche pas aux innocents",
  fedelta: "fidélité à la famille",
  omerta: "omertà",
  tributo: "le tribut à l'heure",
  sangue_famiglia: "pas de sang de la famille sans ordre",
  freccia: "les Flèches appartiennent au Boss",
};

interface Base {
  rispetto?: number;
  onore?: number;
  paura?: number;
  rule?: CodeRule;
  sev?: number;
  good?: boolean;
}

const BASE: Record<DeedKind, Base> = {
  racket: { rispetto: 1, paura: 1 },
  intimidazione: { paura: 3, rispetto: 1, onore: -1 },
  pestaggio: { paura: 4, rispetto: 2, onore: -2 },
  omicidio: { paura: 10, rispetto: 3, onore: -6 },
  spaccio: { onore: -10, paura: 1, rule: "droga", sev: 5 },
  furto: { onore: -3 },
  rapina: { paura: 3, rispetto: 2, onore: -4 },
  tradimento: { onore: -25, rule: "fedelta", sev: 5 },
  delazione: { onore: -20, rule: "omerta", sev: 4 },
  protezione: { onore: 6, rispetto: 3, good: true },
  generosita: { onore: 3, rispetto: 2, good: true },
  contrabbando: { rispetto: 1 },
  corruzione: { onore: -1 },
  sabotaggio: { rispetto: 1, onore: -3, rule: "fedelta", sev: 2 },
  falsa_prova: { onore: -8, rule: "fedelta", sev: 3 },
  capro_espiatorio: { onore: -30, rule: "fedelta", sev: 5 },
  risparmiato: { onore: 4, rispetto: 1, paura: -2, good: true },
  umiliazione: { paura: 3, onore: -4 },
  freccia: { rule: "freccia", sev: 5 },
  parola_tenuta: { onore: 5, rispetto: 2, good: true },
  parola_rotta: { onore: -8, rispetto: -3 },
  coraggio: { rispetto: 4, onore: 2, good: true },
  fuga: { rispetto: -3, paura: -2 },
};

/** Les actes qui intéressent la police. */
const POLICE_KINDS: DeedKind[] = ["pestaggio", "omicidio", "spaccio", "furto", "rapina", "contrabbando", "sabotaggio", "intimidazione", "freccia"];

export type VictimType = "civile" | "passione" | "criminale" | "polizia" | "";

export interface DeedSpec {
  kind: DeedKind;
  text: string; // participe passé + complément : « vendu de la drogue à Forcella »
  district?: DistrictId;
  rule?: CodeRule | null;
  severity?: number;
  witnesses?: string[];
  evidence?: number;
  victim?: string;
  victimType?: VictimType;
  ordered?: boolean; // un meurtre ordonné par le Boss ne viole pas le code
  actor?: string; // "player" ou "m:<id>"
  public?: boolean; // la rue du quartier le sait tout de suite
  rep?: Partial<Rep>;
  quiet?: boolean;
}

export function commitDeed(gs: GameState, spec: DeedSpec): Deed {
  const base = BASE[spec.kind];
  let rule: CodeRule | undefined = spec.rule === null ? undefined : (spec.rule ?? base.rule);
  let sev = spec.severity ?? base.sev ?? 1;
  const vt = spec.victimType ?? "";
  let onore = base.onore ?? 0;
  let rispetto = base.rispetto ?? 0;
  let paura = base.paura ?? 0;
  let calore = 0;

  // Le statut de la victime change la nature de l'acte.
  if (vt === "civile") {
    if (spec.kind === "omicidio") { rule = rule ?? "innocenti"; sev = Math.max(sev, 4); onore -= 25; gs.player.civiliansHarmed += 1; }
    else if (spec.kind === "pestaggio") { rule = rule ?? "innocenti"; sev = Math.max(sev, 3); onore -= 6; gs.player.civiliansHarmed += 1; }
    else if (spec.kind === "rapina" || spec.kind === "furto") { onore -= 3; }
    else if (spec.kind === "intimidazione") { onore -= 2; }
  } else if (vt === "passione" && !spec.ordered) {
    if (spec.kind === "omicidio") { rule = "sangue_famiglia"; sev = 5; onore -= 10; }
    else if (spec.kind === "pestaggio") { rule = rule ?? "fedelta"; sev = Math.max(sev, 2); }
  } else if (vt === "polizia") {
    calore += spec.kind === "omicidio" ? 35 : 12;
  } else if (vt === "passione" && spec.ordered) {
    onore += 2;
  }
  if (spec.kind === "omicidio") gs.player.kills += 1;
  if (spec.kind === "spaccio") gs.player.drugDeals += 1;
  if (spec.kind === "protezione") gs.player.protections += 1;
  if (spec.kind === "generosita") gs.player.gifts += 1;
  if (spec.kind === "tradimento" || spec.kind === "delazione" || spec.kind === "capro_espiatorio") gs.flags.infame_pending = true;

  const district = spec.district ?? gs.player.district;
  const actor = spec.actor ?? "player";
  const witnesses = [...new Set(spec.witnesses ?? [])].filter((w) => w !== "player");
  const knownBy = [...witnesses];
  if (actor.startsWith("m:")) addUnique(knownBy, actor);
  if (spec.public) addUnique(knownBy, `street:${district}`);

  const deed: Deed = {
    id: nid(gs, "d"),
    day: gs.day,
    phase: gs.phase,
    kind: spec.kind,
    district,
    text: spec.text,
    rule,
    severity: clamp(sev, 1, 5),
    good: base.good,
    witnesses,
    knownBy,
    evidence: clamp(spec.evidence ?? (spec.kind === "omicidio" ? 2 : 1), 0, 3),
    victim: spec.victim,
    actor,
    reportedToDon: false,
    reportedToPolice: false,
    covered: 0,
    revealed: [...witnesses.filter((w) => !w.startsWith("c:")), ...(spec.public ? [`street:${district}`] : [])],
  };
  gs.deeds.push(deed);

  const r = spec.rep ?? {};
  const who = actor === "player" ? "" : " (tes hommes)";
  const label = `${deedLabel(gs, deed)}${who}`;
  log(gs, "deed", `Acte : ${label}.${rule ? ` Règle violée : ${RULE_NAME[rule]} (gravité ${deed.severity}).` : ""}`);
  addRep(gs, "onore", r.onore ?? onore, "", spec.quiet);
  addRep(gs, "rispetto", r.rispetto ?? rispetto, "", spec.quiet);
  addRep(gs, "paura", r.paura ?? paura, "", spec.quiet);
  if (calore || r.calore) addRep(gs, "calore", (r.calore ?? 0) + calore, "", spec.quiet);
  if (r.favore) addRep(gs, "favore", r.favore, "", spec.quiet);
  if (r.sospetto) addRep(gs, "sospetto", r.sospetto, "", spec.quiet);

  // Les membres de la bande présents (escorte) sont témoins de ce que fait le chef.
  if (actor === "player") {
    for (const m of activeMembers(gs)) if (m.task?.kind === "scorta") addUnique(deed.knownBy, `m:${m.id}`);
  }
  if (gs.flags.infame_pending) {
    gs.flags.infame_pending = false;
    gs.flags.infame = true;
  }
  checkEpithets(gs);
  return deed;
}

export function deedLabel(gs: GameState, d: Deed): string {
  if (d.actor === "player") return `tu as ${d.text}`;
  if (d.actor.startsWith("m:")) {
    const m = memberById(gs, d.actor.slice(2));
    return `${m ? m.name : "un de tes hommes"} a ${d.text}`;
  }
  return `${d.actor} a ${d.text}`;
}

export function credibility(d: Deed): number {
  return clamp(0.35 + 0.12 * d.witnesses.length + 0.15 * d.evidence - d.covered, 0.1, 1);
}

export function isPlayerDeed(d: Deed): boolean {
  return d.actor === "player" || d.actor.startsWith("m:");
}

/** Quelqu'un apprend un acte. Les conséquences tombent quand le Boss ou la police l'apprennent. */
export function learn(gs: GameState, d: Deed, who: string): boolean {
  if (who === "giorno" || who === "mista" || who === "murolo" || who === "polnareff") who = "don";
  if (d.knownBy.includes(who)) return false;
  d.knownBy.push(who);
  if (!isPlayerDeed(d)) return true;
  if (who.startsWith("street:")) addUnique(d.revealed, who);
  if (who === "don") onDonLearns(gs, d);
  else if (who === "police") onPoliceLearns(gs, d);
  else if (who.startsWith("f:")) onFactionLearns(gs, d, who.slice(2) as FactionId);
  return true;
}

function onDonLearns(gs: GameState, d: Deed): void {
  const c = credibility(d);
  addUnique(d.revealed, "don");
  d.reportedToDon = true;
  if (d.rule) {
    gs.flags.donHeardDay = gs.day;
    // Un homme en qui le Boss a confiance a droit au bénéfice du doute ; la chute n'en est que plus dure.
    const trust = gs.rep.favore >= 60 ? 0.6 : gs.rep.favore >= 40 ? 0.8 : 1;
    addRep(gs, "sospetto", d.severity * 5 * c * trust, `ce que tu as fait est remonté jusqu'au Boss (${d.text})`);
    addRep(gs, "favore", -d.severity * 2 * c, "", true);
    if (d.severity >= 5 && c >= 0.6) gs.flags.donProof = true;
    log(gs, "warn", `Quelqu'un a parlé : le Boss sait que tu as ${d.text}.`);
  } else if (d.good) {
    addRep(gs, "favore", Math.max(1, Math.round(3 * c)), `le Boss a entendu parler de toi en bien (${d.text})`);
  } else if (d.kind === "omicidio" || d.kind === "rapina") {
    addRep(gs, "favore", -2, "le Boss n'aime pas le bruit", true);
  }
}

function onPoliceLearns(gs: GameState, d: Deed): void {
  if (!POLICE_KINDS.includes(d.kind)) return;
  const c = credibility(d);
  d.reportedToPolice = true;
  addUnique(d.revealed, "police");
  const sev = Math.max(1, d.severity);
  addRep(gs, "calore", (2 + sev * 3) * c, `la police s'intéresse à toi (${d.text})`);
  if (sev >= 4 && d.evidence >= 2) gs.flags.cimminoFile = Number(gs.flags.cimminoFile ?? 0) + 1;
}

function onFactionLearns(gs: GameState, d: Deed, f: FactionId): void {
  if (d.rule === "droga" || d.rule === "innocenti") {
    if (f === "limoncello") relFaction(gs, f, -8);
    if (f === "squadra") relFaction(gs, f, -4);
  }
  if (d.good && (f === "limoncello" || f === "struffoli")) relFaction(gs, f, 2);
  if (d.kind === "coraggio" || d.kind === "omicidio") relFaction(gs, f, d.kind === "coraggio" ? 2 : 0);
}

// ---------------------------------------------------------------- propagation nocturne

export function silencedUntil(gs: GameState, k: string): number {
  return gs.npcs[k]?.silencedUntil ?? gs.silenced[k] ?? 0;
}

export function fearOf(gs: GameState, k: string): number {
  return gs.npcs[k]?.fear ?? gs.scared[k] ?? 0;
}

/** Probabilité qu'un sachant parle cette nuit, et à qui. */
function talkTargets(gs: GameState, d: Deed, k: string): { p: number; to: string[] } {
  const muted = silencedUntil(gs, k) > gs.day ? 0.06 : 1;
  const fear = 1 - fearOf(gs, k) / 120;
  const npc = NPC[k];
  if (npc) {
    const st = gs.npcs[k];
    if (!st?.alive || st.away) return { p: 0, to: [] };
    const relF = st.rel < -20 ? 1.3 : st.rel > 50 ? 0.5 : 1;
    const to = npc.contacts.map((c) => (c === "giorno" || c === "mista" || c === "murolo" ? "don" : c)).filter((c) => c === "don" || NPC[c]);
    to.push(`street:${npc.schedule.find((x) => x) ?? d.district}`);
    if (npc.informant) to.push("police", "police");
    if (npc.faction !== "civili" && npc.faction !== "polizia" && npc.faction !== "vertice" && npc.faction !== "egitto" && npc.faction !== "spw") to.push(`f:${npc.faction}`);
    if (npc.faction === "polizia") to.push("police", "police", "police");
    return { p: npc.talk * 0.55 * relF * fear * muted * (d.severity >= 4 ? 1.2 : 1), to };
  }
  if (k.startsWith("m:")) {
    const m = memberById(gs, k.slice(2));
    if (!m || m.status !== "attivo") return { p: 0, to: [] };
    if (gs.player.brothers.includes(m.id)) return { p: 0, to: [] };
    let p = m.lealta < 45 ? (45 - m.lealta) / 110 : 0;
    if (m.traits.includes("chiacchierone")) p += 0.12;
    const to = [`street:${m.task?.district ?? d.district}`];
    if (m.lealta < 30 && m.ambizione > 50) to.push(`f:${pick(gs, ["baba", "limoncello", "struffoli", "pastiera", "squadra"])}`);
    if (m.lealta < 25 && m.codice > 20 && d.rule) to.push("don"); // un homme honnête dégoûté
    return { p: p * muted, to };
  }
  if (k.startsWith("b:")) {
    const b = BUSINESS[k.slice(2)];
    if (!b) return { p: 0, to: [] };
    const bs = gs.businesses[b.id];
    const to = [`street:${b.district}`];
    if (bs && bs.protector !== "player" && bs.protector !== "none") to.push(`f:${bs.protector}`);
    if (d.victim === k) to.push("police");
    const friendly = bs?.protector === "player" && bs.sentiment > 30 ? 0.35 : 1;
    return { p: 0.38 * friendly * fear * muted, to };
  }
  if (k.startsWith("x:")) {
    const district = (k.split("|")[1] ?? d.district) as DistrictId;
    const to = [`street:${district}`];
    if (d.victim === k) to.push("police");
    return { p: 0.45 * fear * muted, to };
  }
  if (k.startsWith("c:")) {
    return { p: 0.8, to: [`street:${k.slice(2)}`] };
  }
  if (k.startsWith("street:")) {
    const dist = k.slice(7) as DistrictId;
    const def = DISTRICT[dist];
    if (!def) return { p: 0, to: [] };
    return { p: 1, to: [] }; // traité à part
  }
  if (k.startsWith("f:")) return { p: 1, to: [] }; // traité à part
  return { p: 0, to: [] };
}

function streetSpread(gs: GameState, d: Deed, dist: DistrictId): void {
  const def = DISTRICT[dist];
  if (!def) return;
  for (const n of def.neighbors) if (chance(gs, 0.22)) learn(gs, d, `street:${n}`);
  if (def.capo !== "none" && def.capo !== "player" && def.capo !== "egitto" && chance(gs, 0.5)) learn(gs, d, `f:${def.capo}`);
  if (chance(gs, def.police * 0.32)) learn(gs, d, "police");
  const watched = gs.don.murolo.includes(dist);
  if (chance(gs, watched ? 0.55 : 0.035)) learn(gs, d, "don");
}

/** Un capo rival dénonce au Boss si ça l'arrange. */
function factionReport(gs: GameState, d: Deed, f: FactionId): void {
  if (!d.rule || d.severity < 2) return;
  const st = gs.factions[f];
  if (!st || !st.alive) return;
  if (f === "baba" && d.rule === "droga") return; // Babà ne dénonce pas ce qu'il fait lui-même
  if (f === "narcos") return; // la cellule ne parle pas au Boss
  if (f === "baba" && gs.flags.babaLeverage) return;
  const rel = st.rel;
  const p = rel < 0 ? 0.42 : rel < 30 ? 0.22 : 0.07;
  if (chance(gs, p)) learn(gs, d, "don");
}

export function spreadRumors(gs: GameState): void {
  for (const d of gs.deeds) {
    if (gs.day - d.day > 40) continue;
    if (d.knownBy.includes("don") && d.knownBy.includes("police")) continue;
    const snapshot = [...d.knownBy];
    for (const k of snapshot) {
      if (k === "don" || k === "police" || k === "player") continue;
      if (k.startsWith("street:")) {
        streetSpread(gs, d, k.slice(7) as DistrictId);
        continue;
      }
      if (k.startsWith("f:")) {
        factionReport(gs, d, k.slice(2) as FactionId);
        continue;
      }
      const t = talkTargets(gs, d, k);
      if (t.to.length && chance(gs, t.p)) learn(gs, d, pick(gs, t.to));
    }
  }
}

// ---------------------------------------------------------------- ce que le joueur peut faire

export function playerDeeds(gs: GameState): Deed[] {
  return gs.deeds.filter(isPlayerDeed);
}

/** Actes « dangereux » : ceux qui violent le code ou intéressent la police, encore récents. */
export function hotDeeds(gs: GameState): Deed[] {
  return playerDeeds(gs)
    .filter((d) => (d.rule || POLICE_KINDS.includes(d.kind)) && gs.day - d.day <= 40)
    .sort((a, b) => b.severity - a.severity || b.day - a.day);
}

export function knowersOf(gs: GameState, d: Deed): string[] {
  return d.knownBy.filter((k) => k !== "player");
}

export function describeKnowers(gs: GameState, d: Deed): string {
  const shown = d.revealed.filter((k) => d.knownBy.includes(k));
  const hidden = d.knownBy.filter((k) => !d.revealed.includes(k) && k !== "player").length;
  const names = shown.map((k) => knowerName(gs, k));
  if (hidden > 0) names.push(hidden === 1 ? "une personne que tu ne connais pas" : `${hidden} autres que tu ne connais pas`);
  return names.length ? names.join(", ") : "personne, pour l'instant";
}

export function reveal(gs: GameState, d: Deed, max = 99): string[] {
  const out: string[] = [];
  for (const k of d.knownBy) {
    if (out.length >= max) break;
    if (k === "player" || d.revealed.includes(k)) continue;
    d.revealed.push(k);
    out.push(k);
  }
  return out;
}

export function silence(gs: GameState, k: string, days: number): void {
  if (gs.npcs[k]) gs.npcs[k].silencedUntil = Math.max(gs.npcs[k].silencedUntil, gs.day + days);
  else gs.silenced[k] = Math.max(gs.silenced[k] ?? 0, gs.day + days);
}

export function scare(gs: GameState, k: string, delta: number): void {
  if (gs.npcs[k]) gs.npcs[k].fear = clamp(gs.npcs[k].fear + delta, 0, 100);
  else gs.scared[k] = clamp((gs.scared[k] ?? 0) + delta, 0, 100);
}
