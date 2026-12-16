// Événements : l'histoire, le Boss, Fugo, la police, la rue.

import { commitDeed, hotDeeds } from "../engine/deeds.ts";
import { donCouncil, endVerifica, startCondanna, startFugoFight, startMistaFight, verdictGuilty } from "../engine/don.ts";
import { cheatTribute, payTribute, skipTribute, tributeTarget } from "../engine/economy.ts";
import { endGame } from "../engine/endings.ts";
import { pushEvent, registerEvent, type EventChoice } from "../engine/events.ts";
import { createJob } from "../engine/jobs.ts";
import { addMoney, addRep, chanceOf, power, RANK_CAPACITY, test } from "../engine/rep.ts";
import { chance, pick, randInt } from "../engine/rng.ts";
import { mkActor, npcActor, startScene, thug } from "../engine/scene.ts";
import { hasTrait } from "../engine/squad.ts";
import type { GameState } from "../engine/types.ts";
import { dateLabel, g, log, money, narr, say } from "../engine/util.ts";
import { activeMembers, districtName, memberById, placeFor, playerBusinesses, RANKS, relFaction, relNpc, streetPlace } from "../engine/world.ts";
import { BUSINESS } from "./businesses.ts";
import { chiefName, FIRST_BUSINESSES, isBranch } from "./branches.ts";
import { SURNAMES } from "./recruits.ts";

type D = Record<string, string | number | boolean>;

function ch(id: string, label: string, run: (gs: GameState, d: D) => void, extra: Partial<EventChoice> = {}): EventChoice {
  return { id, label, run, ...extra };
}

export function promote(gs: GameState, to: number, why: string): void {
  if (gs.player.rank >= to) return;
  gs.player.rank = Math.min(4, to) as 0 | 1 | 2 | 3 | 4;
  gs.flags.lastPromotion = gs.day;
  log(gs, "title", `Tu es maintenant ${RANKS[gs.player.rank]}. ${why}`);
  addRep(gs, "rispetto", 6 + to * 2, "ton nouveau rang");
  for (const m of activeMembers(gs)) m.lealta = Math.min(100, m.lealta + 5);
}

// ---------------------------------------------------------------- l'ouverture

registerEvent({
  id: "intro",
  title: "Lundi 4 mars 2002",
  once: true,
  when: (gs) => gs.day === 1 && gs.phase === 0 && (gs.player.branch || "quartiere") === "quartiere",
  text: (gs) =>
    `La lire est morte il y a quatre jours. Naples compte en euros, et Naples compte mal. Dans l'arrière-salle de la trattoria « Chez Babà », sous une photo de Maradona, Babà s'essuie la bouche et te regarde comme on regarde un cheval qu'on vient d'acheter.\n\n« Alors c'est toi, ${gs.player.name}. On m'a dit du bien. On m'a dit du mal aussi, ça, c'est bon signe. » Il pousse vers toi une enveloppe épaisse, scellée de scotch marron. « Bottarga, au Bar du Port. Tu lui donnes ça, il te donne deux mille euros, tu me les rapportes. Simple. Si c'est fait avant jeudi, tu es des nôtres. »\n\nIl sourit. « Et ne l'ouvre pas, hein. Ce n'est pas de la curiosité qu'on attend d'un soldat. »`,
  choices: () => [
    ch("prendre", "Prendre l'enveloppe", (gs) => {
      createJob(gs, "busta");
      say(gs, "Babà", "« Bravo. Va, mon garçon. Et fais attention aux carabiniers de Toledo. »");
      log(gs, "sys", "Le port est à deux rues : « Aller à… Via Toledo », puis « Porto », puis l'action de mission. Chaque activité prend un moment de la journée ; se déplacer est gratuit.");
    }),
    ch("question", "« Qu'est-ce qu'il y a dedans ? »", (gs) => {
      say(gs, "Babà", "Il rit, trop fort. « Des papiers. Des papiers importants. Tu es curieux, toi. C'est un défaut. Prends. »");
      relNpc(gs, "baba", -3);
      createJob(gs, "busta");
    }),
  ],
});

// ---------------------------------------------------------------- Babà et la drogue

registerEvent({
  id: "baba_offerta",
  title: "Une proposition",
  once: true,
  when: (gs) => gs.day >= 6 && gs.player.rank >= 1 && !gs.flags.babaExposed && gs.factions.baba.alive && gs.don.fugo !== "condanna" && gs.player.district === "quartieri",
  text: (gs) =>
    `Babà te retient après le dîner, porte fermée. Il parle bas, pour une fois. « Écoute. Giorno, c'est un saint, d'accord. Mais les saints ne paient pas les loyers. Mon neveu Rhum fait passer un peu de marchandise, à Chiaia, pour les riches. Les riches, ça ne compte pas. » Il fait glisser vers toi une liasse. « ${money(1500)} par semaine, rien que pour fermer les yeux. Et si tu veux travailler avec Rhum, c'est le triple. »${gs.flags.babaProof ? "\n\nTu penses à l'enveloppe que tu as gardée dans ta veste." : ""}`,
  choices: (gs) => [
    ch("accetta", "Prendre l'argent et fermer les yeux", (gs2) => {
      addMoney(gs2, 1500, "la part de Babà");
      gs2.flags.babaDeal = 1;
      gs2.flags.babaLeverage = true;
      gs2.secrets.baba_droga.known = true;
      gs2.secrets.nicola_spaccio.known = true;
      commitDeed(gs2, { kind: "corruzione", text: "accepté l'argent de la drogue de Babà", rule: "droga", severity: 3, witnesses: ["baba"], evidence: 0 });
      relNpc(gs2, "baba", 15);
    }, { risk: "violation", hint: `${money(1500)} chaque semaine ; tu deviens complice` }),
    ch("lavora", "Travailler avec Rhum (le triple)", (gs2) => {
      addMoney(gs2, 1500, "la part de Babà");
      gs2.flags.babaDeal = 2;
      gs2.flags.babaLeverage = true;
      gs2.secrets.baba_droga.known = true;
      gs2.secrets.nicola_spaccio.known = true;
      relNpc(gs2, "baba", 25);
      relNpc(gs2, "nicola", 20);
      log(gs2, "sys", `Chaque dimanche, ${money(4500)} de la drogue de Chiaia. Et chaque semaine, une nuit de vente avec Rhum : un acte que des gens verront.`);
    }, { risk: "violation", hint: "beaucoup d'argent, beaucoup de témoins" }),
    ch("rifiuta", "Refuser poliment", (gs2) => {
      say(gs2, "Babà", "« Comme tu veux. Comme tu veux. Mais tu n'as rien entendu, hein ? »");
      gs2.secrets.baba_droga.known = true;
      gs2.secrets.nicola_spaccio.known = true;
      relNpc(gs2, "baba", -10);
      addRep(gs2, "onore", 3, "tu as dit non");
    }),
    ch("minaccia", "« Je sais pour l'enveloppe. Il me faut plus que ça pour me taire. »", (gs2) => {
      const pc = chanceOf(gs2, "sangue", 0, 10);
      if (test(gs2, "sangue", pc).ok) {
        addMoney(gs2, 5000, "le silence que Babà achète");
        gs2.flags.babaBlackmail = true;
        relNpc(gs2, "baba", -30);
        say(gs2, "Babà", "Il pâlit, compte les billets, les pousse vers toi. « Tu iras loin, toi. Si on ne t'arrête pas. »");
        commitDeed(gs2, { kind: "intimidazione", text: "fait chanter ton propre capo", rule: "fedelta", severity: 2, witnesses: ["baba"], evidence: 0 });
      } else {
        say(gs2, "Babà", "« Tu me menaces ? Moi ? Dans ma maison ? » Il ne crie pas. C'est plus inquiétant.");
        relNpc(gs2, "baba", -40);
        gs2.flags.babaHostile = true;
      }
    }, { disabled: gs.flags.babaProof ? undefined : "il te faut une preuve", chance: chanceOf(gs, "sangue", 0, 10), risk: "danger" }),
  ],
});

