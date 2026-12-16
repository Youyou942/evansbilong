// Les branches de Passione : par où l'on entre dans la famille. Données seules
// (la création de partie les lit) ; ce qui se joue est dans branch_play.ts.

import type { DistrictId, FactionId, GameState, Rep } from "../engine/types.ts";
import { NPC } from "./npcs.ts";

export interface BranchDef {
  id: string;
  name: string;
  /** Le chef qui t'accueille. */
  chief: string;
  /** La faction à qui tu rends des comptes, officiellement. */
  capo: FactionId;
  district: DistrictId;
  desc: string;
  /** Ce que la branche change, en une ligne. */
  perk: string;
  /** Pourquoi Fugo pourrait venir. */
  danger: string;
  money?: number;
  rep?: Partial<Rep>;
  rel?: Record<string, number>;
  flag?: string;
}

export const BRANCHES: BranchDef[] = [
  {
    id: "quartiere",
    name: "Une équipe de quartier",
    chief: "baba",
    capo: "baba",
    district: "quartieri",
    desc: "Chez Babà, aux Quartieri Spagnoli. La protection des commerces, les dettes, la rue. La voie de Bucciarati : monter marche après marche, et avoir un jour sa propre équipe.",
    perk: "Des missions dès le premier jour, des commerces à protéger dès que tu es soldat.",
    danger: "Babà a des secrets. Si tu les partages, tu partages son sort.",
  },
  {
    id: "porto",
    name: "La contrebande du port",
    chief: "limoncello",
    capo: "limoncello",
    district: "porto",
    desc: "Chez Limoncello, sur les quais. Cigarettes, alcool, pièces détachées : tout ce qui passe par la mer, sauf la drogue. C'est au port qu'arrivent les rumeurs d'Égypte.",
    perk: "Des cargaisons de nuit qui paient bien ; les quais et les marins te connaissent.",
    danger: "Ce qui passe par le port intéresse tout le monde, et le Professeur y a des amis.",
    rel: { limoncello: 15, mahmoud: 10 },
  },
  {
    id: "squadra",
    name: "L'équipe d'assassins",
    chief: "nduja",
    capo: "squadra",
    district: "toledo",
    desc: "Chez Nduja, la nouvelle Squadra. Des noms sur des cartes à jouer, que le Boss désigne. On paie bien ceux qui tuent proprement. Depuis la trahison de Risotto, le sommet ne quitte jamais cette équipe des yeux.",
    perk: "Des contrats payés cher dès le départ, et la peur qu'on t'accorde. Tuer sur ordre n'est pas contraire au code.",
    danger: "Le Boss se méfie de la Squadra : tu commences déjà surveillé, et un contrat refusé se paie.",
    money: 300,
    rep: { paura: 10, sospetto: 8, favore: 5 },
    rel: { nduja: 15, granita: 10, calamaro: 5 },
  },
  {
    id: "droga",
    name: "Les stupéfiants",
    chief: "tartufo",
    capo: "struffoli",
    district: "sanita",
    desc: "Giorno a interdit la drogue, et Fugo a exterminé l'ancienne équipe de Vladimir Kocaqi. Une cellule a survécu : Tartufo et deux des siens, cachés dans la Sanità. Officiellement, tu es un soldat de Struffoli. En vérité, tu vends ce que le Boss a interdit.",
    perk: "L'argent le plus rapide de Naples, dès le premier soir.",
    danger: "Chaque livraison est une trahison du code. Fugo cherche déjà la cellule : il finira par te trouver.",
    money: 400,
    rep: { onore: -5 },
    rel: { tartufo: 20, porcino: 10, cardoncello: 5 },
    flag: "tartufo_visible",
  },
];

export const BRANCH: Record<string, BranchDef> = Object.fromEntries(BRANCHES.map((b) => [b.id, b]));

export function isBranch(gs: GameState, id: string): boolean {
  return (gs.player.branch || "quartiere") === id;
}

/** Le chef de ta branche (un identifiant de personnage) ; un repenti des stupéfiants répond à Struffoli. */
export function chiefOf(gs: GameState): string {
  if (gs.flags.repenti) return "struffoli";
  return BRANCH[gs.player.branch || "quartiere"]?.chief ?? "baba";
}

export function chiefName(gs: GameState): string {
  return NPC[chiefOf(gs)]?.short ?? "ton chef";
}

/** Les commerces confiés quand tu deviens soldat, selon ta branche. */
export const FIRST_BUSINESSES: Record<string, string[]> = {
  quartiere: ["tabacchi_capuano", "basso_nannina"],
  porto: ["bar_porto", "ittica_partenope"],
  droga: ["friggitoria_nunzia", "officina_gaetano"],
  squadra: [],
};
