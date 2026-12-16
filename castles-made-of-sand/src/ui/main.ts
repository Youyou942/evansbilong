// L'interface : du texte et des boutons, rien d'autre. Toute la logique est dans le moteur.

import { BACKGROUNDS } from "../content/backgrounds.ts";
import { BRANCHES } from "../content/branches.ts";
import { PLAYABLE_STANDS } from "../content/stands.ts";
import { act, load, newGame, options, save } from "../engine/game.ts";
import type { GameState, LogEntry, Option } from "../engine/types.ts";
import { dateLabel } from "../engine/util.ts";
import * as V from "../engine/view.ts";
import { RANKS } from "../engine/world.ts";

const KEY = "cms.save.v1";
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

let gs: GameState | null = null;
let keyMap: string[] = [];

// ---------------------------------------------------------------- sauvegardes

function compact(g: GameState, logSize = 150): string {
  const c = JSON.parse(save(g)) as GameState;
  c.log = c.log.slice(-logSize);
  c.history = c.history.slice(-50);
  return JSON.stringify(c);
}

function localSave(): void {
  if (!gs) return;
  try {
    localStorage.setItem(KEY, compact(gs));
  } catch {
    /* stockage indisponible : la partie continue */
  }
}

function localLoad(): GameState | null {
  try {
    const s = localStorage.getItem(KEY);
    return s ? load(s) : null;
  } catch {
    return null;
  }
}

function toCode(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `CMS1:${btoa(bin)}`;
}

function fromCode(code: string): GameState {
  const t = code.trim();
  if (t.startsWith("{")) return load(t);
  if (!t.startsWith("CMS1:")) throw new Error("code inconnu");
  const bin = atob(t.slice(5));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return load(new TextDecoder().decode(bytes));
}

// Sauvegarde en ligne, facultative : une partie = un document privé data/users/<id>/<partie>.
// Rien n'est écrit avant que la lecture de ce qui existe déjà ait répondu, et on n'écrase
// jamais une version plus avancée de la même partie.

interface Snap {
  id: string;
  data(): Record<string, unknown> | undefined;
}
interface QSnap {
  docs: Snap[];
  metadata: { fromCache: boolean };
}
interface DocRef {
  set(v: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
}
interface Col {
  doc(id: string): DocRef;
  orderBy(f: string, d: "asc" | "desc"): { limit(n: number): { onSnapshot(next: (s: QSnap) => void, err: (e: unknown) => void): () => void } };
}
interface CloudGame {
  id: string;
  at: number;
  actions: number;
  g: GameState;
}

const cloud = {
  col: null as Col | null,
  ready: false,
  off: false,
  known: new Map<string, { at: number; actions: number }>(),
  games: [] as CloudGame[],
  busy: false,
  again: false,
  lastKey: "",
  note: "",
};

function newId(): string {
  return `g${Date.now().toString(36)}${Math.floor(Math.random() * 1e8).toString(36)}`;
}

function gameId(g: GameState): string {
  if (typeof g.flags.gameId !== "string" || !g.flags.gameId) g.flags.gameId = newId();
  return g.flags.gameId as string;
}

function firstFresh(q: { onSnapshot(next: (s: QSnap) => void, err: (e: unknown) => void): () => void }): Promise<QSnap | null> {
  return new Promise((resolve) => {
    let done = false;
    let unsub: (() => void) | null = null;
    const finish = (v: QSnap | null) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (unsub) unsub();
      resolve(v);
    };
    const timer = setTimeout(() => finish(null), 10000);
    unsub = q.onSnapshot(
      (v) => {
        if (!v.metadata.fromCache) finish(v);
      },
      () => finish(null),
    );
    if (done) unsub();
  });
}