// ---------------------------------------------------------------- la promotion

registerEvent({
  id: "promozione",
  title: "Une poignée de main",
  text: (gs, d) => String(d.why ?? "On te fait monter."),
  choices: (gs, d) => [
    ch("ok", "Accepter", (gs2) => {
      promote(gs2, Number(d.to ?? gs.player.rank + 1), "Tu peux maintenant recruter tes propres hommes.");
      if (gs2.player.rank === 1 && !gs2.flags.businessesGiven) {
        gs2.flags.businessesGiven = true;
        const gift = (FIRST_BUSINESSES[gs2.player.branch || "quartiere"] ?? []).filter((id) => gs2.businesses[id] && gs2.businesses[id].protector !== "player");
        for (const id of gift) gs2.businesses[id].protector = "player";
        if (gift.length) log(gs2, "gain", `${chiefName(gs2)} te confie ${gift.map((id) => BUSINESS[id].name).join(" et ")}. Leur argent de protection est à toi, moins le tribut.`);
        else {
          addMoney(gs2, 3000, "la prime d'entrée de la Squadra");
          log(gs2, "sys", "La Squadra ne protège pas de commerces : elle paie ses contrats. Tu peux maintenant recruter tes propres hommes.");
        }
      }
    }),
  ],
});

registerEvent({
  id: "caposquadra",
  title: "Une place de chef d'équipe",
  text: (gs) => {
    if (!isBranch(gs, "quartiere")) return `Mista en personne passe te voir, un dimanche soir. Il commande un café, ne le boit pas. « ${chiefName(gs)} dit du bien de toi. Le Boss aussi, ce qui est plus rare. Une place de chef d'équipe : tu commanderas jusqu'à cinq hommes. » Il compte sur ses doigts et s'arrête avant le quatrième. « Tu dis oui, j'espère. »`;
    const nicolaAlive = gs.npcs.nicola.alive && !gs.flags.nicolaOut;
    return `Mista en personne passe au Café du Corso, un dimanche soir. Il commande un café, ne le boit pas. « Une place de chef d'équipe s'est libérée chez Babà. Il veut la donner à son neveu. Le Boss, lui, regarde qui la mérite. »${nicolaAlive ? " Il compte sur ses doigts, s'arrête avant le quatrième. « Toi ou Rhum. Je repasse dans une semaine. »" : " « Rhum n'est plus dans la course. Il reste toi. »"}`;
  },
  choices: (gs) => {
    const nicolaAlive = gs.npcs.nicola.alive && !gs.flags.nicolaOut;
    if (!nicolaAlive || !isBranch(gs, "quartiere")) return [ch("ok", "Accepter la place", (gs2) => promote(gs2, 2, "Tu peux commander jusqu'à cinq hommes."))];
    return [
      ch("merito", "Laisser le mérite parler (ce que tu rapportes et ce qu'on dit de toi)", (gs2) => {
        const mine = gs2.rep.rispetto + gs2.rep.favore + Math.min(30, gs2.player.jobsDone * 4);
        const his = 60 + gs2.day / 2 + (gs2.flags.babaDeal ? 10 : 0);
        if (mine >= his) promote(gs2, 2, "Le mérite a parlé. Rhum crache par terre en sortant du café.");
        else {
          log(gs2, "loss", "Rhum a la place. Babà a parlé plus fort que ton mérite.");
          gs2.flags.nicolaCapo = true;
          gs2.don.promotionsBlockedUntil = gs2.day + 14;
          relNpc(gs2, "nicola", -10);
        }
      }, { hint: "respect + faveur + missions contre l'appui de Babà" }),
      ch("denuncia", "Dire à Mista ce que Rhum vend à Chiaia", (gs2) => {
        if (gs2.secrets.nicola_spaccio.known) {
          gs2.flags.nicolaOut = true;
          gs2.secrets.nicola_spaccio.exposed = true;
          gs2.npcs.nicola.status.push("arrestato");
          promote(gs2, 2, "Mista te regarde longtemps. « Tu sais ce que tu viens de faire ? Bien. » Rhum disparaît le lendemain.");
          relNpc(gs2, "baba", -50);
          gs2.factions.baba.rel -= 40;
          addRep(gs2, "favore", 8, "tu as servi le code du Boss");
          gs2.flags.babaHostile = true;
        } else {
          say(gs2, "Mista", "« Des accusations, sans rien ? Ce n'est pas comme ça que ça marche. »");
          addRep(gs2, "favore", -6, "une accusation sans preuve");
        }
      }, { disabled: gs.secrets.nicola_spaccio.known ? undefined : "tu ne sais rien de précis", risk: "danger", hint: "efficace ; Babà ne te le pardonnera pas" }),
      ch("sfida", "Défier Rhum devant tout le monde", (gs2) => {
        const n = npcActor(gs2, "nicola", "enemy", { morale: 70, armed: "" });
        startScene(gs2, {
          kind: "fight", title: "Toi contre Rhum", place: placeFor(gs2, "via_toledo"), actors: [n], goal: "sfida_nicola",
          data: { noDeeds: true }, allies: false,
          intro: "Devant le Café du Corso, la foule fait cercle. Rhum retire sa chaîne en or. « À mains nues, d'accord ? Comme les vrais. »",
        });
      }, { risk: "danger", hint: "un duel public, à mains nues" }),
    ];
  },
});

