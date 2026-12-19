// Interface du prototype : Duel rapide, Tests, Cartes, Règles.
// Aucune logique de règle ici : tout passe par moteur.js (actions légales, diagnostic).
import { creerDuel, actionsLegales, jouer, joueurQuiDecide, cle, diagnostic, infoCarte, stats, CRANS_HORLOGE, LIMITE_TOURS } from './moteur/moteur.js';
import { choisir } from './moteur/bot.js';
import { CARTES, LISTES, HORS_LISTE } from './moteur/cartes.js';
import { SCENARIOS } from './moteur/scenarios.js';
import { RAPPORT } from './moteur/rapport_cartes.js';

const $app = document.getElementById('app');
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PERSOS = { KIRYU: LISTES.KIRYU, CROW: LISTES.CROW };
const VITESSES = { normale: 650, rapide: 250, instant: 0 };

// État de l'interface (sérialisable pour claude.hot).
let ui = { vue: 'accueil', moi: 'KIRYU', bot: 'CROW', premier: 'hasard', vitesse: 'normale', duel: null, humain: 0, sel: null, voir: null, scenario: null, cfg: null, journalTout: false };
let jeton = 0; // invalide les minuteurs du bot d'un duel précédent

function sauver() { try { window.claude?.hot?.snapshot?.(() => ui); } catch (e) { /* facultatif */ } }

// ───────────────────────── Lancement ─────────────────────────
function lancer(cfg = { moi: ui.moi, bot: ui.bot, premier: ui.premier }) {
  jeton++;
  const premier = cfg.premier === 'moi' ? 0 : cfg.premier === 'bot' ? 1 : (Math.random() < 0.5 ? 0 : 1);
  const graine = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
  const noms = [`Vous (${PERSOS[cfg.moi].nom})`, `Bot (${PERSOS[cfg.bot].nom})`];
  ui.duel = creerDuel({ persos: [cfg.moi, cfg.bot], noms, bots: [false, true], premier, graine });
  ui.humain = 0; ui.sel = null; ui.voir = null; ui.scenario = null; ui.cfg = { ...cfg }; ui.vue = 'duel';
  rendre(); planifierBot();
}

function chargerScenario(nomS, humain = 0, botActif = false) {
  jeton++;
  const sc = SCENARIOS[nomS];
  const s = sc.creer(humain, botActif);
  // Le joueur humain est celui qui n'est pas marqué bot.
  ui.humain = s.j[0].bot ? 1 : 0;
  ui.duel = s; ui.sel = null; ui.voir = null; ui.scenario = { nom: nomS, humain, botActif }; ui.vue = 'duel';
  rendre(); planifierBot();
}

function planifierBot() {
  const s = ui.duel;
  if (!s || s.fin) return;
  const k = joueurQuiDecide(s);
  if (k == null || !s.j[k].bot) return;
  const mon = jeton;
  setTimeout(() => {
    if (mon !== jeton || ui.duel !== s || s.fin) return;
    const k2 = joueurQuiDecide(s);
    if (k2 == null || !s.j[k2].bot) return;
    try { jouer(s, choisir(s, k2)); } catch (e) { console.error(e); s.journal.push({ n: s.journal.length, tour: s.tour, txt: 'ERREUR DU BOT : ' + e.message, vis: 'tous' }); s.fin = { egalite: true, cause: 'erreur du bot (anomalie)' }; }
    rendre(); planifierBot();
  }, VITESSES[ui.vitesse]);
}

function agir(a) {
  const s = ui.duel;
  try { jouer(s, a); } catch (e) { alerteInterne(e.message); return; }
  ui.sel = null;
  rendre(); planifierBot();
}
function alerteInterne(m) { const s = ui.duel; s.journal.push({ n: s.journal.length, tour: s.tour, txt: 'Action refusée : ' + m, vis: ui.humain }); rendre(); }

