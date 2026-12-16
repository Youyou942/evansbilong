// La bande (bible §5.7) : recrues, tâches de nuit, loyauté, trahisons.

import { memberTells } from "./org.ts";
import { BUSINESS } from "../content/businesses.ts";
import { DISTRICT, NAPLES } from "../content/districts.ts";
import { GEN_BIOS, GEN_TRAITS, RECRUITS, SURNAMES } from "../content/recruits.ts";
import { TASK } from "../content/backgrounds.ts";
import { commitDeed, learn } from "./deeds.ts";
import { addMoney, addRep } from "./rep.ts";
import { chance, pick, randInt } from "./rng.ts";
import type { Candidate, DistrictId, FactionId, GameState, Member, TaskKind } from "./types.ts";
import { activeMembers, businessesIn, districtName, FACTION_NAME, factionBusinesses, relFaction, SQUAD_LIMIT } from "./world.ts";
import { bound, clamp, g, log, money, nid } from "./util.ts";

export function squadLimit(gs: GameState): number {
  return SQUAD_LIMIT[gs.player.rank];
}

export function hasTrait(m: { traits: string[] }, t: string): boolean {
  return m.traits.includes(t);
}

// ---------------------------------------------------------------- recrues

export function refreshCandidates(gs: GameState): void {
  gs.candidates = gs.candidates.filter((c) => c.until >= gs.day);
  for (const r of RECRUITS) {
    if (r.from > gs.day) continue;
    if (gs.flags[`rec_${r.id}`]) continue; // déjà rencontré : recruté, parti ou mort
    if (gs.candidates.some((c) => c.id === r.id)) continue;
    gs.candidates.push({
      id: r.id, name: r.name, sex: r.sex, forza: r.forza, astuzia: r.astuzia, carisma: r.carisma,
      ambizione: r.ambizione, codice: r.codice, traits: [...r.traits], stand: r.stand, district: r.district,
      askPay: r.askPay, bio: r.bio, until: 999, minRispetto: r.minRispetto,
    });
  }
}

export function generateCandidate(gs: GameState, district?: DistrictId): Candidate {
  const sex = chance(gs, 0.35) ? "f" : "m";
  // Un nom que personne d'autre ne porte déjà dans la bande ou parmi les candidats.
  const taken = new Set([...Object.values(gs.members).map((m) => m.name), ...gs.candidates.map((c) => c.name)]);
  const free = SURNAMES.filter((n) => !taken.has(n));
  const name = pick(gs, free.length ? free : SURNAMES);
  const t1 = pick(gs, GEN_TRAITS);
  const traits = chance(gs, 0.5) ? [t1] : [...new Set([t1, pick(gs, GEN_TRAITS)])];
  const stats = [randInt(gs, 1, 4), randInt(gs, 1, 4), randInt(gs, 1, 3)];
  const c: Candidate = {
    id: nid(gs, "c"),
    name,
    sex,
    forza: stats[0],
    astuzia: stats[1],
    carisma: stats[2],
    ambizione: randInt(gs, 10, 80),
    codice: randInt(gs, -50, 60),
    traits,
    district: district ?? pick(gs, NAPLES),
    askPay: 100 + (stats[0] + stats[1] + stats[2]) * 25,
    bio: pick(gs, GEN_BIOS),
    until: gs.day + 6,
    minRispetto: randInt(gs, 0, 20),
  };
  gs.candidates.push(c);
  return c;
}

export function recruitChance(gs: GameState, c: Candidate, generous: boolean): number {
  const p = gs.player;
  let pct = 40 + p.attrs.carisma * 6 + (gs.rep.rispetto - c.minRispetto) * 0.8;
  if (c.codice > 30 && gs.rep.onore < 0) pct -= (c.codice - 30 - gs.rep.onore) / 2;
  if (c.codice > 20 && (p.epithets.includes("spacciatore") || p.epithets.includes("macellaio") || p.epithets.includes("infame"))) pct -= 25;
  if (c.codice < -20 && gs.rep.onore > 50) pct -= 10;
  if (hasTrait(c, "ambizioso") && p.rank >= 2) pct += 10;
  if (c.id === "cosimo" && p.background === "galeotto") pct += 25;
  if (c.id === "pina" && p.drugDeals > 0) pct -= 30;
  if (c.id === "gennaro" && gs.rep.onore >= 20) pct += 15;
  if (generous) pct += 20;
  return bound(pct);
}

