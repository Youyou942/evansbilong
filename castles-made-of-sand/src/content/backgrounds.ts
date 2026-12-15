import type { BackgroundDef, TaskDef } from "./defs.ts";

export const BACKGROUNDS: BackgroundDef[] = [
  {
    id: "scugnizzo",
    name: "Scugnizzo dei Quartieri",
    desc: "Tu as grandi dans les ruelles, à voler des scooters et à faire le guet. Tu connais chaque escalier, chaque mamma, chaque raccourci.",
    attrs: { forza: 2, astuzia: 4, carisma: 2, sangue: 2 },
    money: 150,
    perk: "Les gens des Quartieri te connaissent : ils parlent moins de toi, et plus à toi.",
    rel: { concetta: 30, peppe: 10, baba: 10 },
  },
  {
    id: "pugile",
    name: "Pugile di Forcella",
    desc: "Le ring de la Palestra Vesuvio t'a appris à encaisser. Tu as perdu ta dernière licence pour un combat arrangé que tu as refusé de perdre.",
    attrs: { forza: 4, astuzia: 2, carisma: 2, sangue: 2 },
    money: 100,
    perk: "Forcella respecte tes poings : Struffoli te prend au sérieux, et l'entraînement te profite davantage.",
    rel: { struffoli: 20 },
    rep: { rispetto: 5 },
  },
  {
    id: "figlio",
    name: "Figlio di un capo caduto",
    desc: "Ton père était capo sous Diavolo. Il est mort quand Giorno a pris le pouvoir, du mauvais côté. On te salue encore, on se méfie encore.",
    attrs: { forza: 2, astuzia: 2, carisma: 4, sangue: 2 },
    money: 300,
    perk: "Le nom de ton père ouvre des portes et réveille des soupçons. Zi' Peppe garde une dette de ta famille.",
    rel: { baba: 15, peppe: -10, limoncello: 10 },
    rep: { rispetto: 8, sospetto: 8 },
  },
  {
    id: "studente",
    name: "Studente espulso",
    desc: "Tu étais le meilleur de ta promotion à la Federico II. Un professeur a parlé de ta mère. Tu ne te souviens pas de la suite. Comme Fugo, dit-on.",
    attrs: { forza: 2, astuzia: 3, carisma: 2, sangue: 3 },
    money: 200,
    perk: "Tu lis les gens : en discussion, tu vois mieux quand on te ment. Fugo te reconnaît comme un des siens.",
    rel: { fugo: 15, pastiera: 10 },
  },
  {
    id: "galeotto",
    name: "Ex-galeotto",
    desc: "Quatre ans à Poggioreale pour un braquage où tu n'as donné personne. Tu sors avec des contacts, une réputation, et un dossier.",
    attrs: { forza: 3, astuzia: 2, carisma: 2, sangue: 3 },
    money: 50,
    perk: "Les vieux de la prison te doivent : Cosimo Zeppola te suivra plus vite. La police, elle, te connaît.",
    rel: { esposito: -10, cimmino: -20 },
    rep: { rispetto: 10, onore: 10, calore: 12 },
  },
];

export const BACKGROUND: Record<string, BackgroundDef> = Object.fromEntries(BACKGROUNDS.map((b) => [b.id, b]));

export const TASKS: TaskDef[] = [
  { id: "riscuotere", name: "Riscuotere", desc: "Passer chez tes commerçants pour encaisser plus. Rapporte, mais la pression monte.", needs: "district" },
  { id: "pattugliare", name: "Pattugliare", desc: "Tenir un quartier : tes commerces sont protégés, les voleurs y pensent à deux fois.", needs: "district" },
  { id: "sorvegliare", name: "Sorvegliare", desc: "Espionner un capo ou une faction : ses secrets, ses plans, ce qu'il sait de toi.", needs: "faction" },
  { id: "reclutare", name: "Reclutare", desc: "Chercher des recrues dans un quartier.", needs: "district" },
  { id: "contrabbando", name: "Contrabbando", desc: "Une nuit de contrebande au port. Limoncello prend sa part, ou se fâche.", needs: "none", risky: true },
  { id: "spaccio", name: "Spaccio", desc: "Vendre de la drogue. Beaucoup d'argent, tout de suite. Interdit par Giorno.", needs: "district", illegal: true, risky: true },
  { id: "rapina", name: "Rapina", desc: "Un braquage. De l'argent, du bruit, des témoins.", needs: "district", risky: true },
  { id: "scorta", name: "Scorta", desc: "Rester près de toi, et se battre à tes côtés.", needs: "none" },
  { id: "allenamento", name: "Allenamento", desc: "S'entraîner : il progresse.", needs: "none" },
  { id: "riposo", name: "Riposo", desc: "Se reposer et se soigner.", needs: "none" },
  { id: "pulire", name: "Pulire", desc: "Effacer les traces d'un acte : preuves, témoins qu'on convainc.", needs: "deed" },
  { id: "sabotare", name: "Sabotare", desc: "Nuire à un rival : ses commerces, ses hommes. Entre gens de la famille, c'est mal vu.", needs: "faction", risky: true },
];

export const TASK: Record<string, TaskDef> = Object.fromEntries(TASKS.map((t) => [t.id, t]));
