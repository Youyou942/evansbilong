// Les scènes (bible §5.10) : rencontres jouées coup par coup.
// Chaque action affiche sa chance. Les adversaires annoncent leur prochain geste.
// On se bat pour neutraliser ou pour tuer : ce n'est pas le même acte.

import { NPC } from "../content/npcs.ts";
import { commitDeed } from "./deeds.ts";
import { endGame } from "./endings.ts";
import { addMoney, addRep, gainXp } from "./rep.ts";
import { chance, pick, randInt, rollPct } from "./rng.ts";
import type { Choice, GameState, Member, SceneActor, ScenePlace, SceneState, Sex } from "./types.ts";
import { bound, clamp, g, log, narr, say } from "./util.ts";
import { activeMembers, fearNpc, memberById, relNpc } from "./world.ts";

// ---------------------------------------------------------------- objectifs de scène

export interface GoalDef {
  id: string;
  /** Options propres à l'objectif (exiger, proposer, avouer…). */
  options?: (gs: GameState, s: SceneState) => Choice[];
  /** Persuasion réussie dans une discussion. */
  onWin?: (gs: GameState, s: SceneState) => void;
  /** Après la fin de la scène, quelle qu'elle soit. */
  onEnd?: (gs: GameState, s: SceneState) => void;
  /** Sujets de conversation disponibles. */
  topics?: boolean;
}

export const GOALS: Record<string, GoalDef> = {};
export function registerGoal(def: GoalDef): void {
  GOALS[def.id] = def;
}

export interface SceneSpec {
  kind: "talk" | "fight" | "sneak";
  title: string;
  place: ScenePlace;
  actors: SceneActor[];
  goal: string;
  data?: Record<string, string | number | boolean>;
  tension?: number;
  intro?: string;
  allies?: boolean;
}

// ---------------------------------------------------------------- acteurs

/** Bonus de force de frappe apporté par un Stand. */
const STAND_PUNCH: Record<string, number> = {
  smooth_criminal: 1, every_breath: -1, invisible_touch: 0, brothers_in_arms: 0,
  purple_haze: 2, iron_man: 1, ring_of_fire: 1, voodoo_child: 1, paint_it_black: 0, tainted_love: 0,
  smoke_on_the_water: 0, paranoid: -1, firestarter: 1, heart_shaped_box: -1, sex_pistols: 0, emperor: 0,
};

export function mkActor(p: Partial<SceneActor> & { id: string; name: string }): SceneActor {
  return {
    sex: "m", side: "enemy", forza: 2, astuzia: 2, carisma: 2, sangue: 2, standUser: false, ferite: 0, morale: 70,
    zone: "vicino", hidden: 0, armed: "", status: [], intent: null, attitude: "neutro", persuasion: 0, resist: 60,
    lethal: false, surrendered: false, fled: false, ai: "teppista", vt: "criminale", hitBy: [], fate: "",
    ...p,
  };
}

export function playerActor(gs: GameState): SceneActor {
  const p = gs.player;
  return mkActor({
    id: "player", name: p.name, sex: p.sex, side: "player", forza: p.attrs.forza, astuzia: p.attrs.astuzia,
    carisma: p.attrs.carisma, sangue: p.attrs.sangue, stand: p.stand, standUser: true, ferite: p.ferite,
    morale: 100, armed: p.armed, ai: "player", vt: "",
  });
}

export function memberActor(m: Member): SceneActor {
  return mkActor({
    id: `m:${m.id}`, name: m.name, sex: m.sex, side: "ally", forza: m.forza, astuzia: m.astuzia, carisma: m.carisma,
    sangue: m.traits.includes("freddo") ? 4 : m.traits.includes("vigliacco") ? 1 : 2, stand: m.stand, standUser: !!m.stand,
    ferite: m.ferite, morale: 50 + Math.round(m.lealta / 2), ai: "alleato", memberId: m.id, vt: "passione",
  });
}

export function npcActor(gs: GameState, id: string, side: SceneActor["side"], extra: Partial<SceneActor> = {}): SceneActor {
  const d = NPC[id];
  const st = gs.npcs[id];
  const rel = st?.rel ?? 0;
  const vt = d.civilian ? "civile" : d.faction === "polizia" ? "polizia" : d.passione ? "passione" : "criminale";
  return mkActor({
    id, name: d.short, sex: d.sex, side, forza: d.forza, astuzia: d.astuzia, carisma: d.carisma, sangue: d.sangue,
    stand: d.stand, standUser: d.standUser, armed: d.armed ?? "", ai: d.ai, npcId: id, vt,
    attitude: rel >= 40 ? "amichevole" : rel <= -40 ? "ostile" : rel <= -10 ? "diffidente" : "neutro",
    resist: 40 + d.sangue * 10 - Math.round(rel / 3) - Math.round((st?.fear ?? 0) / 3),
    ...extra,
  });
}

export function thug(name: string, sex: Sex, forza: number, astuzia: number, extra: Partial<SceneActor> = {}): SceneActor {
  return mkActor({ id: `t:${name}`, name, sex, forza, astuzia, carisma: 2, sangue: 2, ...extra });
}

// ---------------------------------------------------------------- démarrage

export function startScene(gs: GameState, spec: SceneSpec): SceneState {
  const actors: SceneActor[] = [playerActor(gs), ...spec.actors];
  if (spec.allies !== false && spec.kind !== "talk") {
    for (const m of activeMembers(gs)) {
      if (m.task?.kind === "scorta" && m.ferite < 3 && !actors.some((a) => a.id === `m:${m.id}`)) actors.push(memberActor(m));
    }
  }
  // Deux voyous peuvent porter le même nom : chacun garde un identifiant à lui.
  const seen = new Set<string>();
  for (const a of actors) {
    let id = a.id;
    for (let n = 2; seen.has(id); n++) id = `${a.id}#${n}`;
    a.id = id;
    seen.add(id);
  }
  const s: SceneState = {
    id: `s${gs.stats.scenes + 1}`,
    kind: spec.kind,
    title: spec.title,
    place: spec.place,
    actors,
    tension: spec.tension ?? 20,
    beat: 1,
    goal: spec.goal,
    data: { patience: 7, ...(spec.data ?? {}) },
    virus: { zone: "", beats: 0 },
    floorSlick: 0,
    dark: spec.place.light === "buio" ? 1 : 0,
    fire: 0,
    topicsAsked: [],
    over: false,
    outcome: "",
    lethalUsed: false,
  };
  gs.scene = s;
  gs.mode = { kind: "scene" };
  gs.stats.scenes += 1;
  if (spec.kind === "fight") gs.stats.fights += 1;
  else gs.stats.talks += 1;
  log(gs, "beat", `— ${spec.title} —`);
  narr(gs, `${spec.place.label}. ${lightText(spec.place)} ${crowdText(spec.place.crowd)}`);
  if (spec.intro) narr(gs, spec.intro);
  for (const a of actors) if (a.npcId && gs.npcs[a.npcId]) gs.npcs[a.npcId].met = true;
  if (spec.kind === "fight") {
    planIntents(gs, s);
    announceIntents(gs, s);
  } else {
    planTalkIntent(gs, s);
  }
  return s;
}

function lightText(p: ScenePlace): string {
  if (p.light === "sole") return p.indoor ? "Le soleil entre à flots." : "Le soleil tape sur les pavés.";
  if (p.light === "penombra") return p.indoor ? "Une lumière grise filtre à travers les volets." : "La lumière jaune des réverbères.";
  return "Il fait noir.";
}

function crowdText(c: number): string {
  return ["Personne alentour.", "Quelques passants.", "Du monde autour.", "La foule."][clamp(c, 0, 3)];
}

// ---------------------------------------------------------------- utilitaires de scène

export function sceneActor(s: SceneState, id: string): SceneActor | undefined {
  return s.actors.find((a) => a.id === id);
}

export function me(s: SceneState): SceneActor {
  return s.actors[0];
}

export function isOut(a: SceneActor): boolean {
  return a.fled || a.surrendered || a.ferite >= 3 || a.zone === "fuori";
}

export function enemies(s: SceneState): SceneActor[] {
  return s.actors.filter((a) => a.side === "enemy");
}

export function activeEnemies(s: SceneState): SceneActor[] {
  return enemies(s).filter((a) => !isOut(a));
}

function allies(s: SceneState): SceneActor[] {
  return s.actors.filter((a) => a.side === "ally" && !isOut(a));
}

function brothersPresent(gs: GameState, s: SceneState): SceneActor[] {
  if (gs.player.stand !== "brothers_in_arms") return [];
  return allies(s).filter((a) => a.memberId && gs.player.brothers.includes(a.memberId));
}

function hasStatus(a: SceneActor, prefix: string): string | undefined {
  return a.status.find((x) => x === prefix || x.startsWith(`${prefix}:`));
}

function setStatus(a: SceneActor, st: string): void {
  const key = st.split(":")[0];
  a.status = a.status.filter((x) => x.split(":")[0] !== key);
  a.status.push(st);
}