export function makeMember(gs: GameState, c: Candidate, pay: number): Member {
  const m: Member = {
    id: c.id.startsWith("c") && !RECRUITS.some((r) => r.id === c.id) ? c.id.replace(/^c/, "m") : c.id,
    name: c.name,
    sex: c.sex,
    forza: c.forza,
    astuzia: c.astuzia,
    carisma: c.carisma,
    lealta: 55 + (hasTrait(c, "fedele") ? 15 : 0) + (pay > c.askPay ? 5 : 0),
    ambizione: c.ambizione,
    codice: c.codice,
    traits: [...c.traits],
    stand: c.stand,
    ferite: 0,
    status: "attivo",
    task: { kind: "scorta" },
    pay,
    joinedDay: gs.day,
    sworn: false,
    unpaidWeeks: 0,
    xp: 0,
    bio: c.bio,
  };
  gs.members.push(m);
  memberTells(gs, m.traits);
  gs.candidates = gs.candidates.filter((x) => x.id !== c.id);
  if (RECRUITS.some((r) => r.id === c.id)) gs.flags[`rec_${c.id}`] = true;
  return m;
}

// ---------------------------------------------------------------- tâches de nuit

function report(gs: GameState, text: string): void {
  log(gs, "report", text);
}

function arrestRisk(gs: GameState, m: Member, base: number): boolean {
  const p = base + gs.rep.calore / 260 - m.astuzia * 0.015;
  if (!chance(gs, clamp(p, 0.02, 0.6))) return false;
  m.status = "arrestato";
  gs.flags[`jail_${m.id}`] = gs.day + randInt(gs, 6, 14);
  report(gs, `${m.name} a été ${g(m.sex, "arrêté", "arrêtée")} par la police.`);
  addRep(gs, "calore", 4, "une arrestation dans ta bande", true);
  // Un homme peu loyal parle aux policiers : c'est une violation de l'omertà, et c'est toi qu'il donne.
  if (m.lealta < 35 && !gs.player.brothers.includes(m.id)) {
    for (const d of gs.deeds) if (d.knownBy.includes(`m:${m.id}`)) learn(gs, d, "police");
    report(gs, `${m.name} parle aux policiers.`);
    addRep(gs, "calore", 8, `${m.name} a parlé`);
  }
  return true;
}

function wound(gs: GameState, m: Member, n = 1): void {
  m.ferite = clamp(m.ferite + n, 0, 4);
  if (m.ferite >= 4) {
    m.status = "morto";
    report(gs, `${m.name} est ${g(m.sex, "mort", "morte")}.`);
    for (const o of activeMembers(gs)) o.lealta = clamp(o.lealta - 6, 0, 100);
    addRep(gs, "rispetto", -3, `la mort de ${m.name}`);
  }
}

export function resolveTasks(gs: GameState): void {
  const nurse = activeMembers(gs).some((m) => hasTrait(m, "infermiera"));
  for (const m of activeMembers(gs)) {
    const t = m.task ?? { kind: "riposo" as TaskKind };
    if (m.ferite >= 2 && t.kind !== "riposo") {
      report(gs, `${m.name} est trop ${g(m.sex, "blessé", "blessée")} pour travailler : ${g(m.sex, "il", "elle")} se repose.`);
      healMember(m, nurse);
      continue;
    }
    switch (t.kind) {
      case "riscuotere": taskRiscuotere(gs, m, t.district ?? gs.player.district); break;
      case "pattugliare": taskPattugliare(gs, m, t.district ?? gs.player.district); break;
      case "sorvegliare": taskSorvegliare(gs, m, (t.target as FactionId) ?? "baba"); break;
      case "reclutare": {
        const d = t.district ?? gs.player.district;
        if (chance(gs, 0.35 + m.carisma * 0.08)) {
          const c = generateCandidate(gs, d);
          report(gs, `${m.name} a trouvé quelqu'un à ${districtName(d)} : ${c.name}. ${g(c.sex, "Il", "Elle")} attend qu'on vienne lui parler.`);
        } else report(gs, `${m.name} a cherché des recrues à ${districtName(d)}, sans succès.`);
        break;
      }
      case "contrabbando": taskContrabbando(gs, m); break;
      case "spaccio": taskSpaccio(gs, m, t.district ?? gs.player.district); break;
      case "rapina": taskRapina(gs, m, t.district ?? gs.player.district); break;
      case "scorta": break;
      case "allenamento": {
        m.xp += 2;
        if (m.xp >= 6) {
          m.xp = 0;
          const stats: ("forza" | "astuzia" | "carisma")[] = ["forza", "astuzia", "carisma"];
          const low = stats.filter((s) => m[s] < 5).sort((a, b) => m[a] - m[b])[0];
          if (low) {
            m[low] += 1;
            report(gs, `${m.name} progresse (${low} ${m[low]}).`);
          }
        }
        break;
      }
      case "riposo": healMember(m, nurse); break;
      case "pulire": taskPulire(gs, m, t.target ?? ""); break;
      case "sabotare": taskSabotare(gs, m, (t.target as FactionId) ?? "baba"); break;
    }
  }
}

