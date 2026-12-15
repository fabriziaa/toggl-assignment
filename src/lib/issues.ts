import type { CalendarEvent, Entry, PlanBlock } from '../data/scenario';
import { DAY, dayOf } from './time';

/** Minutes past the expected end before a running timer is flagged. */
const RUNAWAY_GRACE = 30;
/** Overlaps shorter than this are ignored. */
const OVERLAP_MIN = 1;
/** Unlogged stretches inside planned time shorter than this are ignored. */
const GAP_MIN = 30;

export type RunawayIssue = {
  kind: 'runaway';
  id: string;
  entryId: string;
  start: number;
  end: number;
  running: boolean;
  suggestedEnd: number;
  basis: 'event' | 'plan' | 'default';
  basisTitle?: string;
};

export type OverlapIssue = {
  kind: 'overlap';
  id: string;
  aId: string;
  bId: string;
  start: number;
  end: number;
  sameWork: boolean;
};

export type GapIssue = {
  kind: 'gap';
  id: string;
  start: number;
  end: number;
  planTitle: string;
  client: string;
};

export type Issue = RunawayIssue | OverlapIssue | GapIssue;

export const KIND_ORDER: Record<Issue['kind'], number> = { runaway: 0, overlap: 1, gap: 2 };

export const effectiveEnd = (e: Entry, now: number) => e.end ?? now;

export const entriesOnDay = (entries: Entry[], day: number) =>
  entries.filter((e) => dayOf(e.start) === day).sort((a, b) => a.start - b.start);

/** Where the entry was expected to end: a calendar event it belongs to, else its planned block. */
export function expectedEnd(e: Entry, plan: PlanBlock[], events: CalendarEvent[]) {
  const event = events.find((ev) => ev.start <= e.start + 15 && ev.end > e.start);
  if (event) return { end: event.end, basis: 'event' as const, title: event.title };
  const block = plan.find((p) => p.start <= e.start && p.end > e.start);
  if (block) return { end: block.end, basis: 'plan' as const, title: block.title };
  return { end: e.start + 60, basis: 'default' as const, title: undefined };
}

function mergeIntervals(list: Array<[number, number]>) {
  const sorted = [...list].sort((a, b) => a[0] - b[0]);
  const out: Array<[number, number]> = [];
  for (const [s, e] of sorted) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else out.push([s, e]);
  }
  return out;
}

export function detectIssues(
  entries: Entry[],
  plan: PlanBlock[],
  events: CalendarEvent[],
  now: number,
  day: number,
): Issue[] {
  const dayEntries = entriesOnDay(entries, day);
  const dayStart = day * DAY;
  const dayEnd = dayStart + DAY;
  const issues: Issue[] = [];

  for (const e of dayEntries) {
    const end = effectiveEnd(e, now);
    const expected = expectedEnd(e, plan, events);
    const crossesMidnight = dayOf(end - 0.001) > dayOf(e.start);
    if (end > expected.end + RUNAWAY_GRACE && (e.end === null || crossesMidnight)) {
      issues.push({
        kind: 'runaway',
        id: `runaway:${e.id}`,
        entryId: e.id,
        start: e.start,
        end,
        running: e.end === null,
        suggestedEnd: expected.end,
        basis: expected.basis,
        basisTitle: expected.title,
      });
    }
  }

  for (let i = 0; i < dayEntries.length; i++) {
    for (let j = i + 1; j < dayEntries.length; j++) {
      const a = dayEntries[i];
      const b = dayEntries[j];
      const start = Math.max(a.start, b.start);
      const end = Math.min(effectiveEnd(a, now), effectiveEnd(b, now));
      if (end - start > OVERLAP_MIN) {
        issues.push({
          kind: 'overlap',
          id: `overlap:${a.id}:${b.id}`,
          aId: a.id,
          bId: b.id,
          start,
          end,
          sameWork: a.description === b.description && a.client === b.client,
        });
      }
    }
  }

  const dayPlan = plan.filter((p) => p.start >= dayStart && p.start < dayEnd);
  const planned = mergeIntervals(dayPlan.map((p) => [p.start, p.end]));
  const covered = mergeIntervals(dayEntries.map((e) => [e.start, effectiveEnd(e, now)]));
  for (const [ps, pe] of planned) {
    let cursor = ps;
    for (const [cs, ce] of covered) {
      if (ce <= cursor || cs >= pe) continue;
      if (cs > cursor && cs - cursor >= GAP_MIN) pushGap(cursor, cs);
      cursor = Math.max(cursor, ce);
    }
    if (pe - cursor >= GAP_MIN) pushGap(cursor, pe);
  }

  function pushGap(start: number, end: number) {
    const block = dayPlan.find((p) => p.start <= start && p.end > start) ?? dayPlan[0];
    issues.push({
      kind: 'gap',
      id: `gap:${start}-${end}`,
      start,
      end,
      planTitle: block?.title ?? 'Work',
      client: block?.client ?? '',
    });
  }

  return issues.sort((x, y) => KIND_ORDER[x.kind] - KIND_ORDER[y.kind] || x.start - y.start);
}

/** Sum of entry durations for a day; overlaps are counted twice, as billing would. */
export function dayTotal(entries: Entry[], day: number, now: number) {
  return entriesOnDay(entries, day).reduce((sum, e) => sum + (effectiveEnd(e, now) - e.start), 0);
}

/** Minutes counted more than once on a day. */
export function doubleCounted(entries: Entry[], day: number, now: number) {
  const list = entriesOnDay(entries, day);
  const union = mergeIntervals(list.map((e) => [e.start, effectiveEnd(e, now)])).reduce(
    (sum, [s, e]) => sum + (e - s),
    0,
  );
  return dayTotal(entries, day, now) - union;
}

export function plannedTotal(plan: PlanBlock[], day: number) {
  return plan.filter((p) => dayOf(p.start) === day).reduce((sum, p) => sum + (p.end - p.start), 0);
}

export function issueSummary(issues: Issue[]) {
  const parts: string[] = [];
  const runaway = issues.filter((i) => i.kind === 'runaway') as RunawayIssue[];
  const overlaps = issues.filter((i) => i.kind === 'overlap');
  const gaps = issues.filter((i) => i.kind === 'gap');
  if (runaway.length) {
    const stillRunning = runaway.some((i) => i.running);
    parts.push(stillRunning ? `${runaway.length} timer still running` : `${runaway.length} timer ran too long`);
  }
  if (overlaps.length) parts.push(`${overlaps.length} overlap${overlaps.length > 1 ? 's' : ''}`);
  if (gaps.length) {
    const mins = gaps.reduce((s, g) => s + (g.end - g.start), 0);
    parts.push(`${mins % 60 === 0 ? `${mins / 60}h` : `${Math.round(mins)}m`} unlogged`);
  }
  return parts;
}
