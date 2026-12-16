// Le Boss et Fugo (bible §5.5 et §5.6). Giorno juge par ce qui lui arrive :
// soupçon et menace mènent à la surveillance de Murolo, à la verifica de Fugo,
// puis à la condanna. Fugo n'est pas un monstre ; Purple Haze, si.

import { chiefName } from "../content/branches.ts";
import { DISTRICT, NAPLES } from "../content/districts.ts";
import { hotDeeds, learn, silencedUntil, fearOf } from "./deeds.ts";
import { endGame } from "./endings.ts";
import { pushEvent } from "./events.ts";
import { addRep, minaccia, power, RANK_CAPACITY } from "./rep.ts";
import { chance, pick } from "./rng.ts";
import { mkActor, npcActor, registerGoal, startScene } from "./scene.ts";
import type { DistrictId, GameState } from "./types.ts";
import { log, narr } from "./util.ts";
import { activeMembers, inEgypt, placeFor, playerBusinesses, streetPlace } from "./world.ts";
import { BUSINESS } from "../content/businesses.ts";

export function promotionsOpen(gs: GameState): boolean {
  return gs.don.promotionsBlockedUntil <= gs.day && gs.rep.sospetto < 35 && gs.don.fugo !== "verifica" && gs.don.fugo !== "condanna" && gs.don.fugo !== "caccia";
}

/** Les quartiers où le joueur est présent : ses commerces, ses actes récents. */
export function playerDistricts(gs: GameState): DistrictId[] {
  const set = new Set<DistrictId>();
  for (const id of playerBusinesses(gs)) set.add(BUSINESS[id].district);
  for (const d of hotDeeds(gs).slice(0, 5)) if (NAPLES.includes(d.district)) set.add(d.district);
  if (NAPLES.includes(gs.player.district)) set.add(gs.player.district);
  return [...set];
}

// ---------------------------------------------------------------- le conseil du dimanche

export function donCouncil(gs: GameState): void {
  const d = gs.don;
  d.lastCouncilDay = gs.day;
  if (d.fugo === "condanna" || d.fugo === "caccia" || d.fugo === "verifica") return;
  // Le Boss a d'autres soucis : une semaine sans rien de neuf sur toi, et le soupçon retombe.
  const heard = Number(gs.flags.donHeardDay ?? -99);
  const quiet = gs.day - heard >= 7;
  addRep(gs, "sospetto", quiet ? -6 : -2, quiet ? "une semaine sans qu'on parle de toi en haut" : "", !quiet);
  // Les capi se plaignent au Boss de celui qui leur prend leurs commerces.
  const poached = gs.deeds.filter((x) => x.kind === "sabotaggio" && !x.rule && x.actor === "player" && gs.day - x.day < 7).length;
  if (poached >= 2) addRep(gs, "sospetto", 4 * (poached - 1), "les capi se plaignent de toi au Boss");
  const threat = minaccia(gs);
  const s = gs.rep.sospetto;
  const proof = !!gs.flags.donProof;
  // Celui qui a dit non au Boss et grossit encore : on ne discute plus.
  if (gs.flags.ultimatum && threat >= 50 && gs.day - Number(gs.flags.ultimatum) <= 30) {
    startCondanna(gs, "Tu as refusé de plier, et tu as continué à grossir.");
    return;
  }
  // Trop puissant pour ton rang mais propre : on vient d'abord te demander de plier.
  const over = power(gs) - RANK_CAPACITY[gs.player.rank];
  if (threat >= 60 && s < 50 && !proof && over >= 15 && gs.day - Number(gs.flags.lastRidimensionamento ?? -99) >= 14) {
    gs.flags.lastRidimensionamento = gs.day;
    pushEvent(gs, "ridimensionamento");
    return;
  }
  if ((proof && s >= 45) || s >= 50 || threat >= 60) {
    if (d.warnings >= 2 && (s >= 70 || (proof && s >= 60))) {
      startCondanna(gs, "Le conseil n'a pas eu besoin d'enquête cette fois. Tu étais prévenu deux fois.");
    } else startVerifica(gs);
    return;
  }
  if (s >= 28 || threat >= 35) {
    if (d.fugo === "nessuno" || d.fugo === "risolto") {
      d.fugo = "osservato";
      d.murolo = playerDistricts(gs);
      gs.flags.murolo_visible = true;
      pushEvent(gs, "murolo_osserva");
    } else {
      d.murolo = playerDistricts(gs);
    }
    return;
  }
  if (d.fugo === "osservato" && s < 20 && threat < 25) {
    d.fugo = "nessuno";
    d.murolo = [];
    gs.flags.murolo_visible = false;
    log(gs, "gain", "Les cartes de Murolo ont disparu de tes quartiers. On ne te surveille plus.");
  }
  promotionCheck(gs);
}

