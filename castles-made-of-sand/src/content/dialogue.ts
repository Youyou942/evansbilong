// Conversations : des sujets (« demander à propos de… »), conditionnés par ce que
// tu sais, ce que pense le personnage et l'état du monde. Jamais de cul-de-sac :
// il y a toujours au moins « partir ».

import { commitDeed, describeKnowers, hotDeeds, reveal } from "../engine/deeds.ts";
import { pushEvent } from "../engine/events.ts";
import { activeJobs, offerJob } from "../engine/jobs.ts";
import { addMoney, addRep, chanceOf, test } from "../engine/rep.ts";
import { chance, pick, randInt } from "../engine/rng.ts";
import { activeEnemies, beat, me, registerGoal, setTopicProvider, toFight } from "../engine/scene.ts";
import { SECRET_TEXT } from "../engine/squad.ts";
import type { Choice, GameState, SceneActor, SceneState } from "../engine/types.ts";
import { g, log, money, narr, say } from "../engine/util.ts";
import { activeMembers, districtName, factionBusinesses, knowerName, memberById, npcWhere, relFaction, relNpc } from "../engine/world.ts";
import { BUSINESS } from "./businesses.ts";
import { promote } from "./events.ts";
import { NPC } from "./npcs.ts";
import { hear, tellableBy } from "../engine/org.ts";

interface Topic {
  id: string;
  npc: string; // id ou "*"
  label: string | ((gs: GameState) => string);
  when?: (gs: GameState, s: SceneState) => boolean;
  run: (gs: GameState, s: SceneState, t: SceneActor) => void;
  repeat?: boolean;
  hint?: string;
}

const T: Topic[] = [];
const topic = (t: Topic) => T.push(t);

function npcSays(gs: GameState, t: SceneActor, text: string): void {
  say(gs, t.name, text);
}

// ---------------------------------------------------------------- tout le monde

topic({
  id: "rumeurs",
  npc: "*",
  label: "« Qu'est-ce qu'on raconte sur moi ? »",
  when: (gs, s) => !!s.actors[1]?.npcId && NPC[s.actors[1].npcId!]?.talk >= 0.3,
  run: (gs, s, t) => {
    if (hotDeeds(gs).some((d) => d.victim === t.npcId)) {
      npcSays(gs, t, pick(gs, ["« Tu as le culot de venir me demander ça, à moi ? »", "Un long regard. « Tu sais très bien ce qu'on raconte. J'y étais. »"]));
      return;
    }
    const mine = hotDeeds(gs).filter((d) => d.victim !== t.npcId && (d.knownBy.includes(t.npcId!) || d.knownBy.some((k) => k.startsWith("street:"))));
    if (!mine.length) {
      npcSays(gs, t, pick(gs, ["« Sur toi ? Pas grand-chose. Tu es nouveau. »", "« Rien de spécial. C'est bien, non ? »"]));
      return;
    }
    const d = mine[0];
    npcSays(gs, t, `« On dit que tu as ${d.text}. »`);
    const shown = reveal(gs, d, 2);
    if (shown.length) log(gs, "sys", `Tu apprends qui sait : ${shown.map((k) => knowerName(gs, k)).join(", ")}.`);
  },
});

topic({
  id: "nouvelles",
  npc: "*",
  label: "« Quelles nouvelles ? »",
  when: (gs, s) => !!s.actors[1]?.npcId && NPC[s.actors[1].npcId!]?.faction === "civili",
  run: (gs, s, t) => {
    const lines: string[] = [];
    if (gs.don.fugo === "verifica") lines.push(`« Un jeune homme très poli pose des questions à ${districtName(gs.don.fugoDistrict ?? "quartieri")}. Avec une fille qui fait peur. »`);
    if (gs.don.murolo.length) lines.push("« On trouve des cartes à jouer partout, ces temps-ci. Bizarre, non ? »");
    if (gs.flags.lastAttackBy) lines.push(`« Paraît que ce sont ${String(gs.flags.lastAttackBy) === "baba" ? "les hommes de Babà" : `les gens de ${NPC[String(gs.flags.lastAttackBy)]?.short ?? gs.flags.lastAttackBy}`} qui ont cassé la boutique l'autre nuit. »`);
    if (gs.day >= 15) lines.push("« Le Professeur reçoit beaucoup de monde à Castel Sant'Elmo, le dimanche. Des gens qui ne viennent pas pour la vue. »");
    if (gs.day >= 18) lines.push("« Il y a un Égyptien au port qui demande à tous les marins s'ils ont vu une flèche. Une flèche ! »");
    lines.push("« La lire est morte, et les prix ont doublé. Voilà la nouvelle. »");
    npcSays(gs, t, pick(gs, lines));
    if (lines.length > 1 && chance(gs, 0.5)) npcSays(gs, t, lines[0]);
  },
  repeat: true,
});

