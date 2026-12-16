// Types du moteur. L'état de partie (GameState) est un objet JSON pur : pas de Set, pas de Map,
// pas de fonction. Le contenu (définitions) est statique et référencé par identifiant.

export type Phase = 0 | 1 | 2 | 3; // Mattina, Pomeriggio, Sera, Notte
export type Attr = "forza" | "astuzia" | "carisma" | "sangue";
export type Rank = 0 | 1 | 2 | 3 | 4; // Recrue, Soldat, Chef d'équipe, Capo, Conseiller
export type Sex = "m" | "f";

export type DistrictId =
  | "quartieri"
  | "toledo"
  | "spaccanapoli"
  | "forcella"
  | "sanita"
  | "porto"
  | "chiaia"
  | "vomero"
  | "cairo"
  | "luxor";

/** Qui protège un commerce ou tient un quartier. */
export type FactionId =
  | "player"
  | "baba"
  | "limoncello"
  | "struffoli"
  | "pastiera"
  | "squadra"
  | "narcos"
  | "vertice"
  | "polizia"
  | "civili"
  | "egitto"
  | "spw"
  | "none";

export type CodeRule = "droga" | "innocenti" | "fedelta" | "omerta" | "tributo" | "sangue_famiglia" | "freccia";

export type DeedKind =
  | "racket"
  | "intimidazione"
  | "pestaggio"
  | "omicidio"
  | "spaccio"
  | "furto"
  | "rapina"
  | "tradimento"
  | "delazione"
  | "protezione"
  | "generosita"
  | "contrabbando"
  | "corruzione"
  | "sabotaggio"
  | "falsa_prova"
  | "capro_espiatorio"
  | "risparmiato"
  | "umiliazione"
  | "freccia"
  | "parola_tenuta"
  | "parola_rotta"
  | "coraggio"
  | "fuga";

export type Stat = Attr;

export interface Rep {
  rispetto: number; // 0..100
  onore: number; // -100..100
  paura: number; // 0..100
  favore: number; // 0..100
  sospetto: number; // 0..100
  calore: number; // 0..100
}

export interface LogEntry {
  day: number;
  phase: Phase;
  kind: "narr" | "say" | "sys" | "gain" | "loss" | "warn" | "deed" | "report" | "title" | "beat" | "intent";
  text: string;
  who?: string;
}

// ---------------------------------------------------------------- joueur

export interface PlayerState {
  name: string;
  sex: Sex;
  background: string;
  branch: string; // la branche de Passione rejointe au départ
  stand: string;
  attrs: Record<Attr, number>;
  ferite: number; // 0 indemne .. 4 mort
  spirito: number; // 0..10
  money: number;
  rank: Rank;
  district: DistrictId;
  marks: string[]; // Every Breath You Take : personnes marquées
  brothers: string[]; // Brothers in Arms : membres ayant juré
  items: Record<string, number>;
  epithets: string[];
  promises: Promise_[]; // paroles données
  jobsDone: number;
  kills: number;
  civiliansHarmed: number;
  drugDeals: number;
  protections: number;
  gifts: number;
  deceptions: number;
  standWins: number;
  xp: Record<Attr, number>;
  hidden: string[]; // objets ou armes cachés par Invisible Touch
  armed: "" | "pistola" | "coltello";
  lastHeal: number;
}

export interface Promise_ {
  id: string;
  to: string; // npc id ou member id
  text: string;
  dueDay: number;
  kept?: boolean;
}

// ---------------------------------------------------------------- personnages

export interface NpcState {
  id: string;
  alive: boolean;
  district: DistrictId | null; // où il est à ce moment (recalculé à chaque phase)
  rel: number; // -100..100 : ce qu'il pense de toi
  fear: number; // 0..100 : peur de toi
  silencedUntil: number; // jour jusqu'auquel il se tait (acheté, menacé)
  status: string[]; // "blessé", "en fuite", "arrêté", "membre", "marqué"...
  met: boolean;
  memory: string[]; // ce qu'il retient de toi (clés courtes)
  away?: boolean; // parti, hors jeu
}

export interface Member {
  id: string;
  npcId?: string; // si la recrue vient du contenu écrit
  name: string;
  sex: Sex;
  forza: number;
  astuzia: number;
  carisma: number;
  lealta: number; // 0..100
  ambizione: number; // 0..100
  codice: number; // -100..100
  traits: string[];
  stand?: string;
  ferite: number;
  status: "attivo" | "arrestato" | "morto" | "partito" | "traditore";
  task: MemberTask | null;
  pay: number; // € par semaine
  joinedDay: number;
  sworn: boolean;
  unpaidWeeks: number;
  xp: number;
  bio: string;
}

