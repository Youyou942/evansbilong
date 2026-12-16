// La ville : tout ce que tu peux faire quand tu n'es pas dans une scène.
// Se déplacer est gratuit ; une activité prend le moment de la journée.
// Rien n'est caché : chaque action dit ce qu'elle coûte, ce qu'elle risque, et sa chance.

import { TASK, TASKS } from "../content/backgrounds.ts";
import { BUSINESS } from "../content/businesses.ts";
import { DISTRICT, NAPLES, placeDef } from "../content/districts.ts";
import { denounce, promote, SECRET_LABEL, startFugoTalk } from "../content/events.ts";
import { NPC } from "../content/npcs.ts";
import { STAND } from "../content/stands.ts";
import { RECRUITS, TRAITS } from "../content/recruits.ts";
import { commitDeed, hotDeeds, reveal, RULE_NAME, scare, silence } from "./deeds.ts";
import { pushEvent } from "./events.ts";
import { jobActions } from "./jobs.ts";
import { buyPrice, weeklyYield } from "./economy.ts";
import { addMoney, addRep, chanceOf, gainXp, test } from "./rep.ts";
import { chance, pick, randInt } from "./rng.ts";
import { mkActor, npcActor, startScene, thug } from "./scene.ts";
import { generateCandidate, hasTrait, makeMember, recruitChance, squadLimit, taskLabel } from "./squad.ts";
import type { Choice, Deed, DistrictId, FactionId, GameState, Member, TaskKind } from "./types.ts";
import { g, isDaylight, log, money, narr, say } from "./util.ts";
import {
  activeMembers, businessesIn, districtName, FACTION_CAPO, FACTION_NAME, inEgypt, knowerName, memberById, npcsHere,
  placeFor, RANKS, relFaction, relNpc, RIVALS, streetPlace,
} from "./world.ts";

// ---------------------------------------------------------------- aides

function C(id: string, label: string, group: string, run: () => void, extra: Partial<Choice> = {}): Choice {
  return { id, label, group, run, ...extra };
}

/** Une activité : elle prend le moment de la journée. */
function A(gs: GameState, id: string, label: string, group: string, run: () => void, extra: Partial<Choice> = {}): Choice {
  return {
    id, label, group, costsPhase: true,
    run: () => {
      gs.spend = true;
      run();
    },
    ...extra,
  };
}

function open(gs: GameState, menu: string | null): void {
  gs.menu = menu;
}

/** Retenir l'endroit : Fugo préfère les lieux fermés. */
function at(gs: GameState, placeId: string): void {
  gs.flags.lastPlace = placeId;
}

const back = (gs: GameState, to: string | null = null): Choice => C("back", "← Retour", "Menu", () => open(gs, to));

function nOnce(gs: GameState, key: string): boolean {
  return Number(gs.flags[key] ?? -1) === gs.day;
}

// ---------------------------------------------------------------- point d'entrée

export function cityOptions(gs: GameState): Choice[] {
  const m = gs.menu;
  if (m) {
    const sub = menuOptions(gs, m);
    if (sub) return sub;
    gs.menu = null;
  }
  const out: Choice[] = [];
  out.push(...jobActions(gs));
  out.push(...peopleOptions(gs));
  out.push(...placeOptions(gs));
  out.push(...businessEntries(gs));
  out.push(...recruitEntries(gs));
  out.push(...streetOptions(gs));
  out.push(...standCityOptions(gs));
  out.push(...menuEntries(gs));
  out.push(...moveOptions(gs));
  out.push(...timeOptions(gs));
  return tooHurt(gs, out);
}

/** Gravement blessé, on ne part pas chercher la bagarre : il faut d'abord se soigner. */
function tooHurt(gs: GameState, list: Choice[]): Choice[] {
  if (gs.player.ferite < 3) return list;
  for (const c of list) {
    if (!c.disabled && c.costsPhase && (c.risk === "danger" || c.risk === "mortel" || c.risk === "violation")) c.disabled = "trop blessé : soigne-toi d'abord";
  }
  return list;
}

function menuOptions(gs: GameState, m: string): Choice[] | null {
  const [kind, id, extra] = m.split(":");
  switch (kind) {
    case "bande": return squadMenu(gs);
    case "mem": return memberMenu(gs, id);
    case "task": return taskTargetMenu(gs, id, extra as TaskKind);
    case "rumeurs": return rumorsMenu(gs);
    case "rum": return rumorMenu(gs, id);
    case "biz": return businessMenu(gs, id);
    case "rec": return recruitMenu(gs, id);
    case "passione": return passioneMenu(gs);
    case "taxi": return taxiMenu(gs);
    default: return null;
  }
}

function menuEntries(gs: GameState): Choice[] {
  const out: Choice[] = [];
  const n = activeMembers(gs).length;
  if (gs.members.length || gs.player.rank >= 1) out.push(C("menu:bande", `Ta bande (${n}/${squadLimit(gs)})`, "Gérer", () => {
    if (!gs.members.some((m) => m.status === "attivo" || m.status === "arrestato")) log(gs, "sys", "Personne pour l'instant. Les recrues se trouvent dans les quartiers : « Faire un tour », « Chercher des gens pour ta bande ».");
    open(gs, "bande");
  }));
  const hot = hotDeeds(gs).length;
  out.push(C("menu:rumeurs", `Ce qu'on sait de toi${hot ? ` (${hot} acte${hot > 1 ? "s" : ""} qui circule${hot > 1 ? "nt" : ""})` : ""}`, "Gérer", () => {
    autoRevealMarked(gs);
    if (!hot) log(gs, "sys", "Rien de compromettant ne circule sur toi. Pour l'instant.");
    open(gs, "rumeurs");
  }));
  out.push(C("menu:passione", "Passione : la famille, le Boss", "Gérer", () => open(gs, "passione")));
  return out;
}

// ---------------------------------------------------------------- se déplacer, attendre

function moveOptions(gs: GameState): Choice[] {
  const out: Choice[] = [];
  const here = gs.player.district;
  if (inEgypt(gs)) {
    for (const d of DISTRICT[here].neighbors) out.push(C(`go:${d}`, `Aller à ${districtName(d)}`, "Aller à…", () => move(gs, d)));
    return out;
  }
  for (const d of DISTRICT[here].neighbors) {
    out.push(C(`go:${d}`, `${districtName(d)}${gs.don.murolo.includes(d) ? " (cartes de Murolo)" : ""}`, "Aller à…", () => move(gs, d)));
  }
  out.push(C("menu:taxi", "Ailleurs en taxi (15 €)…", "Aller à…", () => open(gs, "taxi")));
  return out;
}

function taxiMenu(gs: GameState): Choice[] {
  const here = gs.player.district;
  const out: Choice[] = [];
  for (const d of NAPLES) {
    if (d === here || DISTRICT[here].neighbors.includes(d)) continue;
    out.push(C(`taxi:${d}`, districtName(d), "Taxi", () => {
      addMoney(gs, -15, "le taxi", true);
      open(gs, null);
      move(gs, d);
    }, { disabled: gs.player.money < 15 ? "pas 15 €" : undefined }));
  }
  out.push(back(gs));
  return out;
}

function move(gs: GameState, d: DistrictId): void {
  gs.player.district = d;
  gs.flags.lastPlace = "";
  narr(gs, `${DISTRICT[d].name}. ${DISTRICT[d].desc}`);
}

function timeOptions(gs: GameState): Choice[] {
  const out: Choice[] = [];
  out.push(A(gs, "wait", "Laisser passer le moment", "Temps", () => {
    if (gs.player.spirito < 10) gs.player.spirito += 1;
  }, { hint: "rien ne se passe ; la nuit, tes hommes travaillent" }));
  if (gs.phase >= 2) {
    out.push(C("sleep", "Rentrer dormir jusqu'au matin", "Temps", () => {
      gs.spend = true;
      gs.flags.sleepUntil = gs.day + 1;
      gs.flags.lastPlace = "";
      if (gs.player.spirito < 10) gs.player.spirito = Math.min(10, gs.player.spirito + 2);
    }, { costsPhase: true, hint: "la nuit passe ; tu récupères" }));
  }
  return out;
}

// ---------------------------------------------------------------- les gens ici

function peopleOptions(gs: GameState): Choice[] {
  const out: Choice[] = [];
  for (const id of npcsHere(gs)) {
    const d = NPC[id];
    if (!d || d.talk <= 0) continue;
    if (id === "fugo" && gs.don.fugo === "verifica") {
      out.push(A(gs, "talk:fugo", "Aller parler à Fugo", "Ici", () => startFugoTalk(gs), { risk: "danger", hint: "il enquête sur toi" }));
      continue;
    }
    if (id === "sheila") continue;
    const st = gs.npcs[id];
    const mood = st.rel >= 40 ? "amical" : st.rel <= -40 ? "hostile" : st.rel <= -10 ? "méfiant" : "";
    out.push(C(`talk:${id}`, `Parler à ${d.short}${mood ? ` (${mood})` : ""}`, "Ici", () => {
      at(gs, d.place ?? "");
      const pl = d.place ? placeFor(gs, d.place) : streetPlace(gs, gs.player.district);
      const actor = npcActor(gs, id, "neutral");
      startScene(gs, {
        kind: "talk",
        title: d.short,
        place: pl,
        actors: [actor],
        goal: "chat",
        intro: d.greet ? pick(gs, d.greet) : `${d.name}, ${d.role}.`,
        data: { noPersuade: true },
      });
    }, { hint: d.role }));
  }
  return out;
}