async function initCloud(): Promise<void> {
  try {
    const c = (window as unknown as { claude?: { use(n: string): Promise<unknown> } }).claude;
    if (!c || typeof c.use !== "function") return;
    const db = (await c.use("db")) as { collection(p: string): Col } | null;
    if (!db) return;
    const user = (await c.use("user")) as { id(): Promise<string | null> } | null;
    if (!user) return;
    const uid = await user.id();
    if (!uid) return;
    const col = db.collection(`data/users/${uid}`);
    const snap = await firstFresh(col.orderBy("at", "desc").limit(6));
    if (!snap) {
      cloud.note = "La sauvegarde en ligne ne répond pas pour l'instant ; ta partie reste gardée dans ce navigateur.";
      return;
    }
    for (const d of snap.docs) {
      const v = d.data();
      if (!v) continue;
      const at = Number(v.at ?? 0);
      const actions = Number(v.actions ?? 0);
      cloud.known.set(d.id, { at, actions });
      if (typeof v.data === "string") {
        try {
          cloud.games.push({ id: d.id, at, actions, g: load(v.data) });
        } catch {
          /* sauvegarde d'une autre version : ignorée */
        }
      }
    }
    cloud.col = col;
    cloud.ready = true;
    cloud.note = "Elle est aussi gardée en ligne, dans un espace privé de cette page que toi seul peux lire : tu peux la reprendre depuis un autre appareil.";
    if (!gs) offerCloudGames();
    void cloudSave();
  } catch {
    cloud.col = null;
    cloud.ready = false;
  }
}

function offerCloudGames(): void {
  const local = localLoad();
  const localId = local ? gameId(local) : "";
  let shown = 0;
  for (const c of cloud.games) {
    if (shown >= 3) break;
    if (c.id === localId && local && local.stats.actions >= c.actions) continue;
    showResume(c.g, "en ligne");
    shown++;
  }
}

async function prune(keep: string): Promise<void> {
  if (!cloud.col) return;
  const old = [...cloud.known.entries()].filter(([i]) => i !== keep).sort((x, y) => y[1].at - x[1].at).slice(4);
  for (const [i] of old) {
    try {
      await cloud.col.doc(i).delete();
      cloud.known.delete(i);
      cloud.games = cloud.games.filter((c) => c.id !== i);
    } catch {
      break;
    }
  }
}

async function cloudSave(): Promise<void> {
  if (!cloud.col || !cloud.ready || cloud.off || !gs) return;
  const g = gs;
  const id = gameId(g);
  const known = cloud.known.get(id);
  if (known && known.actions >= g.stats.actions) return;
  const key = `${id}:${g.day}:${g.phase}:${g.mode.kind}`;
  if (key === cloud.lastKey) return;
  if (cloud.busy) {
    cloud.again = true;
    return;
  }
  cloud.busy = true;
  cloud.lastKey = key;
  try {
    let data = compact(g);
    if (data.length > 200000) data = compact(g, 40);
    const at = Date.now();
    await cloud.col.doc(id).set({ v: g.version, at, actions: g.stats.actions, day: g.day, data });
    cloud.known.set(id, { at, actions: g.stats.actions });
    const i = cloud.games.findIndex((c) => c.id === id);
    const entry = { id, at, actions: g.stats.actions, g: JSON.parse(data) as GameState };
    if (i >= 0) cloud.games[i] = entry;
    else {
      cloud.games.unshift(entry);
      await prune(id);
    }
  } catch (e) {
    const code = (e as { code?: string } | null)?.code;
    if (code === "unavailable" || code === "resource_exhausted") cloud.lastKey = "";
    else {
      cloud.off = true;
      cloud.note = "La sauvegarde en ligne n'est pas disponible ici ; ta partie reste gardée dans ce navigateur.";
    }
  } finally {
    cloud.busy = false;
    if (cloud.again) {
      cloud.again = false;
      void cloudSave();
    }
  }
}

function persist(): void {
  localSave();
  void cloudSave();
}

// ---------------------------------------------------------------- écran de départ

