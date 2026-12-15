// Les incarichi. Chaque mission accepte plusieurs approches ; certaines cachent un piège.

import { commitDeed } from "../engine/deeds.ts";
import { completeJob, failJob, jobById, registerJob } from "../engine/jobs.ts";
import { addMoney, addRep, chanceOf, test } from "../engine/rep.ts";
import { chance, pick, randInt } from "../engine/rng.ts";
import { activeEnemies, enemies, mkActor, npcActor, registerGoal, startScene, thug } from "../engine/scene.ts";
import type { Choice, DistrictId, GameState, Job, SceneState } from "../engine/types.ts";
import { g, log, money, narr, say } from "../engine/util.ts";
import { districtName, npcWhere, placeFor, relFaction, relNpc, streetPlace } from "../engine/world.ts";
import { FIRST_F, FIRST_M, SURNAMES } from "./recruits.ts";

function C(id: string, label: string, group: string, run: () => void, extra: Partial<Choice> = {}): Choice {
  return { id, label, group, run, ...extra };
}

function here(gs: GameState, d: DistrictId): boolean {
  return gs.player.district === d;
}

function genName(gs: GameState, sex: "m" | "f"): string {
  return `${pick(gs, sex === "f" ? FIRST_F : FIRST_M)} ${pick(gs, SURNAMES)}`;
}

function jobOf(gs: GameState, s: SceneState): Job | undefined {
  return jobById(gs, String(s.data.jobId ?? ""));
}

/** Remettre l'argent d'une mission à Babà, ou le garder. */
function deliverOptions(gs: GameState, job: Job, sum: number, what: string): Choice[] {
  const out: Choice[] = [];
  const babaHere = npcWhere(gs, job.giver) === gs.player.district;
  out.push(C(`job:${job.id}:remettre`, `Remettre ${money(sum)} à ${job.giver === "baba" ? "Babà" : "ton capo"} (${what})`, "Incarichi", () => {
    addMoney(gs, -sum, "remis à ton capo");
    say(gs, "Babà", pick(gs, ["« Bravo, figlio mio. Bravo. »", "« Tout y est ? Tout y est. Je savais que je pouvais compter sur toi. »"]));
    completeJob(gs, job);
    if (job.template === "busta") gs.flags.bustaDone = true;
  }, { disabled: !babaHere ? "Babà n'est pas ici en ce moment" : gs.player.money < sum ? "tu n'as plus la somme" : undefined, hint: "mission accomplie" }));
  out.push(C(`job:${job.id}:garder`, `Garder les ${money(sum)} pour toi`, "Incarichi", () => {
    job.status = "fallita";
    commitDeed(gs, {
      kind: "furto", text: `gardé pour toi l'argent de ${job.giver === "baba" ? "Babà" : "ton capo"}`, rule: "fedelta", severity: 3,
      witnesses: [], evidence: 1, district: gs.player.district,
    });
    gs.flags[`stole_${job.giver}`] = true;
    relNpc(gs, job.giver, -40);
    relFaction(gs, "baba", -30);
    log(gs, "warn", "Babà finira par compter. Et Babà compte toujours.");
  }, { risk: "violation", hint: "voler la famille" }));
  return out;
}

// ---------------------------------------------------------------- l'enveloppe (initiation)

