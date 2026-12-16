import { ActionIcon, Button, CloseButton, Group, Text, Tooltip, UnstyledButton } from '@mantine/core';
import { IconAlertTriangle, IconBrandGoogle, IconCalendar, IconClockHour4, IconPlayerPlayFilled } from '@tabler/icons-react';
import { useEffect, useRef } from 'react';
import { calendarEvents, planBlocks, TODAY, YESTERDAY } from '../data/scenario';
import { dayTotal, effectiveEnd, entriesOnDay, issueSummary, plannedTotal } from '../lib/issues';
import { cascade, placeInLanes } from '../lib/layout';
import { DAY, DAY_NUM, DAY_SHORT, dayOf, fmtClock, fmtDur } from '../lib/time';
import { liveIssues, useStore } from '../store';

const VIEW_START = 7 * 60;
const VIEW_END = 20 * 60;
const HOUR_PX = 48;
const y = (minInDay: number) => ((minInDay - VIEW_START) / 60) * HOUR_PX;
const HEIGHT = y(VIEW_END);

export default function CalendarView({ now, onStart }: { now: number; onStart: (d: string) => void }) {
  const entries = useStore((s) => s.entries);
  const dismissed = useStore((s) => s.dismissed);
  const bannerDismissed = useStore((s) => s.bannerDismissed);
  const dismissBanner = useStore((s) => s.dismissBanner);
  const setView = useStore((s) => s.setView);
  const issues = liveIssues(entries, dismissed, now);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = y(12 * 60) - 20;
  }, []);

  return (
    <>
      {issues.length > 0 && !bannerDismissed && (
        <Group
          gap="md"
          px="md"
          py={10}
          wrap="nowrap"
          style={{
            background: 'var(--t-pink-bg)',
            borderBottom: '1px solid var(--t-pink-border)',
          }}
        >
          <IconAlertTriangle size={18} color="var(--t-warn)" style={{ flexShrink: 0 }} />
          <Text size="sm" style={{ flex: 1 }}>
            <b>Yesterday needs a quick look</b>
            <span style={{ color: 'var(--t-dim)' }}> · {issueSummary(issues).join(' · ')}</span>
          </Text>
          <Button size="compact-md" onClick={() => setView('review')}>
            Review yesterday
          </Button>
          <CloseButton aria-label="Dismiss" onClick={dismissBanner} />
        </Group>
      )}

      <div className="cal-grid cal-head">
        <div />
        {[YESTERDAY, TODAY].map((day) => {
          const dayIssues = day === YESTERDAY ? issues : [];
          return (
            <div key={day} className="cal-col">
              <Group px="md" py={10} gap="sm" wrap="nowrap" align="center">
                <Text fz={22} fw={400} c={day === TODAY ? 'pink.5' : 'var(--t-text)'}>
                  {DAY_NUM[day]}
                </Text>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Text fw={600} size="sm">
                    {DAY_SHORT[day]} {day === YESTERDAY ? '· Yesterday' : '· Today'}
                  </Text>
                  <Text size="xs" c="dimmed">
                    <span style={{ color: 'var(--t-pink)' }}>{fmtDur(dayTotal(entries, day, now))}</span> logged /{' '}
                    {fmtDur(plannedTotal(planBlocks, day))} planned
                  </Text>
                </div>
                {dayIssues.length > 0 && (
                  <UnstyledButton
                    onClick={() => setView('review')}
                    aria-label={`${dayIssues.length} issues on ${DAY_SHORT[day]}, review`}
                    style={{
                      background: 'var(--t-warn-bg)',
                      color: 'var(--t-warn)',
                      border: '1px solid var(--t-warn-border)',
                      borderRadius: 999,
                      padding: '4px 10px',
                      fontSize: 12,
                      fontWeight: 600,
                      display: 'flex',
                      gap: 6,
                      alignItems: 'center',
                    }}
                  >
                    <IconAlertTriangle size={13} /> {dayIssues.length} issue
                    {dayIssues.length > 1 ? 's' : ''}
                  </UnstyledButton>
                )}
              </Group>
              <div className="cal-lane-labels">
                <span style={{ left: '1%' }}>
                  <IconClockHour4 size={12} /> Logged
                </span>
                <span style={{ left: '51%' }}>
                  <IconCalendar size={12} /> Planned
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="cal-scroll" ref={scrollRef}>
        <div className="cal-grid" style={{ height: HEIGHT + 16 }}>
          <div style={{ position: 'relative' }}>
            {Array.from({ length: (VIEW_END - VIEW_START) / 60 + 1 }, (_, i) => (
              <span key={i} className="hour-label" style={{ top: i * HOUR_PX + 8 }}>
                {fmtClock(VIEW_START + i * 60)}
              </span>
            ))}
          </div>
          {[YESTERDAY, TODAY].map((day) => (
            <DayColumn key={day} day={day} now={now} onStart={onStart} />
          ))}
        </div>
      </div>
    </>
  );
}

function DayColumn({ day, now, onStart }: { day: number; now: number; onStart: (d: string) => void }) {
  const entries = useStore((s) => s.entries);
  const base = day * DAY;
  const plan = planBlocks.filter((p) => dayOf(p.start) === day);
  const events = calendarEvents.filter((e) => dayOf(e.start) === day);
  // Entries that started on this day, plus a running entry carried over from the day before.
  const own = entriesOnDay(entries, day);
  const carried = entries.filter((e) => dayOf(e.start) < day && effectiveEnd(e, now) > base);
  const placed = placeInLanes(own, now);
  const clamp = (m: number) => Math.min(Math.max(m - base, VIEW_START), VIEW_END);

  return (
    <div className="cal-col" style={{ paddingTop: 8 }}>
      <div style={{ position: 'relative', height: HEIGHT }}>
        {Array.from({ length: (VIEW_END - VIEW_START) / 60 + 1 }, (_, i) => (
          <div key={i} className="hour-line" style={{ top: i * HOUR_PX }} />
        ))}

        {plan.map((p) => (
          <div
            key={p.id}
            className="block block-plan"
            style={{
              top: y(p.start - base) + 1,
              height: y(p.end - base) - y(p.start - base) - 2,
              left: '51%',
              width: 'calc(48% - 2px)',
            }}
          >
            <Group gap={4} justify="space-between" wrap="nowrap" align="flex-start">
              <div style={{ minWidth: 0 }}>
                <b>{p.title}</b>
                <div>
                  {fmtClock(p.start)}–{fmtClock(p.end)}
                </div>
              </div>
              {day === TODAY && (
                <Tooltip label="Start timer from plan">
                  <ActionIcon size="sm" variant="light" aria-label={`Start ${p.title}`} onClick={() => onStart(p.title)}>
                    <IconPlayerPlayFilled size={12} />
                  </ActionIcon>
                </Tooltip>
              )}
            </Group>
          </div>
        ))}

        {events.map((ev) => (
          <div
            key={ev.id}
            className="block block-event"
            style={{
              top: y(ev.start - base) + 1,
              height: y(ev.end - base) - y(ev.start - base) - 2,
              left: '72%',
              width: 'calc(27% - 6px)',
              zIndex: 1,
              padding: '2px 6px',
              fontSize: 11,
            }}
          >
            <Group gap={4} wrap="nowrap">
              <IconBrandGoogle size={11} style={{ flexShrink: 0 }} />
              <span
                style={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {ev.title}
              </span>
            </Group>
          </div>
        ))}

        {placed.map(({ entry, lane, lanes }) => {
          const end = effectiveEnd(entry, now);
          const top = y(clamp(entry.start));
          const bottom = y(clamp(Math.min(end, base + DAY)));
          const continues = end > base + VIEW_END;
          const { offset, width } = cascade(lane, lanes);
          return (
            <Tooltip
              key={entry.id}
              label={`${entry.description} · ${fmtClock(entry.start)}–${entry.end === null ? 'running' : fmtClock(entry.end)} · ${entry.source}`}
            >
              <div
                className={`block ${entry.end === null ? 'block-running' : 'block-logged'}${lane > 0 ? ' block-stacked' : ''}${continues ? ' fade-bottom' : ''}`}
                style={{
                  top: top + 1,
                  height: Math.max(bottom - top - 2, 18),
                  left: `${1 + offset * 48}%`,
                  width: `calc(${width * 48}% - 2px)`,
                  zIndex: lane + 1,
                }}
              >
                <b>{entry.description}</b>
                <div style={{ color: 'var(--t-dim)' }}>
                  {fmtClock(entry.start)}–{entry.end === null ? 'running' : fmtClock(entry.end)}
                </div>
              </div>
            </Tooltip>
          );
        })}

        {carried.map((entry) => {
          const end = effectiveEnd(entry, now);
          if (end - base <= VIEW_START) return null;
          return (
            <div
              key={`carry-${entry.id}`}
              className="block block-running fade-top"
              style={{
                top: 0,
                height: y(clamp(end)),
                left: '1%',
                width: 'calc(48% - 2px)',
                display: 'flex',
                alignItems: 'flex-end',
              }}
            >
              <span style={{ color: 'var(--t-dim)' }}>
                {entry.description} · since yesterday {fmtClock(entry.start)}
              </span>
            </div>
          );
        })}

        {day === TODAY && now - base > VIEW_START && now - base < VIEW_END && (
          <div className="now-line" style={{ top: y(now - base) }} />
        )}
      </div>
    </div>
  );
}