function healMember(m: Member, nurse: boolean): void {
  if (m.ferite > 0) m.ferite = clamp(m.ferite - (nurse ? 2 : 1), 0, 4);
}

function taskRiscuotere(gs: GameState, m: Member, d: DistrictId): void {
  const mine = businessesIn(d).filter((id) => gs.businesses[id].protector === "player");
  if (!mine.length) {
    report(gs, `${m.name} n'a rien à encaisser à ${districtName(d)} : aucun commerce n'y est sous ta protection.`);
    return;
  }
  let total = 0;
  for (const id of mine) {
    const b = gs.businesses[id];
    const def = BUSINESS[id];
    total += (def.base * b.prosperity) / 100 / 7 * (0.5 + 0.1 * m.carisma);
    b.pressure += def.poor ? 2 : 1;
    b.sentiment = clamp(b.sentiment - 2, -100, 100);
    if (def.poor && b.pressure > 8) {
      b.prosperity = clamp(b.prosperity - 8, 0, 100);
      if (b.prosperity < 20 && !gs.flags[`ruin_${id}`]) {
        gs.flags[`ruin_${id}`] = true;
        report(gs, `${def.owner} ne peut plus payer. ${def.name} ferme ses volets.`);
        commitDeed(gs, {
          kind: "racket", text: `ruiné ${def.owner} à force de racket`, district: d, rule: "innocenti", severity: 4,
          witnesses: [`b:${id}`, `c:${d}`], evidence: 1, victim: `b:${id}`, victimType: "civile", actor: `m:${m.id}`, public: true,
          rep: { onore: -12, paura: 4, rispetto: -2 },
        });
      }
    }
  }
  addMoney(gs, total, `${m.name} a encaissé à ${districtName(d)}`, true);
  report(gs, `${m.name} a encaissé ${money(total)} à ${districtName(d)}. Les commerçants serrent les dents.`);
}

function taskPattugliare(gs: GameState, m: Member, d: DistrictId): void {
  gs.flags[`patrol_${d}`] = gs.day;
  for (const id of businessesIn(d)) {
    const b = gs.businesses[id];
    if (b.protector === "player") b.sentiment = clamp(b.sentiment + 2, -100, 100);
    if (b.pressure > 0) b.pressure -= 1;
  }
  if (chance(gs, 0.22 + m.forza * 0.03)) {
    report(gs, `${m.name} a attrapé un voleur à ${districtName(d)} et l'a remis à sa victime. Le quartier en parle.`);
    commitDeed(gs, { kind: "protezione", text: `protégé les commerçants de ${districtName(d)}`, district: d, witnesses: [`c:${d}`], actor: `m:${m.id}`, public: true, rep: { onore: 2, rispetto: 2 } });
  } else report(gs, `${m.name} a tenu ${districtName(d)} toute la nuit. Rien à signaler.`);
}

function taskSorvegliare(gs: GameState, m: Member, f: FactionId): void {
  const secrets = Object.values(gs.secrets).filter((s) => s.about === f || (f === "baba" && s.about === "nicola") || (f === "polizia" && s.about === "esposito"));
  const hidden = secrets.filter((s) => !s.known);
  const p = 0.12 + m.astuzia * 0.07;
  if (hidden.length && chance(gs, p)) {
    const s = pick(gs, hidden);
    s.known = true;
    report(gs, `${m.name} a découvert quelque chose : ${SECRET_TEXT[s.id] ?? s.id}.`);
    return;
  }
  // À défaut, il apprend ce que cette faction sait de toi.
  const known = gs.deeds.filter((d) => d.knownBy.includes(`f:${f}`) && !d.revealed.includes(`f:${f}`));
  if (known.length) {
    const d = pick(gs, known);
    d.revealed.push(`f:${f}`);
    report(gs, `${m.name} a entendu ${FACTION_NAME[f]} parler de toi : ils savent que tu as ${d.text}.`);
    return;
  }
  if (f === "squadra" && gs.flags.squadraContract) {
    report(gs, `${m.name} a vu l'équipe d'assassins préparer quelque chose. Contre toi.`);
    gs.flags.squadraSpotted = true;
    return;
  }
  report(gs, `${m.name} a surveillé ${FACTION_NAME[f]}. Rien de neuf.`);
}