function promotionCheck(gs: GameState): void {
  if (!promotionsOpen(gs)) return;
  const p = gs.player;
  if (p.rank === 0 && gs.day >= 13 && gs.rep.favore >= 15) {
    pushEvent(gs, "promozione", { to: 1, why: `${chiefName(gs)} a fini par se décider : tu as fait tes preuves, à ta façon.` });
    return;
  }
  if (p.rank === 1 && gs.rep.rispetto >= 30 && gs.rep.favore >= 35 && activeMembers(gs).length >= 1 && gs.day >= 10) {
    pushEvent(gs, "caposquadra");
    return;
  }
  if (p.rank === 3 && gs.rep.favore >= 85 && gs.rep.onore >= 40 && (gs.flags.arrowReturned || gs.flags.plotExposed)) {
    pushEvent(gs, "consigliere");
  }
}

// ---------------------------------------------------------------- la verifica

function trailDistrict(gs: GameState, skip: DistrictId | null): DistrictId {
  const hot = hotDeeds(gs).filter((d) => d.rule && NAPLES.includes(d.district) && !gs.flags[`found_${d.id}`]);
  const other = hot.find((d) => d.district !== skip);
  if (other) return other.district;
  if (hot.length) return hot[0].district;
  const ds = playerDistricts(gs);
  return ds.find((x) => x !== skip) ?? ds[0] ?? "quartieri";
}

export function startVerifica(gs: GameState): void {
  const d = gs.don;
  d.fugo = "verifica";
  d.fugoSince = gs.day;
  d.verificaDays = 3;
  d.verificaFound = 0;
  d.scapegoat = null;
  d.fugoDistrict = trailDistrict(gs, null);
  gs.flags.loc_fugo = d.fugoDistrict;
  gs.flags.loc_sheila = d.fugoDistrict;
  gs.flags.fugoRespect = 0;
  d.murolo = playerDistricts(gs);
  pushEvent(gs, "verifica_inizio");
}

/** Chaque nuit, Fugo et Sheila E remontent la piste. Voodoo Child fait parler même ceux qui se taisent. */
export function verificaNight(gs: GameState): void {
  const d = gs.don;
  if (d.fugo !== "verifica") return;
  const here = d.fugoDistrict;
  let found = 0;
  for (const deed of hotDeeds(gs)) {
    if (!deed.rule || gs.flags[`found_${deed.id}`]) continue;
    let p = 0.12 + deed.evidence * 0.12 - deed.covered * 0.3;
    for (const w of deed.witnesses) {
      if (w.startsWith("m:") || w.startsWith("c:")) {
        p += w.startsWith("c:") ? 0.05 : 0;
        continue;
      }
      const alive = gs.npcs[w] ? gs.npcs[w].alive : true;
      if (!alive) continue;
      const muted = silencedUntil(gs, w) > gs.day || fearOf(gs, w) > 50;
      p += muted ? 0.04 : 0.08; // les lèvres de Voodoo Child répètent ce qui a été dit
    }
    if (deed.district === here) p += 0.2;
    if (chance(gs, Math.max(0.03, Math.min(0.85, p)))) {
      gs.flags[`found_${deed.id}`] = true;
      d.verificaFound += deed.severity;
      learn(gs, deed, "don");
      found++;
    }
  }
  if (found) log(gs, "warn", `On raconte que Sheila E a fait parler un mur à ${DISTRICT[here ?? "quartieri"]?.name ?? "Naples"}. Des lèvres peintes répétaient des choses sur toi.`);
  d.verificaDays -= 1;
  if (d.verificaDays <= 0) {
    pushEvent(gs, "verifica_verdetto");
    return;
  }
  d.fugoDistrict = trailDistrict(gs, here);
  gs.flags.loc_fugo = d.fugoDistrict;
  gs.flags.loc_sheila = d.fugoDistrict;
}

