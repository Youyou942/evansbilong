// Territoire et argent (bible §5.8) : le pizzo, le tribut, les commerces.

import { NPC } from "../content/npcs.ts";
import { BUSINESS, BUSINESSES } from "../content/businesses.ts";
import { commitDeed } from "./deeds.ts";
import { addMoney, addRep } from "./rep.ts";
import { chance, pick, randInt } from "./rng.ts";
import type { FactionId, GameState } from "./types.ts";
import { clamp, log, money } from "./util.ts";
import { FACTION_CAPO, FACTION_NAME, myCapo, RIVALS, TRIBUTE_RATE } from "./world.ts";

/** Ce que rapporte un commerce en une semaine à son protecteur. */
export function weeklyYield(gs: GameState, id: string): number {
  const def = BUSINESS[id];
  const b = gs.businesses[id];
  if (!def || !b) return 0;
  let v = (def.base * b.prosperity) / 100;
  if (b.sentiment < -30) v *= 0.6;
  if (b.damaged > 0) v *= 0.5;
  return Math.round(v);
}

export function dailyBusinesses(gs: GameState): void {
  for (const def of BUSINESSES) {
    const b = gs.businesses[def.id];
    if (b.damaged > 0) b.damaged -= 1;
    else if (b.prosperity < 85 && !gs.flags[`ruin_${def.id}`]) b.prosperity = clamp(b.prosperity + 1, 0, 100);
    if (b.pressure > 0 && gs.day % 2 === 0) b.pressure -= 1;
  }
}

/** Dimanche soir : le pizzo tombe. Le tribut est calculé, le joueur décidera de le payer. */
export function weeklyIncome(gs: GameState): void {
  let mine = 0;
  let legit = 0;
  for (const def of BUSINESSES) {
    const b = gs.businesses[def.id];
    const y = weeklyYield(gs, def.id);
    if (b.protector === "player") {
      mine += y;
      if (b.owned) legit += Math.round(def.base * 0.4);
    } else if (gs.factions[b.protector]) {
      gs.factions[b.protector].money += y;
    }
    b.paidThisWeek = true;
  }
  if (mine > 0) addMoney(gs, mine, "l'argent de protection de la semaine");
  if (legit > 0) {
    addMoney(gs, legit, "les bénéfices de tes commerces rachetés");
    addRep(gs, "calore", -2 * Math.ceil(legit / 400), "tes affaires légales rassurent la police", true);
  }
  gs.weekIncome += mine + legit;
  const rank = gs.player.rank;
  const base = [0, 250, 700, 2000, 0][rank];
  gs.weekTributeDue = rank >= 4 ? 0 : Math.round(base + gs.weekIncome * TRIBUTE_RATE[rank]);
}

export function tributeTarget(gs: GameState): string {
  const c = myCapo(gs);
  if (c === "vertice") return "au Boss";
  const npc = FACTION_CAPO[c];
  return npc && NPC[npc] ? `à ${NPC[npc].short}` : `à ${FACTION_NAME[c]}`;
}

export function payTribute(gs: GameState, mult: number): void {
  const due = gs.weekTributeDue;
  const amount = Math.round(due * mult);
  addMoney(gs, -amount, `le tribut ${tributeTarget(gs)}`);
  if (mult >= 1.4) {
    addRep(gs, "favore", 6, "un tribut généreux");
    addRep(gs, "rispetto", 1, "", true);
  } else if (mult >= 1) {
    addRep(gs, "favore", 3, "le tribut est payé à l'heure");
  }
  gs.flags.tributeLate = 0;
  gs.weekIncome = 0;
}

export function cheatTribute(gs: GameState): void {
  const due = gs.weekTributeDue;
  const amount = Math.round(due * 0.5);
  addMoney(gs, -amount, "la moitié du tribut");
  const capo = myCapo(gs);
  const d = commitDeed(gs, {
    kind: "furto", text: "triché sur les comptes du tribut", rule: "tributo", severity: 2, witnesses: [], evidence: 1, district: gs.player.district,
    rep: { onore: -3 },
  });
  const noticed = chance(gs, 0.3 + (capo === "vertice" ? 0.2 : 0));
  if (noticed) {
    d.knownBy.push(capo === "vertice" ? "don" : `f:${capo}`);
    d.revealed.push(capo === "vertice" ? "don" : `f:${capo}`);
    log(gs, "warn", capo === "vertice" ? "Murolo recompte. Il a remarqué." : `${NPC[FACTION_CAPO[capo] ?? ""]?.short ?? "Ton capo"} recompte les billets deux fois. Il fronce les sourcils.`);
    if (capo === "vertice") addRep(gs, "sospetto", 8, "des comptes trafiqués");
    else gs.factions[capo].rel = clamp(gs.factions[capo].rel - 10, -100, 100);
  }
  gs.player.deceptions += noticed ? 0 : 1;
  gs.weekIncome = 0;
}

