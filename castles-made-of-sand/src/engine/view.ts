// Ce que voit le joueur : des lignes de texte prêtes à afficher, pour toute interface.

import { BACKGROUND } from "../content/backgrounds.ts";
import { BUSINESS } from "../content/businesses.ts";
import { DISTRICT } from "../content/districts.ts";
import { NPC } from "../content/npcs.ts";
import { STAND } from "../content/stands.ts";
import { SECRET_LABEL } from "../content/events.ts";
import { ORG, ORG_TEAMS } from "../content/org.ts";
import { knowLevel } from "./org.ts";
import { hotDeeds } from "./deeds.ts";
import { weeklyYield } from "./economy.ts";
import { ENDING } from "./endings.ts";
import { activeJobs } from "./jobs.ts";
import { ATTR_NAME, AXES, currentEpithet, minaccia, power, RANK_CAPACITY } from "./rep.ts";
import { squadLimit, taskLabel } from "./squad.ts";
import type { Attr, GameState, SceneActor } from "./types.ts";
import { dateLabel, LAST_DAY, money, PHASES } from "./util.ts";
import { activeMembers, districtName, npcWhere, playerBusinesses, RANKS } from "./world.ts";

export function statusLine(gs: GameState): string {
  const ep = currentEpithet(gs);
  return `${dateLabel(gs.day)} · ${PHASES[gs.phase]} · ${districtName(gs.player.district)} · ${money(gs.player.money)} · ${RANKS[gs.player.rank]}${ep ? ` « ${ep} »` : ""} · ${fugoLine(gs)}`;
}

/** Où en est Fugo avec toi : la menace qui plane sur toute la partie. */
export function fugoLine(gs: GameState): string {
  const d = gs.don;
  if (d.fugoKilled) return "Fugo est mort";
  if (d.fugoSpared || d.fugoDefeated) return d.fugo === "caccia" || d.fugo === "condanna" ? "Fugo reviendra" : "Fugo t'a laissé la vie";
  switch (d.fugo) {
    case "osservato": return "Fugo : le sommet te fait surveiller";
    case "verifica": return "Fugo enquête sur toi";
    case "condanna": return "Fugo a l'ordre de te tuer";
    case "caccia": return "Fugo te chasse";
    default: {
      const s = gs.rep.sospetto;
      if (s >= 20) return "Fugo : ton nom circule au sommet";
      return gs.flags.fugoKnowsName ? "Fugo connaît ton nom" : "Fugo ne sait pas qui tu es";
    }
  }
}

export function daysLeft(gs: GameState): number {
  return LAST_DAY - gs.day;
}

const AXIS_HELP: Record<string, string> = {
  rispetto: "ce que les gens de la rue pensent de ta force",
  onore: "ta parole, tes principes ; négatif : on te sait sans scrupules",
  paura: "la peur que tu inspires",
  favore: "ce que pense le Boss de toi",
  sospetto: "ce que le Boss soupçonne ; à 50, Fugo enquête",
  calore: "l'attention de la police ; à 75, elle vient te chercher",
};

export interface RepLine {
  id: string;
  name: string;
  value: number;
  min: number;
  max: number;
  help: string;
  danger: boolean;
}

export function repLines(gs: GameState): RepLine[] {
  return AXES.map((a) => {
    const v = gs.rep[a.id];
    const danger = (a.id === "sospetto" && v >= 35) || (a.id === "calore" && v >= 55) || (a.id === "favore" && v <= 5);
    return { id: a.id, name: a.name, value: v, min: a.min, max: a.max, help: AXIS_HELP[a.id], danger };
  });
}

export function attrLines(gs: GameState): string[] {
  const p = gs.player;
  return (Object.keys(ATTR_NAME) as Attr[]).map((k) => `${ATTR_NAME[k]} ${p.attrs[k]}`);
}