function buildSetup(): void {
  const bg = $("f-bg");
  bg.textContent = "";
  BACKGROUNDS.forEach((b, i) => {
    const l = el("label", "choice");
    const r = el("input");
    r.type = "radio";
    r.name = "bg";
    r.value = b.id;
    if (i === 0) r.checked = true;
    const t = el("div");
    t.append(el("b", "", b.name), el("span", "", `${b.desc} ${b.perk}`));
    l.append(r, t);
    bg.append(l);
  });
  const br = $("f-branch");
  br.textContent = "";
  BRANCHES.forEach((b, i) => {
    const l = el("label", "choice");
    const r = el("input");
    r.type = "radio";
    r.name = "branch";
    r.value = b.id;
    if (i === 0) r.checked = true;
    const t = el("div");
    t.append(el("b", "", b.name), el("span", "", `${b.desc} ${b.perk} Le danger : ${b.danger.charAt(0).toLowerCase()}${b.danger.slice(1)}`));
    l.append(r, t);
    br.append(l);
  });
  const st = $("f-stand");
  st.textContent = "";
  PLAYABLE_STANDS.forEach((s, i) => {
    const l = el("label", "choice");
    const r = el("input");
    r.type = "radio";
    r.name = "stand";
    r.value = s.id;
    if (i === 0) r.checked = true;
    const t = el("div");
    t.append(el("b", "", `「${s.name}」 — ${s.song}`), el("span", "", s.desc));
    l.append(r, t);
    st.append(l);
  });
  $("setup").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const f = new FormData(ev.target as HTMLFormElement);
    const seedRaw = String(f.get("seed") ?? "").trim();
    const seed = seedRaw ? (/^\d+$/.test(seedRaw) ? Number(seedRaw) : seedRaw) : undefined;
    try {
      gs = newGame({
        seed,
        name: String(f.get("name") ?? "").trim() || "Gnocchi",
        sex: f.get("sex") === "f" ? "f" : "m",
        background: String(f.get("bg") ?? BACKGROUNDS[0].id),
        branch: String(f.get("branch") ?? BRANCHES[0].id),
        stand: String(f.get("stand") ?? PLAYABLE_STANDS[0].id),
      });
    } catch (e) {
      alertLine(String(e));
      return;
    }
    gameId(gs);
    enterGame();
  });
}

function showResume(g: GameState, where: string): void {
  const box = $("resume");
  const card = el("div", "card");
  const ended = g.mode.kind === "end";
  card.append(el("p", "", `${where === "en ligne" ? "Partie gardée en ligne" : "Partie en cours"} : ${g.player.name}, ${RANKS[g.player.rank]}, ${dateLabel(g.day)}${ended ? " (terminée)" : ""}.`));
  const b = el("button", "primary", ended ? "Relire cette partie" : "Reprendre");
  b.type = "button";
  b.addEventListener("click", () => {
    gs = g;
    enterGame();
  });
  card.append(b);
  box.append(card);
}

function enterGame(): void {
  $("start").hidden = true;
  $("game").hidden = false;
  $("b-carnet").hidden = false;
  $("b-org").hidden = false;
  $("b-save").hidden = false;
  render();
  persist();
}

function alertLine(t: string): void {
  const p = el("p", "loss", t);
  ($("game").hidden ? $("resume") : $("log")).append(p);
}

// ---------------------------------------------------------------- rendu

const RISK: Record<string, string> = { violation: "contraire au code", danger: "risqué", mortel: "mortel" };
const INLINE = new Set(["Aller à…", "Taxi", "Temps", "Menu"]);

function render(): void {
  if (!gs) return;
  renderStatus();
  renderLog();
  renderScene();
  renderActions();
}

function renderStatus(): void {
  const s = $("status");
  s.textContent = "";
  if (!gs) return;
  const b = el("b", "", V.statusLine(gs));
  s.append(b, document.createTextNode(` · ${V.daysLeft(gs)} jours avant le 1er juin`));
}

function logNode(e: LogEntry, cur: number): HTMLElement {
  const t = (e as LogEntry & { t?: number }).t ?? -1;
  let n: HTMLElement;
  if (e.kind === "title") n = el("h3", "", e.text);
  else if (e.kind === "beat") n = el("h4", "", e.text.replace(/^— | —$/g, ""));
  else if (e.kind === "say") {
    n = el("p", "say");
    n.append(el("b", "", e.who ?? ""), document.createTextNode(` : ${e.text}`));
  } else n = el("p", e.kind, e.text);
  if (t === cur) n.classList.add("new");
  else n.classList.add("old");
  return n;
}

