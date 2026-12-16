import type { Entry } from '../data/scenario';
import { effectiveEnd } from './issues';

export interface Placed {
  entry: Entry;
  lane: number;
  lanes: number;
}

/** Side-by-side lanes for overlapping entries, like a calendar day view. */
export function placeInLanes(entries: Entry[], now: number): Placed[] {
  const sorted = [...entries].sort((a, b) => a.start - b.start);
  const out: Placed[] = [];
  let cluster: Placed[] = [];
  let clusterEnd = -Infinity;
  let laneEnds: number[] = [];

  const flush = () => {
    const lanes = Math.max(1, laneEnds.length);
    for (const p of cluster) out.push({ ...p, lanes });
    cluster = [];
    laneEnds = [];
  };

  for (const entry of sorted) {
    const end = effectiveEnd(entry, now);
    if (entry.start >= clusterEnd) flush();
    let lane = laneEnds.findIndex((le) => le <= entry.start);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    cluster.push({ entry, lane, lanes: 1 });
    clusterEnd = Math.max(clusterEnd, end);
  }
  flush();
  return out;
}

/**
 * Overlapping entries cascade like Google Calendar: each later lane starts further in
 * and is drawn on top, instead of splitting the column into narrow strips.
 * Returns the offset and width as fractions of the column.
 */
export function cascade(lane: number, lanes: number): { offset: number; width: number } {
  const step = lanes > 1 ? 0.4 / (lanes - 1) : 0;
  const offset = lane * step;
  return { offset, width: 1 - offset };
}