topic({
  id: "famille",
  npc: "*",
  label: "« Parle-moi de la famille. Qui est qui ? »",
  when: (gs, s) => {
    const id = s.actors[1]?.npcId;
    return !!id && (NPC[id]?.talk ?? 0) >= 0.2 && tellableBy(gs, id).length > 0 && (gs.npcs[id]?.rel ?? 0) > -30;
  },
  run: (gs, s, t) => {
    const list = tellableBy(gs, t.npcId!).slice(0, 2);
    for (const e of list) {
      const dead = e.status === "mort" || (e.npc && gs.npcs[e.npc] && !gs.npcs[e.npc].alive);
      npcSays(gs, t, `« ${e.name} ? ${e.note}${dead && e.status !== "mort" ? " Mort, maintenant." : ""} »`);
      hear(gs, e.id);
    }
  },
  repeat: true,
});

// ---------------------------------------------------------------- Babà

topic({
  id: "baba_lavoro",
  npc: "baba",
  label: "« Tu as du travail pour moi ? »",
  when: (gs) => !activeJobs(gs).some((j) => j.giver === "baba") && !gs.flags.babaHostile,
  run: (gs, s, t) => {
    const j = offerJob(gs, "baba");
    if (j) npcSays(gs, t, `« Justement, mon garçon. ${j.brief} »`);
    else npcSays(gs, t, "« Pas aujourd'hui. Reviens demain. »");
  },
  repeat: true,
});

topic({
  id: "baba_grado",
  npc: "baba",
  label: "« Quand est-ce que je monte ? »",
  run: (gs, s, t) => {
    const r = gs.player.rank;
    if (r === 0) npcSays(gs, t, gs.flags.bustaDone ? "« Tu es déjà des nôtres, presque. Dimanche, on en parle. »" : "« Fais d'abord ce que je t'ai demandé. »");
    else if (r === 1) npcSays(gs, t, `« Chef d'équipe ? Il te faut des hommes, du respect, et que le Boss t'aime. » Il compte sur ses doigts. « Respect ${gs.rep.rispetto}/30, faveur ${gs.rep.favore}/35, au moins un homme. »`);
    else npcSays(gs, t, "« Plus haut que chef d'équipe ? Il faut une place libre, ou beaucoup, beaucoup d'argent. Quatre-vingt mille. »");
  },
  repeat: true,
});

topic({
  id: "baba_enveloppe",
  npc: "baba",
  label: "« Je sais ce qu'il y avait dans l'enveloppe. »",
  when: (gs) => !!gs.secrets.baba_droga.known && !gs.flags.babaExposed && !gs.flags.babaConfronted,
  run: (gs, s, t) => {
    gs.flags.babaConfronted = true;
    s.tension += 30;
    npcSays(gs, t, "Babà pose sa fourchette. Il regarde la porte, puis toi. « Tu ne sais rien. Et si tu sais quelque chose, tu l'oublies. Pour ton bien. »");
    if (gs.player.rank >= 1) pushEvent(gs, "baba_offerta");
  },
});

topic({
  id: "baba_nicola",
  npc: "baba",
  label: "« Parle-moi de Rhum. »",
  run: (gs, s, t) => {
    npcSays(gs, t, "« Mon neveu ? Un bon garçon. Un peu nerveux. Il ira loin, Rhum. » Il dit ça comme on récite une prière.");
  },
});

// ---------------------------------------------------------------- Limoncello

topic({
  id: "limo_lavoro",
  npc: "limoncello",
  label: "« Je peux travailler pour toi ? »",
  when: (gs) => (gs.player.rank >= 1 || gs.player.branch === "porto") && !activeJobs(gs).some((j) => j.giver === "limoncello"),
  run: (gs, s, t) => {
    if (gs.factions.limoncello.rel < -10) {
      npcSays(gs, t, "« Pour moi ? Après ce que tu as fait ? Non. »");
      return;
    }
    const j = offerJob(gs, "limoncello");
    npcSays(gs, t, j ? `« On verra ce que tu vaux. ${j.brief} »` : "« Rien pour l'instant. »");
  },
  repeat: true,
});