// ---------------------------------------------------------------- les lieux et leurs services

function placeOptions(gs: GameState): Choice[] {
  const out: Choice[] = [];
  const dist = DISTRICT[gs.player.district];
  const p = gs.player;
  for (const pl of dist.places) {
    for (const sv of pl.services) {
      switch (sv) {
        case "trattoria":
          out.push(A(gs, `place:${pl.id}:mangiare`, `Dîner à ${pl.name} (20 €)`, "Lieux", () => {
            at(gs, pl.id);
            addMoney(gs, -20, "le dîner", true);
            p.spirito = Math.min(10, p.spirito + 2);
            narr(gs, pick(gs, ["Des pâtes aux palourdes, un verre de vin rouge. Les conversations s'arrêtent quand tu entres, puis reprennent.", "Genovese, vin rouge, et la radio qui annonce que Naples a perdu."]));
            if (chance(gs, 0.3)) {
              const d = hotDeeds(gs).find((x) => x.district === gs.player.district);
              if (d) { const r = reveal(gs, d, 1); if (r.length) log(gs, "sys", `À la table d'à côté, ${knowerName(gs, r[0])} parle de toi : tu as ${d.text}.`); }
            }
          }, { disabled: p.money < 20 ? "pas 20 €" : undefined, hint: "le moral remonte ; on entend des choses" }));
          break;
        case "bar":
          out.push(A(gs, `place:${pl.id}:caffe`, `Un café au comptoir de ${pl.name}`, "Lieux", () => {
            at(gs, pl.id);
            addMoney(gs, -2, "", true);
            p.spirito = Math.min(10, p.spirito + 1);
            const d = hotDeeds(gs)[0];
            if (d && chance(gs, 0.6)) {
              const r = reveal(gs, d, 2);
              log(gs, "sys", r.length ? `Au comptoir, on parle de toi : tu as ${d.text}. ${r.map((k) => knowerName(gs, k)).join(" et ")} le savent.` : "On parle de toi au comptoir, mais rien que tu ne saches.");
            } else {
              const f = pick(gs, RIVALS);
              log(gs, "sys", `Au comptoir : ${FACTION_NAME[f]} ${gs.factions[f].rel < -20 ? "parlent mal de toi" : "ont d'autres soucis que toi"}. ${gs.factions[f].alive ? "" : "Et leur capo n'est plus là."}`);
            }
          }, { hint: "écouter les bruits qui courent" }));
          break;
        case "biblioteca":
          out.push(A(gs, `place:${pl.id}:studiare`, `Étudier à ${pl.name}`, "Lieux", () => {
            at(gs, pl.id);
            gainXp(gs, "astuzia", 3);
            narr(gs, "Des heures sur des livres de droit, d'histoire, de comptabilité. Ce que sait un avocat, un mafieux doit le savoir mieux.");
          }, { hint: "expérience : Ruse" }));
          break;
        case "palestra":
          out.push(A(gs, `place:${pl.id}:allenarsi`, "T'entraîner à la salle de boxe Vesuvio (10 €)", "Lieux", () => {
            at(gs, pl.id);
            addMoney(gs, -10, "", true);
            gainXp(gs, "forza", 3);
            narr(gs, "Sac de sable, corde, sueur. Un vieux boxeur te corrige ta garde.");
          }, { hint: "expérience : Force", disabled: p.money < 10 ? "pas 10 €" : undefined }));
          out.push(A(gs, `place:${pl.id}:ring`, "Monter sur le ring (mise 200 €)", "Lieux", () => {
            at(gs, pl.id);
            addMoney(gs, -200, "la mise", true);
            const lvl = Math.min(5, 2 + Math.floor(gs.rep.rispetto / 25));
            const boxer = thug(pick(gs, ["Martello", "Pugno", "Ferro", "Arrabbiata"]), "m", lvl, 2, { morale: 90, vt: "", ai: "teppista" });
            startScene(gs, {
              kind: "fight", title: "Le ring", place: placeFor(gs, pl.id), actors: [boxer], goal: "ring", allies: false,
              data: { noDeeds: true, noShame: true, handledDefeat: true, purse: 500 },
              intro: "Des cris, des billets qui changent de main. En face, un type qui a déjà cassé des nez.",
            });
          }, { risk: "danger", disabled: p.money < 200 ? "pas 200 €" : p.ferite >= 2 ? "tu es trop blessé" : undefined, hint: "gagne 500 € et du respect ; perds ta mise et tes dents" }));
          break;
        case "chiesa":
          out.push(A(gs, `place:${pl.id}:pregare`, `Allumer un cierge à ${pl.name}`, "Lieux", () => {
            at(gs, pl.id);
            p.spirito = Math.min(10, p.spirito + 3);
            narr(gs, "La flamme tremble. Pour qui pries-tu ? Pour toi, ou pour ceux que tu as croisés ?");
          }, { hint: "le moral remonte" }));
          out.push(A(gs, `place:${pl.id}:donare`, "Donner à la paroisse pour les pauvres (300 €)", "Lieux", () => {
            at(gs, pl.id);
            addMoney(gs, -300, "pour les pauvres de la Sanità");
            commitDeed(gs, { kind: "generosita", text: "donné aux pauvres de la Sanità", district: gs.player.district, witnesses: ["raffaele", `c:${gs.player.district}`], public: true });
            relNpc(gs, "raffaele", 6);
          }, { disabled: p.money < 300 ? "pas 300 €" : undefined, hint: "honneur, et le quartier le saura" }));
          break;
        case "medico": {
          const cost = 300;
          if (p.ferite > 0) {
            out.push(A(gs, `place:${pl.id}:curarsi`, `Te faire soigner par le docteur Grappa (${cost} €)`, "Lieux", () => {
              at(gs, pl.id);
              addMoney(gs, -cost, "le docteur Grappa");
              p.ferite = Math.max(0, p.ferite - 2);
              p.lastHeal = gs.day;
              narr(gs, "Il recoud sans poser de questions. « Évitez les escaliers. Et les gens. »");
            }, { disabled: p.money < cost ? `pas ${cost} €` : undefined, hint: "deux blessures en moins, et pas de rapport à la police" }));
          }
          const hurt = activeMembers(gs).filter((m) => m.ferite > 0);
          if (hurt.length) {
            const total = hurt.length * 200;
            out.push(A(gs, `place:${pl.id}:curare_banda`, `Faire soigner tes hommes (${money(total)})`, "Lieux", () => {
              at(gs, pl.id);
              addMoney(gs, -total, "les soins de ta bande");
              for (const m of hurt) {
                m.ferite = Math.max(0, m.ferite - 1);
                m.lealta = Math.min(100, m.lealta + 3);
              }
              narr(gs, "Grappa soigne tes hommes un par un. Ils s'en souviendront.");
            }, { disabled: p.money < total ? "pas assez d'argent" : undefined, hint: "une blessure chacun, et un peu de loyauté" }));
          }
          break;
        }
        case "molo":
          out.push(C(`place:${pl.id}:partire`, "Prendre le ferry et quitter Naples", "Lieux", () => pushEvent(gs, "esilio_conferma"), { risk: "danger", hint: "une fin possible" }));
          break;
        case "casino":
          if (!isDaylight(gs.phase)) {
            out.push(A(gs, `place:${pl.id}:giocare`, "Jouer au Club Riviera (mise 500 €)", "Lieux", () => gamble(gs, pl.id, 500), { disabled: p.money < 500 ? "pas 500 €" : undefined, chance: 45, hint: "double ou rien" }));
            out.push(A(gs, `place:${pl.id}:giocare_forte`, "Jouer gros (mise 3 000 €)", "Lieux", () => gamble(gs, pl.id, 3000), { disabled: p.money < 3000 ? "pas 3 000 €" : undefined, chance: 45, hint: "on te remarque" }));
          }
          break;
        case "banca":
          out.push(...bankOptions(gs, pl.id));
          break;
        case "magazzino":
          out.push(...warehouseOptions(gs, pl.id));
          break;
        case "sotterranei":
          out.push(C(`place:${pl.id}:nascondersi`, "Te terrer dans les souterrains jusqu'au matin", "Lieux", () => {
            at(gs, pl.id);
            gs.spend = true;
            gs.flags.sleepUntil = gs.day + 1;
            gs.flags.hiddenNight = gs.day;
            p.spirito = Math.max(0, p.spirito - 2);
            narr(gs, "Les citernes grecques, l'humidité, le noir. Personne ne te trouvera ici. Personne ne te verra non plus.");
          }, { costsPhase: true, hint: "personne ne te trouve cette nuit ; le moral baisse" }));
          break;
        default:
          break;
      }
    }
  }
  return out;
}

