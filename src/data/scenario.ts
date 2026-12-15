import { DAY } from '../lib/time';

export type Source = 'web' | 'phone' | 'review';

export interface Entry {
  id: string;
  description: string;
  client: string;
  start: number;
  /** null while the timer is running */
  end: number | null;
  source: Source;
  /** short provenance label shown after a fix, e.g. "merged" */
  note?: string;
}

export interface PlanBlock {
  id: string;
  title: string;
  client: string;
  start: number;
  end: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: number;
  end: number;
}

export const YESTERDAY = 0;
export const TODAY = 1;

/** Simulated "now" when the prototype loads: Tue 09:12. */
export const NOW_START = DAY + 9 * 60 + 12;

export const CLIENT = 'Lumen Studio';

export const initialEntries: Entry[] = [
  { id: 'e1', description: 'Design review', client: CLIENT, start: 13 * 60, end: 14 * 60 + 10, source: 'web' },
  { id: 'e2', description: 'Design review', client: CLIENT, start: 13 * 60 + 50, end: 14 * 60 + 30, source: 'phone' },
  { id: 'e3', description: 'Client call', client: CLIENT, start: 16 * 60 + 30, end: null, source: 'phone' },
];

export const planBlocks: PlanBlock[] = [
  { id: 'p1', title: 'Client work', client: CLIENT, start: 13 * 60, end: 15 * 60 },
  { id: 'p2', title: 'Client work', client: CLIENT, start: 15 * 60, end: 17 * 60 },
  { id: 'p3', title: 'Onboarding deck', client: CLIENT, start: DAY + 10 * 60, end: DAY + 12 * 60 },
];

export const calendarEvents: CalendarEvent[] = [
  { id: 'c1', title: 'Call with Lumen Studio', start: 16 * 60 + 30, end: 17 * 60 },
];