registerEvent({
  id: "consigliere",
  title: "La chaise à droite du Boss",
  text: () => "Mista vient te chercher en voiture, un matin, sans prévenir. Il ne dit rien du trajet. Dans une pièce claire, Giorno Giovanna lève les yeux d'un livre. « Tu as servi Passione mieux que ceux qui me jurent fidélité tous les jours. Assieds-toi. »",
  choices: () => [ch("ok", "T'asseoir", (gs) => { gs.player.rank = 4; endGame(gs, "consigliere"); })],
});

// ---------------------------------------------------------------- le tribut et le conseil

registerEvent({
  id: "tributo",
  title: "Dimanche soir : le tribut",
  text: (gs) =>
    gs.weekTributeDue > 0
      ? `Cette semaine, tu dois ${money(gs.weekTributeDue)} ${tributeTarget(gs)}. Tu as ${money(gs.player.money)}.`
      : "Cette semaine, tu ne dois rien : tu n'as encore rien qui rapporte.",
  choices: (gs) => {
    const due = gs.weekTributeDue;
    if (due <= 0) return [ch("ok", "Continuer", (gs2) => donCouncil(gs2))];
    return [
      ch("paga", `Payer ${money(due)}`, (gs2) => { payTribute(gs2, 1); donCouncil(gs2); }, { disabled: gs.player.money < due ? "pas assez d'argent" : undefined }),
      ch("dono", `Payer avec un cadeau (${money(Math.round(due * 1.5))})`, (gs2) => { payTribute(gs2, 1.5); donCouncil(gs2); }, { disabled: gs.player.money < due * 1.5 ? "pas assez d'argent" : undefined, hint: "la faveur monte davantage" }),
      ch("trucca", `Truquer les comptes (payer ${money(Math.round(due / 2))})`, (gs2) => { cheatTribute(gs2); donCouncil(gs2); }, { disabled: gs.player.money < due / 2 ? "pas assez d'argent" : undefined, risk: "violation", hint: "ça peut passer ; sinon, ça se saura" }),
      ch("salta", "Ne pas payer", (gs2) => { skipTribute(gs2); donCouncil(gs2); }, { risk: "violation" }),
    ];
  },
});

registerEvent({
  id: "murolo_osserva",
  title: "Des cartes à jouer",
  text: (gs) =>
    `Un valet de pique glissé sous la porte de ${playerBusinesses(gs).length ? BUSINESS[playerBusinesses(gs)[0]].name : "ton immeuble"}. Une dame de cœur coincée dans le pare-brise d'un scooter. Un roi sur la table de ton café. Murolo, les yeux du Boss, regarde tes quartiers : ${gs.don.murolo.map(districtName).join(", ") || "Naples"}.\n\nCe qui s'y passe remontera vite au Boss.`,
  choices: () => [ch("ok", "Compris", () => undefined)],
});

// ---------------------------------------------------------------- la verifica

registerEvent({
  id: "verifica_inizio",
  title: "Fugo est à Naples",
  text: (gs) =>
    `Rigatoni le taxi te l'apprend avant tout le monde, la voix basse : un garçon en costume troué et une fille au regard dur sont descendus à ${districtName(gs.don.fugoDistrict ?? "quartieri")}. Ils posent des questions. Sur toi.\n\nC'est la verifica. Pendant trois nuits, Fugo et Sheila E vont remonter ce que tu as fait. Les preuves et les témoins comptent. Les lèvres de Voodoo Child font parler même ceux qui se taisent.`,
  choices: (gs) => [
    ch("attendi", "Continuer ta vie et nettoyer ce que tu peux", () => undefined, { hint: "effacer des preuves, faire taire des témoins, avant leur passage" }),
    ch("incontra", `Aller au-devant de Fugo à ${districtName(gs.don.fugoDistrict ?? "quartieri")}`, (gs2) => {
      gs2.player.district = gs2.don.fugoDistrict ?? gs2.player.district;
      startFugoTalk(gs2);
    }, { hint: "il respecte la franchise et l'intelligence" }),
    ch("fuggi", "Fuir Naples tout de suite", (gs2) => endGame(gs2, "esilio", "Tu n'as même pas attendu le verdict."), { risk: "danger", hint: "fin de la partie" }),
    ch("imboscata", "Tendre une embuscade à Fugo", (gs2) => {
      commitDeed(gs2, { kind: "tradimento", text: "attaqué l'envoyé du Boss", rule: "fedelta", severity: 5, witnesses: ["fugo", "sheila"], evidence: 2, quiet: true });
      startCondanna(gs2, "Tu as frappé le premier. Le verdict n'a plus d'importance.");
      gs2.events = gs2.events.filter((e) => e.id !== "condanna");
      startFugoFight(gs2);
    }, { risk: "mortel", hint: "plus de retour possible" }),
  ],
});

export function startFugoTalk(gs: GameState): void {
  const fugo = npcActor(gs, "fugo", "enemy", { ai: "fugo", capsules: 6, anger: 0, resist: 80, lethal: true });
  const sheila = npcActor(gs, "sheila", "neutral", { ai: "sicario" });
  startScene(gs, {
    kind: "talk", title: "Pannacotta Fugo", place: streetPlace(gs, gs.player.district), actors: [fugo, sheila], goal: "fugo_verifica",
    data: { noPersuade: true, incorruptible: true, guards: true }, tension: 30,
    intro: "Fugo t'attend assis sur les marches d'une église, un livre ouvert sur les genoux. Sheila E est debout derrière lui. « Ah. Vous êtes venu de vous-même. C'est un bon point. Asseyez-vous, je vous prie. »",
  });
}

registerEvent({
  id: "verifica_verdetto",
  title: "Le verdict",
  text: (gs) => {
    const guilty = verdictGuilty(gs);
    return guilty
      ? "Fugo et Sheila E sont repartis. Le soir même, Babà ne répond plus au téléphone. Au Café du Corso, Ristretto sert ton café sans te regarder. Tu comprends : la verifica a trouvé assez. Le Boss a condamné."
      : "Fugo et Sheila E sont repartis comme ils étaient venus. Le lendemain, Mista te fait passer un mot : « Le Boss a lu le rapport. Rien de grave. Mais il a lu. »";
  },
  choices: (gs) => {
    const guilty = verdictGuilty(gs);
    if (guilty) {
      return [ch("ok", "Faire face", (gs2) => startCondanna(gs2, "La verifica a parlé."))];
    }
    return [
      ch("ok", "Respirer", (gs2) => {
        endVerifica(gs2);
        gs2.don.fugo = "nessuno";
        gs2.don.warnings += 1;
        gs2.flags.donProof = false;
        addRep(gs2, "sospetto", -20, "la verifica ne t'a pas condamné");
        gs2.don.promotionsBlockedUntil = gs2.day + 7;
        // Propre, mais trop gros pour ton rang : le Boss veut que tu plies.
        if (power(gs2) - RANK_CAPACITY[gs2.player.rank] >= 8) pushEvent(gs2, "ridimensionamento");
      }),
    ];
  },
});