export function healthLine(gs: GameState): string {
  const w = ["indemne", "touché", "blessé", "à terre", "mort"][gs.player.ferite] ?? "?";
  return `Santé : ${w} (${gs.player.ferite}/4) · Esprit du Stand : ${gs.player.spirito}/10`;
}

export function standLines(gs: GameState): string[] {
  const s = STAND[gs.player.stand];
  if (!s) return [];
  return [`「${s.name}」 — ${s.song}. ${s.stats}`, s.desc, ...s.abilities.map((a) => `· ${a.name} (${a.cost}) : ${a.desc}`)];
}

export function backgroundLine(gs: GameState): string {
  const b = BACKGROUND[gs.player.background];
  return b ? `${b.name} — ${b.perk}` : "";
}

/** Ce que voit Giorno, et ce qui en découle. */
export function threatLines(gs: GameState): string[] {
  const m = minaccia(gs);
  const pw = power(gs);
  const cap = RANK_CAPACITY[gs.player.rank];
  const d = gs.don;
  const out = [`Menace aux yeux du Boss : ${m}/100 · puissance ${pw} pour un ${RANKS[gs.player.rank]} (normal jusqu'à ${cap})`];
  switch (d.fugo) {
    case "osservato":
      out.push(`Murolo te surveille : ses cartes sont à ${d.murolo.map(districtName).join(", ") || "Naples"}. Ce qui s'y passe remonte vite.`);
      break;
    case "verifica":
      out.push(`Fugo et Sheila E enquêtent sur toi, à ${districtName(d.fugoDistrict ?? "quartieri")} en ce moment. Encore ${d.verificaDays} nuit(s).`);
      break;
    case "condanna":
      out.push("Tu es condamné. Fugo viendra, de préférence le soir, de préférence dans un lieu fermé. Le soleil affaiblit son virus.");
      break;
    case "caccia":
      out.push(d.mistaSent ? "Mista te chasse. Le port, le premier ferry : c'est peut-être ta seule chance." : "Tu as échappé à Fugo une fois. Il te cherche encore.");
      break;
    default:
      out.push(m >= 30 ? "Le Boss commence à se demander qui tu es." : "Le Boss ne s'intéresse pas à toi. C'est bien.");
  }
  if (gs.rep.calore >= 55) out.push(`La police s'intéresse à toi (Police ${gs.rep.calore}). À 75, elle vient t'arrêter.`);
  return out;
}

export function squadLines(gs: GameState): string[] {
  const ms = gs.members.filter((m) => m.status === "attivo" || m.status === "arrestato");
  if (!ms.length) return [gs.player.rank < 1 ? "Pas de bande : il faut d'abord être Soldat." : `Personne encore (jusqu'à ${squadLimit(gs)} hommes).`];
  return ms.map((m) => `${m.name}${m.sworn ? " ✠" : ""} — ${m.status === "arrestato" ? "en prison" : taskLabel(m)} · loyauté ${m.lealta}${m.ferite ? ` · blessé ${m.ferite}` : ""} · ${money(m.pay)}/sem.`);
}

export function businessLines(gs: GameState): string[] {
  const ids = playerBusinesses(gs);
  if (!ids.length) return ["Aucun commerce sous ta protection."];
  return ids.map((id) => {
    const b = gs.businesses[id];
    const def = BUSINESS[id];
    return `${def.name} (${districtName(def.district)}) — ${money(weeklyYield(gs, id))}/sem. · ${b.sentiment >= 30 ? "content" : b.sentiment <= -30 ? "te déteste" : "neutre"}${b.damaged ? " · saccagé" : ""}${b.owned ? " · à toi" : ""}`;
  });
}

export function jobLines(gs: GameState): string[] {
  const js = activeJobs(gs);
  if (!js.length) return ["Aucune mission en cours. Les capi en donnent quand on leur parle."];
  return js.map((j) => `${j.title} — ${j.brief} (${districtName(j.district)}, avant ${dateLabel(j.deadline)})`);
}

