import { useEffect, useState } from 'react';
import { create } from 'zustand';
import {
  CLIENT,
  NOW_START,
  YESTERDAY,
  calendarEvents,
  initialEntries,
  planBlocks,
  type Entry,
} from './data/scenario';
import { detectIssues, KIND_ORDER, type Issue } from './lib/issues';

export type WebView = 'calendar' | 'review' | 'done';
export type Device = 'web' | 'phone';

/** One applied fix: the entries it replaced and the entries it put in their place. */
export interface Change {
  id: string;
  issue: Issue;
  label: string;
  detail: string;
  before: Entry[];
  after: Entry[];
  device: Device;
}

export interface SyncNotice {
  at: number;
  message: string;
}

/** Entries to show as a preview on the review timeline before a fix is applied. */
export interface Preview {
  remove: string[];
  add: Entry[];
}

interface State {
  baseline: number;
  entries: Entry[];
  changes: Change[];
  dismissed: Issue[];
  skipped: string[];
  view: WebView;
  activeIssueId: string | null;
  bannerDismissed: boolean;
  nudgeOn: boolean;
  phoneSync: SyncNotice | null;
  preview: Preview | null;
  seq: number;
}

interface Actions {
  applyFix: (input: Omit<Change, 'id'>) => void;
  undoChange: (changeId: string) => void;
  undoAll: () => void;
  dismissIssue: (issue: Issue) => void;
  restoreIssue: (issueId: string) => void;
  skipIssue: (issueId: string) => void;
  setActiveIssue: (issueId: string | null) => void;
  setView: (view: WebView) => void;
  dismissBanner: () => void;
  setNudge: (on: boolean) => void;
  setPreview: (preview: Preview | null) => void;
  startTimer: (description: string, now: number) => void;
  stopTimer: (entryId: string, end: number, device: Device) => void;
  reset: () => void;
}

const initialState = (): State => ({
  baseline: Date.now(),
  entries: initialEntries.map((e) => ({ ...e })),
  changes: [],
  dismissed: [],
  skipped: [],
  view: 'calendar',
  activeIssueId: null,
  bannerDismissed: false,
  nudgeOn: false,
  phoneSync: null,
  preview: null,
  seq: 1,
});

const replaceEntries = (entries: Entry[], remove: Entry[], add: Entry[]) => {
  const ids = new Set(remove.map((e) => e.id));
  return [...entries.filter((e) => !ids.has(e.id)), ...add].sort((a, b) => a.start - b.start);
};

export const useStore = create<State & Actions>((set, get) => ({
  ...initialState(),

  applyFix: (input) =>
    set((s) => {
      const change: Change = { ...input, id: `c${s.seq}` };
      return {
        seq: s.seq + 1,
        entries: replaceEntries(s.entries, input.before, input.after),
        changes: [...s.changes, change],
        skipped: s.skipped.filter((id) => id !== input.issue.id),
        activeIssueId: null,
        preview: null,
        phoneSync:
          input.device === 'web' ? { at: Date.now(), message: input.label } : s.phoneSync,
      };
    }),

  undoChange: (changeId) =>
    set((s) => {
      const change = s.changes.find((c) => c.id === changeId);
      if (!change) return s;
      return {
        entries: replaceEntries(s.entries, change.after, change.before),
        changes: s.changes.filter((c) => c.id !== changeId),
        dismissed: s.dismissed.filter((i) => i.id !== change.issue.id),
        activeIssueId: change.issue.id,
        preview: null,
        phoneSync: { at: Date.now(), message: `Undone on web: ${change.label}` },
      };
    }),

  undoAll: () => {
    const { changes } = get();
    for (const c of [...changes].reverse()) get().undoChange(c.id);
    set({ dismissed: [], skipped: [], activeIssueId: null });
  },

  dismissIssue: (issue) =>
    set((s) => ({
      dismissed: [...s.dismissed.filter((i) => i.id !== issue.id), issue],
      skipped: s.skipped.filter((id) => id !== issue.id),
      activeIssueId: null,
      preview: null,
    })),

  restoreIssue: (issueId) =>
    set((s) => ({ dismissed: s.dismissed.filter((i) => i.id !== issueId), activeIssueId: issueId })),

  skipIssue: (issueId) =>
    set((s) => ({ skipped: [...new Set([...s.skipped, issueId])], activeIssueId: null, preview: null })),

  setActiveIssue: (issueId) => set({ activeIssueId: issueId, preview: null }),
  setView: (view) => set({ view, preview: null, activeIssueId: null }),
  dismissBanner: () => set({ bannerDismissed: true }),
  setNudge: (on) => set({ nudgeOn: on }),
  setPreview: (preview) => set({ preview }),

  startTimer: (description, now) =>
    set((s) => ({
      seq: s.seq + 1,
      entries: [
        ...s.entries,
        { id: `n${s.seq}`, description, client: CLIENT, start: now, end: null, source: 'web' },
      ],
    })),

  stopTimer: (entryId, end, device) =>
    set((s) => ({
      entries: s.entries.map((e) => (e.id === entryId ? { ...e, end } : e)),
      phoneSync: device === 'web' ? { at: Date.now(), message: 'Timer stopped on web' } : s.phoneSync,
    })),

  reset: () => set(initialState()),
}));

/** Simulated clock in scenario minutes, ticking in real time from Tue 09:12. */
export function useNow(intervalMs = 1000) {
  const baseline = useStore((s) => s.baseline);
  const [real, setReal] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setReal(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return NOW_START + (Math.max(real, baseline) - baseline) / 60000;
}

export const toSimTime = (realMs: number, baseline: number) => NOW_START + (realMs - baseline) / 60000;

export type ReviewStatus = 'open' | 'skipped' | 'fixed' | 'dismissed';

export interface ReviewItem {
  issue: Issue;
  status: ReviewStatus;
  change?: Change;
}

/** Open issues for a day after removing the ones the user marked as right. */
export function liveIssues(entries: Entry[], dismissed: Issue[], now: number, day = YESTERDAY) {
  const hidden = new Set(dismissed.map((i) => i.id));
  return detectIssues(entries, planBlocks, calendarEvents, now, day).filter((i) => !hidden.has(i.id));
}

/** Everything the review shows: fixed, marked right, skipped and open issues, in fix order. */
export function reviewItems(state: State, now: number): ReviewItem[] {
  const open = liveIssues(state.entries, state.dismissed, now);
  // An issue that was fixed and then confirmed (e.g. stopped now) shows once, as fixed.
  const fixedIds = new Set(state.changes.map((c) => c.issue.id));
  const items: ReviewItem[] = [
    ...state.changes
      .filter((c) => c.issue.start < 1440)
      .map((c) => ({ issue: c.issue, status: 'fixed' as const, change: c })),
    ...state.dismissed.filter((i) => !fixedIds.has(i.id)).map((issue) => ({ issue, status: 'dismissed' as const })),
    ...open.map((issue) => ({
      issue,
      status: state.skipped.includes(issue.id) ? ('skipped' as const) : ('open' as const),
    })),
  ];
  return items.sort(
    (a, b) => KIND_ORDER[a.issue.kind] - KIND_ORDER[b.issue.kind] || a.issue.start - b.issue.start,
  );
}