function clearStatus(a: SceneActor, key: string): void {
  a.status = a.status.filter((x) => x.split(":")[0] !== key);
}

function punch(a: SceneActor): number {
  return a.forza + (a.stand ? (STAND_PUNCH[a.stand] ?? 0) : 0);
}

function defense(a: SceneActor): number {
  return Math.ceil((a.forza + a.astuzia) / 2);
}

function penalty(s: SceneState, atk: SceneActor, def: SceneActor): number {
  let m = 0;
  m -= atk.ferite * 8;
  if (hasStatus(def, "a_terra")) m += 20;
  if (hasStatus(def, "stordito")) m += 25;
  if (hasStatus(atk, "a_terra")) m -= 25;
  if (hasStatus(def, "guardia")) m -= 20;
  if (hasStatus(def, "schiva")) m -= 30;
  if (s.dark > 0 && atk.ai !== "calamaro") m -= 12;
  if (s.floorSlick > 0) m -= 8;
  if (def.stand === "iron_man") m -= 5;
  return m;
}

export function hitChance(gs: GameState, s: SceneState, atk: SceneActor, def: SceneActor, kind: "fist" | "knife" | "gun"): number {
  let a = kind === "gun" ? atk.astuzia + 1 : punch(atk);
  if (kind === "knife") a += 0;
  let base = 50 + (a - defense(def)) * 11 + penalty(s, atk, def);
  if (kind === "gun") {
    if (def.zone === "distante") base -= 10;
    if (s.place.crowd >= 2) base -= 8;
  }
  if (atk.id === "player" || atk.side === "ally") base += brothersPresent(gs, s).length * 5;
  // Les gens ordinaires ne voient pas les Stands : ils ne voient pas venir le coup, et un Stand pare ce qu'ils lancent.
  if (kind === "fist" && atk.stand && !def.standUser) base += 15;
  if (kind !== "gun" && def.stand && !atk.standUser && !hasStatus(def, "a_terra")) base -= 10;
  if (def.hidden > 0) return 0;
  if (atk.hidden > 0) base += 30;
  return bound(base);
}

// ---------------------------------------------------------------- dégâts

function hurt(gs: GameState, s: SceneState, target: SceneActor, dmg: number, lethal: boolean, by: string): void {
  if (dmg <= 0) return;
  if (target.id === "player" && hasStatus(target, "scudo")) {
    const bros = brothersPresent(gs, s);
    clearStatus(target, "scudo");
    if (bros.length) {
      const share = Math.min(dmg, bros.length);
      for (let i = 0; i < share; i++) {
        bros[i].ferite = clamp(bros[i].ferite + 1, 0, 3);
        log(gs, "narr", `Le serment frappe ${bros[i].name} à ta place.`);
      }
      dmg -= share;
      if (dmg <= 0) return;
    }
  }
  if (target.stand === "iron_man" && dmg > 1 && !lethal) dmg -= 1;
  const before = target.ferite;
  let next = clamp(target.ferite + dmg, 0, lethal ? 4 : 3);
  // Le joueur et les siens tombent d'abord ; il faut ensuite qu'on vienne les achever.
  if ((target.id === "player" || target.side === "ally") && before < 3 && next > 3) next = 3;
  target.ferite = next;
  if (!target.hitBy) target.hitBy = [];
  if (!target.hitBy.includes(by)) target.hitBy.push(by);
  if (target.ferite >= 4 && before < 4) {
    target.killedBy = by;
    log(gs, target.side === "player" ? "loss" : "narr", target.id === "player" ? "Tu t'effondres. Tu ne te relèveras pas." : `${target.name} ne bouge plus.`);
  } else if (target.ferite >= 3 && before < 3) {
    setStatus(target, "a_terra");
    log(gs, target.side === "player" ? "loss" : "narr", target.id === "player" ? "Tu tombes. Le monde tourne." : `${target.name} s'écroule, hors de combat.`);
  } else if (target.id === "player") {
    log(gs, "loss", ["Tu encaisses le coup.", "Tu saignes.", "Ça fait mal. Très mal."][clamp(target.ferite - 1, 0, 2)]);
  }
  if (target.side === "enemy") {
    target.morale -= 15 * dmg;
    for (const e of activeEnemies(s)) if (e !== target && target.ferite >= 3) e.morale -= 12;
  }
}

// ---------------------------------------------------------------- intentions (le geste annoncé)

function planIntents(gs: GameState, s: SceneState): void {
  for (const a of s.actors) {
    if (a.side === "player" || isOut(a)) {
      a.intent = null;
      continue;
    }
    if (hasStatus(a, "stordito")) {
      a.intent = { kind: "wait", text: `${a.name} reprend son souffle` };
      continue;
    }
    if (a.side === "ally") a.intent = allyIntent(gs, s, a);
    else if (a.side === "enemy") a.intent = enemyIntent(gs, s, a);
    else a.intent = null;
  }
  // Au contact, on ne frappe pas à trois sur le même homme : les autres tournent autour.
  let melee = 0;
  for (const a of s.actors) {
    const it = a.intent;
    if (a.side !== "enemy" || !it || it.kind !== "attack" || it.target !== "player") continue;
    melee += 1;
    if (melee > 2) a.intent = { kind: "wait", text: `${a.name} tourne autour de toi, guette une ouverture` };
  }
}

function allyIntent(gs: GameState, s: SceneState, a: SceneActor): SceneActor["intent"] {
  const targets = activeEnemies(s).filter((e) => e.hidden <= 0);
  if (!targets.length) return { kind: "wait", text: `${a.name} reste près de toi` };
  if (a.ferite >= 2 && a.sangue <= 1) return { kind: "flee", text: `${a.name} cherche une sortie` };
  const t = targets.find((e) => e.zone === "vicino") ?? targets[0];
  if (t.zone !== "vicino") return { kind: "approach", target: t.id, text: `${a.name} fonce vers ${t.name}` };
  return { kind: "attack", target: t.id, text: `${a.name} va frapper ${t.name}` };
}

/** Ceux qui viennent pour tuer. */
export function isKiller(a: SceneActor): boolean {
  return a.lethal || a.ai === "sicario" || a.ai === "fugo" || a.ai === "mista";
}

function enemyIntent(gs: GameState, s: SceneState, a: SceneActor): SceneActor["intent"] {
  const p = me(s);
  if (p.ferite >= 3) {
    if (!isKiller(a)) return { kind: "wait", text: `${a.name} te regarde, à terre` };
    if (p.hidden > 0) return { kind: "wait", text: `${a.name} te cherche : tu as disparu` };
    if (a.ai === "fugo") return { kind: "attack", target: "player", text: "Purple Haze lève les poings au-dessus de toi. Fugo détourne les yeux" };
    if (a.ai === "mista" || a.armed === "pistola") return { kind: "shoot", target: "player", text: `${a.name} vise ta tête` };
    return { kind: "attack", target: "player", text: `${a.name} s'avance pour t'achever` };
  }
  if (a.ai === "fugo") return fugoIntent(gs, s, a);
  if (a.ai === "mista") return mistaIntent(gs, s, a);
  if (a.ai === "civile") return a.ferite > 0 || s.lethalUsed ? { kind: "flee", text: `${a.name} veut s'enfuir` } : { kind: "surrender", text: `${a.name} lève les mains` };
  const cowardly = a.ai === "teppista" || a.ai === "capo";
  if (cowardly && (a.morale < 25 || a.ferite >= 2)) {
    return chance(gs, 0.5) ? { kind: "flee", text: `${a.name} recule vers la sortie` } : { kind: "surrender", text: `${a.name} va se rendre` };
  }
  if (p.hidden > 0) {
    const al = allies(s).find((x) => x.zone === "vicino");
    if (al) return { kind: "attack", target: al.id, text: `${a.name} va frapper ${al.name}` };
    return { kind: "wait", text: `${a.name} te cherche des yeux` };
  }
  if (a.armed === "pistola" && (a.zone === "distante" || a.ai === "capo" || a.ai === "sicario")) {
    return { kind: "shoot", target: "player", text: `${a.name} braque son arme sur toi` };
  }
  if (a.zone !== "vicino") return { kind: "approach", target: "player", text: `${a.name} s'avance vers toi` };
  // Il frappe le joueur, ou un allié s'il est plus exposé.
  const al = allies(s).find((x) => x.zone === "vicino" && x.ferite >= 2);
  if (al && chance(gs, 0.4)) return { kind: "attack", target: al.id, text: `${a.name} va s'acharner sur ${al.name}` };
  return { kind: "attack", target: "player", text: a.armed === "coltello" ? `${a.name} va te planter son couteau` : `${a.name} va te frapper` };
}

function announceIntents(gs: GameState, s: SceneState): void {
  for (const a of s.actors) if (a.intent && a.side === "enemy" && a.intent.kind !== "wait") log(gs, "intent", `${a.intent.text}.`);
}

// ---------------------------------------------------------------- Purple Haze

