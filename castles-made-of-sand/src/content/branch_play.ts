// Ce que chaque branche fait jouer : l'ouverture, les missions de son chef,
// et, pour les stupéfiants, la traque de Fugo.

import { commitDeed } from "../engine/deeds.ts";
import { startCondanna, startFugoFight } from "../engine/don.ts";
import { endGame } from "../engine/endings.ts";
import { pushEvent, registerEvent, type EventChoice } from "../engine/events.ts";
import { completeJob, createJob, failJob, jobById, registerJob } from "../engine/jobs.ts";
import { addMoney, addRep, chanceOf, test } from "../engine/rep.ts";
import { chance, pick, randInt } from "../engine/rng.ts";
import { mkActor, registerGoal, startScene, thug } from "../engine/scene.ts";
import type { Choice, DistrictId, GameState, Job, SceneState } from "../engine/types.ts";
import { log, money, narr, say } from "../engine/util.ts";
import { districtName, placeFor, relFaction, relNpc, streetPlace } from "../engine/world.ts";
import { isBranch } from "./branches.ts";
import { NAPLES } from "./districts.ts";
import { SURNAMES } from "./recruits.ts";

type D = Record<string, string | number | boolean>;

function ch(id: string, label: string, run: (gs: GameState, d: D) => void, extra: Partial<EventChoice> = {}): EventChoice {
  return { id, label, run, ...extra };
}

function C(id: string, label: string, group: string, run: () => void, extra: Partial<Choice> = {}): Choice {
  return { id, label, group, run, ...extra };
}

function jobOf(gs: GameState, s: SceneState): Job | undefined {
  return jobById(gs, String(s.data.jobId ?? ""));
}


// ---------------------------------------------------------------- les ouvertures

registerEvent({
  id: "intro_porto",
  title: "Lundi 4 mars 2002",
  once: true,
  when: (gs) => gs.day === 1 && gs.phase === 0 && isBranch(gs, "porto"),
  text: (gs) =>
    `La lire est morte il y a quatre jours, et le port s'en moque : ici, on compte en cartouches de cigarettes. Dans l'Entrepôt 7, entre deux piles de caisses, Limoncello lit un registre sans te regarder.\n\n« ${gs.player.name}. On m'a dit que tu savais te taire. » Elle tourne une page. « Une cargaison arrive au quai 9. Tu la gardes jusqu'à l'aube, un soir de cette semaine. S'il ne manque rien, tu travailles pour moi. S'il manque quelque chose, tu nages. »\n\nElle lève enfin les yeux. « Et pas de drogue. Jamais. Le Boss a dit non, et moi aussi. »`,
  choices: () => [
    ch("ok", "« Rien ne manquera. »", (gs) => {
      createJob(gs, "scorta_carico");
      log(gs, "sys", "La cargaison se garde le soir ou la nuit, au port (tu y es). Chaque activité prend un moment de la journée ; se déplacer et parler sont gratuits.");
    }),
    ch("question", "« Qu'est-ce qu'il y a dans les caisses ? »", (gs) => {
      say(gs, "Limoncello", "« Des choses qui ne te regardent pas, et qui ne sont pas de la drogue. Ça te suffit ? »");
      relNpc(gs, "limoncello", -3);
      createJob(gs, "scorta_carico");
    }),
  ],
});