// ---------------------------------------------------------------- trop puissant pour ton rang

function overCapacity(gs: GameState): number {
  return Math.max(0, power(gs) - RANK_CAPACITY[gs.player.rank]);
}

registerEvent({
  id: "ridimensionamento",
  title: "Mista compte",
  text: (gs) =>
    `Mista t'attend, assis sur ton scooter, à faire tourner son revolver comme une toupie. « Le Boss a compté. Tes hommes, tes commerces, ton argent, ce que la rue dit de toi. » Il range l'arme. « Pour un ${RANKS[gs.player.rank]}, c'est beaucoup. Trop. Un homme qui a plus que son rang, ou bien il monte, ou bien il pense à monter tout seul. Giorno veut savoir lequel tu es. »`,
  choices: (gs) => {
    const over = overCapacity(gs);
    const biz = playerBusinesses(gs);
    const kb = Math.min(biz.length, Math.max(1, Math.ceil(over / 3)));
    const ms = activeMembers(gs);
    const km = Math.min(ms.length, Math.max(1, Math.ceil(over / 6)));
    const sum = Math.max(5000, Math.round((over * 600) / 500) * 500);
    const promoPc = Math.max(5, Math.min(85, 20 + gs.player.attrs.carisma * 8 + gs.rep.favore / 3 - gs.rep.sospetto / 2));
    const out: EventChoice[] = [
      ch("cedi", `Céder ${kb} commerce${kb > 1 ? "s" : ""} au Boss`, (gs2) => {
        const given = playerBusinesses(gs2).slice(-kb);
        for (const id of given) gs2.businesses[id].protector = "vertice";
        log(gs2, "sys", `Tu passes la main : ${given.map((id) => BUSINESS[id].name).join(", ")}. Ils paieront le Boss, désormais.`);
        addRep(gs2, "favore", 5, "tu as compris sans qu'on insiste");
        addRep(gs2, "sospetto", -8, "", true);
      }, { disabled: biz.length ? undefined : "tu n'as pas de commerce", hint: "moins de puissance, plus de confiance" }),
      ch("congeda", `Renvoyer ${km} homme${km > 1 ? "s" : ""} de ta bande`, (gs2) => {
        const gone = [...activeMembers(gs2)].sort((a, b) => a.lealta - b.lealta).slice(0, km);
        for (const m of gone) {
          m.status = "partito";
          m.task = null;
          gs2.player.brothers = gs2.player.brothers.filter((b) => b !== m.id);
        }
        log(gs2, "sys", `${gone.map((m) => m.name).join(", ")} ${gone.length > 1 ? "quittent" : "quitte"} la bande, sur ordre d'en haut.`);
        for (const m of activeMembers(gs2)) m.lealta = Math.max(0, m.lealta - 4);
        addRep(gs2, "favore", 3, "tu as obéi");
        addRep(gs2, "sospetto", -8, "", true);
      }, { disabled: ms.length ? undefined : "tu n'as pas d'hommes", hint: "ceux qui restent n'aiment pas voir partir les leurs" }),
      ch("paga", `Verser ${money(sum)} à la famille`, (gs2) => {
        addMoney(gs2, -sum, "un tribut pour rassurer le Boss");
        addRep(gs2, "favore", 6, "l'argent rassure");
        addRep(gs2, "sospetto", -12, "", true);
      }, { disabled: gs.player.money < sum ? `il te faut ${money(sum)}` : undefined, hint: "tu gardes tout, mais ça coûte" }),
    ];
    if (gs.player.rank < 3 && gs.rep.favore >= 45 && gs.rep.rispetto >= 35) {
      out.push(ch("promo", "« Alors qu'il me fasse monter. »", (gs2) => {
        if (chance(gs2, promoPc / 100)) {
          promote(gs2, gs2.player.rank + 1, "Mista rit, puis téléphone. « Il a dit oui. Mieux vaut t'avoir avec nous qu'en face. »");
        } else {
          say(gs2, "Mista", "« Il a dit non. Et il n'aime pas qu'on négocie. »");
          addRep(gs2, "sospetto", 10, "tu as voulu négocier avec le Boss");
          gs2.flags.ultimatum = gs2.day;
        }
      }, { chance: Math.round(promoPc), risk: "danger", hint: "le culot peut payer" }));
    }
    out.push(ch("rifiuta", "« Ce que j'ai bâti est à moi. »", (gs2) => {
      gs2.flags.ultimatum = gs2.day;
      gs2.don.warnings += 1;
      addRep(gs2, "sospetto", 15, "tu as dit non au Boss");
      addRep(gs2, "rispetto", 5, "la rue sait que tu as tenu tête à Mista");
      addRep(gs2, "paura", 4, "", true);
      say(gs2, "Mista", "Il te regarde longtemps. « D'accord. Je lui dirai. » Il démarre ton scooter et s'en va avec.");
    }, { risk: "mortel", hint: "la prochaine fois, ce ne sera pas Mista qui viendra parler" }));
    return out;
  },
});

registerEvent({
  id: "condanna",
  title: "Condamné",
  text: (gs, d) =>
    `${d.why ?? ""} Le Boss a décidé. Fugo viendra. Il préfère le soir, la nuit, les lieux fermés : là où le soleil ne tue pas son virus.\n\nTu peux fuir Naples par le port. Tu peux te préparer. Tu peux implorer une audience, si ton honneur te le permet.`,
  choices: (gs) => [
    ch("resta", "Rester et te préparer", () => undefined, { hint: "le soleil est ton allié ; les lieux fermés, la nuit, sont les siens" }),
    ch("fuggi", "Prendre le premier ferry", (gs2) => endGame(gs2, "esilio"), { hint: "fin de la partie" }),
    ch("udienza", "Implorer une audience auprès de Mista", (gs2) => pushEvent(gs2, "udienza", { plea: true }), {
      disabled: gs.rep.onore >= 30 && !gs.don.audienceAsked ? undefined : gs.don.audienceAsked ? "tu l'as déjà demandée" : "ton honneur ne suffit pas (30)",
    }),
  ],
});