function gamble(gs: GameState, placeId: string, stake: number): void {
  at(gs, placeId);
  const p = gs.player;
  if (chance(gs, 0.45)) {
    addMoney(gs, stake, "la roulette");
    if (stake >= 3000) addRep(gs, "rispetto", 1, "on t'a vu gagner gros");
  } else addMoney(gs, -stake, "la roulette");
  if (stake >= 3000 && !gs.flags.profNoticed) {
    gs.flags.profNoticed = true;
    log(gs, "sys", "Un homme en costume gris t'observe depuis le bar. Les gens du Professeur remarquent ceux qui jouent gros.");
    relFaction(gs, "pastiera", 3);
  }
  if (stake >= 3000 && gs.player.stand === "every_breath" && !gs.secrets.esposito_debiti.known && chance(gs, 0.5)) {
    gs.secrets.esposito_debiti.known = true;
    log(gs, "sys", "À une table voisine, un souffle que tu connais : le commissaire Carbonara. Il perd, et il signe des reconnaissances de dette au Club du Professeur.");
  }
  void p;
}

function bankOptions(gs: GameState, placeId: string): Choice[] {
  const out: Choice[] = [];
  const scouted = !!gs.flags.bankScouted;
  out.push(A(gs, `place:${placeId}:repérer`, "Repérer la Banque du Midi", "Lieux", () => {
    at(gs, placeId);
    const pc = chanceOf(gs, "astuzia", 20);
    if (test(gs, "astuzia", pc).ok) {
      gs.flags.bankScouted = true;
      narr(gs, "Deux gardes, un coffre à retardement, la relève à 18 h. Et une porte de service qui ferme mal.");
    } else narr(gs, "Un garde te regarde trop longtemps. Tu ressors sans rien apprendre.");
  }, { chance: chanceOf(gs, "astuzia", 20), hint: scouted ? "déjà fait" : "nécessaire avant un braquage", disabled: scouted ? "déjà repérée" : undefined }));
  if (scouted && !gs.flags.bankDone) {
    const crew = activeMembers(gs).filter((m) => m.task?.kind === "scorta").length;
    const it = gs.player.stand === "invisible_touch";
    out.push(A(gs, `place:${placeId}:rapina`, "Braquer la banque", "Lieux", () => {
      at(gs, placeId);
      const guards = [thug("Le garde Baccalà", "m", 3, 2, { armed: "pistola", vt: "polizia", lethal: true, ai: "sicario" }), thug("Le garde Mele", "m", 3, 2, { armed: "pistola", vt: "polizia", lethal: true, ai: "sicario" })];
      startScene(gs, {
        kind: "fight", title: "Le braquage", place: placeFor(gs, placeId), actors: it ? guards.slice(0, 1) : guards, goal: "banca",
        data: { selfDefense: false, deathEnding: "morte_in_strada" },
        intro: it ? "Personne ne remarque que tu es entré. Le coffre, lui, il faut encore l'ouvrir — et un garde fait sa ronde." : "« Tout le monde à terre ! » Les clients se jettent au sol. Les gardes, eux, dégainent.",
      });
    }, { risk: "mortel", hint: `${crew ? `${crew} homme(s) avec toi ; ` : "seul ; "}15 000 à 30 000 € ; la police va s'enflammer` }));
  }
  return out;
}

function warehouseOptions(gs: GameState, placeId: string): Choice[] {
  const out: Choice[] = [];
  const d = gs.player.district;
  const f: FactionId = d === "porto" ? "limoncello" : "struffoli";
  if (!gs.factions[f]?.alive || isDaylight(gs.phase)) return out;
  out.push(A(gs, `place:${placeId}:rubare`, `Voler dans l'entrepôt de ${capoName(f)}`, "Lieux", () => {
    at(gs, placeId);
    const pc = chanceOf(gs, "astuzia", 25, gs.player.stand === "invisible_touch" ? 30 : 0);
    if (test(gs, "astuzia", pc).ok) {
      const gain = randInt(gs, 1500, 4000);
      addMoney(gs, gain, "des caisses revendues");
      commitDeed(gs, { kind: "furto", text: `volé dans l'entrepôt de ${FACTION_NAME[f]}`, district: d, rule: "fedelta", severity: 2, victimType: "criminale", witnesses: [], evidence: 1 });
      relFaction(gs, f, -6);
    } else {
      const g1 = thug("Un gardien", "m", 3, 2, { lethal: false });
      const g2 = thug("Un docker", "m", 3, 1, { lethal: false });
      startScene(gs, {
        kind: "fight", title: "Pris la main dans la caisse", place: placeFor(gs, placeId), actors: [g1, g2], goal: "sfida",
        data: { selfDefense: true },
        intro: "Une lampe torche dans la figure. « Qu'est-ce que tu fous là, toi ? »",
      });
      relFaction(gs, f, -12);
    }
  }, { risk: "violation", chance: chanceOf(gs, "astuzia", 25, gs.player.stand === "invisible_touch" ? 30 : 0), hint: "voler un capo de la famille : 1 500 à 4 000 €" }));
  return out;
}

// ---------------------------------------------------------------- les commerces

function bizStatus(gs: GameState, id: string): string {
  const b = gs.businesses[id];
  const who = b.protector === "player" ? "à toi" : b.protector === "none" ? "sans protection" : `protégé par ${capoName(b.protector)}`;
  const mood = b.protector === "player" ? (b.sentiment >= 30 ? ", content" : b.sentiment <= -30 ? ", te déteste" : "") : "";
  const dmg = b.damaged > 0 ? ", saccagé" : "";
  return `${who}${mood}${dmg}`;
}

function businessEntries(gs: GameState): Choice[] {
  if (inEgypt(gs)) return [];
  return businessesIn(gs.player.district).map((id) => C(`biz:${id}`, `${BUSINESS[id].name} — ${bizStatus(gs, id)}`, "Commerces", () => {
    const def = BUSINESS[id];
    const b = gs.businesses[id];
    log(gs, "sys", `${def.name} : ${def.desc} Protection : ${bizStatus(gs, id)}. Rapport : ${money(weeklyYield(gs, id))} par semaine. Prospérité ${b.prosperity}/100.`);
    open(gs, `biz:${id}`);
  }));
}