topic({
  id: "limo_patto",
  npc: "limoncello",
  label: "« Tes quais, mes hommes : un accord pour la contrebande ? »",
  when: (gs) => gs.player.rank >= 1 && !gs.flags.limoncelloDeal,
  run: (gs, s, t) => {
    const ok = gs.factions.limoncello.rel >= 10 || Number(gs.flags.limoncelloTrust ?? 0) >= 1;
    if (ok) {
      gs.flags.limoncelloDeal = true;
      npcSays(gs, t, "« Un quart pour moi sur tout ce qui passe. Pas de drogue, jamais. Si tu triches, tu nages. »");
      log(gs, "sys", "Accord avec Limoncello : tes hommes peuvent faire de la contrebande au port sans la fâcher (elle prend 25 %).");
    } else npcSays(gs, t, "« Je ne te connais pas assez. Garde-moi une cargaison, et on en reparle. »");
  },
});

topic({
  id: "limo_egypte",
  npc: "limoncello",
  label: "« Qui est l'Égyptien qui pose des questions au port ? »",
  when: (gs) => gs.day >= 15,
  run: (gs, s, t) => {
    npcSays(gs, t, "« Koshari ? Un antiquaire. Il me fait passer des statuettes. Ces temps-ci, il cherche autre chose. Quelque chose que le Professeur lui paie très cher de chercher. »");
    gs.flags.arrowRumor = true;
  },
});

// ---------------------------------------------------------------- Struffoli

topic({
  id: "struffoli_rispetto",
  npc: "struffoli",
  label: "« Je voulais te présenter mes respects. »",
  run: (gs, s, t) => {
    if (gs.player.attrs.forza >= 4 || gs.rep.rispetto >= 30) {
      npcSays(gs, t, "Il te serre la main à te broyer les doigts. Tu tiens. « Pas mal. Viens à la Palestra quand tu veux. »");
      relFaction(gs, "struffoli", 8);
    } else {
      npcSays(gs, t, "« Tes respects ? Reviens quand tu pèseras quelque chose. »");
      relFaction(gs, "struffoli", 1);
    }
  },
});

topic({
  id: "struffoli_sanita",
  npc: "struffoli",
  label: "« Les familles de la Sanità paient trop. »",
  when: (gs) => !!gs.secrets.struffoli_sanita.known,
  run: (gs, s, t) => {
    s.tension += 35;
    npcSays(gs, t, "Il se lève. Il est immense. « Tu viens me dire comment tenir mon quartier ? Toi ? » Sa peau prend la couleur du fer.");
    relFaction(gs, "struffoli", -15);
  },
});

// ---------------------------------------------------------------- le Professeur

topic({
  id: "prof_scacchi",
  npc: "pastiera",
  label: "Accepter une partie d'échecs",
  run: (gs, s, t) => {
    const pc = chanceOf(gs, "astuzia", 25);
    if (test(gs, "astuzia", pc).ok) {
      npcSays(gs, t, "« Mat en trois. » Il rit, sincèrement surpris. « Vous êtes plus intéressant qu'on ne le dit. Revenez me voir. »");
      relFaction(gs, "pastiera", 12);
      gs.flags.profInterest = Number(gs.flags.profInterest ?? 0) + 1;
    } else {
      npcSays(gs, t, "« Échec et mat. Ne soyez pas triste : personne ne me bat. Enfin, presque personne. Un garçon de seize ans m'a battu, l'an dernier. »");
    }
  },
  hint: "Ruse",
});

topic({
  id: "prof_don",
  npc: "pastiera",
  label: "« Que pensez-vous du Boss ? »",
  run: (gs, s, t) => {
    if (Number(gs.flags.profInterest ?? 0) >= 1 || gs.rep.sospetto >= 30) {
      npcSays(gs, t, "Il enlève ses lunettes. « Je pense qu'un enfant ne devrait pas commander à des hommes. Je pense que la drogue n'est pas le problème, que le problème, c'est la faiblesse. Je pense… » Il remet ses lunettes. « Je pense que nous en reparlerons. Le dimanche, à Sant'Elmo. »");
      gs.flags.plotInvite = true;
      gs.secrets.pastiera_complotto.known = true;
    } else npcSays(gs, t, "« Le Boss est le Boss. Nous lui devons tout. » Il sourit comme on ferme une porte.");
  },
});

// ---------------------------------------------------------------- la police

topic({
  id: "espo_accordo",
  npc: "esposito",
  label: "« Une enveloppe par semaine, et tu regardes ailleurs ? » (1 000 €)",
  run: (gs, s, t) => {
    if (gs.player.money < 1000) {
      npcSays(gs, t, "« Reviens quand tu auras de quoi. »");
      return;
    }
    addMoney(gs, -1000, "Carbonara");
    gs.flags.espositoPaid = gs.day + 7;
    addRep(gs, "calore", -10, "Carbonara range ton dossier dans un tiroir");
    commitDeed(gs, { kind: "corruzione", text: "acheté le commissaire Carbonara", witnesses: ["esposito"], evidence: 0, quiet: true });
    npcSays(gs, t, "« Je n'ai rien vu. Cette semaine. »");
  },
  repeat: true,
});

