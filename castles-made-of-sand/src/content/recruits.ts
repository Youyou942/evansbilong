import type { RecruitDef, TraitDef } from "./defs.ts";

export const TRAITS: TraitDef[] = [
  { id: "superstizioso", name: "superstitieux", desc: "Il touche du fer, compte les chats noirs, refuse le chiffre 17." },
  { id: "testa_calda", name: "tête brûlée", desc: "Plus fort au combat, mais il cherche la bagarre là où il ne faut pas." },
  { id: "vigliacco", name: "lâche", desc: "Excellent pour observer, moins pour se battre : il fuit au premier sang." },
  { id: "fedele", name: "fidèle", desc: "Sa loyauté ne descend pas sous 50, sauf si tu le trahis." },
  { id: "avido", name: "avide", desc: "Il veut toujours plus. Mal payé, il se sert." },
  { id: "pio", name: "pieux", desc: "Il va à la messe. La drogue et le sang des innocents l'éloignent de toi." },
  { id: "chiacchierone", name: "bavard", desc: "Il raconte tout, à tout le monde. Ce qu'il sait de toi circule." },
  { id: "infermiera", name: "soignant", desc: "Il soigne la bande : les blessures guérissent plus vite." },
  { id: "portuale", name: "homme du port", desc: "Il connaît les quais : la contrebande lui réussit." },
  { id: "falsario", name: "faussaire", desc: "Faux papiers, fausses preuves : il efface les traces mieux que personne." },
  { id: "veterano", name: "vétéran", desc: "Il a servi sous Diavolo. Il sait des choses sur la vieille garde." },
  { id: "borseggiatrice", name: "pickpocket", desc: "Des doigts de fée : vols et braquages lui réussissent." },
  { id: "ambizioso", name: "ambitieux", desc: "Il veut monter. Il te suivra tant que tu montes aussi." },
  { id: "freddo", name: "sang-froid", desc: "Rien ne l'émeut. Utile quand il faut faire ce qui doit être fait." },
];

export const TRAIT: Record<string, TraitDef> = Object.fromEntries(TRAITS.map((t) => [t.id, t]));

export const RECRUITS: RecruitDef[] = [
  {
    id: "toto", name: "Totò Arancino", sex: "m", forza: 2, astuzia: 4, carisma: 2, ambizione: 30, codice: 20,
    traits: ["superstizioso", "vigliacco"], district: "quartieri", askPay: 150, minRispetto: 0, from: 3,
    bio: "Dix-neuf ans, rapide comme un chat, persuadé que le malheur le suit. Il court plus vite que les carabiniers.",
    pitch: "« Moi ? Je cours vite, je vois tout, et je ne dis rien. Sauf le vendredi 17. Le vendredi 17, je ne sors pas. »",
  },
  {
    id: "pina", name: "Pina Friarielli", sex: "f", forza: 2, astuzia: 3, carisma: 3, ambizione: 20, codice: 40,
    traits: ["infermiera", "pio"], district: "sanita", askPay: 200, minRispetto: 5, from: 4,
    bio: "Ancienne infirmière de l'hôpital Cardarelli, renvoyée pour avoir soigné un blessé par balle sans prévenir la police.",
    pitch: "« Je recouds, je soigne, je me tais. Mais pas de drogue. Jamais. J'ai vu ce que ça fait aux gamins. »",
  },
  {
    id: "gennaro", name: "Gennaro « 'O Muro » Taralli", sex: "m", forza: 5, astuzia: 1, carisma: 2, ambizione: 10, codice: 30,
    traits: ["fedele"], district: "forcella", askPay: 200, minRispetto: 10, from: 5,
    bio: "Deux mètres, cent vingt kilos, un cœur d'enfant. On l'appelle « le Mur ». Il était videur au Club Riviera jusqu'à ce qu'il refuse de frapper une femme.",
    pitch: "« Je protège. C'est ce que je sais faire. Si tu es quelqu'un de bien, je te protège toi. »",
  },
  {
    id: "lucia", name: "Lucia Sfogliatella", sex: "f", forza: 2, astuzia: 5, carisma: 3, ambizione: 75, codice: -20,
    traits: ["borseggiatrice", "ambizioso", "avido"], district: "toledo", askPay: 300, minRispetto: 15, from: 6,
    bio: "Vingt-deux ans, la meilleure pickpocket de Via Toledo. Elle veut sa propre bande un jour, et elle ne s'en cache pas.",
    pitch: "« Je vole mieux que n'importe qui à Naples. Je travaille pour toi tant que tu montes. Le jour où tu arrêtes de monter, je monte sans toi. »",
  },
  {
    id: "rocco", name: "Rocco Ragù", sex: "m", forza: 4, astuzia: 2, carisma: 2, ambizione: 40, codice: 0,
    traits: ["testa_calda"], district: "forcella", askPay: 250, minRispetto: 15, from: 7,
    bio: "Ancien boxeur, une oreille en chou-fleur, une colère qui ne dort jamais. Il a tabassé son dernier entraîneur.",
    pitch: "« Tu as des gens à frapper ? Moi, j'ai des poings. On devrait s'entendre. »",
  },
  {
    id: "enzo", name: "Enzo Cozze", sex: "m", forza: 3, astuzia: 3, carisma: 2, ambizione: 30, codice: 10,
    traits: ["portuale"], district: "porto", askPay: 200, minRispetto: 10, from: 6,
    bio: "Fils de pêcheur, il connaît chaque quai, chaque grue, chaque douanier qui a un prix.",
    pitch: "« Le port, je le connais par cœur. Ce qui entre, ce qui sort, qui regarde ailleurs. Ça vaut quelque chose, non ? »",
  },
  {
    id: "mimi", name: "Mimì Provola", sex: "m", forza: 1, astuzia: 4, carisma: 2, ambizione: 20, codice: 0,
    traits: ["falsario", "vigliacco", "chiacchierone"], district: "spaccanapoli", askPay: 180, minRispetto: 10, from: 8,
    bio: "Un petit homme à lunettes qui fait de faux permis dans l'arrière-boutique de la Copisteria. Il a peur de tout et parle trop.",
    pitch: "« Un tampon, une signature, un passeport… Tout peut se faire. Mais je ne veux pas de violence, d'accord ? Pas de violence. »",
  },
  {
    id: "cosimo", name: "Cosimo Zeppola", sex: "m", forza: 3, astuzia: 3, carisma: 3, ambizione: 25, codice: -10,
    traits: ["veterano", "freddo"], district: "sanita", askPay: 350, minRispetto: 30, from: 10,
    bio: "Cinquante ans, vingt ans de service sous Diavolo sans jamais voir son visage. Il a survécu à tout en ne posant aucune question.",
    pitch: "« J'ai servi un homme sans visage pendant vingt ans. Toi, au moins, je te vois. Ça me changera. »",
  },
  {
    id: "salvo", name: "Salvo Peperoncino", sex: "m", forza: 3, astuzia: 2, carisma: 3, ambizione: 55, codice: 10,
    traits: ["testa_calda", "ambizioso"], stand: "firestarter", district: "spaccanapoli", askPay: 400, minRispetto: 35, from: 12,
    bio: "Un étudiant en chimie qui a un jour vu des étincelles sortir de ses mains. Il ne sait pas d'où lui vient son Stand. Il veut s'en servir.",
    pitch: "Des étincelles crépitent au bout de ses doigts. « Toi aussi, tu le vois ? Alors tu sais ce que je vaux. »",
  },
  {
    id: "stella", name: "Stella Cassata", sex: "f", forza: 2, astuzia: 4, carisma: 4, ambizione: 50, codice: -30,
    traits: ["freddo", "avido"], stand: "heart_shaped_box", district: "chiaia", askPay: 450, minRispetto: 40, from: 14,
    bio: "Une hôtesse du Club Riviera qui fait passer des choses dans le corps des clients sans qu'ils le sachent. Le Professore la paie mal.",
    pitch: "« Je peux cacher n'importe quoi dans n'importe qui. Une arme, une preuve, un micro. Le Professore ne me mérite pas. Toi, peut-être. »",
  },
];

