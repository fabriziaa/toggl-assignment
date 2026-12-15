import type { Entry } from '../data/scenario';
import type { Change } from '../store';
import type { GapIssue, OverlapIssue, RunawayIssue } from './issues';
import { fmtClock, fmtDur } from './time';

type FixInput = Omit<Change, 'id' | 'device'>;

export const basisPhrase = (issue: RunawayIssue) =>
  issue.basis === 'event'
    ? 'when your call ended'
    : issue.basis === 'plan'
      ? 'the end of your planned block'
      : 'an hour after it started';

export function stopFix(issue: RunawayIssue, entries: Entry[], end: number): FixInput | null {
  const entry = entries.find((e) => e.id === issue.entryId);
  if (!entry) return null;
  const suggested = end === issue.suggestedEnd;
  return {
    issue,
    label: `Timer stopped at ${fmtClock(end)}`,
    detail: `${suggested ? basisPhrase(issue) + ', ' : ''}was ${fmtDur(issue.end - issue.start)}`,
    before: [entry],
    after: [{ ...entry, end, note: `stopped at ${fmtClock(end)}` }],
  };
}

export function mergeFix(issue: OverlapIssue, entries: Entry[]): FixInput | null {
  const a = entries.find((e) => e.id === issue.aId);
  const b = entries.find((e) => e.id === issue.bId);
  if (!a || !b || a.end === null || b.end === null) return null;
  const start = Math.min(a.start, b.start);
  const end = Math.max(a.end, b.end);
  return {
    issue,
    label: 'Two logs merged',
    detail: `${fmtClock(start)}–${fmtClock(end)}, no more double billing`,
    before: [a, b],
    after: [{ ...a, id: `${a.id}+${b.id}`, start, end, note: 'merged' }],
  };
}

export function trimFix(issue: OverlapIssue, entries: Entry[]): FixInput | null {
  const a = entries.find((e) => e.id === issue.aId);
  const b = entries.find((e) => e.id === issue.bId);
  if (!a || !b || a.end === null || b.end === null) return null;
  const [first, second] = a.start <= b.start ? [a, b] : [b, a];
  if (first.end === null || second.end === null || second.end <= first.end) return null;
  return {
    issue,
    label: 'Second log trimmed',
    detail: `now ${fmtClock(first.end)}–${fmtClock(second.end)}`,
    before: [second],
    after: [{ ...second, start: first.end, note: 'trimmed' }],
  };
}

export function fillFix(issue: GapIssue, start: number, end: number): FixInput {
  const whole = start === issue.start && end === issue.end;
  return {
    issue,
    label: `${fmtClock(start)}–${fmtClock(end)} added`,
    detail: whole ? 'from your answer, marked "added in review"' : 'part of the gap, from your answer',
    before: [],
    after: [
      {
        id: `g${start}-${end}`,
        description: issue.planTitle,
        client: issue.client,
        start,
        end,
        source: 'review',
        note: 'added in review',
      },
    ],
  };
}