function businessMenu(gs: GameState, id: string): Choice[] | null {
  const def = BUSINESS[id];
  const b = gs.businesses[id];
  if (!def || !b) return null;
  if (def.district !== gs.player.district) return null;
  const out: Choice[] = [];
  const p = gs.player;
  const G = def.name;
  const owner = mkActor({ id: `b:${id}`, name: def.owner, sex: def.ownerSex, side: "neutral", forza: 1, astuzia: 2, carisma: 2, sangue: def.poor ? 1 : 2, ai: "civile", vt: "civile", resist: 45 + (def.rich ? 20 : 0) - Math.round(gs.rep.rispetto / 5) - Math.round(gs.rep.paura / 6) });
  const talk = (title: string, goal: string, data: Record<string, string | number | boolean>, intro: string) => {
    at(gs, id);
    open(gs, null);
    startScene(gs, { kind: "talk", title, place: placeFor(gs, gs.player.district === "toledo" ? "via_toledo" : DISTRICT[gs.player.district].places[0].id), actors: [owner], goal, data: { biz: id, ...data }, intro });
  };
  if (b.protector === "none") {
    out.push(A(gs, `biz:${id}:proteggere`, `Proposer ta protection à ${def.owner}`, G, () => talk(G, "protezione", {}, `${def.owner} te regarde arriver. ${def.poor ? "On voit que l'argent manque ici." : "La boutique marche bien."}`), {
      disabled: p.rank < 1 ? "il faut être Soldat pour avoir des commerces" : undefined,
      hint: "le convaincre ; le menacer marche aussi, mais ça se saura",
    }));
  } else if (b.protector === "player") {
    out.push(A(gs, `biz:${id}:visitare`, "Passer voir, écouter ses soucis", G, () => {
      at(gs, id);
      b.sentiment = Math.min(100, b.sentiment + 6);
      if (b.damaged > 0) narr(gs, `${def.owner} te montre la vitrine cassée. « C'est pour ça que je paie ? »`);
      else narr(gs, pick(gs, [`${def.owner} t'offre un café. « Tout va bien, grâce à vous. »`, `${def.owner} parle de ses enfants, de ses dettes, du prix de la farine.`]));
      p.protections += 1;
    }, { hint: "il t'apprécie davantage" }));
    out.push(A(gs, `biz:${id}:spremere`, `Presser ${def.owner} (+${money(Math.round(weeklyYield(gs, id) * 0.8))} tout de suite)`, G, () => {
      at(gs, id);
      const v = Math.round(weeklyYield(gs, id) * 0.8);
      addMoney(gs, v, `${def.owner} paie plus que prévu`);
      b.pressure += 2;
      b.sentiment = Math.max(-100, b.sentiment - 20);
      if (def.poor || b.pressure >= 5) {
        b.prosperity = Math.max(0, b.prosperity - 25);
        commitDeed(gs, { kind: "racket", text: `saigné ${def.owner} à blanc`, district: def.district, rule: def.poor ? "innocenti" : undefined, severity: def.poor ? 3 : 1, victimType: "civile", witnesses: [`b:${id}`, `c:${def.district}`], evidence: 0 });
        if (b.prosperity <= 10) {
          gs.flags[`ruin_${id}`] = true;
          b.protector = "none";
          log(gs, "warn", `${def.name} ferme. ${def.owner} n'a plus rien.`);
        }
      } else commitDeed(gs, { kind: "racket", text: `serré la vis à ${def.owner}`, district: def.district, victimType: "civile", witnesses: [`b:${id}`], evidence: 0, quiet: true });
    }, { risk: def.poor ? "violation" : "", hint: def.poor ? "un commerce pauvre : le ruiner, c'est s'en prendre aux innocents" : "il t'aimera moins ; trop de pression le ruine" }));
    out.push(A(gs, `biz:${id}:aiutare`, `Aider ${def.owner} (500 €)`, G, () => {
      at(gs, id);
      addMoney(gs, -500, `un coup de main à ${def.owner}`);
      b.prosperity = Math.min(100, b.prosperity + 15);
      b.sentiment = Math.min(100, b.sentiment + 25);
      b.damaged = 0;
      p.gifts += 1;
      commitDeed(gs, { kind: "generosita", text: `aidé ${def.owner} à remettre ${def.name} sur pied`, district: def.district, witnesses: [`b:${id}`, `c:${def.district}`], public: true });
    }, { disabled: p.money < 500 ? "pas 500 €" : undefined, hint: "prospérité et gratitude ; ça se saura en bien" }));
    if (!b.owned) {
      const price = buyPrice(id);
      out.push(A(gs, `biz:${id}:comprare`, `Racheter ${def.name} (${money(price)})`, G, () => {
        at(gs, id);
        addMoney(gs, -price, `le rachat de ${def.name}`);
        b.owned = true;
        b.sentiment = Math.min(100, b.sentiment + 10);
        log(gs, "gain", `${def.name} t'appartient : une façade honnête, des bénéfices propres, et la police te regarde un peu moins.`);
      }, { disabled: p.money < price ? "pas assez d'argent" : undefined, hint: "bénéfices légaux chaque semaine ; la chaleur baisse" }));
    }
    out.push(A(gs, `biz:${id}:lasciare`, "Lâcher ce commerce", G, () => {
      b.protector = "none";
      log(gs, "sys", `${def.name} n'est plus sous ta protection.`);
    }, { hint: "il ne paiera plus ; un autre le prendra" }));
  } else {
    const rival = b.protector;
    const capo = capoName(rival);
    out.push(A(gs, `biz:${id}:prendere`, `Convaincre ${def.owner} de passer sous ta protection`, G, () => talk(G, "protezione", { rival }, `${def.owner} baisse la voix. « Je paie déjà ${capo}. Vous le savez. »`), {
      risk: "danger", disabled: p.rank < 1 ? "il faut être Soldat" : undefined,
      hint: `prendre un client à ${capo} : ce n'est pas contre le code, mais il se vengera, et le Boss compte ta puissance`,
    }));
    out.push(A(gs, `biz:${id}:sabotare`, "Saccager la boutique, de nuit", G, () => {
      at(gs, id);
      b.prosperity = Math.max(0, b.prosperity - 25);
      b.damaged = 4;
      b.sentiment = Math.max(-100, b.sentiment - 20);
      commitDeed(gs, { kind: "sabotaggio", text: `saccagé ${def.name}, protégé par ${capo}`, district: def.district, rule: "fedelta", severity: 2, victimType: "civile", witnesses: isDaylight(gs.phase) ? [`c:${def.district}`, `b:${id}`] : [], evidence: 1 });
      relFaction(gs, rival, -15);
      narr(gs, "Vitres, étagères, caisse. En dix minutes, c'est fini.");
    }, { risk: "violation", disabled: isDaylight(gs.phase) ? "attends la nuit" : undefined, hint: `affaiblir ${capo} ; si ça se sait, c'est la guerre` }));
  }
  if (!isDaylight(gs.phase) && b.protector !== "player") {
    out.push(A(gs, `biz:${id}:rapinare`, "Braquer la caisse", G, () => {
      at(gs, id);
      const gain = Math.round(def.base * 0.6 + randInt(gs, 100, 600));
      addMoney(gs, gain, `la caisse de ${def.name}`);
      commitDeed(gs, { kind: "rapina", text: `braqué ${def.name}`, district: def.district, victimType: "civile", witnesses: [`b:${id}`], evidence: 1, rule: def.poor ? "innocenti" : undefined, severity: def.poor ? 3 : 2 });
      b.prosperity = Math.max(0, b.prosperity - 10);
      if (b.protector !== "none") relFaction(gs, b.protector, -8);
    }, { risk: "violation", hint: def.poor ? "voler les pauvres" : "de l'argent tout de suite ; la police et le protecteur le sauront" }));
  }
  out.push(back(gs));
  return out;
}

// ---------------------------------------------------------------- les recrues

function recruitEntries(gs: GameState): Choice[] {
  return gs.candidates
    .filter((c) => c.district === gs.player.district)
    .map((c) => C(`rec:${c.id}`, `${c.name}${c.stand ? " (manieur de Stand ?)" : ""} — cherche du travail`, "Recrues", () => {
      const r = RECRUITS.find((x) => x.id === c.id);
      narr(gs, `${c.name}. ${c.bio}`);
      if (r) say(gs, c.name, r.pitch);
      open(gs, `rec:${c.id}`);
    }));
}

function recruitMenu(gs: GameState, id: string): Choice[] | null {
  const c = gs.candidates.find((x) => x.id === id);
  if (!c || c.district !== gs.player.district) return null;
  const out: Choice[] = [];
  const full = activeMembers(gs).length >= squadLimit(gs);
  const why = gs.player.rank < 1 ? "il faut être Soldat pour avoir des hommes" : full ? `ta bande est pleine (${squadLimit(gs)} au rang de ${RANKS[gs.player.rank]})` : gs.rep.rispetto < c.minRispetto ? `${g(c.sex, "il", "elle")} veut un chef respecté (Respect ${c.minRispetto})` : undefined;
  const pc = recruitChance(gs, c, false);
  const pg = recruitChance(gs, c, true);
  const gen = Math.round(c.askPay * 1.5);
  out.push(A(gs, `rec:${id}:offrire`, `Lui proposer ${money(c.askPay)} par semaine`, c.name, () => tryRecruit(gs, c.id, c.askPay, false), { chance: pc, disabled: why }));
  out.push(A(gs, `rec:${id}:generoso`, `Lui proposer ${money(gen)} par semaine`, c.name, () => tryRecruit(gs, c.id, gen, true), { chance: pg, disabled: why, hint: "plus loyal dès le départ" }));
  if (gs.player.stand === "every_breath") {
    out.push(C(`rec:${id}:ascoltare`, "Écouter son souffle", c.name, () => {
      const hints: string[] = [];
      if (c.ambizione > 60) hints.push("une ambition qui brûle");
      if (c.codice > 30) hints.push("des principes : la drogue et les innocents, très peu pour lui");
      if (c.codice < -20) hints.push("aucun scrupule");
      if (hasTrait(c, "vigliacco")) hints.push("de la peur, beaucoup");
      if (hasTrait(c, "chiacchierone")) hints.push("une langue qui ne tient pas en place");
      log(gs, "sys", `Every Breath You Take : ${hints.length ? hints.join(" ; ") : "rien de particulier, un souffle calme"}.`);
    }, { hint: "gratuit" }));
  }
  out.push(C(`rec:${id}:caratteristiche`, "Le jauger", c.name, () => {
    log(gs, "sys", `${c.name} — Force ${c.forza}, Ruse ${c.astuzia}, Charisme ${c.carisma}${c.traits.length ? ` ; ${traitNames(c.traits)}` : ""}. Demande ${money(c.askPay)} par semaine.`);
  }));
  out.push(back(gs));
  return out;
}

function tryRecruit(gs: GameState, id: string, pay: number, generous: boolean): void {
  const c = gs.candidates.find((x) => x.id === id);
  if (!c) return;
  open(gs, null);
  const pc = recruitChance(gs, c, generous);
  if (chance(gs, pc / 100)) {
    const m = makeMember(gs, c, pay);
    log(gs, "gain", `${m.name} entre dans ta bande pour ${money(pay)} par semaine.`);
    for (const o of activeMembers(gs)) if (o.id !== m.id) o.lealta = Math.min(100, o.lealta + 1);
  } else {
    say(gs, c.name, pick(gs, ["« Je vais réfléchir. »", "« Pas maintenant. »", "« On verra quand tu seras quelqu'un. »"]));
    c.until = Math.min(c.until, gs.day + 2);
  }
}

