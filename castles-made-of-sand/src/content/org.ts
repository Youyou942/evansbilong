// L'organigramme de Passione : qui est dans quelle équipe, vivants et morts.
// Le joueur ne voit que ce qu'il a découvert : 1 = on lui en a parlé, 2 = il l'a vu.

export interface OrgTeam {
  id: string;
  name: string;
  parent: string | null;
  desc: string;
}

export interface OrgEntry {
  id: string;
  name: string;
  team: string;
  role: string;
  stand?: string;
  status: "vivant" | "mort" | "disparu";
  note: string;
  /** Le personnage du jeu, s'il existe : on le « voit » en lui parlant. */
  npc?: string;
  /** Qui peut t'en parler : identifiants de personnages, ou « passione », « civili », « *». */
  told: string[];
}

export const ORG_TEAMS: OrgTeam[] = [
  { id: "sommet", name: "Le sommet", parent: null, desc: "Le Boss et ceux qui lui parlent directement." },
  { id: "epee", name: "Les hommes de main du Boss", parent: "sommet", desc: "Ceux qu'on envoie quand quelqu'un trahit." },
  { id: "capi", name: "Les capi de Naples", parent: "sommet", desc: "Chacun tient ses quartiers et verse son tribut au sommet." },
  { id: "baba", name: "L'équipe de Babà", parent: "capi", desc: "Les Quartieri Spagnoli et Via Toledo." },
  { id: "limoncello", name: "Le port de Limoncello", parent: "capi", desc: "Les quais et la contrebande." },
  { id: "struffoli", name: "L'équipe de Struffoli", parent: "capi", desc: "Forcella et la Sanità." },
  { id: "pastiera", name: "L'équipe du Professeur", parent: "capi", desc: "Chiaia et le Vomero." },
  { id: "squadra", name: "La nouvelle équipe d'assassins", parent: "sommet", desc: "Reformée pour Giorno après la mort de l'équipe de Risotto." },
  { id: "cellule", name: "La cellule des stupéfiants", parent: null, desc: "Clandestine. Le Boss a interdit la drogue ; ceux-là vendent quand même." },
  { id: "bucciarati", name: "L'équipe de Bucciarati", parent: null, desc: "Ceux qui ont renversé Diavolo. La légende de Passione." },
  { id: "vieille_squadra", name: "L'ancienne équipe d'assassins", parent: null, desc: "L'équipe de Risotto Nero. Elle a trahi Diavolo pour sa fille, et elle en est morte." },
  { id: "kocaqi", name: "L'ancienne équipe des stupéfiants", parent: null, desc: "L'équipe de Vladimir Kocaqi, exterminée sur ordre de Giorno." },
  { id: "diavolo", name: "La garde de Diavolo", parent: null, desc: "Les fidèles de l'ancien Boss. Ils sont tous tombés." },
];