registerEvent({
  id: "intro_squadra",
  title: "Lundi 4 mars 2002",
  once: true,
  when: (gs) => gs.day === 1 && gs.phase === 0 && isBranch(gs, "squadra"),
  text: (gs) =>
    `Via Toledo, sept heures du matin. Un homme au visage brûlé s'assoit à ta table sans demander, et la cigarette qu'il porte à sa bouche s'allume toute seule. Nduja.\n\n« ${gs.player.name}. Le Boss a besoin de gens qui ne tremblent pas. » Il pose une carte à jouer face cachée. « Avant toi, il y avait Risotto, Prosciutto, Ghiaccio. Ils ont trahi. Ils sont morts. Depuis, le sommet nous regarde comme des chiens qu'on a gardés par pitié. »\n\nIl retourne la carte : un nom au dos. « Un premier contrat. Tu le fais, tu es des nôtres. Tu ne le fais pas, tu n'as jamais été là. »`,
  choices: () => [
    ch("ok", "Prendre la carte", (gs) => {
      createJob(gs, "contratto");
      log(gs, "sys", "Le nom, le quartier et l'heure sont dans ta mission. Tuer sur ordre du Boss n'est pas contraire au code ; laisser fuir un condamné, si.");
    }),
    ch("question", "« Qu'est-ce qu'il a fait ? »", (gs) => {
      say(gs, "Nduja", "« Je ne demande pas. Le Boss sait. Si tu poses encore cette question, c'est que tu n'es pas fait pour nous. » Il te tend la carte quand même.");
      relNpc(gs, "nduja", -4);
      addRep(gs, "onore", 1, "", true);
      createJob(gs, "contratto");
    }),
  ],
});

registerEvent({
  id: "intro_droga",
  title: "Lundi 4 mars 2002",
  once: true,
  when: (gs) => gs.day === 1 && gs.phase === 0 && isBranch(gs, "droga"),
  text: (gs) =>
    `Une cave de la Sanità, sous une chapelle désaffectée. Ça sent l'éther et la cire. Un petit homme aux lunettes rondes compte des sachets avec des gestes de pharmacien : Tartufo.\n\n« ${gs.player.name}. Pour Passione, tu es un soldat de Struffoli. Tu lui verses son tribut, tu lui souris. Pour moi, tu livres. » Il glisse un paquet dans ton sac. « L'an dernier, Fugo a tué toute l'équipe de Kocaqi en une semaine. Il cherche encore ceux qui restent. Alors on ne parle à personne, on ne vend jamais deux fois au même endroit, et on ne livre que la nuit. »\n\nIl rit, un rire d'enfant. « Giorno passera. La poudre restera. »`,
  choices: () => [
    ch("ok", "Prendre le paquet", (gs) => {
      createJob(gs, "consegna");
      log(gs, "sys", "Chaque livraison est un acte contraire au code : si le Boss l'apprend, ton soupçon monte. La nuit, il y a moins de témoins.");
    }),
    ch("doute", "« Et si Fugo me trouve ? »", (gs) => {
      say(gs, "Tartufo", "« Alors tu ne me connais pas, et moi non plus. » Il essuie ses lunettes. « Mais il ne te trouvera pas. Tu es nouveau. Les nouveaux, personne ne les regarde. »");
      createJob(gs, "consegna");
    }),
  ],
});

// ---------------------------------------------------------------- Fugo, dès les premiers jours