topic({
  id: "espo_sait",
  npc: "esposito",
  label: "« Qu'est-ce que la police sait sur moi ? » (300 €)",
  run: (gs, s, t) => {
    if (gs.player.money < 300) {
      npcSays(gs, t, "« Rien n'est gratuit. »");
      return;
    }
    addMoney(gs, -300, "un tuyau de Carbonara");
    const known = hotDeeds(gs).filter((d) => d.knownBy.includes("police"));
    if (!known.length) npcSays(gs, t, "« Rien. Tu es propre. Pour l'instant. »");
    else {
      for (const d of known) if (!d.revealed.includes("police")) d.revealed.push("police");
      npcSays(gs, t, `« On sait que tu as ${known.map((d) => d.text).slice(0, 3).join(", ")}. Burrata a un dossier : ${Number(gs.flags.cimminoFile ?? 0)} pièce(s) solides. »`);
    }
  },
  repeat: true,
});

topic({
  id: "cimmino_patto",
  npc: "cimmino",
  label: "Écouter sa proposition",
  when: (gs) => gs.rep.calore >= 30 || gs.rep.onore >= 40,
  run: (gs, s, t) => {
    npcSays(gs, t, "« Vous n'êtes pas comme eux. Donnez-moi un nom. Un seul. Le Professeur, Babà, qui vous voulez. Et votre dossier disparaît. »");
    s.data.cimminoOffer = true;
  },
});

// ---------------------------------------------------------------- les gens

topic({
  id: "concetta_mangia",
  npc: "concetta",
  label: "Manger une pizza chez Margherita",
  run: (gs, s, t) => {
    npcSays(gs, t, "« Mangia ! Tu es maigre comme un clou. » Une marinara, du vin rouge, la radio qui joue Pino Daniele.");
    gs.player.spirito = Math.min(10, gs.player.spirito + 2);
    relNpc(gs, "concetta", 3);
  },
});

topic({
  id: "peppe_info",
  npc: "peppe",
  label: "« Qui parle de moi, Tarallo ? » (300 €)",
  run: (gs, s, t) => {
    if (gs.player.money < 300) {
      npcSays(gs, t, "« L'information, ça se paie. »");
      return;
    }
    const d = hotDeeds(gs)[0];
    if (!d) {
      npcSays(gs, t, "« Personne. Garde ton argent. »");
      return;
    }
    addMoney(gs, -300, "les informations de Tarallo");
    const shown = reveal(gs, d, 4);
    npcSays(gs, t, `« Ce que tu as fait — tu as ${d.text} — ça circule. ${shown.length ? `${shown.map((k) => knowerName(gs, k)).join(", ")} le savent.` : "Je ne t'apprends rien de neuf."} »`);
    log(gs, "sys", `Qui sait : ${describeKnowers(gs, d)}.`);
  },
  repeat: true,
});

topic({
  id: "peppe_vendre",
  npc: "peppe",
  label: "Vendre un secret à Tarallo",
  when: (gs) => Object.values(gs.secrets).some((x) => x.known && !x.exposed && !gs.flags[`sold_${x.id}`]),
  run: (gs, s, t) => {
    const sec = Object.values(gs.secrets).find((x) => x.known && !x.exposed && !gs.flags[`sold_${x.id}`])!;
    gs.flags[`sold_${sec.id}`] = true;
    addMoney(gs, 1500, "un secret vendu");
    npcSays(gs, t, "Il écoute, hoche la tête, compte des billets. « Ça, ça vaut quelque chose. »");
    log(gs, "warn", `Tu as vendu : ${SECRET_TEXT[sec.id]}. Ça va circuler, et on finira par savoir d'où ça vient.`);
    commitDeed(gs, { kind: "delazione", text: `vendu un secret de la famille à un prêteur sur gages`, rule: "omerta", severity: 2, witnesses: ["peppe"], evidence: 0 });
  },
  hint: "de l'argent ; une trace",
});

topic({
  id: "raffaele_lavoro",
  npc: "raffaele",
  label: "« Il y a quelqu'un à aider, Padre ? »",
  when: (gs) => !gs.flags.usuraioDone && !activeJobs(gs).some((j) => j.giver === "raffaele"),
  run: (gs, s, t) => {
    const j = offerJob(gs, "raffaele");
    npcSays(gs, t, j ? `« Il y a toujours quelqu'un. ${j.brief} »` : "« Pas aujourd'hui, mon fils. »");
  },
});

