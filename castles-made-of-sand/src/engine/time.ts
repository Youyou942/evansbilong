// Le temps : quatre moments par jour, la nuit où tout se règle, le dimanche où l'on paie.
// La partie s'arrête au soir du samedi 1er juin 2002 (jour 90) si rien ne l'a arrêtée avant.

import { BUSINESS } from "../content/businesses.ts";
import { commitDeed, spreadRumors } from "./deeds.ts";
import { hunterCheck, verificaNight } from "./don.ts";
import { dailyBusinesses, policeNight, rivalsNight, weeklyIncome } from "./economy.ts";
import { endGame } from "./endings.ts";
import { checkTriggers, pushEvent } from "./events.ts";
import { checkDeadlines } from "./jobs.ts";
import { addMoney, addRep, checkEpithets } from "./rep.ts";
import { chance } from "./rng.ts";
import { dailySquad, refreshCandidates, resolveTasks, weeklySquad } from "./squad.ts";
import type { FactionId, GameState, Phase } from "./types.ts";
import { dateLabel, isSunday, LAST_DAY, log } from "./util.ts";
import { activeMembers, FACTION_NAME, RIVALS, updateLocations } from "./world.ts";

function over(gs: GameState): boolean {
  return gs.mode.kind === "end";
}

export function sleeping(gs: GameState): boolean {
  return Number(gs.flags.sleepUntil ?? 0) > gs.day;
}

/** Passe au moment suivant. La nuit, le monde avance sans toi. */
export function advancePhase(gs: GameState): void {
  gs.spend = false;
  if (over(gs)) return;
  if (gs.phase < 3) {
    gs.phase = (gs.phase + 1) as Phase;
    phaseStart(gs);
    return;
  }
  night(gs);
  if (over(gs)) return;
  if (gs.day >= LAST_DAY) {
    timeEnding(gs);
    return;
  }
  gs.day += 1;
  gs.phase = 0;
  morning(gs);
  if (over(gs)) return;
  phaseStart(gs);
}

export function phaseStart(gs: GameState): void {
  updateLocations(gs);
  if (over(gs)) return;
  if (isSunday(gs.day) && gs.phase === 2 && gs.flags.weekDone !== gs.day) {
    gs.flags.weekDone = gs.day;
    weekly(gs);
  }
  const hidden = gs.flags.hiddenNight === gs.day && gs.phase >= 2;
  if (!hidden) hunterCheck(gs);
  checkTriggers(gs);
}

// ---------------------------------------------------------------- la nuit

function night(gs: GameState): void {
  resolveTasks(gs);
  spreadRumors(gs);
  rivalsNight(gs);
  checkPromises(gs);
  policeNight(gs);
  verificaNight(gs);
  dailyBusinesses(gs);
  heal(gs);
  checkEpithets(gs);
  if (isSunday(gs.day)) weeklySquad(gs);
}

function heal(gs: GameState): void {
  const p = gs.player;
  // Une nuit referme une blessure légère ; une blessure grave en demande deux.
  const need = p.ferite >= 3 ? 2 : 1;
  if (p.ferite > 0 && gs.day - p.lastHeal >= need) {
    p.ferite -= 1;
    p.lastHeal = gs.day;
    log(gs, "gain", p.ferite ? "Tes blessures se referment un peu." : "Tu es guéri.");
  } else if (p.ferite === 0) p.lastHeal = gs.day;
  for (const m of activeMembers(gs)) {
    if (m.ferite > 0 && m.ferite < 4 && chance(gs, m.task?.kind === "riposo" ? 0.6 : 0.25)) m.ferite -= 1;
  }
}

/** Une parole donnée se tient ou se brise. */
function checkPromises(gs: GameState): void {
  for (const pr of gs.player.promises) {
    if (pr.kept !== undefined) continue;
    if (pr.to.startsWith("b:")) {
      const id = pr.to.slice(2);
      const b = gs.businesses[id];
      const def = BUSINESS[id];
      if (!b || !def) continue;
      const broken = b.damaged >= 3 || b.protector !== "player";
      if (broken) {
        pr.kept = false;
        commitDeed(gs, { kind: "parola_rotta", text: `manqué à ta parole envers ${def.owner}`, district: def.district, witnesses: [`b:${id}`, `c:${def.district}`], public: true });
        continue;
      }
      if (gs.day >= pr.dueDay) {
        pr.kept = true;
        commitDeed(gs, { kind: "parola_tenuta", text: `tenu ta parole envers ${def.owner}`, district: def.district, witnesses: [`b:${id}`, `c:${def.district}`], public: true });
      }
    } else if (gs.day >= pr.dueDay) {
      pr.kept = true;
    }
  }
}

// ---------------------------------------------------------------- le matin

function morning(gs: GameState): void {
  log(gs, "title", dateLabel(gs.day));
  refreshCandidates(gs);
  dailySquad(gs);
  checkDeadlines(gs);
  if (gs.day % 7 === 1) addRep(gs, "paura", -2, "", true);
}

// ---------------------------------------------------------------- le dimanche soir

function weekly(gs: GameState): void {
  weeklyIncome(gs);
  // L'argent de Babà : fermer les yeux, ou travailler avec Nicola.
  const deal = Number(gs.flags.babaDeal ?? 0);
  if (deal && gs.factions.baba.alive && !gs.flags.babaExposed) {
    if (deal === 1) addMoney(gs, 1500, "l'enveloppe de Babà, pour tes yeux fermés");
    else {
      addMoney(gs, 4500, "ta part sur la cocaïne de Nicola");
      gs.player.drugDeals += 1;
      commitDeed(gs, { kind: "spaccio", text: "fait passer la cocaïne de Nicola à Chiaia", district: "chiaia", witnesses: ["nicola"], evidence: 1, quiet: true });
    }
  }
  // Les chantages rapportent, et usent la patience de ceux qui paient.
  for (const f of RIVALS) {
    if (!gs.flags[`blackmail_${f}`] || !gs.factions[f].alive) continue;
    addMoney(gs, 5000, `le silence que paient ${FACTION_NAME[f]}`);
    gs.factions[f].rel = Math.max(-100, gs.factions[f].rel - 6);
    if (gs.factions[f].rel <= -60 && chance(gs, 0.35)) {
      gs.flags[`revenge_${f as FactionId}`] = gs.day;
      log(gs, "warn", `${FACTION_NAME[f]} en ont assez de payer. Ils vont te le faire sentir.`);
    }
  }
  pushEvent(gs, "tributo");
}

// ---------------------------------------------------------------- la fin du temps

export function timeEnding(gs: GameState): void {
  const p = gs.player;
  const condemned = gs.firedEvents.condanna !== undefined && !gs.don.pardon;
  if (p.rank >= 4) endGame(gs, "consigliere");
  else if (p.rank === 3) endGame(gs, "capo");
  else if (!condemned && p.money >= 40000 && (gs.rep.rispetto >= 60 || gs.rep.paura >= 60)) endGame(gs, "re_senza_corona");
  else endGame(gs, "soldato");
}