export type TaskKind =
  | "riscuotere"
  | "pattugliare"
  | "sorvegliare"
  | "reclutare"
  | "contrabbando"
  | "spaccio"
  | "rapina"
  | "scorta"
  | "allenamento"
  | "riposo"
  | "pulire"
  | "sabotare";

export interface MemberTask {
  kind: TaskKind;
  district?: DistrictId;
  target?: string; // npc, faction, business ou acte selon la tâche
}

export interface Candidate {
  id: string;
  npcId?: string;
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
  until: number; // jour jusqu'auquel la recrue reste disponible
  minRispetto: number;
}

// ---------------------------------------------------------------- territoire

export interface BusinessState {
  id: string;
  protector: FactionId;
  prosperity: number; // 0..100
  sentiment: number; // -100..100 envers le protecteur
  paidThisWeek: boolean;
  pressure: number; // racket excessif accumulé
  damaged: number; // jours restants de dégâts
  owned: boolean; // racheté par le joueur (façade)
}

export interface FactionState {
  id: FactionId;
  strength: number; // hommes et moyens, 0..100
  money: number;
  favor: number; // faveur du Boss, 0..100
  rel: number; // envers le joueur, -100..100
  alive: boolean; // le capo est-il en place
  heat: number;
  ambition: number;
  notes: string[];
}

// ---------------------------------------------------------------- actes et rumeurs

export interface Deed {
  id: string;
  day: number;
  phase: Phase;
  kind: DeedKind;
  district: DistrictId;
  text: string; // phrase courte, à la troisième personne : « a vendu de la drogue à Forcella »
  rule?: CodeRule;
  severity: number; // 1..5
  good?: boolean; // acte honorable (protection, générosité…)
  witnesses: string[]; // ceux qui l'ont vu (npc, membres "m:<id>")
  knownBy: string[]; // ceux qui le savent : npc, "m:<id>", "street:<quartier>", "don", "police", "f:<faction>"
  evidence: number; // 0..3 : preuves matérielles restantes
  victim?: string;
  actor: string; // "player" ou id d'un autre (pour les actes des rivaux)
  reportedToDon: boolean;
  reportedToPolice: boolean;
  covered: number; // contre-rumeur : 0..1, réduit la crédibilité
  revealed: string[]; // ceux dont le joueur sait qu'ils savent
}

export interface Secret {
  id: string;
  about: string; // faction ou npc
  known: boolean;
  exposed: boolean; // révélé au Boss
  usedForBlackmail: boolean;
}

// ---------------------------------------------------------------- missions

export type JobStatus = "offerta" | "attiva" | "riuscita" | "fallita" | "rifiutata" | "scaduta";

export interface Job {
  id: string;
  template: string;
  giver: string; // npc id
  title: string;
  brief: string;
  district: DistrictId;
  target?: string; // npc ou commerce
  deadline: number; // jour limite
  reward: { money: number; favore: number; rispetto: number };
  status: JobStatus;
  stage: number;
  data: Record<string, string | number | boolean>;
  offeredDay: number;
}

// ---------------------------------------------------------------- scènes

export type Zone = "vicino" | "distante" | "fuori";
export type Side = "player" | "ally" | "enemy" | "neutral";
export type Light = "sole" | "penombra" | "buio";

export interface SceneActor {
  id: string; // "player", "m:<id>", npc id, ou id généré
  name: string;
  sex: Sex;
  side: Side;
  forza: number;
  astuzia: number;
  carisma: number;
  sangue: number;
  stand?: string;
  standUser: boolean; // voit les Stands
  ferite: number; // 0..4 (3 = hors de combat, 4 = mort)
  morale: number; // 0..100
  zone: Zone;
  hidden: number; // tours d'invisibilité / discrétion restants
  armed: "" | "pistola" | "coltello";
  status: string[]; // "stordito", "a_terra", "disarmato", "infetto:<n>", "marchiato", "paranoico", "veleno:<n>"
  intent: Intent | null;
  attitude: "ostile" | "diffidente" | "neutro" | "amichevole" | "terrorizzato";
  persuasion: number; // progrès de la persuasion
  resist: number; // seuil de persuasion
  lethal: boolean; // combat-il pour tuer
  surrendered: boolean;
  fled: boolean;
  ai: string; // profil d'IA : "teppista", "fugo", "civile", "capo", "sicario"...
  capsules?: number; // Purple Haze
  anger?: number; // colère (Fugo)
  npcId?: string;
  memberId?: string;
  vt?: "civile" | "passione" | "criminale" | "polizia" | ""; // ce que sa mort ou ses blessures signifient
  hitBy?: string[]; // qui l'a blessé
  killedBy?: string;
  fate?: "" | "risparmiato" | "giustiziato" | "interrogato";
}