registerEvent({
  id: "fugo_arriva",
  title: "Il est là",
  text: (gs) => `${gs.phase >= 2 ? "La nuit est tombée." : "Le jour est encore là, mais pas pour longtemps."} Une odeur douceâtre, comme de la viande qui tourne. Tu le sais avant de le voir.`,
  choices: () => [ch("ok", "Te retourner", (gs) => startFugoFight(gs))],
});

registerEvent({
  id: "fugo_risparmiato",
  title: "Le message",
  text: (gs) =>
    gs.rep.onore >= 20
      ? "Le lendemain, Fugo est vivant, bandé, à l'hôpital Cardarelli. Mista vient te voir, les mains dans les poches. « Fugo a raconté. Le Boss a écouté. Tu l'as battu et tu l'as laissé vivre. » Il hausse les épaules. « Giorno efface ta dette. Une fois. Il n'y aura pas de deuxième fois. »"
      : "Fugo est vivant. Ça ne suffit pas : ton nom est trop sale pour que le Boss pardonne. Mista a été vu au port, il demandait ton adresse.",
  choices: (gs) =>
    gs.rep.onore >= 20
      ? [ch("ok", "Remercier", (gs2) => {
          gs2.don.fugo = "risolto";
          gs2.don.pardon = true;
          gs2.rep.sospetto = 25;
          addRep(gs2, "favore", 10, "le Boss a pardonné");
          gs2.player.standWins += 1;
        })]
      : [ch("ok", "Te préparer", (gs2) => {
          gs2.don.fugo = "caccia";
          gs2.don.mistaSent = true;
          gs2.flags.mistaDay = gs2.day + 2;
        })],
});

registerEvent({
  id: "tregua",
  title: "La trêve",
  text: () => "Fugo range ses gants. « Je vais rapporter vos paroles au Boss, mot pour mot. S'il me renvoie, je reviendrai. S'il ne me renvoie pas… eh bien, nous ne nous reverrons pas. J'espère que non. »",
  choices: (gs) => [
    ch("ok", "Attendre la réponse", (gs2) => {
      if (gs2.rep.onore >= 0 || gs2.player.attrs.astuzia >= 4) {
        gs2.don.fugo = "osservato";
        gs2.rep.sospetto = Math.min(gs2.rep.sospetto, 45);
        log(gs2, "gain", "Le Boss a suspendu la sentence. Murolo te regardera de près, longtemps.");
      } else {
        gs2.don.fugo = "condanna";
        gs2.don.fugoSince = gs2.day + 4;
        log(gs2, "warn", "Le Boss a lu le rapport de Fugo. Il n'a pas changé d'avis. Tu as quatre jours.");
      }
    }),
  ],
});

registerEvent({
  id: "mista_arriva",
  title: "Six balles",
  text: () => "Un claquement de chien de revolver, derrière toi. Puis des petites voix qui se disputent : « Moi ! Non, moi ! » Guido Mista est là.",
  choices: (gs) => [
    ch("fight", "Faire face à Mista", (gs2) => startMistaFight(gs2), { risk: "mortel" }),
    ch("run", "Courir vers le port", (gs2) => {
      const pc = chanceOf(gs2, "astuzia", 25);
      if (test(gs2, "astuzia", pc).ok) endGame(gs2, "esilio", "Une balle a sifflé à ton oreille sur la passerelle. Elle a raté. Mista ne rate jamais : il t'a laissé partir.");
      else startMistaFight(gs2);
    }, { chance: chanceOf(gs, "astuzia", 25) }),
  ],
});

registerEvent({
  id: "giorno_viene",
  title: "Gold Experience Requiem",
  text: () => "Mista est à terre, vivant, et il sourit. « Tu n'aurais pas dû. » Des pas, sur les pavés. Un garçon de seize ans, une coccinelle d'or au col, s'arrête à trois mètres de toi. Giorno Giovanna ne dit rien. Il attend de voir ce que tu vas faire.",
  choices: (gs) => [
    ch("attacca", "Attaquer Giorno", (gs2) => endGame(gs2, "ritorno_a_zero"), { risk: "mortel", hint: "on n'atteint jamais la vérité de son geste" }),
    ch("inginocchia", "Mettre un genou à terre", (gs2) => {
      if (gs2.rep.onore >= 30) endGame(gs2, "esilio", "« Pars, dit Giorno. Ne reviens jamais. Fugo dit que tu l'as épargné, à ta façon. Moi aussi, je t'épargne, à la mienne. »");
      else endGame(gs2, "esecuzione", "Giorno pose la main sur ton épaule. Gold Experience fait le reste.");
    }, { hint: "ton honneur parle pour toi, ou pas" }),
  ],
});

// ---------------------------------------------------------------- l'audience

registerEvent({
  id: "udienza",
  title: "L'audience",
  text: (gs, d) =>
    `Mista te conduit, les yeux bandés, dans une pièce où il n'y a qu'une tortue posée sur un bureau. Une voix sort de la carapace — Polnareff — et derrière le bureau, Giorno.${d.plea ? " « Tu es condamné, et tu viens me voir. C'est soit très courageux, soit très bête. Parle. »" : " « Mista dit que tu voulais me voir. Je t'écoute. »"}`,
  choices: (gs, d) => {
    gs.don.audienceAsked = true;
    const out: EventChoice[] = [];
    if (d.plea) {
      const pc = Math.max(5, Math.min(90, 10 + gs.rep.onore / 2 + gs.rep.favore / 2 - gs.rep.sospetto / 3));
      out.push(ch("plaide", "Plaider ta cause", (gs2) => {
        if (chance(gs2, pc / 100)) {
          gs2.don.fugo = "osservato";
          gs2.rep.sospetto = 40;
          log(gs2, "gain", "Giorno t'écoute jusqu'au bout, puis hoche la tête une fois. La sentence est suspendue.");
        } else log(gs2, "loss", "Giorno t'écoute jusqu'au bout. « Non. » C'est tout.");
      }, { chance: Math.round(pc) }));
    }
    for (const s of Object.values(gs.secrets)) {
      if (!s.known || s.exposed || s.id === "esposito_debiti") continue;
      out.push(ch(`denuncia_${s.id}`, `Dénoncer : ${SECRET_LABEL[s.id] ?? s.id}`, (gs2) => denounce(gs2, s.id), { risk: "danger", hint: "s'il te croit, tu montes ; sinon, c'est toi qu'on regarde" }));
    }
    if (gs.player.items.freccia) {
      out.push(ch("freccia", "Rendre la Flèche au Boss", (gs2) => {
        gs2.player.items.freccia = 0;
        gs2.flags.arrowReturned = true;
        addRep(gs2, "favore", 40, "tu as rendu la Flèche");
        addRep(gs2, "sospetto", -40, "", true);
      }));
    }
    if (!d.plea) {
      // Giorno écoute les serments ; il sait aussi ce qu'on lui a rapporté.
      const known = gs.deeds.filter((x) => x.rule && x.knownBy.includes("don") && gs.day - x.day <= 30).length;
      const pc = Math.max(5, Math.min(85, 35 + gs.player.attrs.carisma * 8 + gs.rep.onore / 4 - known * 12 - gs.rep.sospetto / 4));
      out.push(ch("giura", "Lui jurer fidélité, les yeux dans les yeux", (gs2) => {
        if (chance(gs2, pc / 100)) {
          addRep(gs2, "sospetto", -15, "Giorno a cru ton serment");
          addRep(gs2, "favore", 4, "un serment tenu devant le Boss");
          say(gs2, "Giorno", "« Je te crois. Ne me fais pas regretter de croire. »");
        } else {
          addRep(gs2, "sospetto", 6, "Giorno a vu ce que tu cachais");
          say(gs2, "Giorno", "« Tu jures bien. Trop bien. » Mista ne sourit plus.");
        }
      }, { chance: Math.round(pc), hint: known ? `il a entendu parler de ${known} de tes fautes` : "rien de grave n'est remonté jusqu'à lui" }));
    }
    if (!d.plea && gs.player.rank === 1 && gs.rep.favore >= 50 && gs.rep.rispetto >= 25) {
      out.push(ch("promo", "Demander une place de chef d'équipe", (gs2) => promote(gs2, 2, "Giorno t'a regardé et a dit oui.")));
    }
    out.push(ch("attacca", "Attaquer Giorno", (gs2) => endGame(gs2, "ritorno_a_zero"), { risk: "mortel", hint: "Gold Experience Requiem" }));
    out.push(ch("congedo", "Prendre congé", () => undefined));
    return out;
  },
});