function fugoIntent(gs: GameState, s: SceneState, a: SceneActor): SceneActor["intent"] {
  const p = me(s);
  const caps = a.capsules ?? 0;
  const anger = a.anger ?? 0;
  const sheilaNear = s.actors.some((x) => x.npcId === "sheila" && !isOut(x) && x.zone === "vicino") || !!s.data.hostage;
  const sun = s.place.light === "sole" || s.fire > 0;
  if (anger >= 70 && !hasStatus(a, "calmo") && chance(gs, 0.35)) {
    return { kind: "count", text: "Fugo ferme les yeux et compte à voix basse : « Un… deux… trois… »" };
  }
  if (p.hidden > 0) return { kind: "wait", text: "Fugo scrute la pièce, immobile" };
  if (a.zone !== "vicino" && !(anger >= 60 && caps > 0 && !sheilaNear && !sun)) {
    return { kind: "approach", target: "player", text: "Purple Haze s'avance, la bave aux lèvres" };
  }
  if (caps > 0 && !sheilaNear && (!sun || anger >= 70) && !s.data.capsuleArmed) {
    return { kind: "ability", ability: "capsula", target: "player", text: "Purple Haze serre les poings : les capsules tintent. Une va éclater" };
  }
  return { kind: "attack", target: "player", text: "Purple Haze lève le poing sur toi" };
}

function releaseVirus(gs: GameState, s: SceneState, fugo: SceneActor): void {
  fugo.capsules = Math.max(0, (fugo.capsules ?? 0) - 1);
  const sun = s.place.light === "sole";
  const beats = sun ? 1 : s.place.light === "penombra" ? 3 : 5;
  s.virus = { zone: "vicino", beats: s.fire > 0 ? 1 : beats };
  for (const a of s.actors) if (!isOut(a) && a.zone === "vicino") setStatus(a, "nube");
  log(gs, "warn", `Une capsule éclate. Un nuage violet se répand autour de toi${sun ? " — le soleil le ronge déjà" : ""}. Il reste ${fugo.capsules} capsule${(fugo.capsules ?? 0) > 1 ? "s" : ""}.`);
  if (fugo.zone === "vicino" && (fugo.anger ?? 0) < 60) {
    fugo.zone = "distante";
    clearStatus(fugo, "nube");
    narr(gs, "Fugo recule d'un pas, hors du nuage. Il sait ce que fait son Stand.");
  }
}

function virusTick(gs: GameState, s: SceneState): void {
  // Les infectés au soleil voient le virus mourir dans leur corps, au prix d'une blessure.
  const sunlit = s.place.light === "sole" || s.fire > 0;
  for (const a of s.actors) {
    const inf = hasStatus(a, "infetto");
    if (!inf || a.ferite >= 4) continue;
    if (sunlit && s.place.light === "sole") {
      clearStatus(a, "infetto");
      hurt(gs, s, a, 1, true, "virus");
      log(gs, "narr", a.id === "player" ? "La lumière du soleil brûle le virus dans ton sang. Tu survis, à peine." : `Le soleil tue le virus dans le corps de ${a.name}.`);
      continue;
    }
    const n = Number(inf.split(":")[1] ?? 3) - 1;
    if (n <= 0) {
      clearStatus(a, "infetto");
      a.ferite = 4;
      a.killedBy = "virus";
      log(gs, a.id === "player" ? "loss" : "narr", a.id === "player" ? "Ta peau se défait. Le virus a gagné." : `Le virus emporte ${a.name}.`);
    } else {
      setStatus(a, `infetto:${n}`);
      if (a.id === "player") log(gs, "warn", `Le virus te ronge : ${n} échange${n > 1 ? "s" : ""} avant la fin. Il te faut le soleil.`);
    }
  }
  if (s.virus.beats > 0) {
    for (const a of s.actors) {
      if (isOut(a) && a.ferite < 3) continue;
      if (a.ferite >= 4) continue;
      if (hasStatus(a, "nube") && !hasStatus(a, "infetto")) {
        if (sunlit && chance(gs, 0.5)) continue;
        setStatus(a, "infetto:3");
        log(gs, a.id === "player" ? "loss" : "narr", a.id === "player" ? "Tu as respiré le virus. Tu le sens dans tes veines." : `${a.name} est ${g(a.sex, "infecté", "infectée")}.`);
      }
    }
    s.virus.beats -= sunlit ? 3 : 1;
    if (s.virus.beats <= 0) {
      s.virus = { zone: "", beats: 0 };
      for (const a of s.actors) clearStatus(a, "nube");
      narr(gs, "Le nuage violet se dissipe.");
    }
  }
}

// ---------------------------------------------------------------- Mista

function mistaIntent(gs: GameState, s: SceneState, a: SceneActor): SceneActor["intent"] {
  const shots = Number(s.data.mistaShots ?? 0);
  if (shots > 0 && shots % 6 === 0 && !s.data.mistaReloaded) {
    return { kind: "wait", text: "Mista recharge, en comptant à voix haute. Pas quatre balles. Jamais quatre" };
  }
  if (s.beat === 4) return { kind: "wait", text: "Mista hésite : c'est le quatrième échange, et le chiffre 4 porte malheur" };
  if (me(s).hidden > 0) return { kind: "wait", text: "Mista et ses Sex Pistols cherchent une cible" };
  return { kind: "shoot", target: "player", text: "Mista tire. Les Sex Pistols chevauchent la balle et la dévient vers toi" };
}

// ---------------------------------------------------------------- exécution des intentions

function act(gs: GameState, s: SceneState, a: SceneActor): void {
  const it = a.intent;
  if (!it || isOut(a)) return;
  if (hasStatus(a, "stordito")) {
    clearStatus(a, "stordito");
    if (it.kind !== "wait") narr(gs, `${a.name} est étourdi${a.sex === "f" ? "e" : ""} et ne peut rien faire.`);
    return;
  }
  if (s.floorSlick > 0 && a.zone === "vicino" && (it.kind === "attack" || it.kind === "approach") && a.ai !== "player") {
    if (chance(gs, 0.45)) {
      setStatus(a, "a_terra");
      narr(gs, `${a.name} glisse sur le sol sans frottement et tombe.`);
      return;
    }
  }
  if (hasStatus(a, "a_terra") && a.ferite < 3) {
    clearStatus(a, "a_terra");
    narr(gs, `${a.name} se relève.`);
    return;
  }
  const target = it.target ? sceneActor(s, it.target) : undefined;
  switch (it.kind) {
    case "wait":
      if (a.ai === "mista" && Number(s.data.mistaShots ?? 0) % 6 === 0) s.data.mistaReloaded = true;
      return;
    case "count":
      a.anger = Math.max(0, (a.anger ?? 0) - 30);
      setStatus(a, "calmo");
      narr(gs, "Fugo rouvre les yeux. Il est calme. C'est pire.");
      return;
    case "flee":
      a.fled = true;
      a.zone = "fuori";
      narr(gs, `${a.name} s'enfuit.`);
      return;
    case "surrender":
      a.surrendered = true;
      narr(gs, `${a.name} se rend.`);
      return;
    case "approach":
      a.zone = "vicino";
      if (s.virus.beats > 0 && hasStatus(me(s), "nube")) setStatus(a, "nube");
      narr(gs, `${a.name} est sur toi.`);
      return;
    case "ability":
      if (it.ability === "capsula") {
        if (s.data.capsuleBlocked) {
          s.data.capsuleBlocked = false;
          narr(gs, "Les poings de Purple Haze glissent : la capsule ne se brise pas.");
          return;
        }
        releaseVirus(gs, s, a);
        if (target && !isOut(target) && target.zone === "vicino") strike(gs, s, a, target, "fist", true);
      }
      return;
    case "shoot": {
      if (!target || isOut(target)) return;
      if (a.ai === "mista") s.data.mistaShots = Number(s.data.mistaShots ?? 0) + 1;
      strike(gs, s, a, target, "gun", true);
      return;
    }
    case "attack": {
      if (!target || isOut(target)) return;
      if (target.zone !== "vicino" && a.side === "enemy") {
        a.zone = "vicino";
        narr(gs, `${a.name} comble la distance.`);
        return;
      }
      const lethal = a.lethal || a.armed === "coltello" || a.ai === "fugo" || (a.side === "ally" && s.lethalUsed);
      strike(gs, s, a, target, a.armed === "coltello" ? "knife" : "fist", lethal);
      return;
    }
    default:
      return;
  }
}

