import type { RunawayIssue } from '../lib/issues';
import { liveIssues, useStore } from '../store';

/** The running timer that has run too long, if any (drives the stop/start catch). */
export function useRunawayTimer(now: number): RunawayIssue | null {
  const entries = useStore((s) => s.entries);
  const dismissed = useStore((s) => s.dismissed);
  const running = entries.find((e) => e.end === null);
  if (!running) return null;
  const issue = liveIssues(entries, dismissed, now).find(
    (i): i is RunawayIssue => i.kind === 'runaway' && i.entryId === running.id,
  );
  return issue ?? null;
}
