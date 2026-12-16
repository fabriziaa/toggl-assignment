import { useState } from 'react';
import { ActionIcon, Button, Group, Loader, Text, TextInput, UnstyledButton } from '@mantine/core';
import {
  IconAlertTriangle,
  IconAntennaBars5,
  IconBattery3Filled,
  IconBell,
  IconCalendar,
  IconChartBar,
  IconChevronDown,
  IconCircleCheckFilled,
  IconClockHour4Filled,
  IconFolderFilled,
  IconListCheck,
  IconPlayerPlayFilled,
  IconPlayerStopFilled,
  IconPlus,
  IconSettingsFilled,
  IconSparkles,
  IconWifi,
} from '@tabler/icons-react';
import { TODAY, YESTERDAY, type Entry } from '../data/scenario';
import { stopFix } from '../lib/fixes';
import { dayTotal, effectiveEnd, entriesOnDay, type RunawayIssue } from '../lib/issues';
import { dayOf, fmtClock, fmtDur } from '../lib/time';
import { liveIssues, toSimTime, useNow, useStore } from '../store';

const TOAST_MS = 7000;
const SYNC_MS = 900;

/** "16h 42m 03s", the running-timer format of the mobile app. */
function fmtLong(minutes: number) {
  const total = Math.max(0, Math.floor(minutes * 60));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`;
}

export default function PhoneApp() {
  const now = useNow(300);
  const entries = useStore((s) => s.entries);
  const dismissed = useStore((s) => s.dismissed);
  const phoneSync = useStore((s) => s.phoneSync);
  const baseline = useStore((s) => s.baseline);
  const nudgeOn = useStore((s) => s.nudgeOn);

  const running = entries.find((e) => e.end === null);
  const issues = liveIssues(entries, dismissed, now);
  const runaway = issues.find((i): i is RunawayIssue => i.kind === 'runaway' && i.entryId === running?.id);
  const otherIssues = issues.filter((i) => i !== runaway);

  const sinceSync = phoneSync ? (now - toSimTime(phoneSync.at, baseline)) * 60000 : Infinity;
  const syncing = sinceSync < SYNC_MS;
  const showToast = sinceSync < TOAST_MS;

  return (
    <>
      <div className="ph-status">
        <span>{fmtClock(now)}</span>
        <Group gap={6}>
          <IconAntennaBars5 size={16} />
          <IconWifi size={16} />
          <IconBattery3Filled size={20} />
        </Group>
      </div>

      {showToast && phoneSync && (
        <div className="phone-toast" role="status">
          {syncing ? (
            <Group gap="xs">
              <Loader size={14} color="var(--t-on-accent)" />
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

      <header className="ph-header">
        <Group justify="space-between" wrap="nowrap" align="flex-end">
          <div style={{ minWidth: 0 }}>
            <Text size="xs" c="dimmed">
              Freelance workspace
            </Text>
            <Group gap={4} wrap="nowrap">
              <Text fz={22} fw={700}>
                Workspace
              </Text>
              <IconChevronDown size={16} />
            </Group>
          </div>
          <Group gap={14} pb={4}>
            <IconPlus size={22} />
            <IconSettingsFilled size={22} />
          </Group>
        </Group>
        <div className="ph-segment" role="tablist">
          <span className="active" role="tab" aria-selected>
            List
          </span>
          <span role="tab">Pomodoro</span>
        </div>
      </header>

      <div className="phone-scroll" style={{ opacity: syncing ? 0.55 : 1, transition: 'opacity 200ms' }}>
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
          <div className="ph-card" style={{ background: 'var(--t-pink-bg)' }}>
            <Group gap="xs" wrap="nowrap">
              <IconBell size={16} color="var(--t-pink)" />
              <Text size="sm">Nudge when a timer runs past plan</Text>
            </Group>
            <Text size="sm" fw={700} c="pink.5">
              On
            </Text>
          </div>
        )}
      </div>

      <TimerSheet running={running} runaway={runaway} now={now} />

      <nav className="ph-tabs" aria-label="Phone tabs">
        <span className="active">
          <IconClockHour4Filled size={24} />
          {running ? fmtLong(now - running.start).replace(/ \d+s$/, '') : 'Timer'}
        </span>
        <span>
          <IconCalendar size={24} />
          Calendar
        </span>
        <span>
          <IconListCheck size={24} />
          Tasks
        </span>
        <span>
          <IconChartBar size={24} />
          Reports
        </span>
        <span>
          <IconSparkles size={24} />
          Toggl AI
        </span>
      </nav>
    </>
  );
}

function TimerSheet({ running, runaway, now }: { running?: Entry; runaway?: RunawayIssue; now: number }) {
  const entries = useStore((s) => s.entries);
  const applyFix = useStore((s) => s.applyFix);
  const stopTimer = useStore((s) => s.stopTimer);
  const startTimer = useStore((s) => s.startTimer);
  const [draft, setDraft] = useState('');

  if (!running) {
    return (
      <div className="ph-sheet">
        <div className="ph-handle" />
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
              size="md"
              style={{ flex: 1 }}
              aria-label="What are you working on?"
              placeholder="What are you working on?"
              value={draft}
              onChange={(ev) => setDraft(ev.currentTarget.value)}
            />
            <ActionIcon type="submit" radius={999} size={56} aria-label="Start timer">
              <IconPlayerPlayFilled size={22} />
            </ActionIcon>
          </Group>
        </form>
      </div>
    );
  }

  return (
    <div className={`ph-sheet${runaway ? ' warn' : ''}`}>
      <div className="ph-handle" />
      <Group justify="space-between" wrap="nowrap" align="center">
        <div style={{ minWidth: 0 }}>
          <Group gap={10} wrap="nowrap" align="baseline">
            <Text fz={24} fw={800} style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
              {fmtLong(now - running.start)}
            </Text>
            <Text fz={15} fw={600} truncate>
              {running.description}
            </Text>
          </Group>
          <Group gap={6} c="dimmed" wrap="nowrap">
            <IconFolderFilled size={14} />
            <Text size="sm" c="dimmed">
              {running.client}
            </Text>
          </Group>
        </div>
        {!runaway && (
          <UnstyledButton className="ph-stop" aria-label="Stop timer" onClick={() => stopTimer(running.id, now, 'phone')}>
            <IconPlayerStopFilled size={22} />
          </UnstyledButton>
        )}
      </Group>

      {runaway && (
        <>
          <Text size="sm" fw={600} c="var(--t-warn)" mt={10}>
            {dayOf(running.start) < dayOf(now) ? 'Started yesterday' : 'Started'} {fmtClock(running.start)} ·{' '}
            {runaway.basis === 'event' ? 'your call ended' : 'your plan ended'} {fmtClock(runaway.suggestedEnd)}
          </Text>
          <Group grow gap="xs" mt={10}>
            <Button
              size="sm"
              px={8}
              onClick={() => {
                const fix = stopFix(runaway, entries, runaway.suggestedEnd);
                if (fix) applyFix({ ...fix, device: 'phone' });
              }}
            >
              Stop at {fmtClock(runaway.suggestedEnd)}
            </Button>
            <Button size="sm" px={8} variant="default" onClick={() => stopTimer(running.id, now, 'phone')}>
              Stop now
            </Button>
          </Group>
        </>
      )}
    </div>
  );
}

function DayList({ title, day, entries, now }: { title: string; day: number; entries: Entry[]; now: number }) {
  const list = entriesOnDay(entries, day);
  if (list.length === 0) return null;
  return (
    <section>
      <Group justify="space-between" px={4} mb={10}>
        <Text fz={18} fw={700}>
          {title}
        </Text>
        <Text fz={16} fw={700}>
          {fmtDur(dayTotal(entries, day, now))}
        </Text>
      </Group>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {list.map((e) => {
          const end = effectiveEnd(e, now);
          const isRunning = e.end === null;
          return (
            <div key={e.id} className="ph-card">
              <div style={{ minWidth: 0 }}>
                <Text fz={16} fw={500} truncate>
                  {e.description}
                </Text>
                <Text size="xs" c="dimmed" mt={2}>
                  {fmtClock(e.start)}–{isRunning ? 'running' : fmtClock(end)}
                  {dayOf(end - 0.001) > dayOf(e.start) && !isRunning ? ' (+1)' : ''}
                  {e.note ? ` · ${e.note}` : ''}
                </Text>
              </div>
              <div className="ph-card-side">
                <Text fz={15} fw={700} c={isRunning ? 'var(--t-warn)' : undefined}>
                  {fmtDur(end - e.start)}
                </Text>
                <IconPlayerPlayFilled size={18} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