registerEvent({
  id: "fugo_ombra",
  title: "Un costume troué",
  once: true,
  when: (gs) => gs.day >= 2 && gs.day <= 5 && gs.phase === 1 && gs.don.fugo === "nessuno",
  text: (gs) => {
    const where = districtName(gs.player.district);
    const base = `${where}, en plein après-midi. La rue se vide sans bruit, comme quand passe une voiture de police. Mais ce n'est pas la police : un garçon de dix-sept ans en costume troué de motifs, et une jeune femme au regard dur. Pannacotta Fugo et Sheila E.`;
    if (isBranch(gs, "droga")) return `${base}\n\nFugo s'arrête devant un étal, prend une orange, la repose. Il parle bas à Sheila E : « Ils sont encore dans ce quartier. Je le sens. » Son regard passe sur toi, s'arrête une demi-seconde, repart.\n\nTon paquet pèse soudain très lourd.`;
    if (isBranch(gs, "squadra")) return `${base}\n\nFugo te reconnaît. Évidemment : le sommet sait qui entre dans la Squadra. « Vous êtes le nouveau de Nduja. » Il ne tend pas la main. « Je vous souhaite de ne jamais me revoir. Ce n'est pas une menace. C'est un souhait sincère. »`;
    return `${base}\n\nUn commerçant baisse son rideau. Un vieux se signe. Fugo ne regarde personne, mais tout le monde a l'impression d'être regardé. Quelqu'un murmure : « C'est lui que le Boss envoie quand quelqu'un trahit. »`;
  },
  choices: (gs) => [
    ch("guarda", "Le regarder passer", (gs2) => {
      gs2.known.fugo = Math.max(gs2.known.fugo ?? 0, 2);
      gs2.known.sheila = Math.max(gs2.known.sheila ?? 0, 2);
      if (isBranch(gs2, "squadra")) gs2.flags.fugoKnowsName = true;
      log(gs2, "sys", "Fugo est l'homme de main du Boss. Ce que tu fais remonte au sommet ; quand le soupçon y est trop fort, c'est lui qui vient. Le carnet dit où tu en es.");
    }),
    ...(isBranch(gs, "droga")
      ? [ch("detourne", "Changer de trottoir, sans te presser", (gs2) => {
          gs2.known.fugo = Math.max(gs2.known.fugo ?? 0, 2);
          const pc = chanceOf(gs2, "sangue", 10, 0);
          if (test(gs2, "sangue", pc).ok) narr(gs2, "Personne ne se retourne. Tu tournes au coin, et tu respires.");
          else {
            narr(gs2, "Ton pas s'accélère tout seul. Sheila E tourne la tête. Elle n'oubliera pas ton visage.");
            addRep(gs2, "sospetto", 4, "Sheila E t'a vu détaler");
          }
        }, { chance: chanceOf(gs, "sangue", 10, 0) })]
      : []),
  ],
});

// ---------------------------------------------------------------- les contrats (l'équipe d'assassins)

function targetDistrict(gs: GameState): DistrictId {
  const choices = NAPLES.filter((d) => d !== gs.player.district);
  return pick(gs, choices.length ? choices : NAPLES);
}

registerJob({
  id: "contratto",
  giver: "nduja",
  minRank: 0,
  weight: (gs) => (isBranch(gs, "squadra") || gs.player.rank >= 2 ? 3 : 0),
  create: (gs, job) => {
    const name = pick(gs, SURNAMES);
    const kind = chance(gs, 0.3) ? "innocente" : chance(gs, 0.55) ? "armato" : "supplice";
    job.title = `Un nom sur une carte : ${name}`;
    job.district = targetDistrict(gs);
    job.deadline = gs.day + 4;
    const pay = 1500 + gs.player.rank * 600 + randInt(gs, 0, 4) * 100;
    job.reward = { money: pay, favore: 5, rispetto: 3 };
    job.data = { name, kind };
    job.brief = `${name}, ${kind === "armato" ? "un ancien de Diavolo qui ne sort plus sans arme" : "un homme qui aurait vendu des noms"}. On le trouve à ${districtName(job.district)}, le soir ou la nuit. Ordre du Boss.`;
  },
  actions: (gs, job) => {
    const out: Choice[] = [];
    if (job.stage !== 0 || gs.player.district !== job.district || gs.phase < 2) return out;
    const name = String(job.data.name);
    out.push(C(`job:${job.id}:trouver`, `Trouver ${name}`, "Missions", () => {
      if (job.data.kind === "armato") {
        const t = thug(name, "m", 3, 3, { id: `x:${name}`, armed: chance(gs, 0.5) ? "pistola" : "coltello", lethal: true, morale: 80, vt: "passione" });
        const guard = thug(pick(gs, SURNAMES), "m", 2, 2, { armed: "coltello", morale: 55 });
        startScene(gs, {
          kind: "fight", title: name, place: streetPlace(gs, job.district), actors: chance(gs, 0.5) ? [t, guard] : [t], goal: "job_contratto",
          data: { jobId: job.id, noDeeds: true, noShame: true },
          intro: `${name} t'attendait. Quelqu'un l'a prévenu. Il recule dans l'ombre d'un porche, l'arme à la main. « Dis à Nduja qu'il vienne lui-même. »`,
        });
        return;
      }
      const t = mkActor({ id: `x:${name}`, name, side: "enemy", ai: "civile", vt: "passione", forza: 2, astuzia: 2, sangue: 2, morale: 30, resist: 999 });
      startScene(gs, {
        kind: "talk", title: name, place: streetPlace(gs, job.district), actors: [t], goal: "job_contratto_talk",
        data: { jobId: job.id, ordered: true, noPersuade: true, ...(job.data.kind === "innocente" ? { truthHint: "Il ne ment pas. Quelqu'un a mis son nom sur cette carte." } : {}) },
        tension: 50,
        intro: job.data.kind === "innocente"
          ? `${name} ouvre la porte en tricot de corps, une tasse à la main. Il voit ton visage et comprend. « Je n'ai rien fait. Je vous jure que je n'ai rien fait. Demandez au Professeur pourquoi il veut ma peau. »`
          : `${name} est assis seul dans un bar vide. Il ne se lève pas. « C'est Nduja qui t'envoie. » Ce n'est pas une question. « J'ai donné des noms, oui. Pour sauver ma fille. Fais vite. »`,
      });
    }, { costsPhase: true, risk: "mortel", hint: "l'ordre vient du Boss" }));
    return out;
  },
  onExpire: (gs) => {
    addRep(gs, "favore", -4, "un contrat que tu n'as pas rempli");
    relNpc(gs, "nduja", -10);
  },
});