/** Un coup : jet, puis dégâts. */
function strike(gs: GameState, s: SceneState, a: SceneActor, t: SceneActor, kind: "fist" | "knife" | "gun", lethal: boolean): boolean {
  let pct = hitChance(gs, s, a, t, kind);
  if (a.ai === "mista") pct = bound(78 - (t.hidden > 0 ? 100 : 0) - (hasStatus(t, "schiva") ? 25 : 0) - t.ferite * 0);
  if (a.ai === "fugo") pct = bound(pct - 8);
  const r = rollPct(gs, pct);
  const who = a.id === "player" ? "Tu" : a.name;
  if (!r.ok) {
    if (t.id === "player") narr(gs, `${a.name} te manque.`);
    else if (a.id === "player") narr(gs, `Tu manques ${t.name}.`);
    else narr(gs, `${who} manque ${t.name}.`);
    return false;
  }
  let dmg = kind === "fist" ? 1 : 2;
  // Le poing d'un Stand de combat brise un homme ordinaire.
  if (kind === "fist" && a.stand && (STAND_PUNCH[a.stand] ?? 0) >= 1 && !t.standUser) dmg += 1;
  if (a.ai === "fugo") dmg = 2;
  if (r.crit) dmg += 1;
  if (hasStatus(t, "guardia") && kind === "fist") dmg -= 1;
  if (dmg <= 0) {
    narr(gs, `${t.id === "player" ? "Tu pares" : `${t.name} pare`} le coup.`);
    return true;
  }
  if (a.id !== "player" && t.id !== "player") narr(gs, `${a.name} touche ${t.name}.`);
  else if (a.id === "player") narr(gs, kind === "gun" ? `Ta balle touche ${t.name}.` : kind === "knife" ? `Ta lame entre dans ${t.name}.` : `Tu touches ${t.name}${r.crit ? " de plein fouet" : ""}.`);
  hurt(gs, s, t, dmg, lethal, a.id === "player" ? "player" : a.memberId ? `m:${a.memberId}` : a.id);
  if (kind === "gun") {
    s.data.gunUsed = true;
    if (r.fumble && s.place.crowd >= 2 && a.id === "player") s.data.bystanderHit = true;
  }
  if (a.ai === "fugo" && t.id === "player" && (a.anger ?? 0) >= 60 && (a.capsules ?? 0) > 0 && chance(gs, 0.3)) {
    releaseVirus(gs, s, a);
  }
  return true;
}

// ---------------------------------------------------------------- tour du joueur

/** Joue l'action du joueur, puis la réponse du monde, puis prépare l'échange suivant. */
export function beat(gs: GameState, fn: () => void): void {
  const s = gs.scene;
  if (!s) return;
  const p = me(s);
  clearStatus(p, "guardia");
  clearStatus(p, "schiva");
  fn();
  if (!s.over && s.kind === "fight") {
    for (const a of s.actors) if (a.side === "enemy") act(gs, s, a);
    for (const a of s.actors) if (a.side === "ally") act(gs, s, a);
    endOfBeat(gs, s);
  } else if (!s.over && s.kind === "talk") {
    talkReaction(gs, s);
  }
  if (!s.over) checkEnd(gs, s);
  if (!s.over) {
    s.beat += 1;
    if (s.kind === "fight") {
      planIntents(gs, s);
      announceIntents(gs, s);
    } else planTalkIntent(gs, s);
  }
  if (s.over) closeScene(gs);
}

function endOfBeat(gs: GameState, s: SceneState): void {
  virusTick(gs, s);
  if (s.floorSlick > 0) s.floorSlick -= 1;
  if (s.fire > 0) s.fire -= 1;
  for (const a of s.actors) {
    if (a.hidden > 0) a.hidden -= 1;
    if (a.ai === "fugo") clearStatus(a, "calmo");
  }
  const p = me(s);
  if (p.hidden === 0 && hasStatus(p, "svanito")) {
    clearStatus(p, "svanito");
    narr(gs, "On te remarque à nouveau.");
  }
  if (s.data.richiamo && Number(s.data.richiamo) <= s.beat) {
    const m = memberById(gs, String(s.data.richiamoId));
    s.data.richiamo = 0;
    if (m && m.status === "attivo" && !s.actors.some((a) => a.id === `m:${m.id}`)) {
      const a = memberActor(m);
      s.actors.push(a);
      narr(gs, `${m.name} surgit : ${g(m.sex, "il", "elle")} a senti l'appel du serment.`);
    }
  }
}

function checkEnd(gs: GameState, s: SceneState): void {
  const p = me(s);
  if (p.ferite >= 4) {
    s.over = true;
    s.outcome = "morte";
    return;
  }
  if (p.fled) {
    s.over = true;
    s.outcome = "fuga";
    return;
  }
  if (p.ferite >= 3) {
    if (activeEnemies(s).some(isKiller)) return; // il te reste un échange pour t'en sortir
    s.over = true;
    s.outcome = "sconfitta";
    return;
  }
  if (s.kind === "fight") {
    const act = activeEnemies(s);
    if (act.length) return;
    const pending = enemies(s).filter((e) => e.ferite === 3 && !e.fate && !e.fled);
    if (pending.length && !s.data.autoResolve) return; // le joueur doit décider de leur sort
    s.over = true;
    s.outcome = "vittoria";
  }
}

// ---------------------------------------------------------------- discussion

function talkTarget(s: SceneState): SceneActor | undefined {
  return s.actors.find((a) => a.side !== "player" && a.side !== "ally" && !isOut(a));
}

function planTalkIntent(gs: GameState, s: SceneState): void {
  const t = talkTarget(s);
  if (!t) return;
  const patience = Number(s.data.patience ?? 0);
  if (s.tension >= 80 && t.armed && t.attitude !== "terrorizzato") {
    t.intent = { kind: "attack", target: "player", text: `${t.name} glisse la main dans sa veste` };
  } else if (patience <= 1) {
    t.intent = { kind: "flee", text: `${t.name} regarde la porte : la conversation touche à sa fin` };
  } else if (s.tension >= 60) {
    t.intent = { kind: "guard", text: `${t.name} se crispe. Encore une menace, et ça éclate` };
  } else {
    t.intent = { kind: "talk", text: `${t.name} t'écoute` };
  }
  if (t.intent.kind !== "talk") log(gs, "intent", `${t.intent.text}.`);
}

function talkReaction(gs: GameState, s: SceneState): void {
  const t = talkTarget(s);
  if (!t) {
    s.over = true;
    s.outcome = s.outcome || "fine";
    return;
  }
  s.data.patience = Number(s.data.patience ?? 0) - 1;
  if (s.tension >= 100) {
    if (t.armed || t.ai === "sicario" || t.ai === "bruto" || t.ai === "fugo") {
      log(gs, "warn", `La tension éclate. ${t.name} passe à l'attaque.`);
      toFight(gs, s);
    } else {
      say(gs, t.name, "« Dehors. Sors d'ici. »");
      s.over = true;
      s.outcome = "rifiuto";
    }
    return;
  }
  if (t.intent?.kind === "attack" && s.tension >= 80) {
    log(gs, "warn", `${t.name} sort une arme.`);
    toFight(gs, s);
    return;
  }
  if (Number(s.data.patience) <= 0) {
    say(gs, t.name, pick(gs, ["« On a fini. »", "« J'ai autre chose à faire. »", "« Ça suffit pour aujourd'hui. »"]));
    s.over = true;
    s.outcome = s.outcome || "rifiuto";
  }
}

/** Une discussion qui tourne mal devient un combat. */
export function toFight(gs: GameState, s: SceneState): void {
  const target = talkTarget(s);
  s.kind = "fight";
  s.tension = 100;
  for (const a of s.actors) {
    if (a === target) a.side = "enemy";
    else if (a.side === "neutral" && a.npcId && s.data.guards) a.side = "enemy";
  }
  const t = enemies(s)[0];
  if (t && t.vt === "civile") {
    t.ai = "civile";
  }
  for (const m of activeMembers(gs)) {
    if (m.task?.kind === "scorta" && m.ferite < 3 && !s.actors.some((a) => a.id === `m:${m.id}`)) s.actors.push(memberActor(m));
  }
  planIntents(gs, s);
  announceIntents(gs, s);
}

function progressTalk(gs: GameState, s: SceneState, t: SceneActor, n: number): void {
  t.persuasion += n;
  if (t.persuasion >= t.resist) {
    s.over = true;
    s.outcome = "accordo";
    GOALS[s.goal]?.onWin?.(gs, s);
  }
}

// ---------------------------------------------------------------- options

function C(id: string, label: string, group: string, run: () => void, extra: Partial<Choice> = {}): Choice {
  return { id, label, group, run, ...extra };
}

export function sceneOptions(gs: GameState): Choice[] {
  const s = gs.scene;
  if (!s) return [];
  const out: Choice[] = [];
  const goal = GOALS[s.goal];
  if (s.kind === "talk") talkOptions(gs, s, out);
  else fightOptions(gs, s, out);
  // Les options propres à l'objectif passent, elles aussi, par un échange complet.
  if (goal?.options) out.push(...goal.options(gs, s).map((c) => ({ ...c, run: () => beat(gs, c.run) })));
  // Jamais de cul-de-sac : s'il n'y a plus rien à faire, on s'en va.
  if (!out.some((o) => !o.disabled)) {
    out.push(C("sc:end", "Partir", "Fin", () => {
      s.over = true;
      s.outcome = s.outcome || (activeEnemies(s).length ? "ritirata" : "vittoria");
      closeScene(gs);
    }));
  }
  return out;
}