// ───────────────────────── Rendus ─────────────────────────
function rendre() {
  document.querySelectorAll('#nav button').forEach((b) => b.classList.toggle('on', b.dataset.vue === (ui.vue === 'duel' ? (ui.scenario ? 'tests' : 'accueil') : ui.vue)));
  const v = ui.vue;
  $app.innerHTML = v === 'duel' && ui.duel ? vueDuel() : v === 'tests' ? vueTests() : v === 'cartes' ? vueCartes() : v === 'regles' ? vueRegles() : vueAccueil();
  const jr = document.getElementById('journal'); if (jr) jr.scrollTop = jr.scrollHeight;
  sauver();
}

function vueAccueil() {
  const bouton = (cote, p) => `<button class="perso ${ui[cote] === p ? 'on' : ''}" data-choix="${cote}" data-p="${p}"><b>${esc(PERSOS[p].titre)}</b>${esc(PERSOS[p].strategie)}</button>`;
  const opt = (cle, val, txt) => `<button class="${ui[cle] === val ? 'on' : ''}" data-opt="${cle}" data-val="${val}">${txt}</button>`;
  return `<h2>Duel rapide</h2>
  <p class="mut">Choisissez votre camp et celui du bot (les deux choix sont indépendants, le miroir est permis), puis lancez : 9 000 LP chacun, listes de recherche de 40 cartes déjà prêtes.</p>
  <div class="choix">
    <div class="bloc"><h3>Vous jouez</h3>${bouton('moi', 'KIRYU')}${bouton('moi', 'CROW')}</div>
    <div class="bloc"><h3>Le bot joue</h3>${bouton('bot', 'KIRYU')}${bouton('bot', 'CROW')}</div>
    <div class="bloc"><h3>Qui commence</h3><div class="row">${opt('premier', 'hasard', 'Au hasard')}${opt('premier', 'moi', 'Vous')}${opt('premier', 'bot', 'Le bot')}</div>
      <h3>Vitesse du bot</h3><div class="row">${opt('vitesse', 'normale', 'Normale')}${opt('vitesse', 'rapide', 'Rapide')}${opt('vitesse', 'instant', 'Instantanée')}</div></div>
  </div>
  <button class="prim" id="lancer" style="font-size:18px;padding:12px 28px">Lancer le duel : ${esc(PERSOS[ui.moi].nom)} contre ${esc(PERSOS[ui.bot].nom)}</button>
  <p class="mut">Le bot est local (aucune IA externe). Le premier joueur ne pioche pas et n'attaque pas au premier tour.</p>`;
}

function nomCourt(n) { return n.replace(/^Aile Noire - /, '').replace(/^Dompteur Aile Noire - /, 'Dompteur ').replace(/ Enfernité$/, ''); }

function carteHTML(s, iid, pour, jouables) {
  if (iid == null) return `<div class="c vide"></div>`;
  const i = infoCarte(s, iid, pour);
  const cls = ['c'];
  if (ui.sel === iid) cls.push('sel');
  if (jouables.has(iid)) cls.push('jouable');
  if (i.cache) { cls.push('verso'); return `<button class="${cls.join(' ')}" data-carte="${iid}"><span class="n">Face verso</span><span class="mut">${i.zone === 'm' ? 'monstre posé' : 'carte posée'}</span></button>`; }
  if (i.zone === 'm' && i.pos === 'def') cls.push('def');
  const badges = [];
  if (!i.recto) badges.push('<span class="badge">face verso</span>');
  if (i.lie) badges.push('<span class="badge r">lié</span>');
  if (i.protege) badges.push('<span class="badge g">protégé</span>');
  if (i.annule) badges.push('<span class="badge">effets désactivés</span>');
  if (i.fixe) badges.push('<span class="badge">valeurs fixées</span>');
  if (i.equipeA) badges.push(`<span class="badge">équipée à #${i.equipeA}</span>`);
  if (i.syntoniseur && i.zone === 'm') badges.push('<span class="badge">Synt.</span>');
  const st = ['monstre', 'synchro'].includes(i.genre) && !i.equipeA ? `<span class="s">${i.atk} / ${i.def}${i.atk !== i.atkBase && i.zone === 'm' ? ` <span class="mut">(${i.atkBase})</span>` : ''}</span>` : `<span class="mut">${i.genre === 'magie' ? 'Magie' : i.genre === 'piege' ? 'Piège' : ''} ${esc(i.sous || '')}</span>`;
  return `<button class="${cls.join(' ')}" data-carte="${iid}"><span class="n">${esc(nomCourt(i.nom))}</span>${i.niveau ? `<span class="mut">Niv. ${i.niveau} · #${iid}</span>` : `<span class="mut">#${iid}</span>`}${st}<span>${badges.join('')}</span></button>`;
}