/** Le verdict : coupable ou non. Les bonnes manières devant Fugo comptent. */
export function verdictGuilty(gs: GameState): boolean {
  const d = gs.don;
  const respect = Number(gs.flags.fugoRespect ?? 0);
  let found = d.verificaFound - (gs.flags.scapegoatOk ? 5 : 0);
  found -= respect;
  return found >= 5 || (found >= 3 && gs.rep.onore < 0) || (!!gs.flags.donProof && found >= 3) || gs.rep.sospetto >= 85;
}

export function endVerifica(gs: GameState): void {
  gs.flags.loc_fugo = "";
  gs.flags.loc_sheila = "";
  gs.don.fugoDistrict = null;
}

export function startCondanna(gs: GameState, why: string): void {
  const d = gs.don;
  endVerifica(gs);
  d.fugo = "condanna";
  d.fugoSince = gs.day;
  gs.flags.donProof = false;
  pushEvent(gs, "condanna", { why });
}

// ---------------------------------------------------------------- l'exécution

/** Au début de chaque moment : Fugo vient-il ? Il préfère le soir, la nuit, les lieux fermés. */
export function hunterCheck(gs: GameState): void {
  if (gs.mode.kind !== "city" || inEgypt(gs)) return;
  const d = gs.don;
  if (d.mistaSent && gs.day >= Number(gs.flags.mistaDay ?? 999) && (gs.phase >= 1 || chance(gs, 0.3))) {
    pushEvent(gs, "mista_arriva");
    gs.flags.mistaDay = gs.day + 2;
    return;
  }
  if (d.fugo !== "condanna" && d.fugo !== "caccia") return;
  if (gs.events.some((e) => e.id === "fugo_arriva")) return;
  const last = String(gs.flags.lastPlace ?? "");
  const indoor = last && placeFor(gs, last).indoor;
  const late = gs.day > d.fugoSince + 1;
  let p = 0;
  if (gs.phase >= 2) p = late ? 0.9 : 0.6;
  else if (indoor) p = late ? 0.45 : 0.2;
  else p = late ? 0.15 : 0.05;
  if (gs.day === d.fugoSince && gs.phase < 2) p = 0;
  if (chance(gs, p)) pushEvent(gs, "fugo_arriva");
}

export function startFugoFight(gs: GameState, place?: string): void {
  const last = place ?? String(gs.flags.lastPlace ?? "");
  const pl = last ? placeFor(gs, last) : streetPlace(gs, gs.player.district);
  const fugo = npcActor(gs, "fugo", "enemy", { capsules: 6, anger: 10, lethal: true, zone: "distante", resist: 999, morale: 200 });
  const actors = [fugo];
  const withSheila = chance(gs, 0.6);
  if (withSheila) actors.push(npcActor(gs, "sheila", "enemy", { ai: "sicario", lethal: true, zone: "distante", morale: 150 }));
  startScene(gs, {
    kind: "fight",
    title: "Purple Haze",
    place: pl,
    actors,
    goal: "fugo_condanna",
    data: { deathEnding: "esecuzione", noShame: true, selfDefense: true, spareCounts: true },
    intro: withSheila
      ? "Fugo entre, ajuste ses gants. Sheila E reste en retrait, les bras croisés. « Je suis désolé. Vraiment. Le Boss a tranché. » Derrière lui, Purple Haze bave et grogne."
      : "Fugo est là, seul, poli, livide. « Je vais faire vite. C'est la seule gentillesse que je peux vous offrir. » Purple Haze apparaît derrière lui, les poings chargés de capsules.",
  });
}