export const SECRET_LABEL: Record<string, string> = {
  baba_droga: "Babà fait passer de la drogue",
  nicola_spaccio: "Rhum vend de la cocaïne à Chiaia",
  limoncello_conti: "Limoncello garde une partie du tribut",
  struffoli_sanita: "Struffoli ruine les familles de la Sanità",
  pastiera_complotto: "le Professeur prépare un coup d'État",
  esposito_debiti: "le commissaire Carbonara est criblé de dettes",
};

export function denounce(gs: GameState, id: string): void {
  const s = gs.secrets[id];
  if (!s) return;
  const proof = id === "baba_droga" ? !!gs.flags.babaProof || gs.player.marks.includes("baba") : id === "pastiera_complotto" ? !!gs.flags.plotProof || gs.player.marks.includes("pastiera") : true;
  if (!proof && !chance(gs, 0.35)) {
    log(gs, "loss", "Giorno t'écoute, puis se tourne vers Mista. « Il me faudrait plus que des mots. » Tu sors sans savoir si tu as gagné ou perdu.");
    addRep(gs, "favore", -5, "une accusation sans preuve");
    addRep(gs, "sospetto", 5, "", true);
    return;
  }
  s.exposed = true;
  switch (id) {
    case "baba_droga": {
      gs.factions.baba.alive = false;
      gs.npcs.baba.alive = false;
      gs.flags.babaExposed = true;
      log(gs, "title", "Deux jours plus tard, la trattoria « Chez Babà » garde ses volets fermés. On ne parle plus d'Babà qu'au passé.");
      addRep(gs, "favore", 25, "tu as débarrassé Passione d'un traître");
      addRep(gs, "rispetto", 8, "");
      const quartieri = ["pizzeria_concetta", "tabacchi_capuano", "basso_nannina", "salumeria_russo", "gioielleria_ferraro", "boutique_valentina", "caffe_corso_b"];
      if (gs.player.rank >= 2) {
        promote(gs, 3, "Le Boss te confie les Quartieri et Toledo. Tu es capo.");
        for (const b of quartieri) gs.businesses[b].protector = "player";
      } else {
        promote(gs, gs.player.rank + 1, "Le Boss te fait monter d'un rang.");
        for (const b of quartieri.slice(0, 3)) gs.businesses[b].protector = "player";
        for (const b of quartieri.slice(3)) gs.businesses[b].protector = "limoncello";
      }
      gs.flags.capoOf = "vertice";
      relNpc(gs, "nicola", -80);
      gs.flags.nicolaRevenge = gs.day + 3;
      break;
    }
    case "nicola_spaccio":
      gs.flags.nicolaOut = true;
      gs.npcs.nicola.status.push("arrestato");
      addRep(gs, "favore", 10, "tu as servi le code du Boss");
      relNpc(gs, "baba", -50);
      relFaction(gs, "baba", -40);
      break;
    case "limoncello_conti":
      addRep(gs, "favore", 8, "tu as protégé les comptes de la famille");
      relFaction(gs, "limoncello", -40);
      gs.flags.limoncelloDeal = false;
      break;
    case "struffoli_sanita":
      addRep(gs, "favore", 10, "le Boss protège les pauvres");
      relFaction(gs, "struffoli", -40);
      commitDeed(gs, { kind: "protezione", text: "fait cesser le racket des pauvres de la Sanità", district: "sanita", witnesses: ["raffaele", "c:sanita"], public: true });
      break;
    case "pastiera_complotto":
      gs.flags.plotExposed = true;
      gs.factions.pastiera.alive = false;
      gs.npcs.pastiera.alive = false;
      addRep(gs, "favore", 30, "tu as sauvé le Boss d'un complot");
      addRep(gs, "rispetto", 12, "");
      log(gs, "title", "L'équipe d'assassins passe une nuit à Chiaia. Le lendemain, la villa du Professeur est vide, et ses livres sont dans le jardin.");
      for (const id2 of ["club_riviera_b", "sartoria_mariano", "ristorante_lungomare", "farmacia_santarelli", "immobiliare_bruno"]) {
        gs.businesses[id2].protector = gs.player.rank >= 2 ? "player" : "struffoli";
      }
      if (gs.player.rank >= 2) promote(gs, 3, "Le Boss te confie Chiaia et le Vomero.");
      break;
  }
}

// ---------------------------------------------------------------- la police