registerJob({
  id: "busta",
  giver: "baba",
  minRank: 0,
  maxRank: 0,
  weight: () => 0, // donnée par l'événement d'ouverture
  create: (gs, job) => {
    job.title = "L'enveloppe";
    job.brief = "Livre l'enveloppe de Babà à Peppino, au Bar del Porto, et rapporte les 2 000 € qu'il te donnera.";
    job.district = "porto";
    job.deadline = gs.day + 4;
    job.reward = { money: 300, favore: 10, rispetto: 5 };
    job.data.sum = 2000;
  },
  actions: (gs, job) => {
    const out: Choice[] = [];
    if (job.stage === 0 && !job.data.opened) {
      out.push(C(`job:${job.id}:ouvrir`, "Ouvrir l'enveloppe", "Incarichi", () => {
        job.data.opened = true;
        narr(gs, "Tu décolles le rabat avec l'ongle. Des billets, un mot griffonné — « pour la semaine, comme d'habitude » — et trois petits sachets de poudre blanche, scotchés au fond.");
        log(gs, "warn", "Babà fait passer de la drogue. Giorno l'a interdite. Si tu livres cette enveloppe, tu es complice. Si tu la gardes, tu as une preuve.");
        gs.secrets.baba_droga.known = true;
        gs.flags.babaProofAvailable = true;
      }, { hint: "on ne t'a pas dit de ne pas l'ouvrir" }));
    }
    if (job.stage === 0 && here(gs, "porto")) {
      out.push(C(`job:${job.id}:livrer`, "Livrer l'enveloppe à Peppino, au Bar del Porto", "Incarichi", () => {
        job.stage = 1;
        gs.flags.lastPlace = "banchina";
        if (job.data.opened) {
          narr(gs, "Peppino prend l'enveloppe, vérifie les sachets du bout du pouce, et te tend une liasse. Il sait que tu sais.");
          commitDeed(gs, {
            kind: "spaccio", text: "livré de la drogue pour Babà au Bar del Porto", district: "porto", witnesses: ["x:Peppino|porto"], evidence: 1,
            rep: { onore: -6 },
          });
          gs.flags.babaLeverage = true;
        } else {
          narr(gs, "Peppino prend l'enveloppe sans un mot et te tend une liasse de billets. « Dis à Babà que c'est bon pour cette semaine. »");
        }
        addMoney(gs, Number(job.data.sum), "la liasse de Peppino");
      }, { costsPhase: true, hint: job.data.opened ? "tu sais ce que tu livres" : "une simple course" , risk: job.data.opened ? "violation" : "" }));
      if (job.data.opened) {
        out.push(C(`job:${job.id}:mer`, "Jeter les sachets à la mer et livrer l'argent seul", "Incarichi", () => {
          job.stage = 1;
          job.data.dumped = true;
          narr(gs, "Les trois sachets coulent entre deux coques. Peppino ouvre l'enveloppe, devient blanc, et te tend quand même la liasse. « Babà ne va pas aimer. »");
          addMoney(gs, Number(job.data.sum), "la liasse de Peppino");
          addRep(gs, "onore", 6, "tu as refusé de faire passer la drogue");
          relNpc(gs, "baba", -15);
          gs.flags.babaAngry = true;
        }, { costsPhase: true, hint: "honorable, mais Babà va le prendre mal" }));
      }
    }
    if (job.stage === 0 && job.data.opened) {
      out.push(C(`job:${job.id}:garder_preuve`, "Garder l'enveloppe comme preuve contre Babà", "Incarichi", () => {
        job.stage = 2;
        job.status = "fallita";
        gs.flags.babaProof = true;
        narr(gs, "Tu glisses l'enveloppe dans ta veste. Babà attendra son argent. Toi, tu tiens quelque chose de plus précieux : la preuve qu'un capo de Giorno vend ce que Giorno a interdit.");
        relNpc(gs, "baba", -30);
        gs.flags.babaAngry = true;
        log(gs, "sys", "Tu pourras dénoncer Babà au Don, si tu obtiens une audience — ou le faire chanter.");
      }, { hint: "la mission échoue ; la preuve reste" }));
    }
    if (job.stage === 1) out.push(...deliverOptions(gs, job, Number(job.data.sum), "l'argent de Peppino"));
    return out;
  },
  onExpire: (gs) => {
    relNpc(gs, "baba", -20);
    log(gs, "warn", "Babà a attendu son argent. Il n'a pas l'habitude d'attendre.");
  },
});

// ---------------------------------------------------------------- la dette

