import { useState } from 'react';
import { ActionIcon, Button, Group, Loader, Paper, Stack, Text, TextInput } from '@mantine/core';
import { IconAlertTriangle, IconBell, IconCircleCheckFilled, IconPlayerPlayFilled, IconPlayerStopFilled } from '@tabler/icons-react';
import { TODAY, YESTERDAY, type Entry } from '../data/scenario';
import { stopFix } from '../lib/fixes';
import { dayTotal, effectiveEnd, entriesOnDay, type RunawayIssue } from '../lib/issues';
import { dayOf, fmtClock, fmtDur, fmtTimer } from '../lib/time';
import { liveIssues, toSimTime, useNow, useStore } from '../store';

const TOAST_MS = 7000;
const SYNC_MS = 900;

export default function PhoneApp() {
  const now = useNow(300);
  const entries = useStore((s) => s.entries);
  const dismissed = useStore((s) => s.dismissed);
  const phoneSync = useStore((s) => s.phoneSync);
  const baseline = useStore((s) => s.baseline);
  const nudgeOn = useStore((s) => s.nudgeOn);
  const applyFix = useStore((s) => s.applyFix);
  const stopTimer = useStore((s) => s.stopTimer);
  const startTimer = useStore((s) => s.startTimer);
  const [draft, setDraft] = useState('');

  const running = entries.find((e) => e.end === null);
  const issues = liveIssues(entries, dismissed, now);
  const runaway = issues.find((i): i is RunawayIssue => i.kind === 'runaway' && i.entryId === running?.id);
  const otherIssues = issues.filter((i) => i !== runaway);

  const sinceSync = phoneSync ? (now - toSimTime(phoneSync.at, baseline)) * 60000 : Infinity;
  const syncing = sinceSync < SYNC_MS;
  const showToast = sinceSync < TOAST_MS;

  return (
    <>
      {showToast && phoneSync && (
        <div className="phone-toast" role="status">
          {syncing ? (
            <Group gap="xs">
              <Loader size={14} color="#131213" />
              <span>Syncing changes from the web…</span>
            </Group>
          ) : (
            <Group gap="xs" wrap="nowrap">
              <IconCircleCheckFilled size={18} style={{ flexShrink: 0 }} />
              <span>
                <b>Updated from the web</b> · {phoneSync.message}
              </span>
            </Group>
          )}
        </div>
      )}

      <div className="phone-scroll" style={{ opacity: syncing ? 0.55 : 1, transition: 'opacity 200ms' }}>
        <Text fz={26} fw={700}>
          Timer
        </Text>

        {running ? (
          <Paper p="md" radius="lg" withBorder style={runaway ? { borderColor: 'var(--t-warn)' } : undefined}>
            <Stack gap={10}>
              <Group justify="space-between" wrap="nowrap">
                <Text size="sm" c="dimmed" truncate>
                  {running.description} · {running.client}
                </Text>
                {!runaway && (
                  <ActionIcon radius={999} size={40} aria-label="Stop timer" onClick={() => stopTimer(running.id, now, 'phone')}>
                    <IconPlayerStopFilled size={16} />
                  </ActionIcon>
                )}
              </Group>
              <Text fz={40} fw={700} style={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
                {fmtTimer(now - running.start)}
              </Text>
              {runaway && (
                <>
                  <Text size="sm" fw={600} c="var(--t-warn)">
                    {dayOf(running.start) < dayOf(now) ? 'Started yesterday' : 'Started'} {fmtClock(running.start)} ·{' '}
                    {runaway.basis === 'event' ? 'your call ended' : 'plan ended'} {fmtClock(runaway.suggestedEnd)}
                  </Text>
                  <Group grow gap="xs">
                    <Button
                      size="md"
                      onClick={() => {
                        const fix = stopFix(runaway, entries, runaway.suggestedEnd);
                        if (fix) applyFix({ ...fix, device: 'phone' });
                      }}
                    >
                      Stop at {fmtClock(runaway.suggestedEnd)}
                    </Button>
                    <Button size="md" variant="default" onClick={() => stopTimer(running.id, now, 'phone')}>
                      Stop now
                    </Button>
                  </Group>
                </>
              )}
            </Stack>
          </Paper>
        ) : (
          <Paper p="sm" pl="md" radius="lg" withBorder>
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                startTimer(draft.trim() || 'New entry', now);
                setDraft('');
              }}
            >
              <Group wrap="nowrap" gap="sm">
                <TextInput
                  variant="unstyled"
                  style={{ flex: 1 }}
                  aria-label="What are you working on?"
                  placeholder="What are you working on?"
                  value={draft}
                  onChange={(ev) => setDraft(ev.currentTarget.value)}
                />
                <ActionIcon type="submit" radius={999} size={44} aria-label="Start timer">
                  <IconPlayerPlayFilled size={18} />
                </ActionIcon>
              </Group>
            </form>
          </Paper>
        )}

        <DayList title="Today" day={TODAY} entries={entries} now={now} />
        <DayList title="Yesterday" day={YESTERDAY} entries={entries} now={now} />

        {otherIssues.length > 0 && (
          <Group gap="xs" wrap="nowrap" px={4}>
            <IconAlertTriangle size={14} color="var(--t-warn)" style={{ flexShrink: 0 }} />
            <Text size="xs" c="dimmed">
              {otherIssues.length} more thing{otherIssues.length > 1 ? 's' : ''} look off yesterday. Review on the web.
            </Text>
          </Group>
        )}

        {nudgeOn && (
          <Paper p="sm" px="md" radius="lg" style={{ background: 'var(--t-pink-bg)' }}>
            <Group justify="space-between" wrap="nowrap">
              <Group gap="xs" wrap="nowrap">
                <IconBell size={16} color="var(--t-pink)" />
                <Text size="sm">Nudge when a timer runs past plan</Text>
              </Group>
              <Text size="sm" fw={700} c="pink.5">
                On
              </Text>
            </Group>
          </Paper>
        )}
      </div>
    </>
  );
}

function DayList({ title, day, entries, now }: { title: string; day: number; entries: Entry[]; now: number }) {
  const list = entriesOnDay(entries, day);
  if (list.length === 0) return null;
  return (
    <Stack gap={6}>
      <Group justify="space-between" px={4}>
        <Text fw={700}>{title}</Text>
        <Text fw={700}>{fmtDur(dayTotal(entries, day, now))}</Text>
      </Group>
      <Paper px="md" py={2} radius="lg" withBorder>
        {list.map((e) => {
          const end = effectiveEnd(e, now);
          return (
            <div key={e.id} className="row-entry">
              <div style={{ minWidth: 0 }}>
                <div>{e.description}</div>
                <div style={{ color: 'var(--t-muted)', fontSize: 12 }}>
                  {fmtClock(e.start)}–{e.end === null ? 'running' : fmtClock(end)}
                  {dayOf(end - 0.001) > dayOf(e.start) && e.end !== null ? ' (+1)' : ''}
                  {e.note ? ` · ${e.note}` : ''}
                </div>
              </div>
              <div style={{ color: e.end === null ? 'var(--t-warn)' : undefined, fontWeight: e.end === null ? 600 : 500 }}>
                {fmtDur(end - e.start)}
              </div>
            </div>
          );
        })}
      </Paper>
    </Stack>
  );
}