export const SECRET_TEXT: Record<string, string> = {
  baba_droga: "Babà fait passer de la drogue par le port, en cachette du Boss",
  nicola_spaccio: "Rhum, le neveu de Babà, vend de la cocaïne dans les boîtes de Chiaia",
  limoncello_conti: "Limoncello sous-déclare ses cargaisons et garde une partie du tribut",
  struffoli_sanita: "Struffoli fait payer les familles pauvres de la Sanità jusqu'à les ruiner",
  pastiera_complotto: "le Professeur réunit des hommes et cherche une Flèche pour renverser Giorno",
  esposito_debiti: "le commissaire Carbonara doit 40 000 € au Club Riviera du Professeur",
};

function taskContrabbando(gs: GameState, m: Member): void {
  const deal = !!gs.flags.limoncelloDeal;
  let gain = randInt(gs, 800, 2500) * (hasTrait(m, "portuale") ? 1.3 : 1) * (0.8 + m.astuzia * 0.06);
  if (deal) gain *= 0.75;
  if (arrestRisk(gs, m, 0.06)) return;
  addMoney(gs, gain, "contrebande", true);
  report(gs, `${m.name} a fait passer une cargaison au port : ${money(gain)}${deal ? " (Limoncello a pris sa part)" : ""}.`);
  commitDeed(gs, { kind: "contrabbando", text: "fait de la contrebande au port", district: "porto", witnesses: ["c:porto"], actor: `m:${m.id}`, evidence: 0, quiet: true });
  if (!deal) {
    relFaction(gs, "limoncello", -6);
    if (chance(gs, 0.3)) report(gs, `Les hommes de Limoncello ont vu ${m.name} sur leurs quais. Elle n'aime pas qu'on travaille chez elle sans lui demander.`);
  }
}

function taskSpaccio(gs: GameState, m: Member, d: DistrictId): void {
  if (m.codice > 30 || hasTrait(m, "pio")) {
    m.lealta = clamp(m.lealta - 12, 0, 100);
    report(gs, `${m.name} refuse de vendre de la drogue. ${g(m.sex, "Il", "Elle")} te regarde autrement, maintenant.`);
    if (m.codice > 50 && m.lealta < 50 && chance(gs, 0.4)) {
      gs.flags.donTip = true;
      report(gs, `${m.name} n'a pas dormi de la nuit. Tu ne sais pas à qui ${g(m.sex, "il", "elle")} a parlé.`);
      for (const dd of gs.deeds) if (dd.rule === "droga" && dd.knownBy.includes(`m:${m.id}`)) learn(gs, dd, "don");
    }
    m.task = { kind: "riposo" };
    return;
  }
  if (arrestRisk(gs, m, 0.09)) return;
  const gain = randInt(gs, 1500, 5000) * (0.6 + m.astuzia * 0.1);
  addMoney(gs, gain, "drogue", true);
  report(gs, `${m.name} a vendu de la drogue à ${districtName(d)} : ${money(gain)}.`);
  gs.flags.drugNights = Number(gs.flags.drugNights ?? 0) + 1;
  commitDeed(gs, {
    kind: "spaccio", text: `vendu de la drogue à ${districtName(d)}`, district: d, witnesses: [`c:${d}`], evidence: 1, actor: `m:${m.id}`,
  });
}

function taskRapina(gs: GameState, m: Member, d: DistrictId): void {
  const targets = businessesIn(d).filter((id) => gs.businesses[id].protector !== "player");
  if (!targets.length) {
    report(gs, `${m.name} n'a trouvé aucune cible à ${districtName(d)}.`);
    return;
  }
  const id = pick(gs, targets);
  const def = BUSINESS[id];
  const b = gs.businesses[id];
  const ok = chance(gs, 0.35 + m.forza * 0.06 + m.astuzia * 0.06 + (hasTrait(m, "borseggiatrice") ? 0.15 : 0));
  if (!ok) {
    report(gs, `Le braquage de ${def.name} a mal tourné.`);
    wound(gs, m, 1);
    if (m.status === "attivo") arrestRisk(gs, m, 0.2);
    addRep(gs, "calore", 5, "un braquage raté", true);
    return;
  }
  const gain = def.base * randInt(gs, 1, 3);
  addMoney(gs, gain, "braquage", true);
  b.prosperity = clamp(b.prosperity - 15, 0, 100);
  report(gs, `${m.name} a braqué ${def.name} : ${money(gain)}.`);
  const rival = b.protector !== "none" && b.protector !== "player" ? b.protector : null;
  commitDeed(gs, {
    kind: "rapina", text: `braqué ${def.name}`, district: d, witnesses: [`b:${id}`, `c:${d}`], evidence: 1, victim: `b:${id}`, victimType: "civile",
    actor: `m:${m.id}`, public: DISTRICT[d].crowd >= 2, rule: rival ? "fedelta" : undefined, severity: rival ? 3 : 1,
  });
  if (rival) relFaction(gs, rival, -15);
  arrestRisk(gs, m, 0.07);
}