export function secretLines(gs: GameState): string[] {
  const s = Object.values(gs.secrets).filter((x) => x.known);
  if (!s.length) return ["Tu ne sais encore rien qui vaille de l'or."];
  return s.map((x) => `${SECRET_LABEL[x.id] ?? x.id}${x.exposed ? " (révélé au Boss)" : x.usedForBlackmail ? " (tu t'en sers)" : ""}`);
}

export function deedLines(gs: GameState): string[] {
  const ds = hotDeeds(gs).slice(0, 8);
  if (!ds.length) return ["Rien de compromettant ne circule sur toi."];
  return ds.map((d) => `Tu as ${d.text} — ${d.knownBy.filter((k) => k !== "player").length} au courant${d.knownBy.includes("don") ? ", dont le Boss" : ""}${d.knownBy.includes("police") ? ", dont la police" : ""}`);
}

export function whereLines(gs: GameState): string[] {
  const out: string[] = [];
  for (const id of ["baba", "limoncello", "struffoli", "pastiera", "raffaele", "esposito", "cimmino", "mahmoud", "nduja"]) {
    const w = npcWhere(gs, id);
    if (w) out.push(`${NPC[id].short} : ${districtName(w)}`);
  }
  for (const id of gs.player.marks) {
    const w = npcWhere(gs, id);
    out.push(`${NPC[id]?.short ?? id} (marqué) : ${w ? districtName(w) : "introuvable"}`);
  }
  return out;
}

export function districtLine(gs: GameState): string {
  const d = DISTRICT[gs.player.district];
  return d ? `${d.name}. ${d.desc}` : "";
}

// ---------------------------------------------------------------- la scène

const WOUND = ["indemne", "touché", "blessé", "à terre", "mort"];
const ZONE: Record<string, string> = { vicino: "au contact", distante: "à distance", fuori: "parti" };

export function actorLine(a: SceneActor): string {
  const state = a.fled ? "s'est enfui" : a.surrendered ? "s'est rendu" : WOUND[a.ferite] ?? "?";
  const tags: string[] = [];
  if (a.hidden > 0) tags.push("invisible");
  if (a.armed) tags.push(a.armed === "pistola" ? "armé d'un pistolet" : "armé d'un couteau");
  for (const st of a.status) {
    if (st === "a_terra" && a.ferite >= 3) continue;
    const name = st.split(":")[0];
    const label: Record<string, string> = { stordito: "étourdi", a_terra: "au sol", infetto: "infecté", nube: "dans le nuage", marchiato: "marqué", guardia: "en garde", schiva: "esquive", calmo: "calme", veleno: "empoisonné", paranoico: "paranoïaque", disarmato: "désarmé" };
    if (label[name]) tags.push(name === "infetto" ? `infecté (${st.split(":")[1] ?? "?"})` : label[name]);
  }
  if (a.capsules !== undefined) tags.push(`${a.capsules} capsule(s)`);
  if (a.anger !== undefined && a.anger > 0) tags.push(`colère ${a.anger}`);
  const who = a.side === "player" ? "Toi" : a.name;
  const side = a.side === "ally" ? " (des tiens)" : a.side === "neutral" ? "" : "";
  return `${who}${side} — ${state}, ${ZONE[a.zone] ?? a.zone}${tags.length ? ` · ${tags.join(", ")}` : ""}`;
}