// ---------------------------------------------------------------- la bande

function squadMenu(gs: GameState): Choice[] {
  const out: Choice[] = [];
  const list = gs.members.filter((m) => m.status === "attivo" || m.status === "arrestato");
  for (const m of list) {
    const st = m.status === "arrestato" ? " — en prison" : ` — ${taskLabel(m)}`;
    out.push(C(`mem:${m.id}`, `${m.name}${m.sworn ? " ✠" : ""}${st} (loyauté ${m.lealta}${m.ferite ? `, blessé ${m.ferite}` : ""})`, "Ta bande", () => {
      log(gs, "sys", `${m.name} — Force ${m.forza}, Ruse ${m.astuzia}, Charisme ${m.carisma}. ${traitNames(m.traits) || "sans signe particulier"}. Loyauté ${m.lealta}, ambition ${m.ambizione}. Payé ${money(m.pay)}/sem.${m.stand ? ` Stand : ${STAND[m.stand]?.name ?? m.stand}.` : ""} ${m.bio}`);
      open(gs, `mem:${m.id}`);
    }));
  }
  if (list.length) {
    const payroll = list.filter((m) => m.status === "attivo").reduce((n, m) => n + m.pay, 0);
    out.push(C("bande:info", `Paie de la semaine : ${money(payroll)}`, "Ta bande", () => log(gs, "sys", `Chaque dimanche, tu paies ${money(payroll)}. Un homme mal payé devient un homme dangereux.`)));
    if (gs.player.rank >= 1) {
      out.push(A(gs, "bande:festa", "Offrir une fête à ta bande (100 € par tête)", "Ta bande", () => {
        const cost = 100 * activeMembers(gs).length;
        addMoney(gs, -cost, "la fête");
        for (const m of activeMembers(gs)) m.lealta = Math.min(100, m.lealta + 6);
        narr(gs, "Pizza fritta, vin, chansons de Nino D'Angelo. Ce soir, personne ne pense à trahir.");
      }, { disabled: gs.player.money < 100 * activeMembers(gs).length ? "pas assez d'argent" : undefined, hint: "+6 de loyauté pour tous" }));
    }
  }
  out.push(back(gs));
  return out;
}

function memberMenu(gs: GameState, id: string): Choice[] | null {
  const m = memberById(gs, id);
  if (!m || (m.status !== "attivo" && m.status !== "arrestato")) return null;
  const out: Choice[] = [];
  const G = m.name;
  if (m.status === "arrestato") {
    out.push(A(gs, `mem:${id}:avvocato`, "Lui payer un avocat (1 500 €)", G, () => {
      addMoney(gs, -1500, "l'avocat");
      gs.flags[`jail_${m.id}`] = gs.day + 1;
      m.lealta = Math.min(100, m.lealta + 15);
      log(gs, "gain", `${m.name} sortira demain. Il n'oubliera pas.`);
    }, { disabled: gs.player.money < 1500 ? "pas 1 500 €" : undefined, hint: "il sort ; sa loyauté monte" }));
    out.push(back(gs, "bande"));
    return out;
  }
  for (const t of TASKS) {
    if (t.id === m.task?.kind && t.needs === "none") continue;
    const refuse = t.illegal && (m.codice > 30 || hasTrait(m, "pio")) ? "il refuse : pas de drogue" : undefined;
    out.push(C(`mem:${id}:t:${t.id}`, `${t.name} — ${t.desc}`, "Tâche de nuit", () => {
      if (t.needs === "none") {
        m.task = { kind: t.id };
        log(gs, "sys", `${m.name} : ${taskLabel(m)}.`);
        open(gs, `mem:${id}`);
      } else open(gs, `task:${id}:${t.id}`);
    }, { risk: t.illegal ? "violation" : t.risky ? "danger" : "", disabled: refuse ?? (t.needs === "deed" && !hotDeeds(gs).length ? "rien à nettoyer" : undefined) }));
  }
  out.push(C(`mem:${id}:aumento`, `Augmenter sa paie de 50 € (${money(m.pay + 50)})`, "Lui", () => {
    m.pay += 50;
    m.lealta = Math.min(100, m.lealta + 5);
    log(gs, "gain", `${m.name} apprécie.`);
  }));
  out.push(C(`mem:${id}:premio`, "Lui donner une prime (300 €)", "Lui", () => {
    addMoney(gs, -300, `une prime pour ${m.name}`);
    m.lealta = Math.min(100, m.lealta + 8);
  }, { disabled: gs.player.money < 300 ? "pas 300 €" : undefined }));
  if (gs.player.stand === "brothers_in_arms" && !m.sworn) {
    const full = gs.player.brothers.length >= 3;
    out.push(A(gs, `mem:${id}:giuramento`, `Lui faire prêter le serment (Brothers in Arms)`, "Lui", () => {
      if (m.lealta < 50) {
        say(gs, m.name, "« Un serment ? Je ne suis pas sûr de vouloir mourir pour toi. »");
        m.lealta -= 3;
        return;
      }
      m.sworn = true;
      gs.player.brothers.push(m.id);
      m.lealta = Math.min(100, m.lealta + 20);
      log(gs, "gain", `${m.name} pose sa main sur la tienne. Brothers in Arms : un fil d'acier entre vous. Ta force est sa force ; sa trahison serait sa mort.`);
    }, { disabled: full ? "trois frères au plus" : undefined, hint: m.lealta < 50 ? "il hésitera (loyauté < 50)" : "fidélité scellée" }));
  }
  if (gs.player.stand === "every_breath") {
    out.push(C(`mem:${id}:ascoltare`, "Écouter son souffle", "Lui", () => {
      const danger = m.lealta < 35 || (m.ambizione > 70 && m.lealta < 55);
      log(gs, "sys", danger ? `Le souffle de ${m.name} se bloque quand il te regarde. Il te cache quelque chose.` : `${m.name} respire calmement à côté de toi. Il est à toi.`);
    }, { hint: "gratuit : sait-il trahir ?" }));
  }
  out.push(C(`mem:${id}:congedare`, "Le renvoyer", "Lui", () => {
    m.status = "partito";
    m.task = null;
    gs.player.brothers = gs.player.brothers.filter((b) => b !== m.id);
    log(gs, "sys", `${m.name} quitte la bande.${m.lealta < 30 ? " Il part en te regardant de travers. Il sait des choses." : ""}`);
    if (m.lealta < 30) for (const d of gs.deeds) if (d.knownBy.includes(`m:${m.id}`) && !d.knownBy.includes(`street:${gs.player.district}`)) d.knownBy.push(`street:${gs.player.district}`);
    open(gs, "bande");
  }, { risk: m.lealta < 30 ? "danger" : "", hint: m.lealta < 30 ? "il parlera" : "" }));
  out.push(back(gs, "bande"));
  return out;
}

function taskTargetMenu(gs: GameState, id: string, kind: TaskKind): Choice[] | null {
  const m = memberById(gs, id);
  const def = TASK[kind];
  if (!m || !def) return null;
  const out: Choice[] = [];
  const set = (task: Member["task"]) => {
    m.task = task;
    log(gs, "sys", `${m.name} : ${taskLabel(m)}.`);
    open(gs, `mem:${id}`);
  };
  if (def.needs === "district") {
    for (const d of NAPLES) out.push(C(`task:${d}`, districtName(d), def.name, () => set({ kind, district: d })));
  } else if (def.needs === "faction") {
    for (const f of RIVALS) if (gs.factions[f].alive) out.push(C(`task:${f}`, FACTION_NAME[f], def.name, () => set({ kind, target: f })));
  } else if (def.needs === "deed") {
    for (const d of hotDeeds(gs).slice(0, 8)) out.push(C(`task:${d.id}`, `Tu as ${d.text}`, def.name, () => set({ kind, target: d.id, district: d.district })));
  }
  out.push(back(gs, `mem:${id}`));
  return out;
}

// ---------------------------------------------------------------- ce qu'on sait de toi