registerJob({
  id: "debito",
  giver: "baba",
  minRank: 0,
  weight: () => 3,
  create: (gs, job) => {
    const poor = chance(gs, 0.35);
    const sex = chance(gs, 0.4) ? "f" : "m";
    const name = genName(gs, sex);
    const district = pick(gs, ["quartieri", "toledo", "spaccanapoli", "sanita", "forcella"] as DistrictId[]);
    const sum = poor ? randInt(gs, 6, 12) * 100 : randInt(gs, 12, 30) * 100;
    job.title = `La dette de ${name}`;
    job.brief = `${name} doit ${money(sum)} à Babà. Va à ${districtName(district)} et récupère la somme.`;
    job.district = district;
    job.deadline = gs.day + 5;
    job.reward = { money: Math.round(sum * 0.15), favore: 5, rispetto: 3 };
    job.data = { name, sex, sum, poor };
  },
  actions: (gs, job) => {
    const out: Choice[] = [];
    const name = String(job.data.name);
    if (job.stage === 0 && here(gs, job.district)) {
      out.push(C(`job:${job.id}:visite`, `Aller voir ${name} (dette de ${money(Number(job.data.sum))})`, "Incarichi", () => {
        const debtor = mkActor({
          id: `x:${name}`, name, sex: job.data.sex === "f" ? "f" : "m", side: "enemy", ai: "civile", vt: "civile",
          forza: 2, astuzia: 2, carisma: 2, sangue: job.data.poor ? 2 : 3, resist: job.data.poor ? 999 : 55, attitude: "diffidente",
        });
        startScene(gs, {
          kind: "talk", title: `La dette de ${name}`, place: streetPlace(gs, job.district), actors: [debtor], goal: "job_debito",
          data: { jobId: job.id, incorruptible: true, noPersuade: !!job.data.poor },
          intro: job.data.poor
            ? `${name} t'ouvre la porte d'un basso humide. Trois enfants derrière. Une odeur de lessive et de friture froide. « Je sais pourquoi tu viens. Je n'ai rien. Rien du tout. »`
            : `${name} te reçoit dans l'arrière-boutique, mal rasé, les yeux qui fuient. « Babà t'envoie ? Écoute, j'allais justement… »`,
          tension: 25,
        });
      }, { costsPhase: true }));
    }
    if (job.stage === 1) out.push(...deliverOptions(gs, job, Number(job.data.sum), `la dette de ${name}`));
    return out;
  },
});

registerGoal({
  id: "job_debito",
  topics: false,
  options: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.stage !== 0) return [];
    const sum = Number(job.data.sum);
    const out: Choice[] = [];
    out.push(C("sc:g:payer", `Payer la dette toi-même (${money(sum)})`, "Mission", () => {
      addMoney(gs, -sum, `tu as payé la dette de ${job.data.name}`);
      commitDeed(gs, { kind: "generosita", text: `payé de ta poche la dette de ${job.data.name}`, district: job.district, witnesses: [`x:${job.data.name}|${job.district}`], public: true });
      addMoney(gs, sum, "la somme pour Babà", true);
      job.stage = 1;
      s.over = true;
      s.outcome = "accordo";
      say(gs, String(job.data.name), "« … Que Dieu te bénisse. Je ne l'oublierai pas. »");
      closeIfOver(gs, s);
    }, { disabled: gs.player.money < sum ? "pas assez d'argent" : undefined, hint: "l'honneur ; Babà aura son argent quand même" }));
    out.push(C("sc:g:delai", "Lui accorder une semaine de plus", "Mission", () => {
      job.data.delay = true;
      addRep(gs, "onore", 2, "tu as été clément");
      failJob(gs, job, "Babà voulait son argent cette semaine.");
      s.over = true;
      s.outcome = "accordo";
      closeIfOver(gs, s);
    }, { hint: "la mission échoue" }));
    if (job.data.poor) {
      out.push(C("sc:g:prendre", "Prendre ce qui a de la valeur dans la maison", "Mission", () => {
        commitDeed(gs, {
          kind: "furto", text: `dépouillé ${job.data.name}, qui n'avait rien`, district: job.district, victimType: "civile",
          witnesses: [`x:${job.data.name}|${job.district}`, `c:${job.district}`], evidence: 1, public: true,
          rule: "innocenti", severity: 3, rep: { onore: -10, paura: 3 },
        });
        addMoney(gs, Math.round(sum * 0.6), "la télévision, l'alliance, la montre", true);
        addMoney(gs, Math.round(sum * 0.4), "ce qui manque, de ta poche", true);
        job.stage = 1;
        s.over = true;
        s.outcome = "accordo";
        narr(gs, "Les enfants regardent partir la télévision. Personne ne pleure. C'est pire.");
        closeIfOver(gs, s);
      }, { risk: "violation", hint: "racketter les pauvres jusqu'à la ruine" }));
    }
    return out;
  },
  onWin: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job) return;
    say(gs, String(job.data.name), "Il compte les billets, en sue, te les tend. « Tout y est. »");
    addMoney(gs, Number(job.data.sum), "la dette", true);
    job.stage = 1;
  },
  onEnd: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.stage !== 0 || job.status !== "attiva") return;
    const debtor = s.actors.find((a) => a.id.startsWith("x:"));
    if (s.kind === "fight" && debtor && (debtor.surrendered || debtor.ferite >= 2)) {
      addMoney(gs, Number(job.data.sum), "la dette, arrachée", true);
      job.stage = 1;
      narr(gs, "Il te tend l'argent d'une main tremblante.");
      if (s.data.threatened) commitDeed(gs, { kind: "intimidazione", text: `menacé ${job.data.name}`, victimType: "civile", witnesses: [`x:${job.data.name}|${job.district}`], quiet: true });
    } else if (s.data.threatened && s.outcome === "accordo") {
      commitDeed(gs, { kind: "intimidazione", text: `fait peur à ${job.data.name} pour une dette`, district: job.district, victimType: "civile", witnesses: [`x:${job.data.name}|${job.district}`], quiet: true });
    }
  },
});

