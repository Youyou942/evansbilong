// Les événements : une situation, un texte, des choix. Ils sont mis en file et
// présentés au joueur dès qu'il est libre (en ville, entre deux scènes).

import type { Choice, GameState, Option, Phase } from "./types.ts";
import { log, narr } from "./util.ts";

export interface EventChoice {
  id: string;
  label: string;
  hint?: string;
  chance?: number;
  risk?: Option["risk"];
  disabled?: string;
  run: (gs: GameState, data: Record<string, string | number | boolean>) => void;
}

export interface EventDef {
  id: string;
  title: string | ((gs: GameState, data: Record<string, string | number | boolean>) => string);
  text: (gs: GameState, data: Record<string, string | number | boolean>) => string;
  choices: (gs: GameState, data: Record<string, string | number | boolean>) => EventChoice[];
  /** Déclenchement automatique, testé au début de chaque moment de la journée. */
  when?: (gs: GameState) => boolean;
  once?: boolean;
  phases?: Phase[];
}

export const EVENTS: Record<string, EventDef> = {};

export function registerEvent(def: EventDef): void {
  EVENTS[def.id] = def;
}

export function pushEvent(gs: GameState, id: string, data: Record<string, string | number | boolean> = {}): void {
  if (!EVENTS[id]) throw new Error(`événement inconnu : ${id}`);
  if (gs.mode.kind === "end") return;
  gs.events.push({ id, data });
}

export function hasPending(gs: GameState, id: string): boolean {
  return gs.events.some((e) => e.id === id);
}

/** Déclenche les événements dont la condition est remplie. */
export function checkTriggers(gs: GameState): void {
  for (const def of Object.values(EVENTS)) {
    if (!def.when) continue;
    if (def.once && gs.firedEvents[def.id] !== undefined) continue;
    if (def.phases && !def.phases.includes(gs.phase)) continue;
    if (hasPending(gs, def.id)) continue;
    let ok = false;
    try {
      ok = def.when(gs);
    } catch {
      ok = false;
    }
    if (ok) {
      gs.firedEvents[def.id] = gs.day;
      gs.events.push({ id: def.id, data: {} });
    }
  }
}

/** Présente l'événement en tête de file. */
export function openEvent(gs: GameState): void {
  const e = gs.events[0];
  if (!e) return;
  const def = EVENTS[e.id];
  if (!def) {
    gs.events.shift();
    return;
  }
  gs.mode = { kind: "event" };
  if (!e.data._shown) {
    e.data._shown = true;
    gs.firedEvents[def.id] = gs.firedEvents[def.id] ?? gs.day;
    const title = typeof def.title === "function" ? def.title(gs, e.data) : def.title;
    log(gs, "beat", `— ${title} —`);
    narr(gs, def.text(gs, e.data));
  }
}

export function eventOptions(gs: GameState): Choice[] {
  const e = gs.events[0];
  if (!e) return [];
  const def = EVENTS[e.id];
  if (!def) return [];
  const list = def.choices(gs, e.data);
  const out: Choice[] = list.map((c) => ({
    id: `ev:${c.id}`,
    label: c.label,
    group: "Choix",
    hint: c.hint,
    chance: c.chance,
    risk: c.risk,
    disabled: c.disabled,
    run: () => {
      const cur = gs.events.shift();
      if (gs.mode.kind === "event") gs.mode = { kind: "city" };
      c.run(gs, cur?.data ?? {});
    },
  }));
  if (!out.some((o) => !o.disabled)) {
    out.push({
      id: "ev:continuer",
      label: "Continuer",
      group: "Choix",
      run: () => {
        gs.events.shift();
        if (gs.mode.kind === "event") gs.mode = { kind: "city" };
      },
    });
  }
  return out;
}