export function sceneLines(gs: GameState): { title: string; place: string; actors: string[]; intents: string[] } | null {
  const s = gs.scene;
  if (!s) return null;
  const light = { sole: "plein soleil", penombra: "pénombre", buio: "noir" }[s.place.light];
  const extras: string[] = [];
  if (s.virus.beats > 0) extras.push(`le virus de Purple Haze flotte (${s.virus.beats} échange(s))`);
  if (s.floorSlick > 0) extras.push("le sol ne retient plus rien");
  if (s.fire > 0) extras.push("des flammes");
  if (s.kind === "talk") extras.push(`tension ${s.tension}/100`);
  return {
    title: s.title,
    place: `${s.place.label} · ${light} · ${["personne", "quelques passants", "du monde", "la foule"][s.place.crowd] ?? ""}${extras.length ? ` · ${extras.join(" · ")}` : ""}`,
    actors: s.actors.filter((a) => a.side !== "neutral" || s.kind === "talk" || a.ferite > 0).map(actorLine),
    intents: s.actors.filter((a) => a.intent && a.side !== "player" && !a.fled && a.ferite < 3).map((a) => `${a.intent!.text}.`),
  };
}

export function endingInfo(gs: GameState): { title: string; text: string; tone: string } | null {
  if (gs.mode.kind !== "end") return null;
  const e = ENDING[gs.mode.ending];
  return e ? { title: e.title, text: e.text, tone: e.tone } : null;
}

export function summaryLines(gs: GameState): string[] {
  const p = gs.player;
  return [
    `${p.name}, ${RANKS[p.rank]}, ${dateLabel(gs.day)}.`,
    `Argent : ${money(p.money)} · hommes : ${activeMembers(gs).length} · commerces : ${playerBusinesses(gs).length}`,
    `Missions réussies : ${p.jobsDone} · morts sur la conscience : ${p.kills} · innocents blessés : ${p.civiliansHarmed}`,
    `Respect ${gs.rep.rispetto} · Honneur ${gs.rep.onore} · Peur ${gs.rep.paura} · Faveur du Boss ${gs.rep.favore}`,
  ];
}

// ---------------------------------------------------------------- l'organigramme

export interface OrgCard {
  name: string;
  role: string;
  stand?: string;
  status: "vivant" | "mort" | "disparu";
  level: 1 | 2;
  note: string;
  you?: boolean;
}

export interface OrgNode {
  id: string;
  name: string;
  desc: string;
  cards: OrgCard[];
  children: OrgNode[];
}

const PLAYER_TEAM: Record<string, string> = { quartiere: "baba", porto: "limoncello", squadra: "squadra", droga: "cellule" };

/** L'arbre de Passione tel que le joueur le connaît : rien de ce qu'il n'a pas découvert. */
export function orgTree(gs: GameState): OrgNode[] {
  const cardsOf = (team: string): OrgCard[] => {
    const out: OrgCard[] = [];
    for (const e of ORG) {
      if (e.team !== team) continue;
      const k = knowLevel(gs, e);
      if (!k) continue;
      const dead = e.npc && gs.npcs[e.npc] && !gs.npcs[e.npc].alive;
      out.push({ name: e.name, role: e.role, stand: k === 2 ? e.stand : undefined, status: dead ? "mort" : e.status, level: k as 1 | 2, note: e.note });
    }
    let myTeam = PLAYER_TEAM[gs.player.branch] ?? "baba";
    if (gs.flags.repenti) myTeam = "struffoli";
    if (team === myTeam) {
      const men = activeMembers(gs).map((m) => m.name);
      out.push({ name: `${gs.player.name} (toi)`, role: RANKS[gs.player.rank].toLowerCase(), stand: STAND[gs.player.stand]?.name, status: "vivant", level: 2, note: men.length ? `Ta bande : ${men.join(", ")}.` : "Pas encore de bande.", you: true });
    }
    return out;
  };
  const build = (parent: string | null): OrgNode[] =>
    ORG_TEAMS.filter((t) => t.parent === parent)
      .map((t) => ({ id: t.id, name: t.name, desc: t.desc, cards: cardsOf(t.id), children: build(t.id) }))
      .filter((n) => n.cards.length || n.children.length);
  return build(null);
}

/** Combien de noms découverts sur combien. */
export function orgCount(gs: GameState): { known: number; total: number } {
  return { known: ORG.filter((e) => knowLevel(gs, e) > 0).length, total: ORG.length };
}