function contractDone(gs: GameState, job: Job, s: SceneState): void {
  const name = String(job.data.name);
  commitDeed(gs, { kind: "omicidio", text: `exécuté ${name} sur ordre du Boss`, district: job.district, victimType: "passione", ordered: true, witnesses: [], evidence: 0, rep: { paura: 4, onore: job.data.kind === "innocente" ? -4 : -1 } });
  gs.player.kills += 1;
  completeJob(gs, job, 1, "Nduja range la carte dans sa poche. « Propre. »");
  relFaction(gs, "squadra", 8);
  gs.flags.contracts = Number(gs.flags.contracts ?? 0) + 1;
  if (job.data.kind === "innocente") {
    gs.flags.pastieraHint = true;
    gs.flags.innocentKilled = Number(gs.flags.innocentKilled ?? 0) + 1;
  }
  s.data.done = true;
}

registerGoal({
  id: "job_contratto",
  onEnd: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return;
    if (s.outcome === "vittoria") {
      narr(gs, `Tu finis le travail. ${job.data.name} ne se relèvera pas.`);
      contractDone(gs, job, s);
    } else failJob(gs, job, `${job.data.name} s'est enfui. Nduja ne dira rien ; il comptera.`);
  },
});

registerGoal({
  id: "job_contratto_talk",
  topics: false,
  options: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return [];
    const name = String(job.data.name);
    return [
      C("sc:g:executer", "Exécuter l'ordre", "Mission", () => {
        const t = s.actors.find((a) => a.id === `x:${name}`);
        if (t) {
          t.ferite = 4;
          t.killedBy = "player";
        }
        s.data.noDeeds = true;
        contractDone(gs, job, s);
        s.over = true;
        s.outcome = "accordo";
      }, { risk: "mortel", hint: "l'ordre vient du Boss" }),
      C("sc:g:fuir", "Le laisser fuir et dire que c'est fait", "Mission", () => {
        completeJob(gs, job, 0.7, "Nduja te regarde longtemps. Il prend la carte.");
        commitDeed(gs, { kind: "tradimento", text: `désobéi à un ordre du Boss et laissé fuir ${name}`, district: job.district, rule: "fedelta", severity: 4, witnesses: [`x:${name}|${job.district}`], evidence: 0, rep: { onore: 6 } });
        if (job.data.kind === "innocente") gs.flags.pastieraHint = true;
        s.over = true;
        s.outcome = "accordo";
      }, { risk: "violation", hint: "l'honneur ; s'il est retrouvé vivant, c'est toi qu'on jugera" }),
      ...(job.data.kind === "innocente" && !s.data.asked
        ? [C("sc:g:preuve", "« Pourquoi le Professeur te voudrait mort ? »", "Mission", () => {
            s.data.asked = true;
            narr(gs, `${name} parle vite : il a vu le Professeur recevoir un Égyptien du port, à Castel Sant'Elmo. Ils parlaient d'une flèche. Le lendemain, son nom était sur une carte.`);
            gs.flags.pastieraHint = true;
            gs.secrets.pastiera_complotto.known = true;
          }, { hint: "il sait peut-être pourquoi" })]
        : []),
    ];
  },
});