topic({
  id: "raffaele_confessione",
  npc: "raffaele",
  label: "Te confesser",
  run: (gs, s, t) => {
    if (gs.rep.onore < -30) npcSays(gs, t, "« Je t'écoute. Dieu t'écoute. Mais tu ne regrettes rien, je le vois. »");
    else npcSays(gs, t, "« Va. Et essaie de ne pas revenir avec les mêmes péchés. »");
    gs.player.spirito = Math.min(10, gs.player.spirito + 3);
  },
});

topic({
  id: "ciro_ragots",
  npc: "ciro",
  label: "« Alors, Ristretto, ça raconte quoi ? »",
  run: (gs, s, t) => {
    const rivals = ["baba", "limoncello", "struffoli", "pastiera"] as const;
    const f = pick(gs, [...rivals]);
    const n = factionBusinesses(gs, f).length;
    npcSays(gs, t, `« ${NPC[f].short} tient ${n} commerce${n > 1 ? "s" : ""} en ce moment. ${gs.factions[f].rel < -20 ? "Et il ne t'aime pas, je te le dis comme ça." : "Il ne parle pas de toi, c'est bon signe."} »`);
    const d = hotDeeds(gs).find((x) => x.knownBy.includes("ciro"));
    if (d) npcSays(gs, t, `« Et puis on dit que tu as ${d.text}. Moi, je ne répète rien, hein. » (Il répète tout.)`);
  },
  repeat: true,
});

topic({
  id: "mahmoud_1986",
  npc: "mahmoud",
  label: "« Qu'est-ce qu'on a sorti du sable en 1986 ? »",
  when: (gs) => !!gs.flags.arrowRumor || gs.day >= 20,
  run: (gs, s, t) => {
    if (gs.npcs.mahmoud.rel >= 15 || gs.player.money >= 2000) {
      if (gs.npcs.mahmoud.rel < 15) addMoney(gs, -2000, "la langue de Koshari");
      npcSays(gs, t, "Il baisse le rideau de fer. « Six flèches. Un chantier près de Louxor. Un jeune Italien aux cheveux roses. Cinq flèches vendues à une vieille femme. Une sixième… perdue. Moi, je crois qu'elle n'a jamais quitté l'Égypte. Le Professeur le croit aussi. »");
      gs.flags.arrowKnown = true;
    } else npcSays(gs, t, "« Des statues, mon ami. Des statues. » (Il faudrait le payer — 2 000 € — ou qu'il t'apprécie.)");
  },
});

topic({
  id: "nduja_lavoro",
  npc: "nduja",
  label: "« Le Boss a besoin de quelqu'un ? »",
  when: (gs) => (gs.player.rank >= 2 || gs.player.branch === "squadra") && !activeJobs(gs).some((j) => j.giver === "nduja"),
  run: (gs, s, t) => {
    const j = offerJob(gs, "nduja");
    npcSays(gs, t, j ? `Il pose une carte à jouer sur la table. Un nom au dos. ${j.brief}` : "« Non. »");
  },
  repeat: true,
});

// ---------------------------------------------------------------- la cellule de Tartufo

topic({
  id: "tartufo_lavoro",
  npc: "tartufo",
  label: "« Il y a de la marchandise à livrer ? »",
  when: (gs) => gs.player.branch === "droga" && !activeJobs(gs).some((j) => j.giver === "tartufo"),
  run: (gs, s, t) => {
    if (Number(gs.flags.lieLow ?? 0) > gs.day) {
      npcSays(gs, t, "« Pas cette semaine. Fugo est dans le quartier. On se fait oublier. »");
      return;
    }
    const j = offerJob(gs, "tartufo");
    npcSays(gs, t, j ? `Il pèse un paquet, le scelle. « ${j.brief} »` : "« Rien ce soir. Les rues sont trop calmes, ça ne me plaît pas. »");
  },
  repeat: true,
});

topic({
  id: "tartufo_fugo",
  npc: "tartufo",
  label: "« Comment Fugo a-t-il eu l'équipe de Kocaqi ? »",
  run: (gs, s, t) => {
    npcSays(gs, t, "« Il était des leurs, avant. Il a hésité, à Venise, quand Bucciarati a trahi Diavolo. Pour se faire pardonner, Giorno l'a envoyé contre nous. Il a tué Kocaqi, Volpe, Angelica. Tous. » Il remonte ses lunettes. « Un homme qui a quelque chose à prouver, c'est le pire ennemi qu'on puisse avoir. »");
    for (const id of ["kocaqi", "volpe", "angelica"]) hear(gs, id);
  },
});