function talkOptions(gs: GameState, s: SceneState, out: Choice[]): void {
  const t = talkTarget(s);
  if (!t) {
    out.push(C("sc:leave", "Partir", "Fin", () => beat(gs, () => { s.over = true; s.outcome = "fine"; })));
    return;
  }
  const p = gs.player;
  const listened = !!s.data.listened;
  const reveal = (n: number) => (listened ? ` — progrès ${Math.min(t.persuasion + n, t.resist)}/${t.resist}` : "");
  if (!s.data.noPersuade) {
    const pc = bound(30 + p.attrs.carisma * 12 - t.sangue * 6 + (gs.npcs[t.npcId ?? ""]?.rel ?? 0) / 4 - p.ferite * 5);
    out.push(C("sc:convince", `Convaincre ${t.name}`, "Parole", () => beat(gs, () => {
      const r = rollPct(gs, pc);
      gainXp(gs, "carisma", 1);
      if (r.ok) {
        say(gs, t.name, pick(gs, ["« Hm. Continue. »", "« Ce n'est pas idiot. »", "« Peut-être. Peut-être. »"]));
        s.tension = clamp(s.tension - 5, 0, 100);
        progressTalk(gs, s, t, r.crit ? 40 : 25);
      } else {
        say(gs, t.name, pick(gs, ["« Tu me prends pour qui ? »", "« Non. »", "« Ça ne marche pas avec moi. »"]));
        s.tension = clamp(s.tension + 8, 0, 100);
      }
    }), { chance: pc, hint: `la persuasion avance${reveal(25)}` }));

    const pl = bound(30 + p.attrs.astuzia * 12 - t.astuzia * 8 + (p.background === "studente" ? 5 : 0));
    out.push(C("sc:lie", `Mentir à ${t.name}`, "Parole", () => beat(gs, () => {
      const r = rollPct(gs, pl);
      gainXp(gs, "astuzia", 1);
      if (r.ok) {
        say(gs, t.name, "« … D'accord. »");
        s.data.lied = true;
        p.deceptions += r.crit ? 1 : 0;
        progressTalk(gs, s, t, 35);
      } else {
        say(gs, t.name, "« Tu mens. Je le vois. »");
        s.tension = clamp(s.tension + 25, 0, 100);
        s.data.caughtLying = true;
        if (t.npcId) relNpc(gs, t.npcId, -10);
      }
    }), { chance: pl, hint: "gros progrès ; si ça rate, il le sait", risk: "danger" }));

    const pt = bound(25 + Math.max(p.attrs.forza, p.attrs.carisma) * 10 + gs.rep.paura / 3 - t.sangue * 8 + (t.vt === "civile" ? 10 : 0));
    out.push(C("sc:threaten", `Menacer ${t.name}`, "Parole", () => beat(gs, () => {
      const r = rollPct(gs, pt);
      gainXp(gs, "sangue", 1);
      s.data.threatened = true;
      if (r.ok) {
        say(gs, t.name, pick(gs, ["« D'accord, d'accord ! »", "« Calme-toi… »", "« Pas la peine de… Bon. »"]));
        s.tension = clamp(s.tension + 12, 0, 100);
        if (t.npcId) fearNpc(gs, t.npcId, 20);
        t.attitude = "terrorizzato";
        progressTalk(gs, s, t, 40);
      } else {
        say(gs, t.name, "« Tu crois me faire peur ? »");
        s.tension = clamp(s.tension + 30, 0, 100);
        if (t.npcId) relNpc(gs, t.npcId, -15);
      }
    }), { chance: pt, hint: "fait monter la tension", risk: t.vt === "civile" ? "violation" : "danger" }));

    const bribe = Number(s.data.bribe ?? NPC[t.npcId ?? ""]?.bribe ?? 0);
    const incorruptible = !!s.data.incorruptible || t.npcId === "cimmino" || t.npcId === "raffaele" || t.npcId === "fugo";
    if (bribe > 0 || incorruptible) {
      const cost = bribe || 500;
      out.push(C("sc:bribe", `Glisser une enveloppe à ${t.name} (${cost} €)`, "Parole", () => beat(gs, () => {
        if (incorruptible) {
          say(gs, t.name, "« Range ça. Tout de suite. »");
          s.tension = clamp(s.tension + 35, 0, 100);
          if (t.npcId) relNpc(gs, t.npcId, -20);
          return;
        }
        addMoney(gs, -cost, `enveloppe pour ${t.name}`);
        say(gs, t.name, "L'enveloppe disparaît dans une poche.");
        progressTalk(gs, s, t, 55);
      }), { disabled: p.money < cost ? "pas assez d'argent" : undefined, hint: incorruptible ? "certains ne s'achètent pas" : "presque sûr" }));
    }

    const pf = bound(40 + p.attrs.carisma * 10 - t.astuzia * 5);
    out.push(C("sc:flatter", `Flatter ${t.name}`, "Parole", () => beat(gs, () => {
      const r = rollPct(gs, pf);
      if (r.ok) {
        say(gs, t.name, pick(gs, ["Un demi-sourire.", "« Tu parles bien, toi. »", "Il se détend un peu."]));
        s.tension = clamp(s.tension - 10, 0, 100);
        progressTalk(gs, s, t, 10);
      } else {
        say(gs, t.name, "« Garde tes compliments. »");
      }
    }), { chance: pf, hint: "fait baisser la tension" }));
  }
  if (p.stand === "every_breath" && !listened) {
    out.push(C("sc:listen", "Écouter le souffle", "Stand", () => {
      s.data.listened = true;
      const fear = gs.npcs[t.npcId ?? ""]?.fear ?? 0;
      log(gs, "narr", `Tu écoutes le souffle de ${t.name}. ${fear > 40 ? "Il a peur de toi." : s.tension > 50 ? "Il est tendu, prêt à exploser." : "Il est calme."} Il lui faudrait ${Math.max(0, t.resist - t.persuasion)} de persuasion encore.${s.data.truthHint ? ` ${s.data.truthHint}` : ""}`);
    }, { hint: "gratuit : tu sais s'il ment, s'il a peur, et où il en est" }));
  }
  if (GOALS[s.goal]?.topics !== false && t.npcId) {
    out.push(...topicOptions(gs, s, t));
  }
  out.push(C("sc:attack", `Frapper ${t.name}`, "Violence", () => {
    s.data.playerStarted = true;
    toFight(gs, s);
  }, {
    risk: t.vt === "civile" || t.vt === "passione" ? "violation" : "danger",
    hint: t.vt === "passione" ? "un homme de la famille : la discussion devient un combat" : "la discussion devient un combat",
  }));
  out.push(C("sc:leave", "Mettre fin à la discussion", "Fin", () => beat(gs, () => {
    s.over = true;
    s.outcome = s.outcome || "ritirata";
  })));
}

// Les sujets viennent du contenu (dialogue.ts), enregistrés au chargement.
export type TopicProvider = (gs: GameState, s: SceneState, t: SceneActor) => Choice[];
let topicProvider: TopicProvider = () => [];
export function setTopicProvider(fn: TopicProvider): void {
  topicProvider = fn;
}
function topicOptions(gs: GameState, s: SceneState, t: SceneActor): Choice[] {
  return topicProvider(gs, s, t);
}