function rumorsMenu(gs: GameState): Choice[] {
  const out: Choice[] = [];
  const list = hotDeeds(gs).slice(0, 12);
  for (const d of list) {
    const n = d.knownBy.filter((k) => k !== "player").length;
    const don = d.knownBy.includes("don") ? " · le Boss le sait" : "";
    const pol = d.knownBy.includes("police") ? " · la police le sait" : "";
    out.push(C(`rum:${d.id}`, `Tu as ${d.text} (${n} au courant${don}${pol}${d.evidence ? ` · ${d.evidence} preuve${d.evidence > 1 ? "s" : ""}` : ""})`, "Tes actes", () => {
      const known = d.revealed.filter((k) => d.knownBy.includes(k) && k !== "player");
      const hidden = d.knownBy.filter((k) => k !== "player" && !d.revealed.includes(k)).length;
      log(gs, "sys", `Tu as ${d.text} (${districtName(d.district)}, jour ${d.day}). Au courant : ${known.map((k) => knowerName(gs, k)).join(", ") || "personne que tu connaisses"}${hidden ? `, et ${hidden} autre${hidden > 1 ? "s" : ""}` : ""}. Preuves : ${d.evidence}.${d.rule ? ` C'est contraire au code : ${RULE_NAME[d.rule]}.` : ""}`);
      open(gs, `rum:${d.id}`);
    }, { risk: d.rule ? "violation" : "" }));
  }
  out.push(back(gs));
  return out;
}

/** Every Breath You Take : ceux que tu as marqués ne peuvent rien savoir sans que tu le saches. */
function autoRevealMarked(gs: GameState): void {
  if (gs.player.stand !== "every_breath") return;
  for (const d of hotDeeds(gs)) for (const k of gs.player.marks) if (d.knownBy.includes(k) && !d.revealed.includes(k)) d.revealed.push(k);
}

function silencePrice(gs: GameState, k: string): number {
  if (k.startsWith("c:")) return 1200;
  if (k.startsWith("x:")) return 300;
  if (k.startsWith("b:")) return 400;
  if (k.startsWith("m:")) return 200;
  const n = NPC[k];
  if (!n) return 0;
  return n.bribe ?? (n.civilian ? 400 : 1500);
}

function canSilence(k: string): boolean {
  return !(k === "don" || k === "police" || k.startsWith("f:") || k.startsWith("street:") || k === "fugo" || k === "sheila" || k === "murolo" || k === "giorno" || k === "mista");
}

function rumorMenu(gs: GameState, id: string): Choice[] | null {
  const d = gs.deeds.find((x) => x.id === id);
  if (!d) return null;
  const out: Choice[] = [];
  const G = "Cet acte";
  const known = d.revealed.filter((k) => d.knownBy.includes(k) && k !== "player");
  const hidden = d.knownBy.filter((k) => k !== "player" && !d.revealed.includes(k)).length;
  for (const k of known.slice(0, 6)) {
    if (!canSilence(k)) continue;
    const name = knowerName(gs, k);
    const price = silencePrice(gs, k);
    const npc = NPC[k];
    const civ = k.startsWith("c:") || k.startsWith("b:") || k.startsWith("x:") || !!npc?.civilian;
    if (k.startsWith("m:")) {
      const m = memberById(gs, k.slice(2));
      if (!m || m.status !== "attivo") continue;
      out.push(C(`rum:${id}:tacere:${k}`, `Rappeler à ${m.name} de se taire (${money(price)})`, G, () => {
        addMoney(gs, -price, `le silence de ${m.name}`);
        silence(gs, k, 30);
        m.lealta = Math.min(100, m.lealta + 2);
      }, { disabled: gs.player.money < price ? "pas assez d'argent" : undefined }));
      continue;
    }
    out.push(A(gs, `rum:${id}:pagare:${k}`, `Acheter le silence de ${name} (${money(price)})`, G, () => {
      addMoney(gs, -price, `le silence de ${name}`);
      silence(gs, k, 21);
      log(gs, "gain", `${name} n'a rien vu. Pendant trois semaines, au moins.`);
    }, { disabled: gs.player.money < price ? "pas assez d'argent" : undefined, hint: "trois semaines de silence" }));
    const pt = chanceOf(gs, "sangue", npc && !npc.civilian ? 30 : 0, gs.rep.paura / 4);
    out.push(A(gs, `rum:${id}:minacciare:${k}`, `Menacer ${name}`, G, () => {
      if (test(gs, "sangue", pt).ok) {
        scare(gs, k, 35);
        silence(gs, k, 14);
        log(gs, "gain", `${name} a compris. Il a peur.`);
      } else {
        log(gs, "loss", `${name} ne se laisse pas impressionner. Et il le racontera.`);
        if (npc) relNpc(gs, k, -10);
      }
      commitDeed(gs, { kind: "intimidazione", text: `menacé ${name} pour qu'il se taise`, district: gs.player.district, victimType: civ ? "civile" : "criminale", witnesses: [k], evidence: 0, quiet: true });
    }, { chance: pt, risk: civ ? "violation" : "danger", hint: "la peur fait taire ; parfois, elle fait parler" }));
    if (!k.startsWith("c:")) {
      out.push(A(gs, `rum:${id}:eliminare:${k}`, `Faire disparaître ${name}`, G, () => {
        killWitness(gs, d, k);
      }, { risk: "mortel", hint: civ ? "tuer un innocent : le pire des actes" : "un meurtre de plus" }));
    }
  }
  if (d.evidence > 0) {
    const it = gs.player.stand === "invisible_touch";
    const here = gs.player.district === d.district;
    if (it) {
      out.push(C(`rum:${id}:tocco`, "Invisible Touch : effacer une preuve", G, () => {
        d.evidence -= 1;
        log(gs, "gain", "Tu touches l'objet. Plus personne ne le remarquera jamais. Une preuve de moins.");
      }, { disabled: here ? undefined : `il faut être à ${districtName(d.district)}`, hint: "gratuit et sûr" }));
    } else {
      const pc = chanceOf(gs, "astuzia", 15);
      out.push(A(gs, `rum:${id}:pulire`, "Effacer une preuve", G, () => {
        if (test(gs, "astuzia", pc).ok) {
          d.evidence -= 1;
          log(gs, "gain", "Une douille, un ticket, un témoin de moins. Une preuve de moins.");
        } else log(gs, "loss", "Tu cherches, tu ne trouves pas. Ou quelqu'un l'a déjà.");
      }, { chance: pc, disabled: here ? undefined : `il faut être à ${districtName(d.district)}` }));
    }
  }
  if (d.covered < 0.6) {
    const pc = chanceOf(gs, "carisma", 10);
    out.push(A(gs, `rum:${id}:controvoce`, "Lancer une contre-rumeur (200 €)", G, () => {
      addMoney(gs, -200, "des tournées et des sous-entendus", true);
      if (test(gs, "carisma", pc).ok) {
        d.covered = Math.min(0.9, d.covered + 0.35);
        log(gs, "gain", "Une autre version circule. Ceux qui en parlent ne sont plus très sûrs.");
      } else log(gs, "loss", "Personne ne croit ta version.");
    }, { chance: pc, disabled: gs.player.money < 200 ? "pas 200 €" : undefined, hint: "on te croira moins" }));
  }
  if (d.covered < 0.8 && d.rule && d.rule !== "sangue_famiglia") {
    const rivals = RIVALS.filter((f) => gs.factions[f].alive);
    const f = rivals[0];
    if (f) {
      const pc = chanceOf(gs, "astuzia", 30, gs.player.stand === "invisible_touch" ? 25 : 0);
      out.push(A(gs, `rum:${id}:capro`, `Faire porter le chapeau à ${FACTION_NAME[f]}`, G, () => {
        if (test(gs, "astuzia", pc).ok) {
          d.covered = Math.min(0.95, d.covered + 0.5);
          gs.factions[f].favor = Math.max(0, gs.factions[f].favor - 10);
          log(gs, "gain", `On murmure que c'étaient ${FACTION_NAME[f]}. Le Boss regarde ailleurs — vers eux.`);
          commitDeed(gs, { kind: "falsa_prova", text: `fait accuser ${FACTION_NAME[f]} à ta place`, rule: "omerta", severity: 2, district: d.district, witnesses: [], evidence: 0, quiet: true });
        } else {
          log(gs, "loss", "Ta fausse piste ne tient pas. Et maintenant, ils savent que tu mens.");
          relFaction(gs, f, -15);
          addRep(gs, "sospetto", 4, "une fausse piste découverte");
        }
      }, { chance: pc, risk: "violation", hint: "très efficace ; si ça rate, tu as un ennemi" }));
    }
  }
  if (hidden > 0) {
    out.push(A(gs, `rum:${id}:indagare`, "Chercher qui d'autre est au courant", G, () => {
      const r = reveal(gs, d, 2);
      log(gs, "sys", r.length ? `Tu apprends que ${r.map((k) => knowerName(gs, k)).join(" et ")} ${r.length > 1 ? "savent" : "sait"}.` : "Tu n'apprends rien.");
    }, { hint: "deux noms de plus" }));
  }
  out.push(back(gs, "rumeurs"));
  return out;
}

function killWitness(gs: GameState, d: Deed, k: string): void {
  const name = knowerName(gs, k);
  const npc = NPC[k];
  const civ = k.startsWith("b:") || k.startsWith("x:") || !!npc?.civilian;
  const pc = chanceOf(gs, "sangue", npc ? 25 : 5);
  if (!test(gs, "sangue", pc).ok) {
    log(gs, "loss", `${name} t'a vu venir. Il s'est enfui — et maintenant il raconte aussi ça.`);
    commitDeed(gs, { kind: "intimidazione", text: `tenté de tuer ${name}`, district: gs.player.district, victimType: civ ? "civile" : "criminale", witnesses: [k], evidence: 1 });
    return;
  }
  d.knownBy = d.knownBy.filter((x) => x !== k);
  for (const o of gs.deeds) o.knownBy = o.knownBy.filter((x) => x !== k);
  if (npc && gs.npcs[k]) gs.npcs[k].alive = false;
  if (k.startsWith("b:")) {
    const b = gs.businesses[k.slice(2)];
    if (b) {
      b.protector = "none";
      gs.flags[`ruin_${k.slice(2)}`] = true;
      b.prosperity = 0;
    }
  }
  gs.player.kills += 1;
  gs.player.spirito = Math.max(0, gs.player.spirito - 3);
  commitDeed(gs, {
    kind: "omicidio", text: `fait disparaître ${name}, qui en savait trop`, district: gs.player.district, victim: k,
    victimType: civ ? "civile" : npc?.faction === "polizia" ? "polizia" : npc?.passione ? "passione" : "criminale",
    witnesses: [], evidence: 1,
  });
  log(gs, "narr", `${name} ne parlera plus.`);
}

// ---------------------------------------------------------------- la rue

function streetOptions(gs: GameState): Choice[] {
  if (inEgypt(gs)) return [];
  const out: Choice[] = [];
  const d = gs.player.district;
  const p = gs.player;
  out.push(A(gs, "street:giro", "Faire un tour du quartier", "Rue", () => {
    gs.flags.lastPlace = "";
    gs.flags[`patrol_${d}`] = gs.day;
    for (const id of businessesIn(d)) {
      const b = gs.businesses[id];
      if (b.protector === "player") b.sentiment = Math.min(100, b.sentiment + 3);
    }
    const roll = randInt(gs, 1, 100);
    if (roll <= 18) pushEvent(gs, "rissa");
    else if (roll <= 28) pushEvent(gs, "mendicante");
    else if (roll <= 36 && p.rank >= 1) pushEvent(gs, "sfida_soldato");
    else if (roll <= 50 && p.rank >= 1 && gs.candidates.filter((c) => c.district === d).length < 2) {
      const c = generateCandidate(gs, d);
      log(gs, "sys", `Tu remarques ${c.name}, qui traîne au coin de la rue et cherche du travail.`);
    } else narr(gs, pick(gs, ["Rien de spécial. Des scooters, des cris, du linge.", "Tu salues, on te salue. Le quartier te voit.", "Un gamin te suit sur cent mètres, puis disparaît."]));
  }, { hint: "tes commerces se sentent protégés ; il peut se passer des choses" }));
  out.push(A(gs, "street:ascoltare", "Écouter ce que dit la rue", "Rue", () => {
    const deeds = hotDeeds(gs).filter((x) => x.knownBy.includes(`street:${d}`) || x.knownBy.includes(`c:${d}`));
    if (!deeds.length) {
      narr(gs, "La rue ne parle pas de toi. Ou pas encore.");
      return;
    }
    for (const x of deeds.slice(0, 3)) {
      for (const k of [`street:${d}`, `c:${d}`]) if (x.knownBy.includes(k) && !x.revealed.includes(k)) x.revealed.push(k);
      log(gs, "sys", `À ${districtName(d)}, on raconte que tu as ${x.text}.`);
    }
  }, { hint: "ce que le quartier sait de toi" }));
  out.push(A(gs, "street:giro_bevute", "Offrir une tournée (100 €)", "Rue", () => {
    addMoney(gs, -100, "la tournée");
    addRep(gs, "rispetto", 1, "on boit à ta santé");
    if (!nOnce(gs, "roundDay")) {
      gs.flags.roundDay = gs.day;
      for (const x of hotDeeds(gs).filter((h) => h.district === d)) x.covered = Math.min(0.9, x.covered + 0.1);
    }
  }, { disabled: p.money < 100 ? "pas 100 €" : undefined, hint: "un peu de respect ; les langues s'adoucissent" }));
  if (!isDaylight(gs.phase)) {
    out.push(A(gs, "street:scippo", "Détrousser un passant", "Rue", () => {
      const gain = randInt(gs, 40, 260) * (d === "chiaia" || d === "toledo" ? 2 : 1);
      addMoney(gs, gain, "un portefeuille");
      commitDeed(gs, { kind: "furto", text: `détroussé un passant à ${districtName(d)}`, district: d, victimType: "civile", witnesses: [`x:un passant|${d}`], evidence: 0, quiet: true });
    }, { risk: "danger", hint: "de l'argent facile ; la honte en plus, et la police si le passant porte plainte" }));
  }
  const supply = Number(p.items.droga ?? 0);
  if (supply > 0 || Number(gs.flags.babaDeal ?? 0) >= 2) {
    const night = gs.phase === 3;
    out.push(A(gs, "street:spaccio", "Vendre de la drogue", "Rue", () => {
      const gain = Math.round(randInt(gs, 1200, 3000) * (d === "chiaia" || d === "vomero" ? 1.6 : 1));
      if (supply > 0) p.items.droga = supply - 1;
      p.drugDeals += 1;
      addMoney(gs, gain, "la came");
      // De jour, le quartier voit tout ; la nuit, il n'y a que l'acheteur.
      commitDeed(gs, { kind: "spaccio", text: `vendu de la drogue à ${districtName(d)}`, district: d, witnesses: night ? [] : [`c:${d}`], evidence: night ? 0 : 1 });
    }, { risk: "violation", hint: night ? "beaucoup d'argent ; la nuit, personne ne voit rien, mais Giorno a interdit la drogue" : "beaucoup d'argent ; en plein jour, tout le quartier te voit" }));
  }
  if (p.rank >= 1) {
    out.push(A(gs, "street:cercare", "Chercher des gens pour ta bande", "Rue", () => {
      const pc = chanceOf(gs, "carisma", 0, gs.rep.rispetto / 4);
      if (test(gs, "carisma", pc).ok) {
        const c = generateCandidate(gs, d);
        log(gs, "gain", `${c.name} est prêt à t'écouter. Il t'attend à ${districtName(d)}.`);
      } else narr(gs, "Personne d'intéressant aujourd'hui.");
    }, { chance: chanceOf(gs, "carisma", 0, gs.rep.rispetto / 4) }));
  }
  if (p.money >= 1500 && (gs.flags.showOffWeek === undefined || Number(gs.flags.showOffWeek) + 7 <= gs.day)) {
    out.push(A(gs, "street:sfoggiare", "Te montrer : costume, montre, scooter (1 500 €)", "Rue", () => {
      addMoney(gs, -1500, "l'apparence");
      gs.flags.showOffWeek = gs.day;
      addRep(gs, "rispetto", 4, "on te voit passer");
      addRep(gs, "sospetto", 1, "", true);
    }, { hint: "respect ; l'argent attire aussi les regards" }));
  }
  return out;
}

// ---------------------------------------------------------------- le Stand hors combat

function standCityOptions(gs: GameState): Choice[] {
  const out: Choice[] = [];
  const p = gs.player;
  const d = gs.player.district;
  if (p.stand === "every_breath") {
    for (const id of npcsHere(gs)) {
      if (p.marks.includes(id) || id === "giorno" || NPC[id]?.talk <= 0) continue;
      out.push(C(`stand:marchio:${id}`, `Marquer le souffle de ${NPC[id].short}`, "Stand", () => {
        if (p.marks.length >= 3) {
          const old = p.marks.shift()!;
          log(gs, "sys", `Tu relâches le souffle de ${NPC[old]?.short ?? old}.`);
        }
        p.marks.push(id);
        log(gs, "gain", `Tu entendras le souffle de ${NPC[id].short} où qu'il soit : tu sais où il va, et ce qu'il sait de toi.`);
        autoRevealMarked(gs);
      }, { hint: "trois marques au plus ; gratuit" }));
    }
    out.push(A(gs, "stand:ascoltare_quartiere", `Écouter les souffles de ${districtName(d)}`, "Stand", () => {
      const sec = DISTRICT_SECRET[d];
      if (sec && !gs.secrets[sec.id]?.known && sec.when(gs)) {
        gs.secrets[sec.id].known = true;
        log(gs, "gain", `Secret découvert : ${SECRET_LABEL[sec.id] ?? sec.id}. ${sec.text}`);
      } else {
        for (const x of hotDeeds(gs)) reveal(gs, x, x.district === d ? 3 : 0);
        narr(gs, "Des centaines de souffles. Tu sais maintenant qui, ici, parle de toi.");
      }
    }, { hint: "secrets et rumeurs du quartier" }));
    for (const id of p.marks) {
      if (!gs.npcs[id]?.alive) continue;
      out.push(A(gs, `stand:spiare:${id}`, `Écouter ${NPC[id]?.short ?? id}, où qu'il soit`, "Stand", () => {
        const sec = Object.values(gs.secrets).find((s) => s.about === id && !s.known);
        if (sec) {
          sec.known = true;
          log(gs, "gain", `Secret découvert : ${SECRET_LABEL[sec.id] ?? sec.id}.`);
        } else {
          const w = gs.npcs[id]?.district;
          log(gs, "sys", `${NPC[id]?.short} est ${w ? `à ${districtName(w)}` : "loin"}. Rien d'important dans ce qu'il dit.`);
        }
      }, { hint: "ses secrets, s'il en a" }));
    }
  }
  if (p.stand === "invisible_touch" && d !== "sanita") {
    out.push(A(gs, "stand:svanire_furto", "Invisible Touch : te servir dans une boutique riche", "Stand", () => {
      const gain = randInt(gs, 300, 900) * (d === "toledo" || d === "chiaia" ? 1.5 : 1);
      addMoney(gs, gain, "personne n'a rien remarqué");
      commitDeed(gs, { kind: "furto", text: `volé dans une boutique de ${districtName(d)} sans être vu`, district: d, victimType: "civile", witnesses: [], evidence: 0, quiet: true });
    }, { risk: "violation", hint: "aucun témoin ; un vol reste un vol" }));
  }
  if (p.stand === "smooth_criminal") {
    out.push(A(gs, "stand:allenare", "Entraîner Smooth Criminal sur les pavés", "Stand", () => {
      gainXp(gs, "sangue", 2);
      gainXp(gs, "forza", 1);
      narr(gs, "Le pavé devient glace sous tes pieds, puis redevient pierre. Encore. Encore.");
    }, { hint: "expérience : Sang-froid, Force" }));
  }
  if (p.stand === "brothers_in_arms" && p.brothers.length) {
    out.push(A(gs, "stand:riunire", "Réunir tes frères", "Stand", () => {
      for (const id of p.brothers) {
        const m = memberById(gs, id);
        if (m && m.status === "attivo") m.lealta = Math.min(100, m.lealta + 4);
      }
      narr(gs, "Le fil d'acier vibre entre vous. Vous mangez ensemble, sans parler.");
    }, { hint: "loyauté de tes frères" }));
  }
  return out;
}

/** Ce qu'on peut entendre dans chaque quartier, si on sait écouter. */
const DISTRICT_SECRET: Partial<Record<DistrictId, { id: string; text: string; when: (gs: GameState) => boolean }>> = {
  chiaia: { id: "nicola_spaccio", text: "Dans une boîte du lungomare, Rhum vend de la cocaïne aux fils de bonne famille.", when: (gs) => !isDaylight(gs.phase) },
  porto: { id: "limoncello_conti", text: "Dans l'entrepôt 7, deux registres : un pour le Boss, un pour Limoncello.", when: () => true },
  sanita: { id: "struffoli_sanita", text: "Une mère pleure dans un rez-de-chaussée : Struffoli lui prend la moitié de ce qu'elle gagne.", when: () => true },
  vomero: { id: "pastiera_complotto", text: "À Sant'Elmo, des hommes parlent bas d'un « garçon blond qui ne restera pas toujours Boss » et d'une flèche.", when: (gs) => gs.day >= 12 },
  quartieri: { id: "baba_droga", text: "Dans l'arrière-salle, Babà compte de l'argent qui ne vient pas de la protection.", when: () => true },
  toledo: { id: "esposito_debiti", text: "Au commissariat, le commissaire Carbonara supplie au téléphone qu'on lui laisse un mois de plus.", when: (gs) => isDaylight(gs.phase) },
};

// ---------------------------------------------------------------- Passione

function passioneMenu(gs: GameState): Choice[] {
  const out: Choice[] = [];
  const p = gs.player;
  const G = "Passione";
  const condemned = gs.don.fugo === "condanna" || gs.don.fugo === "caccia";
  const lastAud = Number(gs.flags.audienceDay ?? -99);
  out.push(A(gs, "pass:udienza", "Demander une audience au Boss (par Mista)", G, () => {
    gs.flags.audienceDay = gs.day;
    open(gs, null);
    pushEvent(gs, "udienza");
  }, {
    disabled: condemned ? "on ne reçoit pas un condamné" : gs.rep.favore < 50 && p.rank < 2 ? "il faut que le Boss te connaisse (Faveur 50 ou Chef d'équipe)" : gs.day - lastAud < 7 ? "une audience par semaine au plus" : undefined,
    hint: "parler à Giorno en personne",
  }));
  const canBuy = p.rank === 2;
  out.push(A(gs, "pass:donazione", "Offrir 80 000 € à la famille pour devenir Capo", G, () => {
    addMoney(gs, -80000, "le don à la famille");
    open(gs, null);
    promote(gs, 3, "Polnareff compte les billets, puis te regarde longtemps. « Bienvenue parmi les capi. Ne nous faites pas regretter cet argent. »");
    gs.flags.capoOf = "vertice";
    addRep(gs, "sospetto", 6, "on se demande d'où vient tant d'argent");
  }, {
    disabled: !canBuy ? (p.rank < 2 ? "il faut d'abord être Chef d'équipe" : "tu es déjà Capo") : p.money < 80000 ? `il te manque ${money(80000 - p.money)}` : gs.rep.rispetto < 50 ? "Respect 50 requis" : gs.rep.favore < 50 ? "Faveur 50 requise" : gs.don.fugo !== "nessuno" ? "pas tant qu'on te surveille" : undefined,
    hint: "le grade de Capo s'achète, comme du temps de Bucciarati",
  }));
  for (const s of Object.values(gs.secrets)) {
    if (!s.known || s.exposed) continue;
    if (s.id !== "esposito_debiti") out.push(A(gs, `pass:denuncia:${s.id}`, `Faire remonter au Boss : ${SECRET_LABEL[s.id] ?? s.id}`, G, () => {
      open(gs, null);
      if (p.rank < 2 && gs.don.fugo !== "osservato") {
        if (!test(gs, "carisma", chanceOf(gs, "carisma", 10)).ok) {
          log(gs, "loss", "Ton message n'arrive pas jusqu'en haut. Il arrive, en revanche, aux oreilles de ceux que tu accusais.");
          relFaction(gs, s.about as FactionId, -20);
          return;
        }
      }
      denounce(gs, s.id);
    }, { chance: p.rank < 2 && gs.don.fugo !== "osservato" ? chanceOf(gs, "carisma", 10) : undefined, hint: p.rank >= 2 || gs.don.fugo === "osservato" ? "Murolo transmettra" : "un soldat n'a pas l'oreille du Boss" }));
    if (s.id === "esposito_debiti" && !gs.flags.espositoOwned) {
      out.push(A(gs, "pass:ricatto_esposito", "Faire chanter le commissaire Carbonara", G, () => {
        open(gs, null);
        gs.flags.espositoOwned = true;
        gs.flags.espositoPaid = 9999;
        s.usedForBlackmail = true;
        addRep(gs, "calore", -15, "la police regarde ailleurs");
        commitDeed(gs, { kind: "corruzione", text: "fait chanter le commissaire Carbonara", district: "toledo", witnesses: ["esposito"], evidence: 1 });
        relNpc(gs, "esposito", -40);
        relFaction(gs, "pastiera", -10);
      }, { risk: "danger", hint: "plus de descentes ; le Professeur n'aimera pas qu'on touche à son débiteur" }));
    }
    if (s.about !== "esposito" && !s.usedForBlackmail && gs.factions[s.about]?.alive) {
      const f = s.about as FactionId;
      out.push(A(gs, `pass:ricatto:${s.id}`, `Faire chanter ${capoName(f)} (5 000 € tout de suite, puis chaque semaine)`, G, () => {
        open(gs, null);
        s.usedForBlackmail = true;
        gs.flags[`blackmail_${f}`] = gs.day;
        relFaction(gs, f, -30);
        addMoney(gs, 5000, "le prix du silence");
        commitDeed(gs, { kind: "corruzione", text: `fait chanter ${FACTION_NAME[f]}`, rule: "omerta", severity: 2, district: gs.player.district, witnesses: [FACTION_CAPO[f] ?? "baba"], evidence: 0 });
      }, { risk: "violation", hint: "de l'argent chaque semaine ; un ennemi qui attend son heure" }));
    }
  }
  out.push(A(gs, "pass:uscire", "Demander à quitter la famille", G, () => {
    open(gs, null);
    pushEvent(gs, "uscire");
  }, { risk: "danger", hint: "une fin possible ; on ne sort pas de Passione comme on veut" }));
  out.push(back(gs));
  return out;
}

function capoName(f: FactionId): string {
  return NPC[FACTION_CAPO[f] ?? ""]?.short ?? FACTION_NAME[f];
}

void money;
void g;
void streetPlace;
void placeDef;
void RANKS;

function traitNames(ids: string[]): string {
  return ids.map((id) => TRAITS.find((t) => t.id === id)?.name ?? id).join(", ");
}