function renderLog(): void {
  if (!gs) return;
  const box = $("log");
  box.textContent = "";
  const cur = gs.stats.actions;
  const list = gs.log.slice(-180);
  let first: HTMLElement | null = null;
  for (const e of list) {
    const n = logNode(e, cur);
    if (!first && n.classList.contains("new")) first = n;
    box.append(n);
  }
  const end = V.endingInfo(gs);
  if (end) {
    const card = el("div", "ending");
    card.append(el("h2", "", end.title));
    for (const l of V.summaryLines(gs)) card.append(el("p", "sys", l));
    box.append(card);
    first = card;
  }
  requestAnimationFrame(() => {
    box.scrollTop = first ? Math.max(0, first.offsetTop - box.offsetTop - 12) : box.scrollHeight;
  });
}

function renderScene(): void {
  const box = $("scene");
  box.textContent = "";
  if (!gs) return;
  const sc = V.sceneLines(gs);
  if (!sc) return;
  box.append(el("h2", "", sc.title), el("p", "place", sc.place));
  const ul = el("ul");
  for (const a of sc.actors) ul.append(el("li", "", a));
  box.append(ul);
  if (sc.intents.length) {
    const it = el("div", "intents");
    for (const i of sc.intents) it.append(el("div", "", i));
    box.append(it);
  }
}

function meta(o: Option): HTMLElement {
  const m = el("span", "m");
  const parts: (string | HTMLElement)[] = [];
  if (o.chance !== undefined) parts.push(`${Math.round(o.chance)} %`);
  if (o.risk && RISK[o.risk]) parts.push(el("span", "r", RISK[o.risk]));
  if (o.costsPhase) parts.push("prend le moment");
  if (o.disabled) parts.push(o.disabled);
  else if (o.hint) parts.push(o.hint);
  parts.forEach((p, i) => {
    if (i) m.append(document.createTextNode(" · "));
    m.append(p);
  });
  return m;
}

function renderActions(): void {
  const box = $("actions");
  box.textContent = "";
  keyMap = [];
  if (!gs) return;
  if (gs.mode.kind === "end") {
    const b = el("button", "primary", "Nouvelle partie");
    b.type = "button";
    b.addEventListener("click", restart);
    box.append(b);
    return;
  }
  const list = options(gs);
  const groups = new Map<string, Option[]>();
  for (const o of list) {
    if (!groups.has(o.group)) groups.set(o.group, []);
    groups.get(o.group)!.push(o);
  }
  for (const [name, opts] of groups) {
    const g = el("section", `group${INLINE.has(name) ? " inline" : ""}`);
    g.append(el("h2", "", name));
    const wrap = el("div", "acts");
    for (const o of opts) {
      const b = el("button", "act");
      b.type = "button";
      b.disabled = !!o.disabled;
      let k = "";
      if (!o.disabled && keyMap.length < 9) {
        keyMap.push(o.id);
        k = String(keyMap.length);
      }
      b.append(el("span", "k", k), el("span", "l", o.label));
      if (!INLINE.has(name) || o.disabled || o.chance !== undefined) b.append(meta(o));
      b.addEventListener("click", () => doAct(o.id));
      wrap.append(b);
    }
    g.append(wrap);
    box.append(g);
  }
}

function doAct(id: string): void {
  if (!gs) return;
  try {
    const r = act(gs, id);
    if (!r.ok) alertLine(r.error ?? "impossible");
  } catch (e) {
    console.error(e);
    alertLine(`Erreur du jeu : ${e instanceof Error ? e.message : String(e)}. Ta partie est sauvegardée avant cette action.`);
    return;
  }
  render();
  persist();
}