// ---------------------------------------------------------------- les livraisons (les stupéfiants)

registerJob({
  id: "consegna",
  giver: "tartufo",
  minRank: 0,
  weight: (gs) => (isBranch(gs, "droga") && gs.npcs.tartufo.alive && !gs.flags.cellGone ? 3 : 0),
  create: (gs, job) => {
    const clients = ["des étudiants de la Federico II", "un fils de notaire", "un serveur du Club Riviera", "une chanteuse de piano-bar", "deux marins grecs", "un dentiste du Vomero"];
    const who = pick(gs, clients);
    job.title = "Une livraison";
    job.district = pick(gs, NAPLES.filter((d) => d !== "sanita"));
    job.deadline = gs.day + 3;
    const sum = 1800 + gs.player.rank * 500 + randInt(gs, 0, 6) * 200;
    job.reward = { money: 0, favore: 0, rispetto: 0 };
    job.data = { who, sum };
    job.brief = `Livrer le paquet de Tartufo à ${who}, à ${districtName(job.district)}. ${money(sum)} pour toi. La nuit, il y a moins de témoins.`;
  },
  actions: (gs, job) => {
    const out: Choice[] = [];
    if (job.stage !== 0 || gs.player.district !== job.district) return out;
    const night = gs.phase === 3;
    out.push(C(`job:${job.id}:livrer`, `Livrer le paquet (${String(job.data.who)})`, "Missions", () => {
      const sum = Number(job.data.sum);
      if (chance(gs, night ? 0.15 : 0.25)) {
        const n = randInt(gs, 1, 2);
        const actors = Array.from({ length: n }, (_, i) => thug(pick(gs, SURNAMES), "m", 2 + i, 2, { morale: 55, armed: i === 0 ? "coltello" : "" }));
        startScene(gs, {
          kind: "fight", title: "Un rendez-vous truqué", place: streetPlace(gs, job.district), actors, goal: "job_consegna",
          data: { jobId: job.id, selfDefense: true },
          intro: "Ce ne sont pas des clients. Des petits voyous qui ont entendu dire qu'un nouveau livrait seul, la nuit. Ils veulent le paquet.",
        });
        return;
      }
      deliver(gs, job, night);
    }, { costsPhase: true, risk: "violation", hint: night ? "la nuit : peu de témoins" : "de jour : on te verra" }));
    return out;
  },
  onExpire: (gs) => {
    relNpc(gs, "tartufo", -8);
    say(gs, "Tartufo", "« Un paquet qui ne part pas, c'est un paquet qu'on cherche. Ne recommence pas. »");
  },
});

function deliver(gs: GameState, job: Job, night: boolean): void {
  const sum = Number(job.data.sum);
  addMoney(gs, sum, "une livraison pour Tartufo");
  gs.player.drugDeals += 1;
  commitDeed(gs, {
    kind: "spaccio", text: "vendu de la drogue pour la cellule de Tartufo", district: job.district,
    witnesses: night ? [] : [`c:${job.district}`], evidence: night ? 0 : 1,
  });
  completeJob(gs, job, 1, `${String(job.data.who)} paie sans compter. Tu repars plus riche, et plus sale.`);
  relNpc(gs, "tartufo", 4);
  gs.flags.cellHeat = Number(gs.flags.cellHeat ?? 0) + (night ? 1 : 2);
}