registerEvent({
  id: "arresto",
  title: "La police",
  text: (gs) => `Trois voitures, des gyrophares, l'inspectrice Burrata en tête. « ${gs.player.name}. Vous nous suivez, s'il vous plaît. »`,
  choices: (gs) => {
    const file = Number(gs.flags.cimminoFile ?? 0);
    return [
      ch("segui", "Les suivre sans résister", (gs2) => {
        if (file >= 2) endGame(gs2, "galera", "Le dossier de Burrata était solide. Trop solide.");
        else {
          log(gs2, "sys", "Deux nuits en garde à vue. Pas assez de preuves : on te relâche. Dehors, Naples a continué sans toi.");
          addRep(gs2, "calore", -25, "on n'a rien trouvé contre toi");
          addRep(gs2, "rispetto", 3, "tu n'as rien dit");
          // Deux nuits en cellule : le temps passe vraiment (et la partie peut finir pendant ce temps).
          gs2.flags.sleepUntil = gs2.day + 2;
          gs2.flags.cimminoFile = file + 1;
        }
      }, { hint: file >= 2 ? "le dossier est lourd" : "ils n'ont pas grand-chose" }),
      ch("corrompi", "Faire appeler le commissaire Carbonara (5 000 €)", (gs2) => {
        addMoney(gs2, -5000, "Carbonara");
        addRep(gs2, "calore", -20, "Carbonara a fait disparaître un dossier");
        gs2.flags.espositoPaid = gs2.day + 7;
      }, { disabled: gs.player.money < 5000 ? "pas assez d'argent" : undefined }),
      ch("fuggi", "Courir", (gs2) => {
        const pc = chanceOf(gs2, "astuzia", 15);
        if (test(gs2, "astuzia", pc).ok) {
          log(gs2, "sys", "Tu sautes un muret, deux, trois. Tu les as semés.");
          addRep(gs2, "calore", 10, "la police te cherche");
        } else endGame(gs2, "galera", "Un genou dans le dos, des menottes. Fin de la course.");
      }, { chance: chanceOf(gs, "astuzia", 15), risk: "danger" }),
    ];
  },
});

// ---------------------------------------------------------------- les voleurs, la rue

registerEvent({
  id: "ladro_bambino",
  title: "Le gamin",
  text: () => "Il se débat comme un chat. Treize ans, peut-être. Des montres de la vitrine de Babà plein les poches, et des yeux qui ont déjà tout vu.",
  choices: (gs, d) => {
    const job = gs.jobs.find((j) => j.id === d.jobId);
    return [
      ch("baba", "Le ramener à Babà", (gs2) => {
        if (job) {
          job.status = "attiva";
          gs2.player.jobsDone += 1;
          job.status = "riuscita";
          addRep(gs2, "favore", 6, "Babà a son voleur");
          addMoney(gs2, 500, "la part de Babà");
        }
        commitDeed(gs2, { kind: "pestaggio", text: "livré un enfant aux hommes de Babà", victimType: "civile", rule: "innocenti", severity: 3, witnesses: ["c:" + gs2.player.district], rep: { onore: -8 } });
        log(gs2, "narr", "Les hommes de Babà l'emmènent dans l'arrière-salle. Tu entends la première gifle en partant.");
      }, { risk: "violation" }),
      ch("paura", "Lui faire peur et rendre les montres à Babà", (gs2) => {
        if (job) {
          job.status = "riuscita";
          gs2.player.jobsDone += 1;
          addRep(gs2, "favore", 3, "les montres sont rendues");
        }
        addRep(gs2, "onore", 2, "tu as été juste");
        log(gs2, "narr", "Il détale. Il ne reviendra pas. Ou il reviendra plus malin.");
      }),
      ch("ala", "Le prendre sous ton aile : il fera le guet pour toi", (gs2) => {
        if (job) {
          job.status = "riuscita";
          gs2.player.jobsDone += 1;
        }
        gs2.flags.scugnizzo = true;
        addRep(gs2, "onore", 4, "tu as donné une chance à un gamin");
        addMoney(gs2, -200, "tu rembourses les montres de ta poche");
        log(gs2, "sys", "Le gamin s'appelle Biscottino. Il te dira qui pose des questions sur toi dans les Quartieri.");
      }, { disabled: gs.player.money < 200 ? "il faut rembourser les montres (200 €)" : undefined }),
    ];
  },
});

registerEvent({
  id: "rissa",
  title: "Une bagarre",
  when: (gs) => gs.phase >= 2 && gs.day >= 3 && chance(gs, 0.05),
  text: (gs) => `Devant un bar de ${districtName(gs.player.district)}, trois types bousculent un vieux marchand de journaux. Il est tombé. Ils rient.`,
  choices: () => [
    ch("aiuta", "T'interposer", (gs) => {
      const n = randInt(gs, 2, 3);
      const actors = Array.from({ length: n }, (_, i) => thug(`${pick(gs, SURNAMES)}`, "m", 2 + (i % 2), 2, { morale: 45 }));
      startScene(gs, {
        kind: "fight", title: "La bagarre", place: streetPlace(gs, gs.player.district), actors, goal: "rissa",
        data: { selfDefense: true }, intro: "« Et toi, tu veux quoi ? »",
      });
    }, { risk: "danger", hint: "protéger un faible" }),
    ch("passa", "Passer ton chemin", () => undefined),
  ],
});

registerEvent({
  id: "mendicante",
  title: "Une main tendue",
  when: (gs) => gs.phase <= 1 && gs.day >= 2 && chance(gs, 0.03),
  text: () => "Une vieille femme en noir, devant une église, une photo de son fils mort à la main. « Pour une messe. Pour une messe seulement. »",
  choices: (gs) => [
    ch("dai", "Lui donner 200 €", (gs2) => {
      addMoney(gs2, -200, "une messe");
      commitDeed(gs2, { kind: "generosita", text: "donné pour la messe d'une veuve", witnesses: [`c:${gs2.player.district}`], public: true, rep: { onore: 2, rispetto: 1 } });
    }, { disabled: gs.player.money < 200 ? "pas assez d'argent" : undefined }),
    ch("niente", "Continuer ton chemin", () => undefined),
  ],
});

registerEvent({
  id: "sfida_soldato",
  title: "Un défi",
  when: (gs) => gs.day >= 5 && gs.player.rank >= 1 && gs.rep.rispetto < 45 && chance(gs, 0.025),
  text: (gs) => `Un soldat de ${pick(gs, ["Struffoli", "Limoncello", "Babà"])}, saoul, te barre la route devant tout le monde. « C'est toi, le nouveau ? On dit que tu es tendre. »`,
  choices: (gs) => [
    ch("accetta", "Lui répondre avec les poings", (gs) => {
      const t = thug(`${pick(gs, SURNAMES)}`, "m", 3, 2, { vt: "passione", morale: 50 });
      startScene(gs, {
        kind: "fight", title: "Le défi", place: streetPlace(gs, gs.player.district), actors: [t], goal: "sfida",
        data: { selfDefense: true, noBeatDeed: true }, allies: false, intro: "Les gens s'écartent. Personne n'appelle la police.",
      });
    }, { hint: "le respect se gagne devant témoins" }),
    ch("parole", "Le remettre à sa place avec des mots", (gs) => {
      const pc = chanceOf(gs, "carisma", 10, gs.rep.paura / 5);
      if (test(gs, "carisma", pc).ok) {
        addRep(gs, "rispetto", 4, "tu l'as humilié sans lever la main");
        log(gs, "narr", "Les rires changent de camp. Il repart en titubant.");
      } else {
        addRep(gs, "rispetto", -3, "les mots n'ont pas suffi");
        log(gs, "narr", "Il te rit au nez et s'en va. On a vu.");
      }
    }, { chance: chanceOf(gs, "carisma", 10, gs.rep.paura / 5) }),
    ch("ignora", "L'ignorer", (gs) => addRep(gs, "rispetto", -2, "tu as baissé les yeux")),
  ],
});