topic({
  id: "murolo_carte",
  npc: "murolo",
  label: "« Qu'est-ce que tu surveilles, exactement ? »",
  run: (gs, s, t) => {
    npcSays(gs, t, `Il retourne une carte : le valet de pique. « Ce que le Boss me demande de surveiller. Aujourd'hui : ${gs.don.murolo.map(districtName).join(", ") || "rien de spécial"}. Demain, qui sait ? »`);
  },
  repeat: true,
});

topic({
  id: "nicola_place",
  npc: "nicola",
  label: "« La place de chef d'équipe, tu la veux vraiment ? »",
  run: (gs, s, t) => {
    npcSays(gs, t, "« Elle est à moi. Mon oncle l'a promise. Toi, tu es arrivé hier. » Il sourit. « Fais attention où tu mets les pieds, à Chiaia. »");
    if (gs.player.stand === "every_breath") log(gs, "sys", "Son souffle accélère quand il prononce « Chiaia ». Il a quelque chose à cacher là-bas.");
  },
});

// ---------------------------------------------------------------- le fournisseur de sujets

setTopicProvider((gs, s, t) => {
  if (!t.npcId) return [];
  const out: Choice[] = [];
  for (const tp of T) {
    if (tp.npc !== "*" && tp.npc !== t.npcId) continue;
    if (!tp.repeat && s.topicsAsked.includes(tp.id)) continue;
    if (tp.when && !tp.when(gs, s)) continue;
    const label = typeof tp.label === "function" ? tp.label(gs) : tp.label;
    out.push({
      id: `sc:topic:${tp.id}`,
      label,
      group: "Sujets",
      hint: tp.hint,
      run: () => beat(gs, () => {
        if (!s.topicsAsked.includes(tp.id)) s.topicsAsked.push(tp.id);
        tp.run(gs, s, t);
      }),
    });
  }
  // La proposition de Burrata : trahir l'omertà.
  if (t.npcId === "cimmino" && s.data.cimminoOffer) {
    for (const f of ["baba", "pastiera", "struffoli", "limoncello"]) {
      out.push({
        id: `sc:g:delazione_${f}`,
        label: `Donner ${NPC[f].short} à la police`,
        group: "Sujets",
        risk: "violation",
        hint: "ton dossier disparaît ; c'est la pire des trahisons",
        run: () => beat(gs, () => {
          addRep(gs, "calore", -40, "Burrata referme ton dossier");
          gs.flags.cimminoFile = 0;
          relFaction(gs, f as "baba", -50);
          commitDeed(gs, { kind: "delazione", text: `donné ${NPC[f].short} à la police`, rule: "omerta", severity: 4, witnesses: ["cimmino"], evidence: 1 });
          narr(gs, "Elle note le nom. Elle ne te remercie pas.");
          s.over = true;
          s.outcome = "accordo";
        }),
      });
    }
  }
  return out;
});

// ---------------------------------------------------------------- objectifs : bavarder, protéger, défier

registerGoal({ id: "chat", topics: true });

registerGoal({
  id: "protezione",
  topics: false,
  options: (gs, s) => {
    const id = String(s.data.biz);
    const b = BUSINESS[id];
    if (!b) return [];
    return [
      {
        id: "sc:g:promesse",
        label: `Promettre que personne ne touchera à ${b.name}`,
        group: "Mission",
        hint: "+30 de persuasion ; une parole donnée, qu'il faudra tenir",
        run: () => {
          const t = s.actors[1];
          gs.player.promises.push({ id: `p${gs.day}${id}`, to: `b:${id}`, text: `protéger ${b.name}`, dueDay: gs.day + 14 });
          gs.flags[`promise_${id}`] = gs.day;
          if (t) {
            t.persuasion += 30;
            say(gs, b.owner, "« Votre parole ? … D'accord. Votre parole. »");
            if (t.persuasion >= t.resist) {
              s.over = true;
              s.outcome = "accordo";
              takeBusiness(gs, s);
            }
          }
        },
      },
    ];
  },
  onWin: (gs, s) => takeBusiness(gs, s),
  onEnd: (gs, s) => {
    if (s.data.threatened && s.outcome === "accordo") {
      const b = BUSINESS[String(s.data.biz)];
      commitDeed(gs, { kind: "intimidazione", text: `fait peur à ${b.owner} pour avoir ${b.name}`, district: b.district, victimType: "civile", witnesses: [`b:${b.id}`], quiet: true });
    }
  },
});