function taskPulire(gs: GameState, m: Member, deedId: string): void {
  const d = gs.deeds.find((x) => x.id === deedId);
  if (!d) {
    report(gs, `${m.name} ne sait pas quelles traces effacer.`);
    m.task = { kind: "riposo" };
    return;
  }
  const before = d.evidence;
  d.evidence = clamp(d.evidence - (hasTrait(m, "falsario") ? 2 : 1), 0, 3);
  const witness = d.witnesses.find((w) => (w.startsWith("b:") || w.startsWith("x:")) && (gs.silenced[w] ?? 0) <= gs.day);
  if (witness && gs.player.money >= 200) {
    addMoney(gs, -200, "le prix d'un silence", true);
    gs.silenced[witness] = gs.day + 21;
    report(gs, `${m.name} a payé 200 € pour qu'un témoin oublie ce qu'il a vu.`);
  }
  report(gs, before > d.evidence ? `${m.name} a effacé des traces (preuves restantes : ${d.evidence}).` : `${m.name} n'a plus rien trouvé à effacer.`);
  if (d.evidence === 0 && !witness) m.task = { kind: "riposo" };
}

function taskSabotare(gs: GameState, m: Member, f: FactionId): void {
  const targets = factionBusinesses(gs, f);
  if (!targets.length) {
    report(gs, `${FACTION_NAME[f]} n'ont rien à saboter.`);
    return;
  }
  const id = pick(gs, targets);
  const def = BUSINESS[id];
  const b = gs.businesses[id];
  b.prosperity = clamp(b.prosperity - 20, 0, 100);
  b.damaged = 3;
  b.sentiment = clamp(b.sentiment - 15, -100, 100); // envers son protecteur, incapable de le défendre
  const st = gs.factions[f];
  if (st) st.strength = clamp(st.strength - 2, 0, 100);
  report(gs, `${m.name} a saccagé ${def.name}, chez ${FACTION_NAME[f]}.`);
  const caught = chance(gs, clamp(0.35 - m.astuzia * 0.05, 0.05, 0.4));
  commitDeed(gs, {
    kind: "sabotaggio", text: `saccagé ${def.name}, protégé par ${FACTION_NAME[f]}`, district: def.district,
    witnesses: caught ? [`b:${id}`] : [], evidence: caught ? 1 : 0, actor: `m:${m.id}`, quiet: true,
  });
  if (caught) {
    report(gs, `On a reconnu ${m.name}. ${FACTION_NAME[f]} savent que c'était toi.`);
    relFaction(gs, f, -20);
    const last = gs.deeds[gs.deeds.length - 1];
    learn(gs, last, `f:${f}`);
    gs.flags[`revenge_${f}`] = gs.day;
  }
}

// ---------------------------------------------------------------- semaine