export interface Intent {
  kind: "attack" | "shoot" | "capsule" | "flee" | "help" | "surrender" | "talk" | "ability" | "approach" | "guard" | "wait" | "count";
  target?: string;
  ability?: string;
  text: string; // annonce lisible : « Rocco va te frapper »
}

export interface ScenePlace {
  district: DistrictId;
  label: string;
  indoor: boolean;
  light: Light;
  crowd: number; // 0..3 : témoins civils présents
  features: string[]; // "volets", "etal", "escalier", "voiture", "eau", "porte", "foule", "lampe", "sable"
}

export interface SceneState {
  id: string;
  kind: "talk" | "fight" | "sneak";
  title: string;
  place: ScenePlace;
  actors: SceneActor[];
  tension: number; // 0..100
  beat: number;
  goal: string; // clé du gestionnaire de fin (content/scenes)
  data: Record<string, string | number | boolean>;
  virus: { zone: "vicino" | "tutto" | ""; beats: number }; // Purple Haze
  floorSlick: number; // Smooth Criminal : sol glissant (tours)
  dark: number; // Paint It Black (tours)
  fire: number; // Ring of Fire / Firestarter (tours)
  topicsAsked: string[];
  over: boolean;
  outcome: string; // "vittoria", "sconfitta", "fuga", "accordo", "rifiuto", "resa", "ritirata"...
  lethalUsed: boolean;
}

// ---------------------------------------------------------------- événements

export interface PendingEvent {
  id: string;
  data: Record<string, string | number | boolean>;
}

// ---------------------------------------------------------------- le Boss et Fugo

export type FugoArc = "nessuno" | "osservato" | "verifica" | "condanna" | "caccia" | "risolto";

export interface DonState {
  fugo: FugoArc;
  fugoSince: number;
  fugoDistrict: DistrictId | null;
  verificaDays: number;
  verificaFound: number; // nombre d'actes graves trouvés par l'enquête
  scapegoat: string | null;
  murolo: DistrictId[]; // quartiers où Murolo a posé ses cartes
  lastCouncilDay: number;
  warnings: number;
  fugoDefeated: boolean;
  fugoKilled: boolean;
  fugoSpared: boolean;
  mistaSent: boolean;
  audienceAsked: boolean;
  pardon: boolean;
  promotionsBlockedUntil: number;
}

// ---------------------------------------------------------------- partie

export type Mode =
  | { kind: "city" }
  | { kind: "scene" }
  | { kind: "event" }
  | { kind: "end"; ending: string };

export interface GameState {
  version: number;
  seed: number;
  rng: number;
  day: number; // 1 = lundi 4 mars 2002
  phase: Phase;
  mode: Mode;
  player: PlayerState;
  rep: Rep;
  npcs: Record<string, NpcState>;
  members: Member[];
  candidates: Candidate[];
  businesses: Record<string, BusinessState>;
  factions: Record<string, FactionState>;
  known: Record<string, number>; // l'organigramme : 1 entendu parler, 2 vu
  deeds: Deed[];
  secrets: Record<string, Secret>;
  jobs: Job[];
  scene: SceneState | null;
  events: PendingEvent[]; // file d'événements à présenter
  firedEvents: Record<string, number>; // événement -> jour
  flags: Record<string, string | number | boolean>;
  don: DonState;
  log: LogEntry[];
  stats: { actions: number; scenes: number; fights: number; talks: number; endingsSeen: string[] };
  idc: number; // compteur d'identifiants
  weekIncome: number;
  weekTributeDue: number;
  history: string[]; // derniers identifiants d'actions (pour le journal de test)
  silenced: Record<string, number>; // sachant -> jour jusqu'auquel il se tait
  scared: Record<string, number>; // sachant (hors personnages) -> peur de toi 0..100
  menu: string | null; // sous-menu ouvert dans la ville
  spend: boolean; // l'action en cours consomme le moment de la journée
}

// ---------------------------------------------------------------- options présentées au joueur

export interface Option {
  id: string;
  label: string;
  group: string;
  hint?: string;
  chance?: number;
  risk?: "violation" | "danger" | "mortel" | "";
  disabled?: string;
  costsPhase?: boolean;
}

/** Option interne : l'identifiant et son effet. */
export interface Choice extends Option {
  run: () => void;
}