function fightOptions(gs: GameState, s: SceneState, out: Choice[]): void {
  const p = me(s);
  const pending = enemies(s).filter((e) => e.ferite === 3 && !e.fate && !e.fled);
  const act = activeEnemies(s);
  // À terre, face à quelqu'un qui veut ta mort : un dernier échange pour t'en sortir.
  const killers = act.filter(isKiller);
  if (p.ferite >= 3 && killers.length) {
    const k = killers[0];
    let pb = 15 + gs.player.attrs.carisma * 5 + (k.npcId ? (gs.npcs[k.npcId]?.rel ?? 0) / 3 : 0) - k.sangue * 3 + (k.vt === "passione" ? 5 : 0);
    if (k.ai === "fugo") pb = Number(gs.flags.fugoRespect ?? 0) >= 3 ? 30 : 4;
    if (k.ai === "mista") pb = 10;
    pb = bound(pb);
    out.push(C("sc:beg", `Implorer ${k.name} de t'épargner`, "À terre", () => beat(gs, () => {
      if (rollPct(gs, pb).ok) {
        s.over = true;
        s.outcome = "pietà";
        narr(gs, k.ai === "fugo" ? "Fugo baisse les poings. Purple Haze recule en grognant." : `${k.name} hésite, puis baisse son arme. « Dégage. Et que je ne te revoie plus. »`);
        addRep(gs, "rispetto", -3, "tu as supplié", true);
      } else narr(gs, `${k.name} ne t'écoute pas.`);
    }), { chance: pb, hint: "la vie sauve, et la honte" }));
  }
  for (const e of act) {
    if (e.zone === "vicino") {
      const pc = hitChance(gs, s, p, e, "fist");
      out.push(C(`sc:hit:${e.id}`, `Frapper ${e.name}${p.stand && STAND_PUNCH[p.stand] > 0 ? " (avec ton Stand)" : ""}`, "Attaque", () => beat(gs, () => {
        gainXp(gs, "forza", 1);
        strike(gs, s, p, e, "fist", false);
      }), { chance: pc, hint: e.hidden > 0 ? "tu ne le vois pas" : "pour neutraliser" }));
      if (p.armed === "coltello") {
        const pk = hitChance(gs, s, p, e, "knife");
        out.push(C(`sc:stab:${e.id}`, `Poignarder ${e.name}`, "Attaque", () => beat(gs, () => {
          s.lethalUsed = true;
          strike(gs, s, p, e, "knife", true);
        }), { chance: pk, risk: "mortel", hint: "pour tuer" }));
      }
      if (e.armed && e.ai !== "fugo") {
        const pd = bound(35 + gs.player.attrs.forza * 8 + gs.player.attrs.astuzia * 4 - e.forza * 8);
        out.push(C(`sc:disarm:${e.id}`, `Désarmer ${e.name}`, "Attaque", () => beat(gs, () => {
          if (rollPct(gs, pd).ok) {
            e.armed = "";
            narr(gs, `Tu arraches l'arme des mains de ${e.name}.`);
          } else narr(gs, `${e.name} garde son arme.`);
        }), { chance: pd }));
      }
    } else if (e.zone === "distante") {
      out.push(C(`sc:approach:${e.id}`, `Foncer sur ${e.name}`, "Mouvement", () => beat(gs, () => {
        e.zone = "vicino";
        if (hasStatus(p, "nube") || s.virus.beats > 0) clearStatus(p, "nube");
        narr(gs, `Tu fonces sur ${e.name}.`);
      })));
    }
    if (p.armed === "pistola") {
      const pg = hitChance(gs, s, p, e, "gun");
      out.push(C(`sc:shoot:${e.id}`, `Tirer sur ${e.name}`, "Attaque", () => beat(gs, () => {
        s.lethalUsed = true;
        strike(gs, s, p, e, "gun", true);
      }), { chance: pg, risk: "mortel", hint: s.place.crowd >= 2 ? "la foule : une balle perdue peut toucher un passant" : "pour tuer ; ça s'entend" }));
    }
    if (e.ai !== "fugo" && e.ai !== "mista") {
      const pi = bound(35 + gs.player.attrs.carisma * 8 + gs.rep.paura / 4 + e.ferite * 12 - e.sangue * 8 + (s.lethalUsed ? 10 : 0));
      out.push(C(`sc:intimidate:${e.id}`, `Intimider ${e.name}`, "Parole", () => beat(gs, () => {
        if (rollPct(gs, pi).ok) {
          if (chance(gs, 0.5) || e.ai === "civile") {
            e.surrendered = true;
            say(gs, e.name, "« Basta ! Basta, c'est bon ! »");
          } else {
            e.fled = true;
            e.zone = "fuori";
            narr(gs, `${e.name} détale.`);
          }
        } else {
          say(gs, e.name, "« Viens me chercher. »");
          e.morale += 10;
        }
      }), { chance: pi, hint: "il se rend ou s'enfuit" }));
    }
  }
  // Le sort des vaincus.
  for (const e of pending) {
    out.push(C(`sc:finish:${e.id}`, `Achever ${e.name}`, "Les vaincus", () => beat(gs, () => {
      e.ferite = 4;
      e.killedBy = "player";
      e.fate = "giustiziato";
      s.lethalUsed = true;
      narr(gs, `Tu achèves ${e.name}.`);
    }), { risk: "mortel", hint: e.vt === "passione" ? "un homme de Passione : sans ordre, c'est le sang de la famille" : e.vt === "civile" ? "un innocent" : "un acte qui se saura" }));
    out.push(C(`sc:spare:${e.id}`, `Épargner ${e.name}`, "Les vaincus", () => beat(gs, () => {
      e.fate = "risparmiato";
      narr(gs, `Tu laisses ${e.name} à terre. ${g(e.sex, "Il", "Elle")} s'en souviendra.`);
    }), { hint: "il vivra, et il parlera de toi" }));
  }
  if (pending.length > 1) {
    out.push(C("sc:spareall", "Laisser les vaincus et partir", "Les vaincus", () => beat(gs, () => {
      for (const e of pending) e.fate = "risparmiato";
    })));
  }
  if (act.length) {
    out.push(C("sc:guard", "Se mettre en garde", "Défense", () => beat(gs, () => {
      setStatus(p, "guardia");
      narr(gs, "Tu te couvres.");
    }), { hint: "les coups portent moins (−20 %, poings amortis)" }));
    const ps = bound(30 + gs.player.attrs.astuzia * 10);
    out.push(C("sc:dodge", "Esquiver", "Défense", () => beat(gs, () => {
      setStatus(p, "schiva");
      narr(gs, "Tu guettes le geste annoncé.");
      gainXp(gs, "astuzia", 1);
    }), { hint: `les attaques contre toi perdent 30 %` }));
    const vicinoE = act.filter((e) => e.zone === "vicino").length;
    if (vicinoE) {
      out.push(C("sc:back", s.virus.beats > 0 && hasStatus(p, "nube") ? "Sortir du nuage" : "Reculer, hors de portée", "Mouvement", () => beat(gs, () => {
        for (const e of act) if (e.zone === "vicino") e.zone = "distante";
        for (const a of allies(s)) a.zone = "distante";
        clearStatus(p, "nube");
        narr(gs, s.virus.beats > 0 ? "Tu recules hors du nuage violet." : "Tu romps le contact.");
      }), { hint: "les adversaires devront revenir sur toi" }));
    }
    const pfl = fleeChance(gs, s);
    out.push(C("sc:flee", "Fuir", "Mouvement", () => beat(gs, () => {
      if (rollPct(gs, pfl).ok) {
        p.fled = true;
        narr(gs, "Tu t'échappes.");
      } else narr(gs, "Pas d'issue : on te barre la route.");
    }), { chance: pfl, hint: "la scène se termine si tu réussis" }));
    void ps;
  }
  standFightOptions(gs, s, out);
  envOptions(gs, s, out);
  fugoTalkOptions(gs, s, out);
}

export function fleeChance(gs: GameState, s: SceneState): number {
  const p = me(s);
  const near = activeEnemies(s).filter((e) => e.zone === "vicino").length;
  let pct = 35 + p.astuzia * 8 + s.place.crowd * 5 + (s.place.light !== "sole" ? 8 : 0) - near * 12 - p.ferite * 8;
  if (p.hidden > 0) pct += 40;
  if (s.data.trapped) pct -= 40;
  if (activeEnemies(s).some((e) => e.ai === "mista")) pct -= 15;
  return bound(pct);
}

// ---------------------------------------------------------------- Stands du joueur en combat

function spend(gs: GameState, cost: number): boolean {
  if (gs.player.spirito < cost) return false;
  gs.player.spirito -= cost;
  return true;
}