function restart(): void {
  gs = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* rien */
  }
  $("game").hidden = true;
  $("start").hidden = false;
  $("b-carnet").hidden = true;
  $("b-org").hidden = true;
  $("b-save").hidden = true;
  $("resume").textContent = "";
  $("status").textContent = "";
}

// ---------------------------------------------------------------- carnet

function section(title: string, lines: string[]): HTMLElement {
  const s = el("section");
  s.append(el("h3", "", title));
  const ul = el("ul");
  for (const l of lines) ul.append(el("li", "", l));
  s.append(ul);
  return s;
}

function openCarnet(): void {
  if (!gs) return;
  const body = $("carnet-body");
  body.textContent = "";
  body.append(section(`${gs.player.name}`, [V.healthLine(gs), V.attrLines(gs).join(" · "), V.backgroundLine(gs)]));
  const rep = el("section");
  rep.append(el("h3", "", "Réputation"));
  for (const r of V.repLines(gs)) {
    const row = el("div", `bar${r.danger ? " d" : ""}`);
    const track = el("div", "t");
    const fill = el("div", "f");
    if (r.min < 0) {
      const mid = 50;
      const w = (Math.abs(r.value) / (r.max - r.min)) * 100;
      fill.style.left = r.value >= 0 ? `${mid}%` : `${mid - w}%`;
      fill.style.width = `${w}%`;
    } else {
      fill.style.left = "0";
      fill.style.width = `${((r.value - r.min) / (r.max - r.min)) * 100}%`;
    }
    track.append(fill);
    row.append(el("span", "", r.name), track, el("span", "", String(r.value)), el("small", "", r.help));
    rep.append(row);
  }
  body.append(rep);
  body.append(section("Ce que voit le Boss", V.threatLines(gs)));
  body.append(section("Missions", V.jobLines(gs)));
  body.append(section("Ta bande", V.squadLines(gs)));
  body.append(section("Tes commerces", V.businessLines(gs)));
  body.append(section("Ce qu'on sait de toi", V.deedLines(gs)));
  body.append(section("Secrets que tu connais", V.secretLines(gs)));
  body.append(section("Où sont-ils en ce moment", V.whereLines(gs)));
  body.append(section("Ton Stand", V.standLines(gs)));
  ($("carnet") as HTMLDialogElement).showModal();
}

// ---------------------------------------------------------------- l'organigramme

function initials(name: string): string {
  const words = name.replace(/\(.*\)/, "").replace(/,.*/, "").split(/\s+/).filter((w) => /^[A-ZÀ-Ý]/.test(w));
  return (words.length >= 2 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? name).slice(0, 2)).toUpperCase();
}

function orgCard(c: V.OrgCard): HTMLElement {
  const card = el("div", `card lv${c.level}${c.status !== "vivant" ? " gone" : ""}${c.you ? " you" : ""}`);
  const face = el("div", "face", c.level === 2 ? initials(c.name) : "?");
  face.setAttribute("aria-hidden", "true");
  const txt = el("div", "who");
  txt.append(el("b", "", c.name));
  const meta = [c.role, c.status === "mort" ? "mort" : c.status === "disparu" ? "disparu" : ""].filter(Boolean).join(" · ");
  txt.append(el("span", "role", meta));
  if (c.stand) txt.append(el("span", "stand", `「${c.stand}」`));
  txt.append(el("span", "note", c.level === 2 ? c.note : `On t'en a parlé : ${c.note}`));
  card.append(face, txt);
  return card;
}

function orgNode(n: V.OrgNode): HTMLElement {
  const li = el("li");
  const box = el("div", "team");
  box.append(el("h3", "", n.name), el("p", "muted", n.desc));
  const grid = el("div", "cards");
  for (const c of n.cards) grid.append(orgCard(c));
  if (n.cards.length) box.append(grid);
  li.append(box);
  if (n.children.length) {
    const ul = el("ul");
    for (const c of n.children) ul.append(orgNode(c));
    li.append(ul);
  }
  return li;
}