function closeIfOver(gs: GameState, s: SceneState): void {
  void gs;
  void s;
}

// ---------------------------------------------------------------- la leçon

registerJob({
  id: "punire",
  giver: "baba",
  minRank: 0,
  weight: () => 2,
  create: (gs, job) => {
    const name = genName(gs, "m");
    const district = pick(gs, ["forcella", "spaccanapoli", "toledo", "porto"] as DistrictId[]);
    const twist = pick(gs, ["none", "none", "struffoli", "lie"]);
    job.title = `Une leçon pour ${name}`;
    job.brief = `${name} a craché sur le nom de Babà à ${districtName(district)}. Babà veut qu'il comprenne. Pas de mort.`;
    job.district = district;
    job.deadline = gs.day + 4;
    job.reward = { money: 400, favore: 6, rispetto: 5 };
    job.data = { name, twist };
  },
  actions: (gs, job) => {
    const out: Choice[] = [];
    const name = String(job.data.name);
    if (job.stage !== 0 || !here(gs, job.district)) return out;
    const vt = job.data.twist === "struffoli" ? "passione" : "criminale";
    out.push(C(`job:${job.id}:frapper`, `Trouver ${name} et lui donner une leçon`, "Incarichi", () => {
      const target = thug(name, "m", 3, 2, { vt, id: `x:${name}`, morale: 60 });
      const friends = gs.player.rank >= 1 || chance(gs, 0.5) ? [thug(genName(gs, "m"), "m", 2, 2, { morale: 45, vt })] : [];
      if (gs.player.rank >= 1 && chance(gs, 0.5)) friends.push(thug(genName(gs, "m"), "m", 3, 1, { morale: 40, vt, armed: "coltello" }));
      startScene(gs, {
        kind: "fight", title: `La leçon`, place: streetPlace(gs, job.district), actors: [target, ...friends], goal: "job_punire",
        data: { jobId: job.id, playerStarted: true }, intro: `${name} est là, avec des amis. Il te voit venir et pose sa bière.`,
      });
    }, { costsPhase: true, risk: vt === "passione" ? "violation" : "danger" }));
    out.push(C(`job:${job.id}:parler`, `Parler d'abord à ${name}`, "Incarichi", () => {
      const target = mkActor({ id: `x:${name}`, name, side: "enemy", vt, ai: "teppista", forza: 3, astuzia: 2, sangue: 3, resist: 70, armed: "" });
      const truth = job.data.twist === "struffoli"
        ? "Il travaille pour Struffoli : le frapper, c'est frapper un homme de la famille."
        : job.data.twist === "lie" ? "Il ment pas : Babà lui doit de l'argent, et c'est Babà qui a menti." : "Il a bien insulté Babà, et il en est fier.";
      startScene(gs, {
        kind: "talk", title: `${name}`, place: streetPlace(gs, job.district), actors: [target], goal: "job_punire_talk",
        data: { jobId: job.id, truthHint: truth }, tension: 40,
        intro: `${name} te toise. « Babà t'envoie ? Il n'a pas le courage de venir lui-même ? »`,
      });
    }, { costsPhase: true, hint: "tu sauras peut-être ce qui s'est vraiment passé" }));
    return out;
  },
});

registerGoal({
  id: "job_punire",
  onEnd: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return;
    const target = s.actors.find((a) => a.id.startsWith("x:") && a.name === job.data.name);
    if (s.outcome === "vittoria" && target && (target.ferite >= 1 || target.surrendered)) {
      if (target.ferite >= 4) {
        failJob(gs, job, "Babà avait dit : pas de mort.");
        relNpc(gs, "baba", -10);
        return;
      }
      if (job.data.twist === "struffoli") {
        relFaction(gs, "struffoli", -20);
        log(gs, "warn", "L'homme que tu as frappé travaillait pour Struffoli. Il va le savoir.");
      }
      completeJob(gs, job, 1, `${job.data.name} a compris.`);
    } else if (s.outcome === "fuga" || s.outcome === "sconfitta") {
      failJob(gs, job, "C'est toi qui as pris la leçon.");
    }
  },
});

