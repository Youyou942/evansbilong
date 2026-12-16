// Interfaces du contenu. Le contenu est statique : il décrit le monde au départ.
// L'état de partie ne garde que des identifiants qui y renvoient.

import type { Attr, DistrictId, FactionId, GameState, Sex, TaskKind } from "../engine/types.ts";

export interface PlaceDef {
  id: string;
  name: string;
  desc: string;
  indoor: boolean;
  features: string[];
  services: string[];
  crowd: number; // 0..3 : du désert à la foule
}

export interface DistrictDef {
  id: DistrictId;
  name: string;
  capo: FactionId;
  desc: string;
  neighbors: DistrictId[];
  police: number; // 0..1 : présence de la police et de ses indicateurs
  crowd: number;
  places: PlaceDef[];
  abroad?: boolean;
}

export interface BusinessDef {
  id: string;
  name: string;
  district: DistrictId;
  kind: string;
  owner: string;
  ownerSex: Sex;
  base: number; // € par semaine à prospérité 100
  protector: FactionId;
  poor?: boolean;
  rich?: boolean;
  desc: string;
  price: number;
}

export interface NpcDef {
  id: string;
  name: string;
  short: string;
  sex: Sex;
  role: string;
  faction: FactionId;
  passione: boolean;
  civilian: boolean;
  schedule: (DistrictId | null)[]; // une case par moment de la journée
  place?: string;
  talk: number; // 0..1
  standUser: boolean;
  stand?: string;
  forza: number;
  astuzia: number;
  carisma: number;
  sangue: number;
  desc: string;
  contacts: string[];
  informant?: boolean;
  bribe?: number;
  ai: string;
  armed?: "" | "pistola" | "coltello";
  canon?: boolean;
  hiddenUntil?: string; // drapeau qui le fait apparaître
  greet?: string[];
}

export interface RecruitDef {
  id: string;
  name: string;
  sex: Sex;
  forza: number;
  astuzia: number;
  carisma: number;
  ambizione: number;
  codice: number;
  traits: string[];
  stand?: string;
  district: DistrictId;
  askPay: number;
  bio: string;
  minRispetto: number;
  from: number; // premier jour où on peut le croiser
  pitch: string; // ce qu'il dit quand on lui parle
}

export interface AbilityDef {
  id: string;
  name: string;
  cost: number;
  desc: string;
}

export interface StandDef {
  id: string;
  name: string;
  song: string;
  stats: string; // « Puissance B · Vitesse A · … »
  desc: string;
  abilities: AbilityDef[];
  playable?: boolean;
  user?: string;
}

export interface BackgroundDef {
  id: string;
  name: string;
  desc: string;
  attrs: Record<Attr, number>;
  money: number;
  perk: string;
  rel: Record<string, number>; // relations de départ avec des personnages
  rep?: Partial<Record<"rispetto" | "onore" | "paura" | "favore" | "sospetto" | "calore", number>>;
}

export interface TraitDef {
  id: string;
  name: string;
  desc: string;
}

export interface TaskDef {
  id: TaskKind;
  name: string;
  desc: string;
  needs: "district" | "faction" | "deed" | "none";
  illegal?: boolean; // contre le code de Giorno
  risky?: boolean;
}

/** Un sujet de conversation : « demander à propos de… ». */
export interface TopicDef {
  id: string;
  label: string;
  npc: string | "*";
  when?: (gs: GameState) => boolean;
  run: (gs: GameState) => void;
  once?: boolean;
}
