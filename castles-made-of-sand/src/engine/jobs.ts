// Les missions (incarichi, bible §5.11). Un modèle crée la mission ; la mission
// propose ses actions en ville, là où il faut être. Plusieurs approches, parfois un piège.

import { NPC } from "../content/npcs.ts";
import { addMoney, addRep } from "./rep.ts";
import { pick } from "./rng.ts";
import type { Choice, GameState, Job } from "./types.ts";
import { dateLabel, log, money, nid } from "./util.ts";
import { relNpc } from "./world.ts";

export interface JobTemplate {
  id: string;
  giver: string;
  minRank: number;
  maxRank?: number;
  weight: (gs: GameState) => number;
  create: (gs: GameState, job: Job) => void;
  actions: (gs: GameState, job: Job) => Choice[];
  onExpire?: (gs: GameState, job: Job) => void;
}

export const JOBS: Record<string, JobTemplate> = {};

export function registerJob(t: JobTemplate): void {
  JOBS[t.id] = t;
}

export function activeJobs(gs: GameState): Job[] {
  return gs.jobs.filter((j) => j.status === "attiva");
}

/** Les modèles qu'un donneur peut proposer maintenant. */
export function availableTemplates(gs: GameState, giver: string): JobTemplate[] {
  const rank = gs.player.rank;
  return Object.values(JOBS).filter((t) => {
    if (t.giver !== giver) return false;
    if (rank < t.minRank) return false;
    if (t.maxRank !== undefined && rank > t.maxRank) return false;
    if (gs.jobs.some((j) => j.template === t.id && j.status === "attiva")) return false;
    return t.weight(gs) > 0;
  });
}

export function createJob(gs: GameState, templateId: string, data: Record<string, string | number | boolean> = {}): Job {
  const t = JOBS[templateId];
  if (!t) throw new Error(`mission inconnue : ${templateId}`);
  const job: Job = {
    id: nid(gs, "j"),
    template: t.id,
    giver: t.giver,
    title: t.id,
    brief: "",
    district: "quartieri",
    deadline: gs.day + 4,
    reward: { money: 0, favore: 0, rispetto: 0 },
    status: "attiva",
    stage: 0,
    data: { ...data },
    offeredDay: gs.day,
  };
  t.create(gs, job);
  gs.jobs.push(job);
  log(gs, "sys", `Nouvelle mission : ${job.title}. ${job.brief} (avant ${dateLabel(job.deadline)})`);
  return job;
}

/** Propose une mission du donneur, au hasard pondéré. */
export function offerJob(gs: GameState, giver: string): Job | null {
  const list = availableTemplates(gs, giver);
  if (!list.length) return null;
  const weighted = list.flatMap((t) => Array(Math.max(1, Math.round(t.weight(gs)))).fill(t) as JobTemplate[]);
  const t = pick(gs, weighted);
  return createJob(gs, t.id);
}

export function completeJob(gs: GameState, job: Job, quality = 1, note = ""): void {
  if (job.status !== "attiva") return;
  job.status = "riuscita";
  gs.player.jobsDone += 1;
  const giver = NPC[job.giver]?.short ?? job.giver;
  log(gs, "gain", `Mission réussie : ${job.title}.${note ? ` ${note}` : ""}`);
  if (job.reward.money) addMoney(gs, Math.round(job.reward.money * quality), `la part que te donne ${giver}`);
  if (job.reward.favore) addRep(gs, "favore", Math.round(job.reward.favore * quality), "un travail bien fait");
  if (job.reward.rispetto) addRep(gs, "rispetto", Math.round(job.reward.rispetto * quality), "");
  relNpc(gs, job.giver, 5);
}

export function failJob(gs: GameState, job: Job, why: string): void {
  if (job.status !== "attiva") return;
  job.status = "fallita";
  log(gs, "loss", `Mission ratée : ${job.title}. ${why}`);
  addRep(gs, "favore", -4, "un travail raté");
  relNpc(gs, job.giver, -6);
}

export function abandonJob(gs: GameState, job: Job): void {
  if (job.status !== "attiva") return;
  job.status = "rifiutata";
  log(gs, "loss", `Tu laisses tomber : ${job.title}.`);
  addRep(gs, "favore", -3, "une mission abandonnée");
  relNpc(gs, job.giver, -5);
}

export function checkDeadlines(gs: GameState): void {
  for (const j of activeJobs(gs)) {
    if (gs.day > j.deadline) {
      const t = JOBS[j.template];
      if (t?.onExpire) t.onExpire(gs, j);
      if (j.status === "attiva") {
        j.status = "scaduta";
        log(gs, "loss", `Trop tard : ${j.title}.`);
        addRep(gs, "favore", -4, "une mission laissée en plan");
        relNpc(gs, j.giver, -6);
      }
    }
  }
}

export function jobActions(gs: GameState): Choice[] {
  const out: Choice[] = [];
  for (const j of activeJobs(gs)) {
    const t = JOBS[j.template];
    if (!t) continue;
    out.push(...t.actions(gs, j));
  }
  return out;
}

export function jobById(gs: GameState, id: string): Job | undefined {
  return gs.jobs.find((j) => j.id === id);
}

export { money };