// ---------------------------------------------------------------- la trahison des tiens

registerEvent({
  id: "imboscata_traditore",
  title: "La porte ouverte",
  when: (gs) => !!gs.flags.ambushBy && gs.day >= Number(gs.flags.ambushDay ?? 999) && gs.phase >= 2,
  text: (gs) => {
    const m = memberById(gs, String(gs.flags.ambushBy));
    return `${m ? m.name : "Un des tiens"} t'a donné rendez-vous dans un entrepôt de Forcella, « pour une affaire ». La porte est ouverte. Trop ouverte.`;
  },
  choices: (gs) => {
    const m = memberById(gs, String(gs.flags.ambushBy));
    const ebyt = gs.player.stand === "every_breath";
    return [
      ch("entra", "Entrer", (gs2) => startAmbush(gs2), { risk: "mortel" }),
      ch("rifiuta", "Ne pas y aller, et le confronter demain", (gs2) => {
        if (m) {
          m.status = "traditore";
          log(gs2, "warn", `${m.name} a disparu dans la nuit. Il savait que tu savais.`);
        }
        gs2.flags.ambushBy = "";
      }, { hint: ebyt ? "tu as entendu son souffle mentir" : "tu n'en es pas sûr" }),
    ];
  },
});

function startAmbush(gs: GameState): void {
  const m = memberById(gs, String(gs.flags.ambushBy));
  gs.flags.ambushBy = "";
  const actors = [
    thug(`${pick(gs, SURNAMES)}`, "m", 3, 2, { armed: "pistola", zone: "distante", lethal: true, ai: "sicario" }),
    thug(`${pick(gs, SURNAMES)}`, "m", 3, 3, { armed: "coltello", lethal: true, ai: "sicario" }),
  ];
  if (m) {
    m.status = "traditore";
    actors.push(mkActor({ id: `t:${m.id}`, name: m.name, sex: m.sex, side: "enemy", forza: m.forza, astuzia: m.astuzia, carisma: m.carisma, ai: "teppista", vt: "criminale", lethal: true }));
  }
  startScene(gs, {
    kind: "fight", title: "Le guet-apens", place: placeFor(gs, "magazzini"), actors, goal: "imboscata",
    data: { deathEnding: "tradito", selfDefense: true }, intro: "La porte claque derrière toi. Des pas sur les caisses. Un chien de revolver qu'on arme.",
  });
}

registerEvent({
  id: "nicola_vendetta",
  title: "Le neveu",
  when: (gs) => !!gs.flags.nicolaRevenge && gs.day >= Number(gs.flags.nicolaRevenge) && gs.npcs.nicola.alive && !gs.flags.nicolaOut && gs.phase >= 2,
  once: true,
  text: () => "Rhum t'attend sous un porche, les yeux rouges. « Mon oncle. Tu as vendu mon oncle. » Il n'est pas seul.",
  choices: (gs) => [
    ch("fight", "Te battre", (gs) => {
      const n = npcActor(gs, "nicola", "enemy", { lethal: true, morale: 90 });
      const t = thug(`${pick(gs, SURNAMES)}`, "m", 3, 2, { lethal: true, armed: "coltello" });
      startScene(gs, { kind: "fight", title: "Le neveu", place: streetPlace(gs, gs.player.district), actors: [n, t], goal: "nicola", data: { selfDefense: true } });
    }, { risk: "mortel" }),
    ch("parla", "Lui parler de ce que son oncle vendait", (gs) => {
      const pc = chanceOf(gs, "carisma", 25, gs.rep.onore / 4);
      if (test(gs, "carisma", pc).ok) {
        log(gs, "narr", "Il t'écoute. Ses épaules tombent. « Va-t'en. Je ne veux plus te voir. » Il quitte Naples le lendemain.");
        gs.flags.nicolaOut = true;
      } else {
        const n = npcActor(gs, "nicola", "enemy", { lethal: true, morale: 90 });
        startScene(gs, { kind: "fight", title: "Le neveu", place: streetPlace(gs, gs.player.district), actors: [n], goal: "nicola", data: { selfDefense: true } });
      }
    }, { chance: chanceOf(gs, "carisma", 25, gs.rep.onore / 4) }),
  ],
});

// ---------------------------------------------------------------- les fins choisies

registerEvent({
  id: "esilio_conferma",
  title: "Le dernier ferry",
  text: () => "Le Quai Beverello, la sirène du ferry, les mouettes. Tu peux monter à bord et ne jamais revenir. Tout ce que tu as bâti ici restera ici.",
  choices: () => [
    ch("parti", "Monter à bord", (gs) => endGame(gs, gs.player.items.freccia ? "esilio_freccia" : "esilio")),
    ch("resta", "Rester à Naples", () => undefined),
  ],
});

registerEvent({
  id: "uscire",
  title: "Sortir du milieu",
  text: (gs) => `Tu pourrais rendre tes commerces, payer ce que tu dois, et partir. On ne quitte pas Passione comme on quitte un travail : il faut que ton honneur parle pour toi. (Honneur ${gs.rep.onore}, soupçon ${gs.rep.sospetto}.)`,
  choices: (gs) => [
    ch("esci", "Sortir, la tête haute", (gs2) => {
      if (gs2.rep.onore >= 30 && gs2.rep.sospetto < 40 && gs2.don.fugo !== "condanna" && gs2.don.fugo !== "caccia") endGame(gs2, "fuori_dal_giro");
      else {
        log(gs2, "loss", "Mista te fait répondre : « On ne sort pas comme ça. Pas toi. Pas maintenant. »");
        addRep(gs2, "sospetto", 8, "on se demande ce que tu caches");
      }
    }, { hint: gs.rep.onore >= 30 && gs.rep.sospetto < 40 ? "c'est possible" : "il faut honneur ≥ 30 et soupçon < 40" }),
    ch("resta", "Pas encore", () => undefined),
  ],
});

void dateLabel;
void hotDeeds;
void hasTrait;
void g;
