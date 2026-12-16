import type { BusinessDef } from "./defs.ts";

// Ordres de grandeur (bible §5.8) : un commerce rapporte de 150 à 1 500 € par semaine.
export const BUSINESSES: BusinessDef[] = [
  // Quartieri Spagnoli — Babà
  { id: "pizzeria_concetta", name: "Pizzeria Margherita", district: "quartieri", kind: "pizzeria", owner: "Margherita", ownerSex: "f", base: 420, protector: "baba", desc: "Le four à bois le plus vieux du quartier. Margherita y nourrit la moitié des Quartieri à crédit.", price: 9000 },
  { id: "tabacchi_capuano", name: "Tabac Liquirizia", district: "quartieri", kind: "tabac", owner: "Liquirizia", ownerSex: "m", base: 520, protector: "baba", desc: "Cigarettes, billets de loterie, et les paris du dimanche.", price: 10000 },
  { id: "basso_nannina", name: "Blanchisserie de Ricotta", district: "quartieri", kind: "blanchisserie", owner: "Ricotta", ownerSex: "f", base: 160, protector: "baba", poor: true, desc: "Un rez-de-chaussée au ras de la rue, une machine qui tremble, une veuve qui lave le linge des autres.", price: 3000 },
  { id: "salumeria_russo", name: "Charcuterie Mortadella", district: "quartieri", kind: "charcuterie", owner: "Mortadella", ownerSex: "m", base: 330, protector: "baba", desc: "Provolone, saucissons, et un patron qui doit de l'argent à tout le monde.", price: 7000 },
  // Toledo — Babà
  { id: "gioielleria_ferraro", name: "Bijouterie Zabaione", district: "toledo", kind: "bijouterie", owner: "Zabaione", ownerSex: "m", base: 1500, protector: "baba", rich: true, desc: "Une vitrine d'or et de coraux. Le patron paie cher pour dormir tranquille.", price: 32000 },
  { id: "boutique_valentina", name: "Boutique Tiramisù", district: "toledo", kind: "mode", owner: "Tiramisù", ownerSex: "f", base: 900, protector: "baba", rich: true, desc: "Robes, sacs, et une propriétaire qui connaît toutes les femmes de capo.", price: 20000 },
  { id: "caffe_corso_b", name: "Café du Corso", district: "toledo", kind: "café", owner: "Ristretto", ownerSex: "m", base: 700, protector: "baba", desc: "Le café où Passione se montre. Ristretto, le barman, entend tout.", price: 15000 },
  { id: "libreria_morra", name: "Librairie Biscotti", district: "toledo", kind: "librairie", owner: "Biscotti", ownerSex: "f", base: 260, protector: "none", poor: true, desc: "Une librairie qui ne vend presque rien. La propriétaire refuse de payer qui que ce soit.", price: 6000 },
  // Spaccanapoli — libre
  { id: "presepi_dimauro", name: "Crèches de Torrone", district: "spaccanapoli", kind: "artisan", owner: "Torrone", ownerSex: "m", base: 450, protector: "none", desc: "Des santons faits main, des Maradona en terre cuite, des touristes qui achètent.", price: 9000 },
  { id: "trattoria_vico", name: "Trattoria du Vico", district: "spaccanapoli", kind: "trattoria", owner: "Genovese", ownerSex: "f", base: 500, protector: "none", desc: "Six tables, une grand-mère en cuisine, des étudiants qui paient en retard.", price: 10000 },
  { id: "copisteria", name: "Photocopies des Étudiants", district: "spaccanapoli", kind: "photocopies", owner: "Grissino", ownerSex: "m", base: 240, protector: "none", poor: true, desc: "Photocopies, mémoires reliés, faux tampons pour qui sait demander.", price: 5000 },
  { id: "liuteria_scarano", name: "Luthier Mandolino", district: "spaccanapoli", kind: "luthier", owner: "Mandolino", ownerSex: "f", base: 300, protector: "none", desc: "Des mandolines suspendues au plafond. La luthière connaît tous les musiciens de la ville.", price: 7000 },
  // Forcella — Struffoli
  { id: "pescheria_sorrentino", name: "Poissonnerie Baccalà", district: "forcella", kind: "poissonnerie", owner: "Baccalà", ownerSex: "m", base: 400, protector: "struffoli", desc: "Le poisson du matin, la glace pilée, la voix du patron qui couvre le marché.", price: 8000 },
  { id: "elettronica_pignatiello", name: "Électronique Peperonata", district: "forcella", kind: "électronique", owner: "Peperonata", ownerSex: "m", base: 800, protector: "struffoli", desc: "Téléphones, consoles, rien n'a de facture.", price: 16000 },
  { id: "panificio_carbone", name: "Boulangerie Focaccia", district: "forcella", kind: "boulangerie", owner: "Focaccia", ownerSex: "f", base: 300, protector: "struffoli", poor: true, desc: "Le pain du quartier, la queue à six heures du matin.", price: 6000 },
  // Sanità — Struffoli
  { id: "officina_gaetano", name: "Garage de Bucatino", district: "sanita", kind: "garage", owner: "Bucatino", ownerSex: "m", base: 350, protector: "struffoli", desc: "Des scooters démontés, des voitures sans plaque, un mécanicien qui ne pose pas de questions.", price: 7000 },
  { id: "friggitoria_nunzia", name: "Friterie de Crocchè", district: "sanita", kind: "friterie", owner: "Crocchè", ownerSex: "f", base: 190, protector: "struffoli", poor: true, desc: "Pizzas frites, croquettes, une famille de six qui vit derrière la friteuse.", price: 4000 },
  { id: "pompe_funebri", name: "Pompes funèbres Lasagna", district: "sanita", kind: "pompes funèbres", owner: "Lasagna", ownerSex: "m", base: 600, protector: "struffoli", desc: "Des cercueils, des corbillards, et parfois un cercueil plus lourd que prévu.", price: 12000 },
  // Porto — Limoncello
  { id: "ittica_partenope", name: "Poissons Branzino", district: "porto", kind: "grossiste", owner: "Branzino", ownerSex: "m", base: 700, protector: "limoncello", desc: "Le grossiste en poisson du port. Ses camions frigorifiques roulent la nuit.", price: 15000 },
  { id: "agenzia_caputo", name: "Agence maritime Caponata", district: "porto", kind: "agence maritime", owner: "Caponata", ownerSex: "f", base: 1200, protector: "limoncello", rich: true, desc: "Les papiers de tous les bateaux du port passent par ce bureau.", price: 26000 },
  { id: "bar_porto", name: "Bar du Port", district: "porto", kind: "bar", owner: "Bottarga", ownerSex: "m", base: 380, protector: "limoncello", desc: "Café serré pour dockers, grappa pour marins, et des oreilles partout.", price: 8000 },
  { id: "deposito", name: "Entrepôt Fusilli", district: "porto", kind: "entrepôt", owner: "Fusilli", ownerSex: "m", base: 1000, protector: "limoncello", desc: "Un entrepôt sous douane. Ce qui y entre n'en sort pas toujours par la porte.", price: 22000 },
  // Chiaia — Pastiera
  { id: "club_riviera_b", name: "Club Riviera", district: "chiaia", kind: "club", owner: "Pastiera", ownerSex: "m", base: 1500, protector: "pastiera", rich: true, desc: "Le club du Professeur. On y joue gros, on y parle bas.", price: 40000 },
  { id: "sartoria_mariano", name: "Tailleur Cappuccino", district: "chiaia", kind: "tailleur", owner: "Cappuccino", ownerSex: "m", base: 900, protector: "pastiera", rich: true, desc: "Le tailleur des capi. Il connaît la taille de chaque costume, et ce qu'on cache dessous.", price: 20000 },
  { id: "ristorante_lungomare", name: "Restaurant du Bord de mer", district: "chiaia", kind: "restaurant", owner: "Vongole", ownerSex: "m", base: 1100, protector: "pastiera", rich: true, desc: "Une terrasse sur la mer, des prix pour touristes et pour ministres.", price: 24000 },
  // Vomero — Pastiera
  { id: "farmacia_santarelli", name: "Pharmacie Amarena", district: "vomero", kind: "pharmacie", owner: "Amarena", ownerSex: "f", base: 700, protector: "pastiera", desc: "Une pharmacie propre, une pharmacienne qui sait ce qui manque dans ses stocks.", price: 15000 },
  { id: "immobiliare_bruno", name: "Agence immobilière Panettone", district: "vomero", kind: "agence immobilière", owner: "Panettone", ownerSex: "m", base: 1000, protector: "pastiera", rich: true, desc: "Des appartements avec vue, des actes de vente, de l'argent qui change de couleur.", price: 22000 },
  { id: "pasticceria_ciccarelli", name: "Pâtisserie Savoiardi", district: "vomero", kind: "pâtisserie", owner: "Savoiardi", ownerSex: "f", base: 450, protector: "none", desc: "Des babà, des sfogliatelle, et une patronne qui a refusé de payer le Professeur.", price: 9000 },
];

export const BUSINESS: Record<string, BusinessDef> = Object.fromEntries(BUSINESSES.map((b) => [b.id, b]));