export const RECRUIT: Record<string, RecruitDef> = Object.fromEntries(RECRUITS.map((r) => [r.id, r]));

// Recrues générées : prénoms napolitains, surnoms de cuisine (la tradition de la 5e partie).
export const FIRST_M = ["Ciro", "Gennaro", "Salvatore", "Pasquale", "Vincenzo", "Raffaele", "Antonio", "Carmine", "Peppe", "Tonino", "Luigi", "Ernesto", "Nando", "Saverio", "Mimmo", "Biagio", "Aniello", "Fortunato"];
export const FIRST_F = ["Carmela", "Assunta", "Rosaria", "Titina", "Nunzia", "Anna", "Teresa", "Immacolata", "Filomena", "Giusy", "Patrizia", "Rita", "Lella", "Marisa"];
export const SURNAMES = ["Mozzarella", "Scamorza", "Caciotta", "Polpetta", "Crocchè", "Panzarotto", "Graffa", "Casatiello", "Genovese", "Parmigiana", "Frittatina", "Pizzella", "Struffolo", "Mostacciolo", "Pastiera", "Bresaola", "Friggitello", "Fiordilatte", "Melanzana", "Sartù", "Capitone", "Zuppetta"];
export const GEN_TRAITS = ["testa_calda", "vigliacco", "fedele", "avido", "pio", "chiacchierone", "ambizioso", "freddo", "superstizioso", "portuale", "borseggiatrice"];
export const GEN_BIOS = [
  "Un gamin des bassi qui a grandi trop vite.",
  "Il a fait la guerre des scooters à quinze ans. Il a gagné.",
  "Elle livrait des pizzas. Elle connaît toutes les adresses de la ville.",
  "Il sort de la prison de Nisida et il n'a nulle part où aller.",
  "Un ancien carabinier auxiliaire, renvoyé. Il connaît les procédures.",
  "Une fille de pêcheur qui ne veut plus jamais sentir le poisson.",
  "Il travaillait au marché. Il veut gagner en une nuit ce qu'il gagnait en un mois.",
  "Elle était croupière au Club Riviera. Elle sait compter, et se taire.",
  "Il était maçon. Il a perdu son travail le jour où la lire a disparu.",
  "Il dit qu'il vient de Palerme. Personne ne le croit.",
];