registerGoal({
  id: "job_punire_talk",
  topics: false,
  options: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return [];
    return [
      C("sc:g:verite", "Lui demander ce qui s'est vraiment passé", "Mission", () => {
        const pc = chanceOf(gs, "carisma", 10);
        const r = test(gs, "carisma", pc);
        if (r.ok || s.data.listened) {
          job.data.knowsTruth = true;
          narr(gs, String(s.data.truthHint));
          if (job.data.twist === "lie") {
            narr(gs, "Babà lui doit 3 000 € pour une livraison de cigarettes. L'insulte, c'était « voleur ». Il avait raison.");
            gs.flags.babaDebt = true;
          }
        } else say(gs, String(job.data.name), "« Va demander à ton patron. »");
        s.data.patience = Number(s.data.patience) - 1;
      }, { hint: "la vérité, peut-être" }),
      C("sc:g:excuses", "Exiger des excuses publiques pour Babà", "Mission", () => {
        const pc = chanceOf(gs, "carisma", 15, gs.rep.rispetto / 5);
        const r = test(gs, "carisma", pc);
        if (r.ok) {
          say(gs, String(job.data.name), "« … Bon. Dis-lui que je retire ce que j'ai dit. »");
          completeJob(gs, job, 0.8, "Sans un coup. Babà est surpris.");
          addRep(gs, "onore", 2, "la parole plutôt que les poings");
          s.over = true;
          s.outcome = "accordo";
        } else {
          say(gs, String(job.data.name), "« Des excuses ? Viens les chercher. »");
          s.tension += 30;
        }
      }, { chance: chanceOf(gs, "carisma", 15, gs.rep.rispetto / 5), hint: "réussir sans violence" }),
      C("sc:g:laisser", "Le laisser tranquille et dire à Babà que c'est fait", "Mission", () => {
        gs.flags.liedToBaba = true;
        completeJob(gs, job, 0.6, "Babà te croit. Pour l'instant.");
        gs.player.deceptions += 1;
        if (chance(gs, 0.3)) gs.flags.babaWillKnow = gs.day + 3;
        s.over = true;
        s.outcome = "accordo";
      }, { risk: "danger", hint: "un mensonge à ton capo ; il peut l'apprendre" }),
    ];
  },
  onEnd: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return;
    if (s.kind === "fight") {
      const target = enemies(s).find((a) => a.name === job.data.name);
      if (s.outcome === "vittoria" && target && target.ferite >= 1 && target.ferite < 4) completeJob(gs, job, 1);
      else if (target && target.ferite >= 4) failJob(gs, job, "Babà avait dit : pas de mort.");
    }
  },
});

// ---------------------------------------------------------------- le voleur

registerJob({
  id: "ladro",
  giver: "baba",
  minRank: 0,
  weight: (gs) => (gs.day >= 3 ? 2 : 0),
  create: (gs, job) => {
    const district = pick(gs, ["quartieri", "toledo"] as DistrictId[]);
    job.title = "Le voleur des vitrines";
    job.brief = `Quelqu'un vole dans les commerces de Babà à ${districtName(district)}. Trouve-le, la nuit, et règle le problème.`;
    job.district = district;
    job.deadline = gs.day + 6;
    job.reward = { money: 500, favore: 6, rispetto: 4 };
    job.data = { kid: chance(gs, 0.6) };
  },
  actions: (gs, job) => {
    const out: Choice[] = [];
    if (job.stage === 0 && here(gs, job.district) && gs.phase >= 2) {
      out.push(C(`job:${job.id}:guetter`, "Guetter dans l'ombre des vitrines", "Incarichi", () => {
        const pc = chanceOf(gs, "astuzia", 5);
        const r = test(gs, "astuzia", pc);
        if (!r.ok) {
          narr(gs, "Tu attends des heures. Rien. Peut-être demain.");
          return;
        }
        job.stage = 1;
        if (job.data.kid) {
          narr(gs, "Une silhouette se faufile par le soupirail de la boutique. Tu l'attrapes par le col : un gamin de treize ans, maigre comme un clou, les poches pleines de montres. « Lâche-moi ! C'est pour ma mère ! »");
          gs.events.push({ id: "ladro_bambino", data: { jobId: job.id } });
        } else {
          narr(gs, "Deux hommes forcent la grille. Ils te voient. L'un d'eux sort un couteau.");
          const a = thug(genName(gs, "m"), "m", 3, 3, { armed: "coltello", morale: 55 });
          const b = thug(genName(gs, "m"), "m", 2, 3, { morale: 45 });
          startScene(gs, {
            kind: "fight", title: "Les voleurs", place: streetPlace(gs, job.district), actors: [a, b], goal: "job_ladro",
            data: { jobId: job.id, selfDefense: true },
          });
        }
      }, { costsPhase: true, chance: chanceOf(gs, "astuzia", 5) }));
    } else if (job.stage === 0 && here(gs, job.district)) {
      out.push(C(`job:${job.id}:info`, "Interroger les commerçants sur les vols", "Incarichi", () => {
        narr(gs, "Les commerçants parlent d'ombres, la nuit, vers deux heures. Il faudra revenir le soir.");
        job.data.informed = true;
      }, { costsPhase: true, hint: "le voleur agit la nuit" }));
    }
    return out;
  },
});

