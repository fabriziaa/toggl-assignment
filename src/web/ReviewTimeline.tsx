import { Group, Text } from '@mantine/core';
import { IconBrandGoogle, IconCalendar, IconClockHour4 } from '@tabler/icons-react';
import { calendarEvents, planBlocks, YESTERDAY, type Entry } from '../data/scenario';
import { effectiveEnd, entriesOnDay, type Issue } from '../lib/issues';
import { cascade, placeInLanes } from '../lib/layout';
import { DAY, fmtClock, fmtDur } from '../lib/time';
import type { Preview } from '../store';

const START = 12 * 60;
const END = 18 * 60;
const HOUR_PX = 66;
const y = (m: number) => ((Math.min(Math.max(m, START), END) - START) / 60) * HOUR_PX;
const HEIGHT = y(END);

// Logged on the left, planned on the right, as in Toggl's split calendar view.
const LOG_LEFT = 52;
const LOG_W = 195;
const PLAN_LEFT = LOG_LEFT + LOG_W + 16;
const PLAN_W = 195;

interface Props {
  entries: Entry[];
  openIssues: Issue[];
  activeIssueId: string | null;
  preview: Preview | null;
  now: number;
}

export default function ReviewTimeline({ entries, openIssues, activeIssueId, preview, now }: Props) {
  const removed = new Set(preview?.remove ?? []);
  const dayEntries = entriesOnDay(entries, YESTERDAY);
  const placed = placeInLanes(dayEntries, now);
  const plan = planBlocks.filter((p) => p.start < DAY);
  const events = calendarEvents.filter((e) => e.start < DAY);

  return (
    <div style={{ position: 'relative', width: PLAN_LEFT + PLAN_W + 30 }}>
      <Group gap={0} mb={10} pl={LOG_LEFT}>
        <Group gap={4} w={LOG_W + 16} c="dimmed">
          <IconClockHour4 size={13} />
          <Text size="xs" fw={600} c="dimmed">
            LOGGED
          </Text>
        </Group>
        <Group gap={4} c="dimmed">
          <IconCalendar size={13} />
          <Text size="xs" fw={600} c="dimmed">
            PLANNED
          </Text>
        </Group>
      </Group>
      <div style={{ position: 'relative', height: HEIGHT + 10 }}>
        {Array.from({ length: (END - START) / 60 + 1 }, (_, i) => (
          <div key={i}>
            <span className="hour-label" style={{ top: i * HOUR_PX, left: 0, right: 'auto' }}>
              {fmtClock(START + i * 60)}
            </span>
            <div className="hour-line" style={{ top: i * HOUR_PX, left: LOG_LEFT }} />
          </div>
        ))}

        {plan.map((p) => (
          <div
            key={p.id}
            className="block block-plan"
            style={{ top: y(p.start) + 1, height: y(p.end) - y(p.start) - 2, left: PLAN_LEFT, width: PLAN_W }}
          >
            <b>{p.title}</b> · {p.client}
            <div>
              {fmtClock(p.start)}–{fmtClock(p.end)}
            </div>
          </div>
        ))}
        {events.map((ev) => (
          <div
            key={ev.id}
            className="block block-event"
            style={{
              top: y(ev.start) + 1,
              height: y(ev.end) - y(ev.start) - 2,
              left: PLAN_LEFT + 70,
              width: PLAN_W - 76,
              fontSize: 11,
              padding: '3px 6px',
            }}
          >
            <Group gap={4} wrap="nowrap">
              <IconBrandGoogle size={11} />
              <b>Call</b> {fmtClock(ev.start)}–{fmtClock(ev.end)}
            </Group>
          </div>
        ))}

        {openIssues
          .filter((i) => i.kind === 'gap')
          .map((g) => (
            <div
              key={g.id}
              className="block block-gap"
              style={{
                top: y(g.start) + 2,
                height: y(g.end) - y(g.start) - 4,
                left: LOG_LEFT,
                width: LOG_W,
                opacity: activeIssueId && activeIssueId !== g.id ? 0.55 : 1,
              }}
            >
              {fmtClock(g.start)}–{fmtClock(g.end)} · nothing logged
            </div>
          ))}

        {placed.map(({ entry, lane, lanes }) => {
          const end = effectiveEnd(entry, now);
          const { offset, width } = cascade(lane, lanes);
          const overflows = end > END;
          return (
            <div
              key={entry.id}
              className={`block ${entry.end === null ? 'block-running' : 'block-logged'}${lane > 0 ? ' block-stacked' : ''}${removed.has(entry.id) ? ' block-ghost-remove' : ''}${overflows ? ' fade-bottom' : ''}`}
              style={{
                top: y(entry.start) + 1,
                height: Math.max(y(end) - y(entry.start) - 2, 18),
                left: LOG_LEFT + offset * LOG_W,
                width: width * LOG_W - 4,
                zIndex: lane + 1,
              }}
            >
              <b>{entry.description}</b>
              <div style={{ color: 'var(--t-dim)' }}>
                {fmtClock(entry.start)}–{entry.end === null ? 'running' : fmtClock(entry.end)}
                {entry.end === null || overflows ? '' : ` · ${entry.note ?? entry.source}`}
              </div>
              {overflows && (
                <div style={{ marginTop: 6, color: 'var(--t-warn)', fontWeight: 600 }}>
                  {entry.end === null ? 'still running' : `until ${fmtClock(end)} next day`} · {fmtDur(end - entry.start)}
                </div>
              )}
            </div>
          );
        })}

        {openIssues
          .filter((i) => i.kind === 'overlap')
          .map((o) => (
            <div
              key={o.id}
              className="overlap-band"
              style={{ top: y(o.start), height: Math.max(y(o.end) - y(o.start), 6), left: LOG_LEFT - 2, width: LOG_W }}
            />
          ))}

        {preview?.add.map((e) => (
          <div
            key={`pv-${e.id}`}
            className="block block-ghost-add"
            style={{ top: y(e.start), height: Math.max(y(e.end ?? e.start + 30) - y(e.start), 20), left: LOG_LEFT - 3, width: LOG_W + 2, zIndex: 4 }}
          >
            <span
              style={{
                position: 'absolute',
                right: 6,
                bottom: 4,
                background: 'var(--t-pink)',
                color: 'var(--t-on-accent)',
                borderRadius: 4,
                padding: '1px 6px',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              Preview {fmtClock(e.start)}–{fmtClock(e.end ?? e.start)} · {fmtDur((e.end ?? e.start) - e.start)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