function standFightOptions(gs: GameState, s: SceneState, out: Choice[]): void {
  const p = me(s);
  const sp = gs.player.spirito;
  const act = activeEnemies(s);
  const no = (cost: number) => (sp < cost ? `il te faut ${cost} d'esprit` : undefined);
  switch (gs.player.stand) {
    case "smooth_criminal": {
      for (const e of act.filter((x) => x.zone === "vicino")) {
        const pc = hitChance(gs, s, p, e, "fist");
        out.push(C(`sc:stand:raffica:${e.id}`, `Smooth Criminal — Rafale sur ${e.name}`, "Stand", () => beat(gs, () => {
          spend(gs, 1);
          narr(gs, "Smooth Criminal frappe, encore, encore.");
          strike(gs, s, p, e, "fist", false);
          if (!isOut(e)) strike(gs, s, p, e, "fist", false);
        }), { chance: pc, disabled: no(1), hint: "deux attaques — 1 esprit" }));
        if (e.armed || e.ai === "fugo") {
          out.push(C(`sc:stand:presa:${e.id}`, e.ai === "fugo" ? "Smooth Criminal — rendre glissants les poings de Purple Haze" : `Smooth Criminal — faire glisser l'arme de ${e.name}`, "Stand", () => beat(gs, () => {
            spend(gs, 1);
            if (e.ai === "fugo") {
              s.data.capsuleBlocked = true;
              narr(gs, "Tu effleures les poings de Purple Haze : plus aucun frottement. Les capsules ne se briseront pas cette fois.");
            } else {
              e.armed = "";
              narr(gs, `L'arme glisse des mains de ${e.name} comme un savon.`);
            }
          }), { disabled: no(1), hint: e.ai === "fugo" ? "la prochaine capsule ne se brise pas — 1 esprit" : "désarme à coup sûr — 1 esprit" }));
        }
      }
      if (act.length) {
        out.push(C("sc:stand:suolo", "Smooth Criminal — Sans friction : le sol", "Stand", () => beat(gs, () => {
          spend(gs, 2);
          s.floorSlick = 2;
          narr(gs, "Le sol perd tout frottement. Le premier qui bouge tombe.");
        }), { disabled: no(2), hint: "deux échanges : ceux qui chargent ou frappent au contact risquent de tomber, tes alliés aussi — 2 esprit" }));
        out.push(C("sc:stand:scivolata", "Smooth Criminal — Scivolata", "Stand", () => beat(gs, () => {
          spend(gs, 1);
          const anyNear = act.some((e) => e.zone === "vicino");
          if (anyNear) {
            for (const e of act) if (e.zone === "vicino") e.zone = "distante";
            clearStatus(p, "nube");
            narr(gs, "Tu glisses sur trois mètres, hors de portée.");
          } else {
            const e = act[0];
            e.zone = "vicino";
            narr(gs, `Tu glisses jusqu'à ${e.name}.`);
          }
          setStatus(p, "schiva");
        }), { disabled: no(1), hint: "change de distance et esquive le prochain coup — 1 esprit" }));
      }
      break;
    }
    case "every_breath": {
      for (const e of act) {
        const marked = gs.player.marks.includes(e.npcId ?? e.id) || hasStatus(e, "marchiato");
        if (!marked && e.zone === "vicino") {
          out.push(C(`sc:stand:marchio:${e.id}`, `Every Breath You Take — marquer ${e.name}`, "Stand", () => beat(gs, () => {
            spend(gs, 1);
            setStatus(e, "marchiato");
            if (e.npcId && gs.player.marks.length < 3 && !gs.player.marks.includes(e.npcId)) gs.player.marks.push(e.npcId);
            narr(gs, `Ton Stand effleure la gorge de ${e.name}. Tu entends son souffle, maintenant. Partout.`);
          }), { disabled: no(1), hint: "permet de lui couper le souffle ; hors combat, tu sauras où il est — 1 esprit" }));
        }
        if (marked) {
          out.push(C(`sc:stand:trattenere:${e.id}`, `Every Breath You Take — couper le souffle de ${e.name}`, "Stand", () => beat(gs, () => {
            spend(gs, 2);
            if (hasStatus(e, "stordito")) hurt(gs, s, e, 1, false, "player");
            setStatus(e, "stordito");
            if (e.intent?.ability === "capsula") s.data.capsuleBlocked = true;
            narr(gs, `${e.name} porte les mains à sa gorge. Plus d'air.`);
          }), { disabled: no(2), hint: "il ne pourra rien faire au prochain échange — 2 esprit" }));
        }
      }
      if (act.length && !s.data.listenedFight) {
        out.push(C("sc:stand:ascoltare", "Every Breath You Take — écouter les souffles", "Stand", () => {
          s.data.listenedFight = true;
          for (const e of act) {
            narr(gs, `${e.name} : ${e.intent ? e.intent.text : "rien"}. Blessures ${e.ferite}/3, ${e.morale < 30 ? "il a peur" : "il tient"}.${e.ai === "fugo" ? ` Il reste ${e.capsules} capsules. Colère ${e.anger ?? 0}.` : ""}`);
          }
          setStatus(p, "schiva");
        }, { hint: "gratuit : tu lis leurs intentions, et tu esquives mieux" }));
      }
      break;
    }
    case "invisible_touch": {
      if (act.length && p.hidden <= 0) {
        out.push(C("sc:stand:svanire", "Invisible Touch — Svanire", "Stand", () => beat(gs, () => {
          spend(gs, 2);
          p.hidden = 2;
          setStatus(p, "svanito");
          narr(gs, "Invisible Touch pose la main sur ton épaule. Plus personne ne te remarque.");
        }), { disabled: no(2), hint: "deux échanges : on ne peut plus te viser, ton prochain coup surprend (+30 %) — 2 esprit" }));
      }
      for (const e of act.filter((x) => x.zone === "vicino" && x.armed)) {
        out.push(C(`sc:stand:disarmare:${e.id}`, `Invisible Touch — faire oublier son arme à ${e.name}`, "Stand", () => beat(gs, () => {
          spend(gs, 1);
          e.armed = "";
          narr(gs, `${e.name} baisse les yeux sur sa main vide sans comprendre ce qu'il cherchait.`);
        }), { disabled: no(1), hint: "désarme à coup sûr — 1 esprit" }));
      }
      break;
    }
    case "brothers_in_arms": {
      const bros = brothersPresent(gs, s);
      if (act.length && bros.length && !hasStatus(p, "scudo")) {
        out.push(C("sc:stand:scudo", `Brothers in Arms — Bouclier fraternel (${bros.length} frère${bros.length > 1 ? "s" : ""})`, "Stand", () => beat(gs, () => {
          spend(gs, 1);
          setStatus(p, "scudo");
          narr(gs, "Le serment s'étend sur toi comme un bouclier.");
        }), { disabled: no(1), hint: "le prochain coup est réparti entre tes frères — 1 esprit" }));
      }
      const absent = gs.player.brothers.filter((id) => {
        const m = memberById(gs, id);
        return m && m.status === "attivo" && m.ferite < 3 && !s.actors.some((a) => a.memberId === id);
      });
      if (act.length && absent.length && !s.data.richiamo) {
        out.push(C("sc:stand:richiamo", "Brothers in Arms — Richiamo", "Stand", () => beat(gs, () => {
          spend(gs, 1);
          s.data.richiamo = s.beat + 1;
          s.data.richiamoId = absent[0];
          narr(gs, "Tu tires sur le fil du serment. Quelque part, un frère lève la tête.");
        }), { disabled: no(1), hint: "un frère absent arrive au prochain échange — 1 esprit" }));
      }
      break;
    }
  }
}

// ---------------------------------------------------------------- le lieu

function envOptions(gs: GameState, s: SceneState, out: Choice[]): void {
  const pl = s.place;
  const f = pl.features;
  const act = activeEnemies(s);
  if (!act.length) return;
  const windows = f.some((x) => ["volets", "fenetres", "vitres", "rideaux", "vitraux"].includes(x));
  const day = gs.phase <= 1;
  if (pl.indoor && windows && day && pl.light !== "sole") {
    out.push(C("sc:env:volets", "Ouvrir grand les volets", "Lieu", () => beat(gs, () => {
      pl.light = "sole";
      s.dark = 0;
      narr(gs, "Tu arraches les volets. Le soleil de Naples entre à flots.");
      if (s.virus.beats > 0) s.virus.beats = 0;
    }), { hint: "le soleil tue le virus de Purple Haze" }));
  }
  if (pl.indoor && day && f.includes("porta")) {
    out.push(C("sc:env:fuori", "Sortir dans la rue, au soleil", "Lieu", () => beat(gs, () => {
      pl.indoor = false;
      pl.light = "sole";
      pl.label = `Devant ${pl.label}`;
      s.dark = 0;
      clearStatus(me(s), "nube");
      narr(gs, "Tu passes la porte. Dehors, le soleil.");
    }), { hint: "le combat continue dehors, en plein jour" }));
  }
  if (f.includes("forno") || f.includes("cucina")) {
    out.push(C("sc:env:forno", f.includes("forno") ? "Ouvrir la gueule du four à bois" : "Allumer tous les feux de la cuisine", "Lieu", () => beat(gs, () => {
      s.fire = 2;
      if (s.virus.beats > 0) s.virus.beats = Math.max(0, s.virus.beats - 2);
      narr(gs, "Une lumière orange et brûlante envahit la pièce.");
    }), { hint: "la lumière du feu affaiblit le virus (pas autant que le soleil)" }));
  }
  if (f.includes("etals") || f.includes("caisses") || f.includes("tavoli")) {
    const near = act.filter((e) => e.zone === "vicino");
    if (near.length) {
      const pc = bound(40 + gs.player.attrs.forza * 8);
      out.push(C("sc:env:renverser", f.includes("tavoli") ? "Renverser une table sur eux" : "Renverser un étal sur eux", "Lieu", () => beat(gs, () => {
        if (rollPct(gs, pc).ok) {
          for (const e of near) setStatus(e, "a_terra");
          narr(gs, "Tout s'effondre sur eux.");
        } else narr(gs, "Ils esquivent le fracas.");
      }), { chance: pc, hint: "ceux au contact tombent" }));
    }
  }
  if (f.includes("escaliers") && !hasStatus(me(s), "guardia")) {
    out.push(C("sc:env:escaliers", "Prendre les escaliers", "Lieu", () => beat(gs, () => {
      setStatus(me(s), "guardia");
      for (const e of act) if (e.zone === "vicino") e.zone = "distante";
      narr(gs, "Tu montes quelques marches. D'en haut, tu les vois venir.");
    }), { hint: "position haute : on t'atteint moins bien" }));
  }
  if (f.includes("eau")) {
    out.push(C("sc:env:eau", "Plonger dans l'eau", "Lieu", () => beat(gs, () => {
      me(s).fled = true;
      narr(gs, "Tu sautes. L'eau noire du port se referme sur toi.");
    }), { hint: "fuite presque sûre, mais tu abandonnes tout" }));
  }
  if (f.includes("foule") && pl.crowd >= 2) {
    out.push(C("sc:env:foule", "Te fondre dans la foule", "Lieu", () => beat(gs, () => {
      me(s).hidden = 1;
      for (const e of act) if (e.zone === "vicino") e.zone = "distante";
      narr(gs, "Tu disparais entre les épaules et les sacs.");
    }), { hint: "on te perd de vue un instant" }));
  }
}