registerGoal({
  id: "job_ladro",
  onEnd: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return;
    if (s.outcome === "vittoria") {
      completeJob(gs, job, 1, "Les vitrines de Babà dormiront tranquilles.");
      commitDeed(gs, { kind: "protezione", text: `mis fin aux vols de ${districtName(job.district)}`, district: job.district, witnesses: [`c:${job.district}`], public: true, rep: { onore: 2, rispetto: 2 } });
    } else failJob(gs, job, "Les voleurs courent toujours.");
  },
});

// ---------------------------------------------------------------- l'escorte (Limoncello)

registerJob({
  id: "scorta_carico",
  giver: "limoncello",
  minRank: 1,
  weight: (gs) => (gs.factions.limoncello.rel >= -10 ? 3 : 0),
  create: (gs, job) => {
    job.title = "La cargaison de nuit";
    job.brief = "Une cargaison de cigarettes arrive au quai 9. Limoncello veut quelqu'un de sûr pour la garder jusqu'à l'aube. Le soir ou la nuit, au port.";
    job.district = "porto";
    job.deadline = gs.day + 3;
    job.reward = { money: 1200, favore: 5, rispetto: 4 };
    job.data = { ambush: chance(gs, 0.6) };
  },
  actions: (gs, job) => {
    const out: Choice[] = [];
    if (job.stage === 0 && here(gs, "porto") && gs.phase >= 2) {
      out.push(C(`job:${job.id}:garder`, "Garder la cargaison au quai 9", "Incarichi", () => {
        gs.flags.lastPlace = "banchina";
        if (!job.data.ambush) {
          narr(gs, "La nuit est longue, froide, et calme. À l'aube, les camions repartent. Limoncello hoche la tête : c'est tout ce que tu auras comme compliment.");
          completeJob(gs, job, 1);
          relFaction(gs, "limoncello", 8);
          return;
        }
        const n = randInt(gs, 2, 3);
        const actors = Array.from({ length: n }, (_, i) => thug(genName(gs, "m"), "m", 2 + (i % 2), 2, { morale: 50, armed: i === 0 ? "pistola" : "", zone: i === 0 ? "distante" : "vicino" }));
        startScene(gs, {
          kind: "fight", title: "Le quai 9", place: placeFor(gs, "banchina"), actors, goal: "job_scorta",
          data: { jobId: job.id, selfDefense: true }, intro: "Des phares s'allument entre les conteneurs. Des hommes descendent d'une camionnette, cagoulés. Ils viennent pour la cargaison.",
        });
      }, { costsPhase: true }));
    }
    return out;
  },
});

registerGoal({
  id: "job_scorta",
  onEnd: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return;
    if (s.outcome === "vittoria") {
      completeJob(gs, job, 1.2, "La cargaison est intacte.");
      relFaction(gs, "limoncello", 12);
      gs.flags.limoncelloTrust = Number(gs.flags.limoncelloTrust ?? 0) + 1;
    } else failJob(gs, job, "La cargaison est partie dans une camionnette.");
  },
});

// ---------------------------------------------------------------- protéger une famille (Padre Raffaele)

