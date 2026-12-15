import type { GameState, LogEntry, Phase, Sex } from "./types.ts";

export const PHASES = ["Mattina", "Pomeriggio", "Sera", "Notte"] as const;
export const PHASES_FR = ["le matin", "l'après-midi", "le soir", "la nuit"] as const;
const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

/** Jour 1 = lundi 4 mars 2002. Le jour 90 est le samedi 1er juin 2002. */
export const LAST_DAY = 90;

export function clamp(n: number, lo: number, hi: number): number {
  if (Number.isNaN(n)) return lo;
  return n < lo ? lo : n > hi ? hi : n;
}

export function round(n: number): number {
  return Math.round(n);
}

export function dateOf(day: number): Date {
  return new Date(Date.UTC(2002, 2, 3 + day));
}

export function weekday(day: number): number {
  return (day - 1) % 7; // 0 = lundi … 6 = dimanche
}

export function isSunday(day: number): boolean {
  return weekday(day) === 6;
}

export function weekOf(day: number): number {
  return Math.floor((day - 1) / 7) + 1;
}

export function dateLabel(day: number): string {
  const d = dateOf(day);
  const n = d.getUTCDate();
  return `${JOURS[weekday(day)]} ${n === 1 ? "1er" : n} ${MOIS[d.getUTCMonth()]} 2002`;
}

export function shortDate(day: number): string {
  const d = dateOf(day);
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

/** Le soleil brille le matin et l'après-midi. */
export function isDaylight(phase: Phase): boolean {
  return phase === 0 || phase === 1;
}

export function money(n: number): string {
  const v = Math.round(n);
  const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return `${v < 0 ? "−" : ""}${s} €`;
}

export function signed(n: number): string {
  const v = Math.round(n);
  return v > 0 ? `+${v}` : v < 0 ? `−${Math.abs(v)}` : "0";
}

/** Accord simple : g(sex, "seul", "seule"). */
export function g(sex: Sex, m: string, f: string): string {
  return sex === "f" ? f : m;
}

export function cap(s: string): string {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

export function listFr(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
}

export function nid(gs: GameState, prefix: string): string {
  gs.idc += 1;
  return `${prefix}${gs.idc.toString(36)}`;
}

export const LOG_MAX = 600;

export function log(gs: GameState, kind: LogEntry["kind"], text: string, who?: string): void {
  const e: LogEntry = { day: gs.day, phase: gs.phase, kind, text };
  if (who) e.who = who;
  (e as LogEntry & { t: number }).t = gs.stats.actions;
  gs.log.push(e);
  if (gs.log.length > LOG_MAX) gs.log.splice(0, gs.log.length - LOG_MAX);
}

export const narr = (gs: GameState, text: string): void => log(gs, "narr", text);
export const sys = (gs: GameState, text: string): void => log(gs, "sys", text);
export const warn = (gs: GameState, text: string): void => log(gs, "warn", text);
export const gain = (gs: GameState, text: string): void => log(gs, "gain", text);
export const loss = (gs: GameState, text: string): void => log(gs, "loss", text);
export const say = (gs: GameState, who: string, text: string): void => log(gs, "say", text, who);

export function pctLabel(p: number): string {
  return `${Math.round(clamp(p, 0, 100))} %`;
}

/** Probabilité bornée entre 5 et 95 %, comme toutes les chances affichées au joueur. */
export function bound(p: number): number {
  return clamp(Math.round(p), 5, 95);
}

export function sum(ns: number[]): number {
  let s = 0;
  for (const n of ns) s += n;
  return s;
}

export function uniq<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

export function addUnique(arr: string[], v: string): boolean {
  if (arr.includes(v)) return false;
  arr.push(v);
  return true;
}

export function remove<T>(arr: T[], v: T): void {
  const i = arr.indexOf(v);
  if (i >= 0) arr.splice(i, 1);
}