export function weeklySquad(gs: GameState): void {
  const ms = activeMembers(gs);
  if (!ms.length) return;
  const payroll = ms.reduce((s, m) => s + m.pay, 0);
  const canPay = gs.player.money >= payroll;
  if (canPay) {
    addMoney(gs, -payroll, "la paie de ta bande");
  } else {
    log(gs, "warn", `Tu ne peux pas payer ta bande (${money(payroll)} dus). Ils s'en souviendront.`);
  }
  const rankedUp = Number(gs.flags.lastPromotion ?? 0) >= gs.day - 21;
  for (const m of ms) {
    let dl = 0;
    if (canPay) {
      dl += 3;
      m.unpaidWeeks = 0;
    } else {
      dl -= 15;
      m.unpaidWeeks += 1;
    }
    if (m.codice > 30 && gs.rep.onore < -10) dl -= 6;
    if (m.codice > 50 && gs.player.drugDeals > 0) dl -= 4;
    if (m.codice < -30 && gs.rep.onore > 50) dl -= 3;
    if (gs.rep.rispetto >= 50) dl += 2;
    if (m.ambizione > 60) dl += rankedUp ? 5 : -3;
    if (hasTrait(m, "avido") && m.pay < 300) dl -= 3;
    if (gs.player.epithets.includes("protettore") && m.codice > 20) dl += 2;
    m.lealta = clamp(m.lealta + dl, 0, 100);
    if (hasTrait(m, "fedele") && m.lealta < 50) m.lealta = 50;
    if (gs.player.brothers.includes(m.id) && m.lealta < 60) m.lealta = 60;
    if (gs.player.stand === "every_breath" && m.lealta < 30) {
      log(gs, "warn", `Tu entends le souffle de ${m.name} quand ${g(m.sex, "il", "elle")} te parle : ${g(m.sex, "il", "elle")} ment. ${g(m.sex, "Il", "Elle")} pense à partir, ou pire.`);
    }
    betrayalCheck(gs, m);
  }
}

function betrayalCheck(gs: GameState, m: Member): void {
  if (m.status !== "attivo") return;
  if (gs.player.brothers.includes(m.id)) return;
  if (m.lealta >= 25) return;
  const tempted = m.ambizione > 50 || hasTrait(m, "avido") || m.unpaidWeeks >= 2;
  if (tempted && chance(gs, 0.4)) {
    const roll = randInt(gs, 1, 4);
    if (roll === 1) {
      const stolen = Math.min(Math.max(0, gs.player.money) * 0.25, 4000);
      addMoney(gs, -stolen, `${m.name} s'est servi dans la caisse`);
      m.status = "partito";
      log(gs, "warn", `${m.name} est ${g(m.sex, "parti", "partie")} avec ${money(stolen)}.`);
    } else if (roll === 2) {
      const f = pick(gs, ["baba", "limoncello", "struffoli", "pastiera"] as FactionId[]);
      m.status = "traditore";
      gs.flags[`defector_${m.id}`] = f;
      const st = gs.factions[f];
      if (st) st.strength = clamp(st.strength + 3, 0, 100);
      for (const d of gs.deeds) if (d.knownBy.includes(`m:${m.id}`) || d.actor === `m:${m.id}`) learn(gs, d, `f:${f}`);
      log(gs, "warn", `${m.name} est ${g(m.sex, "passé", "passée")} chez ${FACTION_NAME[f]}, avec tout ce qu'${g(m.sex, "il", "elle")} sait de toi.`);
    } else if (roll === 3 && m.codice > 0) {
      m.status = "traditore";
      let n = 0;
      for (const d of gs.deeds) {
        if (d.rule && (d.knownBy.includes(`m:${m.id}`) || d.actor === `m:${m.id}`)) {
          learn(gs, d, "don");
          n++;
        }
      }
      log(gs, "warn", `${m.name} a disparu. On dit qu'${g(m.sex, "il", "elle")} a demandé à parler à quelqu'un de haut placé.${n ? "" : " Il n'avait rien de grave à raconter."}`);
    } else {
      gs.flags.ambushBy = m.id;
      gs.flags.ambushDay = gs.day + randInt(gs, 1, 4);
      if (gs.player.stand === "every_breath") log(gs, "warn", `Le souffle de ${m.name} s'accélère chaque fois qu'${g(m.sex, "il", "elle")} te voit. ${g(m.sex, "Il", "Elle")} prépare quelque chose.`);
    }
    return;
  }
  if (m.lealta < 12) {
    m.status = "partito";
    log(gs, "warn", `${m.name} a quitté la bande sans un mot.`);
  }
}

/** Les membres arrêtés finissent par sortir. */
export function dailySquad(gs: GameState): void {
  for (const m of gs.members) {
    if (m.status === "arrestato" && Number(gs.flags[`jail_${m.id}`] ?? 0) <= gs.day) {
      m.status = "attivo";
      m.task = { kind: "riposo" };
      log(gs, "sys", `${m.name} est ${g(m.sex, "sorti", "sortie")} de garde à vue.`);
    }
  }
}

export function taskLabel(m: Member): string {
  const t = m.task;
  if (!t) return "rien";
  const def = TASK[t.kind];
  if (!def) return t.kind;
  if (t.district) return `${def.name} (${districtName(t.district)})`;
  if (t.target && def.needs === "faction") return `${def.name} (${FACTION_NAME[t.target as FactionId] ?? t.target})`;
  return def.name;
}