registerGoal({
  id: "job_consegna",
  onEnd: (gs, s) => {
    const job = jobOf(gs, s);
    if (!job || job.status !== "attiva") return;
    if (s.outcome === "vittoria") deliver(gs, job, true);
    else {
      failJob(gs, job, "Le paquet est parti avec eux. Tartufo le retiendra sur ta part.");
      addMoney(gs, -Math.min(gs.player.money, 1000), "le paquet perdu", false);
    }
  },
});

// ---------------------------------------------------------------- Fugo remonte la cellule

registerEvent({
  id: "cellula_porcino",
  title: "Une odeur douceâtre",
  once: true,
  when: (gs) => isBranch(gs, "droga") && gs.day >= 9 && gs.npcs.porcino.alive && gs.phase === 0,
  text: () => "On a retrouvé Porcino ce matin, dans une ruelle de Chiaia. Ce qui reste de lui est violet, à moitié fondu, et personne n'ose s'approcher. Les gens du quartier disent qu'un garçon en costume est passé la veille au soir.\n\nTartufo te fait dire de ne pas venir à la cave. Pas aujourd'hui.",
  choices: () => [
    ch("ok", "Continuer comme si de rien n'était", (gs) => {
      gs.npcs.porcino.alive = false;
      gs.known.porcino = 2;
      addRep(gs, "sospetto", 3 + Math.min(6, Number(gs.flags.cellHeat ?? 0)), "Fugo remonte la cellule");
    }),
    ch("profil", "Arrêter les livraisons quelque temps", (gs) => {
      gs.npcs.porcino.alive = false;
      gs.flags.lieLow = gs.day + 7;
      for (const j of gs.jobs) if (j.template === "consegna" && j.status === "attiva") failJob(gs, j, "Tu as laissé le paquet chez toi.");
      log(gs, "sys", "Tu te fais oublier une semaine : pas de livraison, pas d'argent de Tartufo.");
      addRep(gs, "sospetto", 2, "Fugo remonte la cellule");
    }),
  ],
});

registerEvent({
  id: "cellula_cardoncello",
  title: "La cave",
  once: true,
  when: (gs) => isBranch(gs, "droga") && gs.day >= 17 && !gs.npcs.porcino.alive && gs.npcs.cardoncello.alive && gs.phase === 0,
  text: () => "La cave de la Sanità a brûlé cette nuit. Les pompiers disent : un court-circuit. Cardoncello n'en est pas sortie. Sur la porte, quelqu'un a laissé une marque de lèvres rouges, qui répète tout bas, en boucle, la voix d'une femme : « Où est Tartufo ? Où est Tartufo ? »\n\nSheila E. Ils sont tout près.",
  choices: (gs) => [
    ch("tartufo", "Aller voir Tartufo", (gs2) => {
      gs2.npcs.cardoncello.alive = false;
      gs2.known.cardoncello = 2;
      say(gs2, "Tartufo", "Il a vieilli de dix ans. « Il ne reste que toi et moi. Si Fugo te trouve, tu ne sais rien. Jure-le. »");
      addRep(gs2, "sospetto", 6, "la cellule fond, Fugo cherche les survivants");
      gs2.flags.cellOath = true;
    }),
    ch("vendre", "Aller trouver Fugo avant qu'il ne te trouve", (gs2) => {
      gs2.npcs.cardoncello.alive = false;
      pushEvent(gs2, "fugo_trova", { volunteer: true });
    }, { risk: "danger", hint: "lui offrir Tartufo, contre ta vie" }),
  ],
});