function openOrg(): void {
  if (!gs) return;
  const body = $("org-body");
  body.textContent = "";
  const { known, total } = V.orgCount(gs);
  $("org-count").textContent = `${known} noms sur ${total} découverts. Ceux qu'on t'a seulement cités n'ont pas de visage ; parle aux gens (« Parle-moi de la famille ») pour en apprendre davantage.`;
  const ul = el("ul", "tree");
  for (const n of V.orgTree(gs)) ul.append(orgNode(n));
  body.append(ul);
  ($("org") as HTMLDialogElement).showModal();
}

// ---------------------------------------------------------------- boîte de sauvegarde

let newArmed = false;

function openSave(): void {
  $("save-where").textContent = `Ta partie est gardée dans ce navigateur à chaque action. ${cloud.note}`;
  $("copy-msg").textContent = "";
  $("load-msg").textContent = "";
  $("new-msg").textContent = "";
  newArmed = false;
  const box = $("cloud-games");
  box.textContent = "";
  const cur = gs ? gameId(gs) : "";
  const others = cloud.games.filter((c) => c.id !== cur);
  if (others.length) {
    box.append(el("p", "muted", "Tes autres parties gardées en ligne :"));
    for (const c of others) {
      const g = c.g;
      const row = el("p");
      const b = el("button", "", "Reprendre");
      b.type = "button";
      b.addEventListener("click", () => {
        gs = load(JSON.stringify(g));
        ($("savebox") as HTMLDialogElement).close();
        enterGame();
      });
      row.append(b, document.createTextNode(` ${g.player.name}, ${RANKS[g.player.rank]}, ${dateLabel(g.day)}${g.mode.kind === "end" ? " (terminée)" : ""}`));
      box.append(row);
    }
  }
  ($("savebox") as HTMLDialogElement).showModal();
}

function wireDialogs(): void {
  $("b-carnet").addEventListener("click", openCarnet);
  $("b-org").addEventListener("click", openOrg);
  $("b-save").addEventListener("click", openSave);
  $("b-copy").addEventListener("click", async () => {
    if (!gs) return;
    const code = toCode(compact(gs));
    try {
      await navigator.clipboard.writeText(code);
      $("copy-msg").textContent = "Copié. Colle-le où tu veux pour le garder.";
    } catch {
      ($("code-in") as HTMLTextAreaElement).value = code;
      $("copy-msg").textContent = "Copie refusée : le code est dans la zone ci-dessous, sélectionne-le.";
    }
  });
  $("b-load").addEventListener("click", () => {
    try {
      gs = fromCode(($("code-in") as HTMLTextAreaElement).value);
      ($("savebox") as HTMLDialogElement).close();
      enterGame();
    } catch (e) {
      $("load-msg").textContent = `Ce code ne marche pas (${e instanceof Error ? e.message : "illisible"}).`;
    }
  });
  $("b-new").addEventListener("click", () => {
    if (!newArmed) {
      newArmed = true;
      $("new-msg").textContent = cloud.ready && !cloud.off
        ? "La partie en cours restera dans tes parties en ligne. Clique encore pour confirmer."
        : "La partie en cours sera perdue (copie son code avant si tu veux y revenir). Clique encore pour confirmer.";
      return;
    }
    ($("savebox") as HTMLDialogElement).close();
    restart();
  });
}

// ---------------------------------------------------------------- clavier

function wireKeys(): void {
  document.addEventListener("keydown", (ev) => {
    if (!gs || $("game").hidden) return;
    if (document.querySelector("dialog[open]")) return;
    const t = ev.target as HTMLElement;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    if (ev.key >= "1" && ev.key <= "9") {
      const id = keyMap[Number(ev.key) - 1];
      if (id) {
        ev.preventDefault();
        doAct(id);
      }
    } else if (ev.key === "Escape" || ev.key === "Backspace") {
      if (options(gs).some((o) => o.id === "back" && !o.disabled)) {
        ev.preventDefault();
        doAct("back");
      }
    }
  });
}

// ---------------------------------------------------------------- démarrage

{
  buildSetup();
  wireDialogs();
  wireKeys();
  const local = localLoad();
  if (local) showResume(local, "ici");
  void initCloud();
}