function takeBusiness(gs: GameState, s: SceneState): void {
  const id = String(s.data.biz);
  const b = BUSINESS[id];
  const st = gs.businesses[id];
  if (!b || !st || st.protector === "player") return;
  const from = st.protector;
  st.protector = "player";
  st.sentiment = s.data.threatened ? -20 : 20;
  log(gs, "gain", `${b.name} est maintenant sous ta protection.`);
  if (from !== "none") {
    // Prendre un client à un autre capo n'est pas trahir le Boss : c'est la concurrence, et le capo s'en souviendra.
    commitDeed(gs, {
      kind: "sabotaggio", text: `pris ${b.name} à ${NPC[from]?.short ?? from}`, district: b.district, rule: null, severity: 1,
      witnesses: [`b:${id}`], evidence: 1,
    });
    relFaction(gs, from, -25);
    gs.flags[`revenge_${from}`] = gs.day;
  }
}

registerGoal({
  id: "sfida_nicola",
  onEnd: (gs, s) => {
    const n = s.actors.find((a) => a.npcId === "nicola");
    if (s.outcome === "vittoria" && n && n.ferite >= 3) {
      promote(gs, 2, "La foule a vu Rhum à terre. Mista n'a même pas eu besoin de parler.");
      addRep(gs, "rispetto", 6, "un duel gagné devant tout Toledo");
      relNpc(gs, "nicola", -40);
      gs.flags.nicolaRevenge = gs.day + 5;
    } else if (s.outcome !== "vittoria") {
      gs.flags.nicolaCapo = true;
      gs.don.promotionsBlockedUntil = gs.day + 14;
      addRep(gs, "rispetto", -5, "Rhum t'a battu devant tout le monde");
    }
  },
});

registerGoal({
  id: "rissa",
  onEnd: (gs, s) => {
    if (s.outcome === "vittoria") {
      commitDeed(gs, { kind: "protezione", text: `défendu un vieux marchand à ${districtName(s.place.district)}`, district: s.place.district, witnesses: [`c:${s.place.district}`], public: true });
    }
  },
});

registerGoal({
  id: "sfida",
  onEnd: (gs, s) => {
    if (s.outcome === "vittoria") commitDeed(gs, { kind: "coraggio", text: "relevé un défi en pleine rue", district: s.place.district, witnesses: [`c:${s.place.district}`], public: true });
    else if (s.outcome === "sconfitta") addRep(gs, "rispetto", -3, "", true);
  },
});

registerGoal({
  id: "imboscata",
  onEnd: (gs, s) => {
    if (s.outcome === "vittoria") {
      addRep(gs, "rispetto", 8, "tu as survécu à un guet-apens");
      addRep(gs, "paura", 6, "", true);
      for (const m of activeMembers(gs)) m.lealta = Math.min(100, m.lealta + 4);
    }
  },
});

registerGoal({
  id: "nicola",
  onEnd: (gs, s) => {
    if (s.outcome === "vittoria") gs.flags.nicolaOut = true;
  },
});

// ---------------------------------------------------------------- Fugo pendant la verifica