registerEvent({
  id: "fugo_trova",
  title: "Fugo",
  once: true,
  when: (gs) => isBranch(gs, "droga") && gs.day >= 23 && !gs.npcs.cardoncello.alive && gs.npcs.tartufo.alive && gs.don.fugo !== "condanna" && gs.don.fugo !== "caccia" && gs.player.drugDeals >= 2,
  text: (gs, d) =>
    d.volunteer
      ? "Tu le trouves au Café du Corso, seul, devant un problème d'échecs. Il ne lève pas les yeux. « Asseyez-vous. Vous êtes venu me parler de Tartufo, je suppose. C'est courageux. Ou c'est lâche. Je n'ai pas encore décidé. »"
      : `Il est assis sur ton lit quand tu rentres. Les mains croisées, le costume impeccable. Sheila E est adossée à la porte, derrière toi.\n\n« Bonsoir. Ne vous inquiétez pas, si je voulais vous tuer, vous ne m'auriez pas vu. » Fugo te regarde comme on regarde une équation. « ${gs.player.drugDeals} livraisons. Je les ai comptées. Il me manque une seule chose : l'adresse de Tartufo. »`,
  choices: (gs, d) => {
    const pcLie = Math.max(5, Math.min(80, 30 + gs.player.attrs.astuzia * 8 - gs.player.drugDeals * 3 - (gs.player.background === "studente" ? -10 : 0)));
    const out: EventChoice[] = [
      ch("vende", "Lui donner Tartufo", (gs2) => {
        gs2.npcs.tartufo.alive = false;
        gs2.known.tartufo = 2;
        gs2.flags.cellGone = true;
        gs2.flags.repenti = true;
        gs2.flags.capoOf = "struffoli";
        for (const j of gs2.jobs) if (j.template === "consegna" && j.status === "attiva") failJob(gs2, j, "Il n'y a plus personne à qui livrer.");
        say(gs2, "Fugo", "« Merci. » Il se lève. « Le Boss oublie les livraisons. Pas moi. Si vous recommencez, je ne viendrai pas parler. »");
        narr(gs2, "Le lendemain, on ne parle que d'une chapelle de la Sanità d'où sort une fumée violette.");
        addRep(gs2, "sospetto", -25, "tu as livré la cellule à Fugo");
        addRep(gs2, "favore", 6, "le sommet sait ce que tu as fait");
        addRep(gs2, "onore", -6, "tu as vendu les tiens");
        gs2.flags.infame = gs2.flags.infame || !!d.volunteer;
      }, { hint: "tu survis ; la cellule meurt ; tu deviens un soldat ordinaire de Struffoli" }),
      ch("mente", "« Je ne connais aucun Tartufo. »", (gs2) => {
        if (test(gs2, "astuzia", pcLie).ok) {
          say(gs2, "Fugo", "Un long silence. « Bien. Je vous crois. Pour l'instant. » Il se lève et sort. Sheila E reste une seconde de plus à te regarder.");
          addRep(gs2, "sospetto", 6, "Fugo n'est pas tout à fait convaincu");
        } else {
          say(gs2, "Fugo", "Il soupire, très las. « Vous mentez mal. C'est presque une insulte. »");
          startCondanna(gs2, "Tu as menti à Fugo, et il l'a vu.");
        }
      }, { chance: pcLie, risk: "mortel", hint: "s'il voit le mensonge, il revient pour te tuer" }),
    ];
    if (!d.volunteer) {
      out.push(ch("attaque", "Attaquer le premier", (gs2) => {
        startCondanna(gs2, "Tu as levé la main sur Fugo.");
        startFugoFight(gs2);
      }, { risk: "mortel", hint: "Purple Haze, dans une chambre fermée, la nuit" }));
    }
    out.push(ch("fuit", "Partir de Naples cette nuit", (gs2) => endGame(gs2, "esilio"), { hint: "fin de la partie" }));
    return out;
  },
});

void money;
void placeFor;