export const ORG: OrgEntry[] = [
  // le sommet
  { id: "giorno", name: "Giorno Giovanna", team: "sommet", role: "le Boss", stand: "Gold Experience Requiem", status: "vivant", npc: "giorno", note: "Seize ans. Il a pris Passione à Diavolo et en a chassé la drogue.", told: ["*"] },
  { id: "mista", name: "Guido Mista", team: "sommet", role: "bras droit du Boss", stand: "Sex Pistols", status: "vivant", npc: "mista", note: "Un revolver, six balles vivantes, une peur bleue du chiffre quatre.", told: ["passione", "civili"] },
  { id: "polnareff", name: "Jean-Pierre Polnareff", team: "sommet", role: "conseiller secret", stand: "Silver Chariot / Mr. President", status: "vivant", npc: "polnareff", note: "Un esprit dans une tortue. Il a combattu DIO en Égypte.", told: ["mista", "murolo"] },
  { id: "murolo", name: "Cannolo Murolo", team: "sommet", role: "les yeux du Boss", stand: "All Along the Watchtower", status: "vivant", npc: "murolo", note: "Des cartes à jouer partout où il passe.", told: ["mista", "nduja", "pastiera", "limoncello"] },
  { id: "trish", name: "Trish Una", team: "bucciarati", role: "la fille de Diavolo", stand: "Spice Girl", status: "vivant", note: "Elle a quitté Naples. On dit qu'elle chante, maintenant.", told: ["mista", "civili"] },
  // les hommes de main
  { id: "fugo", name: "Pannacotta Fugo", team: "epee", role: "l'épée du Boss", stand: "Purple Haze", status: "vivant", npc: "fugo", note: "Il n'a pas suivi Bucciarati à Venise. Depuis, il prouve sa loyauté en tuant les traîtres.", told: ["*"] },
  { id: "sheila", name: "Sheila E", team: "epee", role: "partenaire de Fugo", stand: "Voodoo Child", status: "vivant", npc: "sheila", note: "Elle hait les traîtres plus que tout. Ses coups laissent des marques de lèvres qui parlent.", told: ["passione"] },
  // les capi
  { id: "baba", name: "Babà", team: "baba", role: "capo", status: "vivant", npc: "baba", note: "Gros, jovial, il compte chaque centime.", told: ["passione", "civili"] },
  { id: "nicola", name: "Rhum", team: "baba", role: "neveu de Babà", status: "vivant", npc: "nicola", note: "Une chaîne en or et un scooter neuf.", told: ["baba", "concetta", "peppe", "ciro"] },
  { id: "limoncello", name: "Limoncello", team: "limoncello", role: "capo", stand: "Smoke on the Water", status: "vivant", npc: "limoncello", note: "Tout passe par ses quais, sauf la drogue.", told: ["passione", "civili"] },
  { id: "struffoli", name: "Struffoli", team: "struffoli", role: "capo", stand: "Iron Man", status: "vivant", npc: "struffoli", note: "Une armoire à glace fidèle à Giorno jusqu'à l'os.", told: ["passione", "civili"] },
  { id: "pastiera", name: "Pastiera, le Professeur", team: "pastiera", role: "capo", stand: "Paranoid", status: "vivant", npc: "pastiera", note: "Ancien professeur de lettres. Il n'a jamais accepté qu'un enfant commande Passione.", told: ["passione", "civili"] },
  // la nouvelle Squadra
  { id: "nduja", name: "Nduja", team: "squadra", role: "chef", stand: "Ring of Fire", status: "vivant", npc: "nduja", note: "Un Calabrais au visage brûlé.", told: ["passione"] },
  { id: "calamaro", name: "Calamaro", team: "squadra", role: "exécuteur", stand: "Paint It Black", status: "vivant", npc: "calamaro", note: "Là où il passe, la lumière s'éteint.", told: ["nduja", "granita", "pastiera"] },
  { id: "granita", name: "Granita", team: "squadra", role: "exécutrice", stand: "Tainted Love", status: "vivant", npc: "granita", note: "Des gants de dentelle qu'elle n'enlève que pour tuer.", told: ["nduja", "calamaro", "nicola"] },
  // la cellule
  { id: "tartufo", name: "Tartufo", team: "cellule", role: "chef", stand: "White Rabbit", status: "vivant", npc: "tartufo", note: "Le seul chimiste de Kocaqi sorti vivant de la purge.", told: ["porcino", "cardoncello"] },
  { id: "porcino", name: "Porcino", team: "cellule", role: "revendeur", status: "vivant", npc: "porcino", note: "Il vend aux étudiants de Chiaia.", told: ["tartufo", "cardoncello"] },
  { id: "cardoncello", name: "Cardoncello", team: "cellule", role: "chimiste", status: "vivant", npc: "cardoncello", note: "Elle cuisine dans une cave de la Sanità.", told: ["tartufo", "porcino"] },
  // l'équipe de Bucciarati
  { id: "bucciarati", name: "Bruno Bucciarati", team: "bucciarati", role: "chef d'équipe", stand: "Sticky Fingers", status: "mort", note: "Il a trahi Diavolo pour protéger sa fille. Il est mort à Rome, debout.", told: ["*"] },
  { id: "abbacchio", name: "Leone Abbacchio", team: "bucciarati", role: "ancien policier", stand: "Moody Blues", status: "mort", note: "Tué en Sardaigne en rejouant le passé de Diavolo.", told: ["passione", "esposito"] },
  { id: "narancia", name: "Narancia Ghirga", team: "bucciarati", role: "le plus jeune", stand: "Aerosmith", status: "mort", note: "Il voulait retourner à l'école. Il est mort à Rome, sur une grille.", told: ["passione", "civili"] },
  // l'ancienne Squadra
  { id: "risotto", name: "Risotto Nero", team: "vieille_squadra", role: "chef", stand: "Metallica", status: "mort", note: "Il a voulu prendre la place de Diavolo.", told: ["nduja", "calamaro", "granita", "mista"] },
  { id: "prosciutto", name: "Prosciutto", team: "vieille_squadra", role: "exécuteur", stand: "The Grateful Dead", status: "mort", note: "Il a fait vieillir tout un train.", told: ["nduja", "granita"] },
  { id: "pesci", name: "Pesci", team: "vieille_squadra", role: "exécuteur", stand: "Beach Boy", status: "mort", note: "Le plus jeune de l'équipe de Risotto.", told: ["nduja"] },
  { id: "ghiaccio", name: "Ghiaccio", team: "vieille_squadra", role: "exécuteur", stand: "White Album", status: "mort", note: "Il gelait tout, même sa colère.", told: ["nduja", "calamaro", "mista"] },
  { id: "melone", name: "Melone", team: "vieille_squadra", role: "exécuteur", stand: "Baby Face", status: "mort", note: "Son Stand naissait d'inconnus.", told: ["nduja", "granita"] },
  { id: "illuso", name: "Illuso", team: "vieille_squadra", role: "exécuteur", stand: "Man in the Mirror", status: "mort", note: "Il emportait les gens de l'autre côté des miroirs.", told: ["nduja"] },
  { id: "formaggio", name: "Formaggio", team: "vieille_squadra", role: "exécuteur", stand: "Little Feet", status: "mort", note: "Le premier à tomber.", told: ["nduja", "calamaro"] },
  { id: "sorbet", name: "Sorbet", team: "vieille_squadra", role: "exécuteur", status: "mort", note: "Découpé en morceaux par ordre de Diavolo. C'est sa mort qui a lancé la révolte.", told: ["nduja", "granita", "veterano"] },
  { id: "gelato", name: "Gelato", team: "vieille_squadra", role: "exécuteur", status: "mort", note: "Il s'est étouffé avec un bâillon après avoir vu ce qu'on avait fait à Sorbet.", told: ["nduja", "granita", "veterano"] },
  // l'ancienne équipe des stupéfiants
  { id: "kocaqi", name: "Vladimir Kocaqi", team: "kocaqi", role: "chef", stand: "Rainy Day Dream Away", status: "mort", note: "Tué par Fugo, sur ordre de Giorno.", told: ["tartufo", "porcino", "cardoncello", "fugo", "sheila", "mista"] },
  { id: "volpe", name: "Massimo Volpe", team: "kocaqi", role: "le chimiste", stand: "Manic Depression", status: "mort", note: "Il fabriquait la drogue avec son Stand. Fugo l'a tué.", told: ["tartufo", "cardoncello", "fugo"] },
  { id: "angelica", name: "Angelica Attanasio", team: "kocaqi", role: "la droguée", stand: "Nightbird Flying", status: "mort", note: "Elle ne voulait pas mourir. Elle est morte quand même.", told: ["tartufo", "porcino", "sheila"] },
  // la garde de Diavolo
  { id: "diavolo", name: "Diavolo", team: "diavolo", role: "l'ancien Boss", stand: "King Crimson", status: "disparu", note: "Personne ne sait où il est. Certains disent qu'il meurt encore, quelque part, sans fin.", told: ["*"] },
  { id: "polpo", name: "Polpo", team: "diavolo", role: "capo", stand: "Black Sabbath", status: "mort", note: "Il faisait passer l'épreuve de la flèche, en prison.", told: ["passione", "veterano", "figlio"] },
  { id: "pericolo", name: "Pericolo", team: "diavolo", role: "capo", status: "mort", note: "Il a confié Trish à Bucciarati, puis il s'est tiré une balle.", told: ["passione", "veterano", "figlio"] },
  { id: "cioccolata", name: "Cioccolata", team: "diavolo", role: "médecin", stand: "Green Day", status: "mort", note: "Un médecin qui aimait voir mourir. Sa moisissure a tué la moitié de Rome.", told: ["vinicio", "veterano", "figlio", "tartufo"] },
  { id: "secco", name: "Secco", team: "diavolo", role: "l'homme de Cioccolata", stand: "Oasis", status: "mort", note: "Il nageait dans la pierre.", told: ["vinicio", "veterano", "tartufo"] },
  { id: "squalo", name: "Squalo", team: "diavolo", role: "garde", stand: "Clash", status: "mort", note: "Un requin qui passait d'une flaque à l'autre.", told: ["veterano", "nduja"] },
  { id: "tiziano", name: "Tiziano", team: "diavolo", role: "garde", stand: "Talking Head", status: "mort", note: "Il est mort pour Squalo.", told: ["veterano", "nduja"] },
  { id: "carne", name: "Carne", team: "diavolo", role: "garde", stand: "Notorious B.I.G", status: "mort", note: "Son Stand ne s'est réveillé qu'après sa mort.", told: ["veterano"] },
];

export const ORG_BY_ID: Record<string, OrgEntry> = Object.fromEntries(ORG.map((e) => [e.id, e]));