registerGoal({
  id: "fugo_condanna",
  onEnd: (gs, s) => {
    const fugo = s.actors.find((a) => a.npcId === "fugo");
    const d = gs.don;
    if (!fugo) return;
    if (s.outcome === "morte" || s.outcome === "sconfitta") return;
    if (s.outcome === "pietà") {
      endGame(gs, "esilio", "Fugo a baissé les poings. « Partez ce soir. Je dirai au Boss que vous êtes mort en mer. » Tu n'as jamais su s'il l'a vraiment dit.");
      return;
    }
    if (s.outcome === "fuga") {
      d.fugo = "caccia";
      d.fugoSince = gs.day;
      log(gs, "warn", "Tu as échappé à Fugo. Pour cette fois. Il reviendra : on ne lui échappe pas deux fois.");
      return;
    }
    if (s.data.truce) {
      pushEvent(gs, "tregua");
      return;
    }
    d.fugoDefeated = fugo.ferite >= 3;
    if (fugo.ferite >= 4 || fugo.fate === "giustiziato") {
      d.fugoKilled = true;
      d.fugo = "caccia";
      d.mistaSent = true;
      gs.flags.mistaDay = gs.day + 1;
      if (gs.npcs.fugo) gs.npcs.fugo.alive = false;
      addRep(gs, "rispetto", 20, "tu as tué Pannacotta Fugo");
      addRep(gs, "paura", 20, "");
      log(gs, "warn", "Tu as tué l'épée du Boss. Mista viendra. Personne n'a jamais échappé à Mista.");
      return;
    }
    if (fugo.fate === "risparmiato" || fugo.surrendered) {
      d.fugoSpared = true;
      addRep(gs, "rispetto", 15, "tu as vaincu Fugo et tu l'as épargné");
      pushEvent(gs, "fugo_risparmiato");
    }
  },
});

registerGoal({
  id: "mista_caccia",
  onEnd: (gs, s) => {
    const mista = s.actors.find((a) => a.npcId === "mista");
    if (!mista || s.outcome === "morte" || s.outcome === "sconfitta") return;
    if (s.outcome === "pietà") {
      endGame(gs, "esilio", "Mista range son revolver. « Le port. Le premier ferry. Je n'ai rien vu, et toi tu n'existes plus. »");
      return;
    }
    if (s.outcome === "fuga") {
      log(gs, "warn", "Tu as semé Mista. Il ne s'arrêtera pas. Le port, le premier ferry : c'est ta seule chance.");
      return;
    }
    if (mista.ferite >= 3) {
      gs.flags.mistaDown = true;
      gs.don.mistaSent = false;
      pushEvent(gs, "giorno_viene");
    }
  },
});

export function startMistaFight(gs: GameState): void {
  const last = String(gs.flags.lastPlace ?? "");
  const pl = last ? placeFor(gs, last) : streetPlace(gs, gs.player.district);
  const mista = npcActor(gs, "mista", "enemy", { lethal: true, zone: "distante", morale: 300, armed: "pistola" });
  startScene(gs, {
    kind: "fight",
    title: "Sex Pistols",
    place: pl,
    actors: [mista],
    goal: "mista_caccia",
    data: { deathEnding: "esecuzione_mista", noShame: true, selfDefense: true, trapped: 1 },
    intro: "« Hé. » Mista est assis sur un muret, le revolver posé sur le genou. Six petites créatures se disputent sur son épaule. « Rien de personnel. Tu as tué un ami. »",
  });
}

/** Les hommes de Murolo, visibles. */
export function muroloHere(gs: GameState): boolean {
  return gs.don.murolo.includes(gs.player.district);
}

export function pickHunterDistrict(gs: GameState): DistrictId {
  return pick(gs, playerDistricts(gs).length ? playerDistricts(gs) : NAPLES);
}

void mkActor;