registerJob({
  id: "proteggere",
  giver: "raffaele",
  minRank: 0,
  weight: (gs) => (gs.rep.onore >= -10 && !gs.flags.usuraioDone ? 3 : 0),
  create: (gs, job) => {
    job.title = "L'usurier de la Sanità";
    job.brief = "Padre Raffaele te demande de protéger Nunzia et sa friterie : un usurier, Tonino 'o Strozzino, vient chaque soir réclamer des intérêts qu'elle ne peut pas payer. Le soir, à la Sanità.";
    job.district = "sanita";
    job.deadline = gs.day + 6;
    job.reward = { money: 0, favore: 0, rispetto: 6 };
  },
  actions: (gs, job) => {
    const out: Choice[] = [];
    if (job.stage === 0 && here(gs, "sanita") && gs.phase >= 2) {
      out.push(C(`job:${job.id}:attendre`, "Attendre l'usurier devant la friterie de Nunzia", "Incarichi", () => {
        const tonino = thug("Tonino 'o Strozzino", "m", 3, 3, { id: "x:Tonino", vt: "passione", morale: 60, armed: "coltello", resist: 65, ai: "teppista" });
        const sidekick = thug(genName(gs, "m"), "m", 3, 1, { vt: "passione", morale: 45 });
        startScene(gs, {
          kind: "talk", title: "Tonino 'o Strozzino", place: streetPlace(gs, "sanita"), actors: [tonino, sidekick], goal: "job_usuraio",
          data: { jobId: job.id, guards: true, truthHint: "Il a peur de quelqu'un au-dessus de lui : il prononce le nom de Struffoli en tremblant." }, tension: 45,
          intro: "Tonino arrive à vingt heures, en mocassins blancs, un cure-dent aux lèvres. « Tiens. La friteuse a un garde du corps, maintenant ? »",
        });
      }, { costsPhase: true }));
    }
    return out;
  },
});

registerGoal({
  id: "job_usuraio",
  topics: false,
  options: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva" || s.kind !== "talk") return [];
    return [
      C("sc:g:nom", "Lui demander pour qui il travaille", "Mission", () => {
        const pc = chanceOf(gs, "carisma", 15);
        if (test(gs, "carisma", pc).ok || s.data.listened) {
          say(gs, "Tonino", "« Pour qui ? Tu ne sais pas qui tient la Sanità ? Struffoli prend sa part sur chaque lira — chaque euro, pardon. »");
          gs.secrets.struffoli_sanita.known = true;
          log(gs, "sys", "Struffoli fait racketter les pauvres de la Sanità. Giorno ne l'a pas autorisé.");
        } else say(gs, "Tonino", "« Ça ne te regarde pas. »");
        s.data.patience = Number(s.data.patience) - 1;
      }, { chance: chanceOf(gs, "carisma", 15) }),
      C("sc:g:racheter", "Racheter la dette de Nunzia (1 500 €)", "Mission", () => {
        addMoney(gs, -1500, "la dette de Nunzia");
        say(gs, "Tonino", "« Eh bien. La sainte famille a trouvé son saint. »");
        s.over = true;
        s.outcome = "accordo";
        finishUsuraio(gs, job, true);
      }, { disabled: gs.player.money < 1500 ? "pas assez d'argent" : undefined, hint: "sans violence ; Nunzia est libre" }),
    ];
  },
  onWin: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job) return;
    say(gs, "Tonino", "« D'accord, d'accord. Je ne reviendrai plus. Mais ce n'est pas moi que tu devrais craindre. »");
    finishUsuraio(gs, job, false);
  },
  onEnd: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return;
    if (s.kind === "fight") {
      const t = s.actors.find((a) => a.id === "x:Tonino");
      if (s.outcome === "vittoria" && t && (t.ferite >= 1 || t.surrendered)) finishUsuraio(gs, job, false);
      else if (s.outcome !== "vittoria") failJob(gs, job, "Tonino reviendra demain.");
    }
  },
});

function finishUsuraio(gs: GameState, job: Job, paid: boolean): void {
  if (job.status !== "attiva") return;
  gs.flags.usuraioDone = true;
  completeJob(gs, job, 1, "Nunzia pleure, et t'embrasse les mains.");
  commitDeed(gs, { kind: "protezione", text: "protégé la friterie de Nunzia contre un usurier", district: "sanita", witnesses: ["raffaele", "c:sanita", "b:friggitoria_nunzia"], public: true, rep: { onore: paid ? 8 : 5, rispetto: 4 } });
  relNpc(gs, "raffaele", 25);
  relFaction(gs, "struffoli", -10);
  gs.businesses.friggitoria_nunzia.sentiment = 60;
}

