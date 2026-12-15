import type { BusinessDef } from "./defs.ts";

// Ordres de grandeur (bible §5.8) : un commerce rapporte de 150 à 1 500 € par semaine.
export const BUSINESSES: BusinessDef[] = [
  // Quartieri Spagnoli — Babà
  { id: "pizzeria_concetta", name: "Pizzeria de Donna Concetta", district: "quartieri", kind: "pizzeria", owner: "Donna Concetta", ownerSex: "f", base: 420, protector: "baba", desc: "Le four à bois le plus vieux du quartier. Donna Concetta y nourrit la moitié des Quartieri à crédit.", price: 9000 },
  { id: "tabacchi_capuano", name: "Tabaccheria Capuano", district: "quartieri", kind: "tabac", owner: "Sergio Capuano", ownerSex: "m", base: 520, protector: "baba", desc: "Cigarettes, billets de loterie, et le Totocalcio du dimanche.", price: 10000 },
  { id: "basso_nannina", name: "Lavanderia de Nannina", district: "quartieri", kind: "blanchisserie", owner: "Nannina Russo", ownerSex: "f", base: 160, protector: "baba", poor: true, desc: "Un basso au ras de la rue, une machine qui tremble, une veuve qui lave le linge des autres.", price: 3000 },
  { id: "salumeria_russo", name: "Salumeria Ferraiuolo", district: "quartieri", kind: "charcuterie", owner: "Pasquale Ferraiuolo", ownerSex: "m", base: 330, protector: "baba", desc: "Provolone, salami, et un patron qui doit de l'argent à tout le monde.", price: 7000 },
  // Toledo — Babà
  { id: "gioielleria_ferraro", name: "Gioielleria Ferraro", district: "toledo", kind: "bijouterie", owner: "Ettore Ferraro", ownerSex: "m", base: 1500, protector: "baba", rich: true, desc: "Une vitrine d'or et de coraux. Le patron paie cher pour dormir tranquille.", price: 32000 },
  { id: "boutique_valentina", name: "Boutique Valentina", district: "toledo", kind: "mode", owner: "Valentina De Luca", ownerSex: "f", base: 900, protector: "baba", rich: true, desc: "Robes, sacs, et une propriétaire qui connaît toutes les femmes de capo.", price: 20000 },
  { id: "caffe_corso_b", name: "Caffè del Corso", district: "toledo", kind: "café", owner: "Ciro Amitrano", ownerSex: "m", base: 700, protector: "baba", desc: "Le café où Passione se montre. Ciro, le barista, entend tout.", price: 15000 },
  { id: "libreria_morra", name: "Libreria Morra", district: "toledo", kind: "librairie", owner: "Giuliana Morra", ownerSex: "f", base: 260, protector: "none", poor: true, desc: "Une librairie qui ne vend presque rien. La propriétaire refuse de payer qui que ce soit.", price: 6000 },
  // Spaccanapoli — libre
  { id: "presepi_dimauro", name: "Bottega dei presepi Di Mauro", district: "spaccanapoli", kind: "artisan", owner: "Lello Di Mauro", ownerSex: "m", base: 450, protector: "none", desc: "Des santons faits main, des Maradona en terre cuite, des touristes qui achètent.", price: 9000 },
  { id: "trattoria_vico", name: "Trattoria 'O Vico", district: "spaccanapoli", kind: "trattoria", owner: "Rosaria Vitale", ownerSex: "f", base: 500, protector: "none", desc: "Six tables, une grand-mère en cuisine, des étudiants qui paient en retard.", price: 10000 },
  { id: "copisteria", name: "Copisteria degli Studenti", district: "spaccanapoli", kind: "photocopies", owner: "Michele Iovine", ownerSex: "m", base: 240, protector: "none", poor: true, desc: "Photocopies, mémoires reliés, faux tampons pour qui sait demander.", price: 5000 },
  { id: "liuteria_scarano", name: "Liuteria Scarano", district: "spaccanapoli", kind: "luthier", owner: "Anna Scarano", ownerSex: "f", base: 300, protector: "none", desc: "Des mandolines suspendues au plafond. La luthière connaît tous les musiciens de la ville.", price: 7000 },
  // Forcella — Struffoli
  { id: "pescheria_sorrentino", name: "Pescheria Sorrentino", district: "forcella", kind: "poissonnerie", owner: "Gaetano Sorrentino", ownerSex: "m", base: 400, protector: "struffoli", desc: "Le poisson du matin, la glace pilée, la voix du patron qui couvre le marché.", price: 8000 },
  { id: "elettronica_pignatiello", name: "Elettronica Pignatiello", district: "forcella", kind: "électronique", owner: "Tonino Pignatiello", ownerSex: "m", base: 800, protector: "struffoli", desc: "Téléphones, consoles, rien n'a de facture.", price: 16000 },
  { id: "panificio_carbone", name: "Panificio Carbone", district: "forcella", kind: "boulangerie", owner: "Maria Carbone", ownerSex: "f", base: 300, protector: "struffoli", poor: true, desc: "Le pain du quartier, la queue à six heures du matin.", price: 6000 },
  // Sanità — Struffoli
  { id: "officina_gaetano", name: "Officina di Gaetano", district: "sanita", kind: "garage", owner: "Gaetano Iorio", ownerSex: "m", base: 350, protector: "struffoli", desc: "Des scooters démontés, des voitures sans plaque, un mécanicien qui ne pose pas de questions.", price: 7000 },
  { id: "friggitoria_nunzia", name: "Friggitoria di Nunzia", district: "sanita", kind: "friterie", owner: "Nunzia Esposito", ownerSex: "f", base: 190, protector: "struffoli", poor: true, desc: "Pizzas frites, croquettes, une famille de six qui vit derrière la friteuse.", price: 4000 },
  { id: "pompe_funebri", name: "Pompe funebri Lo Russo", district: "sanita", kind: "pompes funèbres", owner: "Arcangelo Lo Russo", ownerSex: "m", base: 600, protector: "struffoli", desc: "Des cercueils, des corbillards, et parfois un cercueil plus lourd que prévu.", price: 12000 },
  // Porto — Limoncello
  { id: "ittica_partenope", name: "Ittica Partenope", district: "porto", kind: "grossiste", owner: "Salvatore Cuomo", ownerSex: "m", base: 700, protector: "limoncello", desc: "Le grossiste en poisson du port. Ses camions frigorifiques roulent la nuit.", price: 15000 },
  { id: "agenzia_caputo", name: "Agenzia marittima Caputo", district: "porto", kind: "agence maritime", owner: "Federica Caputo", ownerSex: "f", base: 1200, protector: "limoncello", rich: true, desc: "Les papiers de tous les bateaux du port passent par ce bureau.", price: 26000 },
  { id: "bar_porto", name: "Bar del Porto", district: "porto", kind: "bar", owner: "Peppino Scotti", ownerSex: "m", base: 380, protector: "limoncello", desc: "Café serré pour dockers, grappa pour marins, et des oreilles partout.", price: 8000 },
  { id: "deposito", name: "Deposito doganale Fusco", district: "porto", kind: "entrepôt", owner: "Raffaele Fusco", ownerSex: "m", base: 1000, protector: "limoncello", desc: "Un entrepôt sous douane. Ce qui y entre n'en sort pas toujours par la porte.", price: 22000 },
  // Chiaia — Pastiera
  { id: "club_riviera_b", name: "Club Riviera", district: "chiaia", kind: "club", owner: "Arturo Pastiera", ownerSex: "m", base: 1500, protector: "pastiera", rich: true, desc: "Le club du Professore. On y joue gros, on y parle bas.", price: 40000 },
  { id: "sartoria_mariano", name: "Sartoria Mariano", district: "chiaia", kind: "tailleur", owner: "Mariano Rubinacci", ownerSex: "m", base: 900, protector: "pastiera", rich: true, desc: "Le tailleur des capi. Il connaît la taille de chaque costume, et ce qu'on cache dessous.", price: 20000 },
  { id: "ristorante_lungomare", name: "Ristorante Lungomare", district: "chiaia", kind: "restaurant", owner: "Lucio Varriale", ownerSex: "m", base: 1100, protector: "pastiera", rich: true, desc: "Une terrasse sur la mer, des prix pour touristes et pour ministres.", price: 24000 },
  // Vomero — Pastiera
  { id: "farmacia_santarelli", name: "Farmacia Santarelli", district: "vomero", kind: "pharmacie", owner: "Elena Santarelli", ownerSex: "f", base: 700, protector: "pastiera", desc: "Une pharmacie propre, une pharmacienne qui sait ce qui manque dans ses stocks.", price: 15000 },
  { id: "immobiliare_bruno", name: "Agenzia immobiliare Bruno", district: "vomero", kind: "agence immobilière", owner: "Fabrizio Bruno", ownerSex: "m", base: 1000, protector: "pastiera", rich: true, desc: "Des appartements avec vue, des actes de vente, de l'argent qui change de couleur.", price: 22000 },
  { id: "pasticceria_ciccarelli", name: "Pasticceria Ciccarelli", district: "vomero", kind: "pâtisserie", owner: "Teresa Ciccarelli", ownerSex: "f", base: 450, protector: "none", desc: "Des babà, des sfogliatelle, et une patronne qui a refusé de payer le Professore.", price: 9000 },
];

export const BUSINESS: Record<string, BusinessDef> = Object.fromEntries(BUSINESSES.map((b) => [b.id, b]));