function vueDuel() {
  const s = ui.duel, h = ui.humain, o = 1 - h, J = s.j[h], O = s.j[o];
  const decide = joueurQuiDecide(s);
  const acts = decide === h ? actionsLegales(s) : [];
  const jouables = new Set(acts.filter((a) => a.iid != null).map((a) => a.iid));
  if (!s.attente) for (const a of acts) if (a.iid != null && s.c[a.iid].zone === 'main') for (const x of J.main) if (s.c[x].ref === s.c[a.iid].ref) jouables.add(x);
  const camp = (k, haut) => {
    const P = s.j[k];
    const z = P.zero ? `<span class="zero">État Zéro · Horloge ${P.zero.horloge}/${CRANS_HORLOGE} · dragon lié #${P.zero.lien}</span>` : '';
    const info = `<div class="info"><b>${esc(P.nom)}</b><span class="lp">${P.lp} LP</span>${z}<span class="mut">Main ${P.main.length} · Deck ${P.deck.length} · Extra ${P.extra.length}</span>
      <button data-voir="cim:${k}">Cimetière (${P.cim.length})</button><button data-voir="banni:${k}">Bannies (${P.banni.length})</button>${k === h ? `<button data-voir="extra:${k}">Extra Deck</button>` : ''}</div>`;
    const mz = `<div class="zone">${P.m.map((x) => carteHTML(s, x, h, jouables)).join('')}</div>`;
    const sz = `<div class="zone">${P.s.map((x) => carteHTML(s, x, h, jouables)).join('')}</div>`;
    return `<div class="camp ${k === h ? 'me' : 'op'}">${info}${haut ? sz + mz : mz + sz}</div>`;
  };
  const phases = { pioche: 'Draw Phase', principale1: 'Main Phase 1', combat: 'Battle Phase', principale2: 'Main Phase 2', fin: 'End Phase' };
  const transitions = acts.filter((a) => ['combat', 'principale2', 'finTour'].includes(a.t));
  const qui = s.fin ? 'Duel terminé' : decide === h ? (s.attente ? 'À vous de répondre' : 'À vous de jouer') : 'Le bot réfléchit…';
  const barre = `<div class="barre"><span>Tour ${s.tour}/${LIMITE_TOURS}</span><span class="ph">${phases[s.phase] || s.phase} · ${esc(s.j[s.actif].nom)}</span><b>${qui}</b>
    ${s.attente ? '' : transitions.map((a) => `<button data-act="${acts.indexOf(a)}">${esc(a.lib)}</button>`).join('')}
    <span style="flex:1"></span><button data-nav="rejouer">Rejouer</button><button data-nav="inverser">Inverser les camps</button><button data-nav="accueil">Quitter</button></div>`;
  const att = s.attente && s.attente.j === h ? `<div class="attente"><b>${esc(s.attente.titre)}</b>${s.attente.options.map((a, i) => `<button data-att="${i}">${esc(a.lib)}</button>`).join('')}</div>` : '';
  const main = `<div class="camp me"><b>Votre main (${J.main.length})</b><div class="main">${J.main.map((x) => carteHTML(s, x, h, jouables)).join('') || '<span class="mut">Main vide</span>'}</div></div>`;
  const scen = ui.scenario ? `<div class="bloc" style="margin-bottom:8px"><b>${esc(SCENARIOS[ui.scenario.nom].titre)}</b><br><span class="mut">Attendu :</span> ${esc(SCENARIOS[ui.scenario.nom].attendu)}<br><span class="mut">À faire :</span> ${esc(SCENARIOS[ui.scenario.nom].action)} <button data-nav="recharger">Recharger la position</button></div>` : '';
  const res = s.fin ? vueResultat(s, h) : '';
  return `${scen}<div class="duel"><div>${camp(o, true)}${barre}${att}${camp(h, false)}${main}</div><aside>${att ? '' : ''}${vueInspecteur(s, h, acts)}${vueJournal(s, h)}</aside></div>${res}`;
}