// ---------------------------------------------------------------- l'exécution ordonnée (Mista)

registerJob({
  id: "eliminare",
  giver: "nduja",
  minRank: 2,
  weight: (gs) => (gs.rep.favore >= 40 && !gs.flags.eliminareDone ? 2 : 0),
  create: (gs, job) => {
    job.title = "Un nom sur une carte";
    job.brief = "Nduja te tend une carte à jouer : un nom, Rosario Sartù, un ancien de Diavolo qui aurait vendu des noms à la police. Il se cache aux Fontanelle, la nuit. Ordre du Don.";
    job.district = "sanita";
    job.deadline = gs.day + 5;
    job.reward = { money: 3000, favore: 12, rispetto: 8 };
  },
  actions: (gs, job) => {
    const out: Choice[] = [];
    if (job.stage === 0 && here(gs, "sanita") && gs.phase >= 2) {
      out.push(C(`job:${job.id}:fontanelle`, "Descendre aux Fontanelle", "Incarichi", () => {
        gs.flags.lastPlace = "fontanelle";
        const r = mkActor({ id: "x:Rosario", name: "Rosario Sartù", side: "enemy", ai: "teppista", vt: "criminale", forza: 2, astuzia: 3, sangue: 2, morale: 40, resist: 999 });
        startScene(gs, {
          kind: "talk", title: "Rosario Sartù", place: placeFor(gs, "fontanelle"), actors: [r], goal: "job_eliminare",
          data: { jobId: job.id, ordered: true, noPersuade: true, truthHint: "Il ne ment pas : quelqu'un l'a piégé." }, tension: 50,
          intro: "Entre les crânes alignés, un vieil homme tremble, une bougie à la main. « Je n'ai donné personne. Je le jure sur la Madone. C'est le Professore qui a mis mon nom sur cette carte. »",
        });
      }, { costsPhase: true, risk: "mortel" }));
    }
    return out;
  },
});

registerGoal({
  id: "job_eliminare",
  topics: false,
  options: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return [];
    return [
      C("sc:g:executer", "Exécuter l'ordre", "Mission", () => {
        const r = s.actors.find((a) => a.id === "x:Rosario");
        if (r) {
          r.ferite = 4;
          r.killedBy = "player";
        }
        commitDeed(gs, { kind: "omicidio", text: "exécuté Rosario Sartù sur ordre du Don", district: "sanita", victimType: "passione", ordered: true, witnesses: [], evidence: 0, rep: { onore: -2, paura: 5 } });
        s.data.noDeeds = true;
        gs.flags.eliminareDone = true;
        completeJob(gs, job, 1, "Nduja range la carte. « Propre. »");
        relFaction(gs, "squadra", 15);
        s.over = true;
        s.outcome = "accordo";
      }, { risk: "mortel", hint: "l'ordre vient du Don" }),
      C("sc:g:fuir", "Le laisser fuir et dire que c'est fait", "Mission", () => {
        gs.flags.rosarioSpared = true;
        gs.flags.eliminareDone = true;
        completeJob(gs, job, 0.7, "Nduja te regarde longtemps. Il prend l'argent.");
        commitDeed(gs, { kind: "tradimento", text: "désobéi à un ordre du Don et laissé fuir un condamné", district: "sanita", rule: "fedelta", severity: 4, witnesses: ["x:Rosario Sartù|sanita"], evidence: 0, rep: { onore: 6 } });
        gs.flags.pastieraHint = true;
        s.over = true;
        s.outcome = "accordo";
      }, { risk: "violation", hint: "l'honneur ; s'il est retrouvé vivant, c'est toi qu'on jugera" }),
      C("sc:g:preuve", "Lui demander des preuves contre le Professore", "Mission", () => {
        narr(gs, "Rosario te parle d'une réunion à Castel Sant'Elmo, de capi qui se taisent, d'un Égyptien du port qui cherche « quelque chose qui fait des Stands ».");
        gs.flags.pastieraHint = true;
        gs.secrets.pastiera_complotto.known = true;
        s.data.patience = Number(s.data.patience) - 1;
      }, { hint: "il sait quelque chose" }),
    ];
  },
});

void activeEnemies;
void g;
