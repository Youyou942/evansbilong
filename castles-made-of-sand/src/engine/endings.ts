// Les fins (bible §5.13). Une fin arrête la partie et écrit l'épilogue.

import type { GameState } from "./types.ts";
import { addUnique, dateLabel, log } from "./util.ts";

export interface EndingDef {
  id: string;
  title: string;
  text: string;
  tone: "gloria" | "sopravvivenza" | "caduta" | "morte";
}

export const ENDINGS: EndingDef[] = [
  { id: "consigliere", title: "Le conseiller", tone: "gloria", text: "Mista te serre la main devant tout le monde. Giorno te fait asseoir à sa droite, là où personne ne s'assoit. Tu as monté chaque marche sans écraser ceux d'en dessous, ou presque. Naples te salue, et le Boss t'écoute." },
  { id: "capo", title: "Capo de Naples", tone: "gloria", text: "Tu as ton territoire, tes hommes, ton nom. Les commerçants te saluent, les capi te jaugent, et le Boss te tolère — c'est ce que tu peux espérer de mieux. Pour combien de temps ? À Naples, les châteaux de sable tiennent jusqu'à la marée." },
  { id: "re_senza_corona", title: "Le roi sans couronne", tone: "sopravvivenza", text: "Le 1er juin, tu es vivant, riche, craint, et personne ne t'a jamais condamné. Tu n'as pas de titre. Tu n'en as pas besoin. On t'appelle par ton surnom dans tous les quartiers." },
  { id: "soldato", title: "Un soldat parmi d'autres", tone: "sopravvivenza", text: "Le 1er juin arrive comme un autre jour. Tu es toujours là, toujours soldat, ni héros ni traître. Passione continue sans toi, au-dessus de toi. Peut-être que c'est ça, survivre." },
  { id: "esecuzione", title: "Exécution", tone: "morte", text: "Le virus de Purple Haze ne fait pas de bruit. Fugo te regarde jusqu'au bout, sans haine, avec une sorte de fatigue. Il remet sa cravate et part annoncer à Giorno que c'est fait." },
  { id: "esecuzione_mista", title: "Exécution", tone: "morte", text: "Tu n'as pas entendu la balle. Mista souffle sur le canon, compte ce qui lui reste — pas quatre, jamais quatre — et s'en va." },
  { id: "esecuzione_squadra", title: "Exécution", tone: "morte", text: "L'équipe d'assassins fait son travail comme elle l'a toujours fait : sans témoin, sans colère, sans trace. Demain, ton nom ne sera plus prononcé." },
  { id: "esilio", title: "L'exil", tone: "sopravvivenza", text: "Le ferry s'éloigne. Naples rapetisse, le Vésuve aussi. Tu as ta vie, un peu d'argent, et la certitude de ne jamais revenir. Quelque part, quelqu'un barre ton nom d'une liste." },
  { id: "esilio_freccia", title: "L'exil", tone: "sopravvivenza", text: "Tu pars avec la Flèche. Tu ne sais pas encore ce que tu en feras. Tu sais seulement que Passione la cherchera jusqu'au bout du monde, et que le bout du monde est plus près qu'on ne croit." },
  { id: "galera", title: "La prison", tone: "caduta", text: "Poggioreale. Les portes se referment. Dehors, ta bande se disperse, tes commerces changent de protecteur. Si tu te tais, Passione te respectera. Si tu parles, Passione te trouvera." },
  { id: "tradito", title: "Trahi", tone: "morte", text: "C'est un des tiens qui a ouvert la porte. Tu as eu le temps de le voir, de comprendre. Le serment, l'argent, les années : rien n'a suffi." },
  { id: "ritorno_a_zero", title: "Retour à zéro", tone: "caduta", text: "Ton coup part. Il n'arrive jamais. Gold Experience Requiem te ramène à zéro, encore, encore, encore : tu n'atteindras jamais la vérité de ton geste. Tu mourras sans fin, et sans jamais mourir." },
  { id: "castelli_di_sabbia", title: "Châteaux de sable", tone: "caduta", text: "Le complot du Professeur s'effondre en une nuit, comme un château de sable sous la marée. Ceux qui l'ont suivi disparaissent un par un. Tu as cru qu'on pouvait renverser Giorno. On ne renverse pas Giorno." },
  { id: "fuori_dal_giro", title: "Sorti du milieu", tone: "sopravvivenza", text: "Tu rends ce qu'il faut rendre, tu salues ceux qu'il faut saluer, et tu sors. Personne ne te retient : ton honneur parle pour toi. Tu ouvres une petite boutique. Parfois, le soir, des gamins des Quartieri viennent te demander conseil." },
  { id: "morte_in_strada", title: "Mort dans la rue", tone: "morte", text: "Une ruelle, un coup de trop, et le pavé froid sous ta joue. Naples ne s'arrête pas pour toi. Demain, quelqu'un d'autre prendra ta place." },
];

export const ENDING: Record<string, EndingDef> = Object.fromEntries(ENDINGS.map((e) => [e.id, e]));

export function endGame(gs: GameState, id: string, extra = ""): void {
  if (gs.mode.kind === "end") return;
  const e = ENDING[id] ?? ENDING.morte_in_strada;
  gs.mode = { kind: "end", ending: e.id };
  gs.scene = null;
  gs.events = [];
  gs.menu = null;
  addUnique(gs.stats.endingsSeen, e.id);
  log(gs, "title", `FIN — ${e.title.toUpperCase()}`);
  log(gs, "narr", e.text);
  if (extra) log(gs, "narr", extra);
  log(gs, "sys", `${dateLabel(gs.day)}.`);
}