function vueInspecteur(s, h, acts) {
  if (ui.voir) {
    const [zone, k] = ui.voir.split(':');
    const P = s.j[Number(k)];
    const ids = P[zone] || [];
    return `<div class="bloc insp"><b>${{ cim: 'Cimetière', banni: 'Cartes bannies', extra: 'Extra Deck' }[zone]} de ${esc(P.nom)}</b> <button data-voir="">Fermer</button>
      <div class="main">${ids.map((x) => carteHTML(s, x, h, new Set())).join('') || '<span class="mut">Vide</span>'}</div></div>`;
  }
  if (ui.sel == null) {
    const autres = acts.filter((a) => a.iid == null && !['combat', 'principale2', 'finTour', 'passer'].includes(a.t));
    return `<div class="bloc insp"><b>Inspecteur</b><p class="mut">Cliquez une carte pour lire son texte, ses conditions et les actions possibles. Les cartes encadrées en vert ont une action disponible.</p>
      ${s.attente || joueurQuiDecide(s) !== h ? '' : `<details><summary>Toutes les actions possibles (${acts.length})</summary><div class="act">${acts.map((a, i) => `<button data-act="${i}">${esc(a.lib)}</button>`).join('')}</div></details>`}${autres.length ? '' : ''}</div>`;
  }
  const i = infoCarte(s, ui.sel, h);
  if (i.cache) return `<div class="bloc insp"><b>Carte face verso</b><p class="mut">Carte cachée de l'adversaire.</p><button data-sel="">Fermer</button></div>`;
  const d = diagnostic(s, h, ui.sel);
  const st = ['monstre', 'synchro'].includes(i.genre) ? `<p>Niveau ${i.niveau}${i.syntoniseur ? ' · Syntoniseur' : ''} · ${i.zone === 'm' ? `${i.atk} ATK / ${i.def} DEF (origine ${i.atkBase} / ${i.defBase})` : `${i.atkBase} ATK / ${i.defBase} DEF`}</p>` : `<p>${i.genre === 'magie' ? 'Magie' : 'Piège'} ${esc(i.sous || '')}</p>`;
  const actsCarte = d.actions.map((a) => `<button data-actobj='${esc(JSON.stringify(a))}'>${esc(a.lib)}</button>`).join('');
  return `<div class="bloc insp"><b>${esc(i.nom)}</b> <span class="mut">#${i.iid} · ${esc(i.ref)}</span> <button data-sel="">Fermer</button>
    ${st}<p class="texte">${esc(i.texte)}</p><p class="mut">Version retenue : ${esc(i.origine)}</p>
    ${actsCarte ? `<h3>Actions possibles</h3><div class="act">${actsCarte}</div>` : `<h3>Aucune action maintenant</h3>`}
    ${d.raisons.length ? `<h3>État et conditions</h3><ul>${d.raisons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}</div>`;
}

function vueJournal(s, h) {
  const lignes = s.journal.filter((e) => e.vis === 'tous' || e.vis === h);
  const vues = ui.journalTout ? lignes : lignes.slice(-60);
  return `<div class="bloc"><b>Journal</b> <span class="mut">(en italique : visible par vous seul)</span> <button data-nav="journal">${ui.journalTout ? 'Derniers messages' : 'Tout le journal'}</button>
    <div class="journal" id="journal">${vues.map((e) => `<p class="${e.vis === 'tous' ? (/DÉFAITE|ÉGALITÉ/.test(e.txt) ? 'def' : '') : 'pv'}">[${e.tour}] ${esc(e.txt)}</p>`).join('')}</div></div>`;
}

function vueResultat(s, h) {
  const t = s.fin.egalite ? 'Égalité' : s.fin.gagnant === h ? 'Victoire' : 'Défaite';
  return `<div class="res"><div class="bloc"><h2>${t}</h2><p>${esc(s.fin.cause)} · tour ${s.tour}</p>
    <div class="row"><button class="prim" data-nav="rejouer">Rejouer</button><button data-nav="inverser">Inverser les camps</button><button data-nav="accueil">Changer de personnages</button><button data-nav="fermer">Voir le plateau</button></div></div></div>`;
}

function vueTests() {
  const ligne = (cle, sc, variantes) => `<tr><td><b>${esc(sc.titre)}</b><br><span class="mut">${esc(sc.attendu)}</span><br>À faire : ${esc(sc.action)}</td><td>${variantes.map(([lib, h, b]) => `<button data-scen="${cle}" data-h="${h}" data-b="${b ? 1 : 0}">${lib}</button>`).join(' ')}</td></tr>`;
  return `<h2>Tests</h2><p class="mut">Chaque bouton charge une position avant l'action ; c'est le moteur ordinaire qui décide du résultat. Les mêmes positions sont vérifiées automatiquement par <code>jeu/tests/scenarios.test.js</code>.</p>
  <div class="scroll"><table><tbody>
  ${ligne('T1', SCENARIOS.T1, [['Vous attaquez (Crow)', 0, false], ['Vous défendez (Kiryu), le bot attaque', 1, false]])}
  ${ligne('T1B', SCENARIOS.T1B, [['Vous attaquez (Crow)', 0, false]])}
  ${ligne('T2', SCENARIOS.T2, [['Vous attaquez (Crow)', 0, false], ['Vous défendez (Kiryu)', 1, false]])}
  ${ligne('T2B', SCENARIOS.T2B, [['Charger', 0, false]])}
  ${ligne('T2C', SCENARIOS.T2C, [['Charger', 0, false]])}
  ${ligne('T3', SCENARIOS.T3, [['Vous jouez', 0, false], ['Le bot joue le côté actif', 0, true]])}
  ${ligne('T3B', SCENARIOS.T3B, [['Charger', 0, false]])}
  </tbody></table></div>`;
}

function vueCartes() {
  const R = RAPPORT;
  const lignes = [];
  for (const p of ['KIRYU', 'CROW']) {
    const L = LISTES[p];
    for (const [ref, n] of [...Object.entries(L.main), ...Object.entries(L.extra)]) {
      const c = CARTES[ref], r = R.cartes[ref] || {};
      lignes.push(`<tr><td>${ref}</td><td><b>${esc(c.nom)}</b><br><span class="mut">${esc(c.origine)}</span></td><td>${n}${L.extra[ref] ? ' (Extra)' : ''}</td><td class="texte">${esc(c.texte)}</td><td class="${r.teste ? 'ok' : 'ko'}">${r.teste ? `programmée · testée (${r.essais} essai${r.essais > 1 ? 's' : ''})` : 'programmée · non testée'}</td></tr>`);
    }
  }
  for (const [ref, h] of Object.entries(HORS_LISTE)) lignes.push(`<tr><td>${ref}</td><td><b>${esc(h.nom)}</b></td><td>0</td><td>${esc(h.motif)}</td><td class="mut">hors liste, non programmée</td></tr>`);
  return `<h2>Cartes</h2>
  <p><b>${R.recensees}</b> références recensées · <b>${R.actives}</b> dans les listes actives · <b>${R.programmees}</b> programmées · <b>${R.testees}</b> testées (essai légal et essai avec condition manquante) · ${R.horsListe} hors liste. Rapport du ${esc(R.date)} : ${R.essaisTotal} essais automatiques, ${R.echecs} échec(s).</p>
  <div class="scroll"><table><thead><tr><th>Réf.</th><th>Carte</th><th>Qté</th><th>Texte de jeu (= comportement programmé)</th><th>Statut</th></tr></thead><tbody>${lignes.join('')}</tbody></table></div>`;
}

function vueRegles() {
  return `<h2>Règles du prototype</h2><div class="bloc">
  <ul>
  <li>9 000 LP, main de départ de 5 cartes, deck de 40 cartes et Extra Deck séparé. Le premier joueur ne pioche pas et n'attaque pas à son premier tour.</li>
  <li>Phases : pioche, Main Phase 1, Battle Phase, Main Phase 2, End Phase. Limite de main : 6 cartes en End Phase.</li>
  <li>1 invocation normale (ou pose) par tour ; niveau 5-6 : 1 sacrifice, niveau 7+ : 2. Invocation Synchro : 1 Syntoniseur + 1 non-Syntoniseur ou plus face recto, somme exacte des niveaux.</li>
  <li>Les Pièges et les Magies Rapides posés s'activent à partir du tour suivant. Une Magie Rapide s'active depuis la main seulement pendant son propre tour.</li>
  <li>Aucune annulation (zéro negate) : chaque effet adverse se résout. Les réponses possibles sont proposées dans une fenêtre (déclaration d'attaque, fin de combat, activation adverse, invocation, End Phase).</li>
  <li>Défaite : LP à 0, ou pioche dans un deck vide. Exception : l'État Zéro (Portail Zéro du Vide), invention de prototype bornée par l'Horloge du Néant à 3 crans.</li>
  <li>Limite de sécurité : ${LIMITE_TOURS} tours, puis égalité signalée comme anomalie.</li>
  </ul></div>`;
}

// ───────────────────────── Événements ─────────────────────────
document.getElementById('nav').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-vue]'); if (!b) return;
  jeton++; ui.vue = b.dataset.vue; ui.duel = ui.vue === 'duel' ? ui.duel : null; rendre();
});

$app.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const s = ui.duel, d = b.dataset;
  if (d.choix) { ui[d.choix] = d.p; return rendre(); }
  if (d.opt) { ui[d.opt] = d.val; return rendre(); }
  if (b.id === 'lancer') return lancer();
  if (d.scen) return chargerScenario(d.scen, Number(d.h), d.b === '1');
  if (d.nav) {
    if (d.nav === 'accueil') { jeton++; ui.vue = 'accueil'; ui.duel = null; return rendre(); }
    if (d.nav === 'rejouer') return ui.scenario ? chargerScenario(ui.scenario.nom, ui.scenario.humain, ui.scenario.botActif) : lancer(ui.cfg);
    if (d.nav === 'recharger') return chargerScenario(ui.scenario.nom, ui.scenario.humain, ui.scenario.botActif);
    if (d.nav === 'inverser') { const sc = ui.scenario; if (sc) return /^T3/.test(sc.nom) ? chargerScenario(sc.nom, 0, !sc.botActif) : chargerScenario(sc.nom, ['T1', 'T2'].includes(sc.nom) ? 1 - sc.humain : 0, sc.botActif); const c = ui.cfg; ui.moi = c.bot; ui.bot = c.moi; return lancer({ moi: c.bot, bot: c.moi, premier: c.premier }); }
    if (d.nav === 'fermer') { s.finVue = true; document.querySelector('.res')?.remove(); return; }
    if (d.nav === 'journal') { ui.journalTout = !ui.journalTout; return rendre(); }
  }
  if (d.voir !== undefined) { ui.voir = d.voir || null; ui.sel = null; return rendre(); }
  if (d.sel !== undefined) { ui.sel = null; return rendre(); }
  if (d.carte) { ui.sel = Number(d.carte); ui.voir = null; return rendre(); }
  if (d.act !== undefined) return agir(actionsLegales(s)[Number(d.act)]);
  if (d.att !== undefined) return agir(s.attente.options[Number(d.att)]);
  if (d.actobj) return agir(JSON.parse(d.actobj));
});

// Accès de test (Playwright) : lecture de l'état, sans effet sur le jeu.
window.__duel = { etat: () => ui.duel, ui: () => ui, humain: () => ui.humain,
  conseil: () => { const s = ui.duel, k = joueurQuiDecide(s); if (k !== ui.humain) return null; const a = choisir(s, k), c = cle(a); const L = actionsLegales(s); return { i: L.findIndex((x) => cle(x) === c), attente: !!s.attente, lib: a.lib }; } };

function demarrer(data) {
  if (data && data.vue) {
    ui = { ...ui, ...data };
    if (ui.duel && !ui.duel.fin) planifierBot();
  }
  rendre();
}
if (window.claude?.hot?.ready) window.claude.hot.ready(demarrer); else demarrer(window.claude?.hot?.data ?? {});
