// La façade : créer une partie, lister ce qu'on peut faire, agir, sauvegarder.
// Toute interface (terminal, page, bots de test) passe par ici et nulle part ailleurs.

import "../content/index.ts";
import { cityOptions } from "./city.ts";
import { eventOptions, openEvent } from "./events.ts";
import { closeScene, sceneOptions } from "./scene.ts";
import { migrate, newGame as createState, SAVE_VERSION, type Setup } from "./state.ts";
import { advancePhase, phaseStart, sleeping } from "./time.ts";
import type { Choice, GameState, Option } from "./types.ts";
import { log } from "./util.ts";

export type { Setup };

export function newGame(setup: Setup): GameState {
  const gs = createState(setup);
  log(gs, "title", "CASTLES MADE OF SAND");
  log(gs, "sys", "Naples, mars 2002. Chaque activité prend un moment de la journée (matin, après-midi, soir, nuit) ; se déplacer et parler sont gratuits. Les chances sont toujours affichées. Ce que tu fais se saura — ou pas.");
  phaseStart(gs);
  settle(gs);
  return gs;
}

/** Les choix possibles maintenant, selon le mode. */
export function choices(gs: GameState): Choice[] {
  switch (gs.mode.kind) {
    case "end": return [];
    case "event": return eventOptions(gs);
    case "scene": return sceneOptions(gs);
    default: return cityOptions(gs);
  }
}

/** Les mêmes, sans leurs effets : ce que voit une interface. */
export function options(gs: GameState): Option[] {
  return choices(gs).map(({ run: _run, ...o }) => o);
}

export interface ActResult {
  ok: boolean;
  error?: string;
}

export function act(gs: GameState, id: string): ActResult {
  if (gs.mode.kind === "end") return { ok: false, error: "la partie est terminée" };
  const list = choices(gs);
  const c = list.find((o) => o.id === id);
  if (!c) return { ok: false, error: `action inconnue : ${id}` };
  if (c.disabled) return { ok: false, error: c.disabled };
  gs.stats.actions += 1;
  gs.history.push(id);
  if (gs.history.length > 300) gs.history.splice(0, gs.history.length - 300);
  c.run();
  settle(gs);
  return { ok: true };
}

/** Après chaque action : ouvrir les événements en attente, faire passer le temps. */
export function settle(gs: GameState): void {
  for (let guard = 0; guard < 200; guard++) {
    if (gs.mode.kind === "end") return;
    if (gs.scene && gs.scene.over) closeScene(gs);
    if (gs.mode.kind === "scene") {
      if (gs.scene) return;
      gs.mode = { kind: "city" };
    }
    if (gs.events.length) {
      openEvent(gs);
      if (gs.mode.kind === "event") return;
      continue;
    }
    if (gs.mode.kind === "event") gs.mode = { kind: "city" };
    if (gs.spend) {
      gs.menu = null;
      advancePhase(gs);
      continue;
    }
    if (sleeping(gs)) {
      gs.spend = true;
      continue;
    }
    return;
  }
  throw new Error("settle : boucle sans fin");
}

// ---------------------------------------------------------------- sauvegarde

export function save(gs: GameState): string {
  return JSON.stringify(gs);
}

export function load(json: string): GameState {
  const gs = JSON.parse(json) as GameState;
  if (!gs || typeof gs !== "object" || gs.version !== SAVE_VERSION) throw new Error("sauvegarde incompatible");
  migrate(gs);
  return gs;
}