export function skipTribute(gs: GameState): void {
  const capo = myCapo(gs);
  commitDeed(gs, {
    kind: "furto", text: "refusé de payer le tribut", rule: "tributo", severity: 2,
    witnesses: [capo === "vertice" ? "murolo" : (FACTION_CAPO[capo] ?? "baba")], evidence: 2, district: gs.player.district,
  });
  addRep(gs, "favore", -8, "le tribut n'est pas payé");
  if (capo !== "vertice") gs.factions[capo].rel = clamp(gs.factions[capo].rel - 15, -100, 100);
  gs.flags.tributeLate = Number(gs.flags.tributeLate ?? 0) + 1;
  gs.weekIncome = 0;
}

/** Les capi rivaux étendent leur territoire et se vengent. */
export function rivalsNight(gs: GameState): void {
  for (const f of RIVALS) {
    const st = gs.factions[f];
    if (!st.alive) continue;
    // Prendre un commerce libre de temps en temps.
    if (chance(gs, 0.04 + st.ambition / 2000)) {
      const free = BUSINESSES.filter((b) => gs.businesses[b.id].protector === "none" && !gs.flags[`ruin_${b.id}`]);
      if (free.length) {
        const b = pick(gs, free);
        gs.businesses[b.id].protector = f;
        log(gs, "sys", `On dit que ${FACTION_NAME[f]} ont mis ${b.name} sous leur protection.`);
      }
    }
    // Vengeance : un rival à qui tu as fait du tort frappe un de tes commerces.
    const revenge = Number(gs.flags[`revenge_${f}`] ?? 0);
    if ((st.rel < -40 || (revenge && gs.day - revenge <= 7)) && chance(gs, 0.12)) {
      const mine = BUSINESSES.filter((b) => gs.businesses[b.id].protector === "player");
      if (mine.length) {
        const b = pick(gs, mine);
        const bs = gs.businesses[b.id];
        if (Number(gs.flags[`patrol_${b.district}`] ?? -1) === gs.day) {
          log(gs, "report", `Des hommes de ${FACTION_NAME[f].replace("les hommes de ", "")} ont rôdé autour de ${b.name}, mais tes hommes tenaient le quartier.`);
        } else {
          bs.prosperity = clamp(bs.prosperity - 20, 0, 100);
          bs.damaged = 3;
          bs.sentiment = clamp(bs.sentiment - 15, -100, 100);
          log(gs, "warn", `${b.name} a été saccagé cette nuit. ${b.owner} dit avoir reconnu ${FACTION_NAME[f]}. Ta protection n'a pas protégé.`);
          addRep(gs, "rispetto", -2, "un de tes commerces saccagé", true);
          gs.flags.lastAttackBy = f;
          gs.flags.lastAttackDay = gs.day;
        }
      }
    }
    // L'ambition du Professeur grandit.
    if (f === "pastiera") st.ambition = clamp(st.ambition + 0.3, 0, 100);
  }
}

/** La police : plus il fait chaud, plus elle frappe. */
export function policeNight(gs: GameState): void {
  const heat = gs.rep.calore;
  const protectedUntil = Number(gs.flags.espositoPaid ?? 0);
  if (heat >= 45 && chance(gs, (heat - 35) / 200)) {
    const mine = BUSINESSES.filter((b) => gs.businesses[b.id].protector === "player");
    if (protectedUntil > gs.day) {
      log(gs, "report", "Le commissaire Carbonara t'a fait prévenir : une descente se préparait. Elle n'a rien trouvé.");
    } else if (mine.length) {
      const b = pick(gs, mine);
      gs.businesses[b.id].prosperity = clamp(gs.businesses[b.id].prosperity - 10, 0, 100);
      gs.businesses[b.id].sentiment = clamp(gs.businesses[b.id].sentiment - 10, -100, 100);
      log(gs, "warn", `Descente de police chez ${b.name}. ${b.owner} a passé la nuit au commissariat, et il se demande ce que vaut ta protection.`);
    }
  }
  // L'arrestation : la police veut le chef.
  if (heat >= 75 && protectedUntil <= gs.day && chance(gs, (heat - 65) / 120)) {
    gs.events.push({ id: "arresto", data: {} });
  }
  // La chaleur retombe doucement.
  if (gs.day % 2 === 0) addRep(gs, "calore", -1, "", true);
}

export function buyPrice(id: string): number {
  return BUSINESS[id]?.price ?? 0;
}

export function sellInfoValue(gs: GameState): number {
  return 500 + randInt(gs, 0, 500);
}

export function factionLabel(f: FactionId): string {
  return FACTION_NAME[f];
}

export { money };