registerGoal({
  id: "fugo_verifica",
  topics: false,
  options: (gs, s) => {
    const fugo = s.actors.find((a) => a.npcId === "fugo");
    if (!fugo || s.kind !== "talk") return [];
    const out: Choice[] = [];
    const add = (id: string, label: string, run: () => void, extra: Partial<Choice> = {}) => out.push({ id: `sc:g:${id}`, label, group: "Fugo", run, ...extra });
    add("avoue", "Tout lui avouer", () => {
      const deeds = hotDeeds(gs).filter((d) => d.rule);
      const sev = deeds.reduce((n, d) => n + d.severity, 0);
      for (const d of deeds) gs.flags[`found_${d.id}`] = true;
      gs.don.verificaFound += sev;
      gs.flags.fugoRespect = Number(gs.flags.fugoRespect ?? 0) + 3;
      say(gs, "Fugo", sev >= 5 ? "Il ferme son livre. « Merci pour votre franchise. Elle ne vous sauvera pas, mais je la noterai. »" : "« C'est tout ? Merci. La franchise est rare, dans ce métier. »");
      s.over = true;
      s.outcome = "accordo";
    }, { hint: "il respecte la franchise : ce que tu avoues pèse moins lourd" });
    add("nie", "Nier en bloc", () => {
      const pc = chanceOf(gs, "astuzia", 35);
      if (test(gs, "astuzia", pc).ok) {
        say(gs, "Fugo", "« … Bien. Je n'ai rien qui vous contredise. Pour l'instant. »");
        gs.player.deceptions += 1;
      } else {
        say(gs, "Fugo", "Il sourit tristement. « Vous mentez mal. Je déteste qu'on me mente mal. »");
        gs.flags.fugoRespect = Number(gs.flags.fugoRespect ?? 0) - 2;
        gs.don.verificaFound += 2;
        s.tension += 30;
      }
    }, { chance: chanceOf(gs, "astuzia", 35), risk: "danger" });
    for (const m of activeMembers(gs)) {
      add(`accuse_${m.id}`, `Accuser ${m.name}`, () => {
        const believed = chance(gs, (40 + gs.player.attrs.astuzia * 8 + (m.lealta < 40 ? 15 : 0)) / 100);
        m.status = "morto";
        gs.don.scapegoat = m.id;
        commitDeed(gs, { kind: "capro_espiatorio", text: `livré ${m.name} à Fugo à ta place`, rule: "fedelta", severity: 5, witnesses: ["sheila"], evidence: 0 });
        for (const o of activeMembers(gs)) o.lealta = Math.max(0, o.lealta - 20);
        if (believed) {
          gs.flags.scapegoatOk = true;
          say(gs, "Fugo", `« ${m.name}. Je vois. » Sheila E part dans la nuit. ${m.name} ne revient pas.`);
        } else {
          gs.don.verificaFound += 5;
          gs.flags.fugoRespect = Number(gs.flags.fugoRespect ?? 0) - 3;
          say(gs, "Fugo", `« ${m.name} ? Vous livrez un des vôtres, et vous croyez que je ne le vois pas ? » ${m.name} meurt quand même. Et tu n'y gagnes rien.`);
        }
        s.over = true;
        s.outcome = "accordo";
      }, { risk: "violation", hint: `${m.name} mourra à ta place ; la bande le saura` });
    }
    add("pourquoi", "« Pourquoi tu sers Giorno ? »", () => {
      say(gs, "Fugo", "Long silence. « À Venise, je suis resté sur le quai. Ils sont partis sans moi, et ils sont morts. Giorno m'a donné une seconde chance. On n'en a pas trois. » Il vous regarde. « Vous non plus. »");
      gs.flags.fugoRespect = Number(gs.flags.fugoRespect ?? 0) + 1;
    }, { hint: "il parle peu de lui" });
    add("provoque", "Le provoquer", () => {
      say(gs, gs.player.name, "« Le petit chien de Giorno. Celui qu'ils ont laissé sur le quai. »");
      s.tension = 100;
      fugo.anger = 60;
      log(gs, "warn", "Le visage de Fugo se vide. Purple Haze apparaît derrière lui, la bave aux lèvres.");
      gs.don.verificaFound += 3;
      toFight(gs, s);
      gs.flags.lastPlace = "";
      s.data.deathEnding = "esecuzione";
      s.goal = "fugo_condanna";
    }, { risk: "mortel" });
    return out;
  },
});

void me;
void activeEnemies;
void money;
void g;
void npcWhere;
void memberById;

// ---------------------------------------------------------------- le ring, la banque

registerGoal({
  id: "ring",
  topics: false,
  onEnd: (gs, s) => {
    if (s.outcome === "vittoria") {
      addMoney(gs, Number(s.data.purse ?? 500), "la bourse du ring");
      addRep(gs, "rispetto", 2, "on t'a vu gagner sur le ring");
    } else if (s.outcome === "sconfitta") {
      narr(gs, "Le vieux boxeur te tend une serviette. « Reviens quand tu sauras garder ta garde. »");
    }
  },
});

registerGoal({
  id: "banca",
  topics: false,
  onEnd: (gs, s) => {
    const crew = s.actors.filter((a) => a.memberId && a.ferite < 3).length;
    if (s.outcome === "vittoria") {
      const gain = randInt(gs, 15000, 30000) + crew * 2000;
      addMoney(gs, gain, "le coffre de la Banque du Midi");
      gs.flags.bankDone = true;
      commitDeed(gs, {
        kind: "rapina", text: "braqué la Banque du Midi", district: s.place.district, severity: 4,
        witnesses: [`c:${s.place.district}`, "x:le directeur de la banque|toledo"], evidence: 2, public: true,
        rep: { rispetto: 8, paura: 6 },
      });
      addRep(gs, "calore", 25, "toute la police de Naples cherche les braqueurs");
      addRep(gs, "sospetto", 6, "le Boss se demande qui fait autant de bruit");
    } else {
      gs.flags.bankDone = true;
      commitDeed(gs, { kind: "rapina", text: "raté le braquage de la Banque du Midi", district: s.place.district, severity: 3, witnesses: [`c:${s.place.district}`], evidence: 2, public: true });
      addRep(gs, "calore", 15, "un braquage raté, ça fait du bruit");
    }
  },
});