// ---------------------------------------------------------------- parler à Fugo pendant le combat

function fugoTalkOptions(gs: GameState, s: SceneState, out: Choice[]): void {
  const fugo = activeEnemies(s).find((e) => e.ai === "fugo");
  if (!fugo) return;
  out.push(C("sc:taunt", "Provoquer Fugo", "Parole", () => beat(gs, () => {
    fugo.anger = clamp((fugo.anger ?? 0) + 35, 0, 100);
    say(gs, gs.player.name, pick(gs, ["« Tu étais où, à Venise, quand ils sont partis sans toi ? »", "« Le petit génie qui obéit à un gamin. »", "« Giorno te garde en laisse. »"]));
    narr(gs, "Les veines du front de Fugo gonflent. Il ne se contrôle plus très bien — ni son Stand.");
  }), { risk: "danger", hint: "il frappe plus fort, sans prudence : il peut lâcher le virus sur lui-même" }));
  const pr = bound(12 + gs.player.attrs.astuzia * 7 + gs.player.attrs.carisma * 3 + gs.rep.onore / 4 - (fugo.anger ?? 0) / 3 + (s.data.innocent ? 25 : 0) + (gs.player.background === "studente" ? 8 : 0));
  out.push(C("sc:reason", "Raisonner Fugo", "Parole", () => beat(gs, () => {
    if (rollPct(gs, pr).ok) {
      say(gs, "Fugo", "« … Vous avez peut-être raison. Je vais rapporter vos paroles. Telles quelles. »");
      for (const e of enemies(s)) if (!isOut(e)) e.surrendered = true;
      s.data.truce = true;
    } else {
      say(gs, "Fugo", "« Vous parlez beaucoup pour quelqu'un dans votre situation. »");
      fugo.anger = clamp((fugo.anger ?? 0) + 10, 0, 100);
    }
  }), { chance: pr, hint: "il respecte l'intelligence et la franchise" }));
  const sheila = s.actors.find((a) => a.npcId === "sheila" && !isOut(a));
  if (sheila && sheila.zone === "vicino" && !s.data.hostage) {
    const ph = bound(30 + gs.player.attrs.forza * 10 - sheila.forza * 6);
    out.push(C("sc:hostage", "Saisir Sheila E et t'en servir de bouclier", "Parole", () => beat(gs, () => {
      if (rollPct(gs, ph).ok) {
        s.data.hostage = true;
        setStatus(sheila, "stordito");
        fugo.anger = clamp((fugo.anger ?? 0) + 40, 0, 100);
        narr(gs, "Tu tiens Sheila E contre toi. Fugo s'arrête net. Il ne lâchera pas le virus sur elle.");
      } else narr(gs, "Sheila E se dégage d'un coup de coude.");
    }), { chance: ph, risk: "danger", hint: "Fugo retient le virus tant que tu la tiens ; il ne te le pardonnera pas" }));
  }
}

// ---------------------------------------------------------------- fin de scène

/** Témoins de la scène, pour les actes qui en découlent. */
export function sceneWitnesses(gs: GameState, s: SceneState): string[] {
  const w: string[] = [];
  if (s.place.crowd >= 1) w.push(`c:${s.place.district}`);
  for (const a of s.actors) {
    if (a.side === "player") continue;
    if (a.ferite >= 4) continue;
    if (a.memberId) w.push(`m:${a.memberId}`);
    else if (a.npcId) w.push(a.npcId);
    else if (a.side === "enemy" || a.side === "neutral") w.push(`x:${a.name}|${s.place.district}`);
  }
  return w;
}

function violenceDeeds(gs: GameState, s: SceneState): void {
  if (s.data.noDeeds) return;
  const others = s.actors.filter((a) => a.side === "enemy" || a.side === "neutral");
  const byUs = (a: SceneActor) => (a.hitBy ?? []).some((h) => h === "player" || h.startsWith("m:"));
  const killed = others.filter((a) => a.ferite >= 4 && a.killedBy && (a.killedBy === "player" || a.killedBy.startsWith("m:")));
  const beaten = others.filter((a) => a.ferite >= 1 && a.ferite < 4 && byUs(a));
  const witnesses = sceneWitnesses(gs, s);
  const selfDefense = !!s.data.selfDefense && !s.data.playerStarted;
  for (const k of killed) {
    commitDeed(gs, {
      kind: "omicidio",
      text: `tué ${k.name}${s.place.district ? "" : ""}`,
      district: s.place.district,
      victim: k.npcId ?? `x:${k.name}|${s.place.district}`,
      victimType: k.vt ?? "criminale",
      witnesses: witnesses.filter((w) => w !== k.npcId),
      evidence: s.data.gunUsed ? 2 : 1,
      public: s.place.crowd >= 2,
      ordered: !!s.data.ordered,
      actor: k.killedBy === "player" ? "player" : k.killedBy,
      rep: selfDefense && k.vt !== "civile" ? { onore: -2 } : undefined,
    });
    if (k.npcId && gs.npcs[k.npcId]) gs.npcs[k.npcId].alive = false;
  }
  if (beaten.length && !s.data.noBeatDeed) {
    const worst = beaten.some((b) => b.vt === "civile") ? "civile" : beaten.some((b) => b.vt === "passione") ? "passione" : beaten.some((b) => b.vt === "polizia") ? "polizia" : "criminale";
    const names = beaten.map((b) => b.name);
    commitDeed(gs, {
      kind: "pestaggio",
      text: `tabassé ${names.length > 2 ? `${names.slice(0, 2).join(", ")} et d'autres` : names.join(" et ")}`,
      district: s.place.district,
      victim: beaten[0].npcId ?? `x:${beaten[0].name}|${s.place.district}`,
      victimType: selfDefense && worst !== "civile" ? "criminale" : worst,
      witnesses,
      evidence: 1,
      public: s.place.crowd >= 2,
      rep: selfDefense ? { onore: 0, rispetto: 3, paura: 2 } : undefined,
    });
    for (const b of beaten) if (b.npcId && gs.npcs[b.npcId]) addStatusNpc(gs, b.npcId, "ferito");
  }
  const spared = others.filter((a) => a.fate === "risparmiato" && a.ferite === 3);
  if (spared.length && (s.data.spareCounts || spared.some((x) => x.vt === "passione" || x.standUser))) {
    commitDeed(gs, { kind: "risparmiato", text: `épargné ${spared.map((x) => x.name).join(" et ")}`, district: s.place.district, witnesses, public: s.place.crowd >= 2 });
  }
  if (s.data.bystanderHit) {
    commitDeed(gs, { kind: "omicidio", text: `tué un passant d'une balle perdue à ${s.place.label}`, district: s.place.district, victimType: "civile", witnesses: [`c:${s.place.district}`], evidence: 2, public: true });
  }
}

function addStatusNpc(gs: GameState, id: string, st: string): void {
  const n = gs.npcs[id];
  if (n && !n.status.includes(st)) n.status.push(st);
}

export function closeScene(gs: GameState): void {
  const s = gs.scene;
  if (!s) return;
  const p = me(s);
  gs.player.ferite = clamp(p.ferite, 0, 4);
  // Les membres de la bande gardent leurs blessures.
  for (const a of s.actors) {
    if (!a.memberId) continue;
    const m = memberById(gs, a.memberId);
    if (!m) continue;
    m.ferite = clamp(a.ferite, 0, 4);
    if (a.ferite >= 4 && m.status === "attivo") {
      m.status = "morto";
      log(gs, "loss", `${m.name} est ${g(m.sex, "mort", "morte")}.`);
      for (const o of activeMembers(gs)) o.lealta = clamp(o.lealta - 5, 0, 100);
    }
  }
  if (s.kind === "fight" || s.tension >= 100) violenceDeeds(gs, s);
  if (s.outcome === "vittoria" && enemies(s).some((e) => e.standUser && e.ferite >= 3)) gs.player.standWins += 1;
  const goal = GOALS[s.goal];
  gs.scene = null;
  if (gs.mode.kind === "scene") gs.mode = { kind: "city" };
  goal?.onEnd?.(gs, s);
  if (gs.mode.kind === "end") return;
  if (s.outcome === "morte" || gs.player.ferite >= 4) {
    endGame(gs, String(s.data.deathEnding ?? "morte_in_strada"));
    return;
  }
  if ((s.outcome === "sconfitta" || s.outcome === "pietà") && !s.data.handledDefeat) {
    // On ne te prend que ce que tu as sur toi.
    const lost = Math.min(2000, Math.round(Math.max(0, gs.player.money) * 0.3));
    if (lost > 0) addMoney(gs, -lost, "on t'a fait les poches pendant que tu étais à terre");
    addRep(gs, "rispetto", -4, "tu as perdu un combat");
    narr(gs, "Tu te réveilles sur le pavé, la bouche pleine de sang.");
  }
  if (s.outcome === "fuga" && s.kind === "fight" && !s.data.noShame) {
    addRep(gs, "rispetto", -2, "tu as fui");
  }
  void randInt;
}
