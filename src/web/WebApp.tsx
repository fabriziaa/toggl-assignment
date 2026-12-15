import { useState } from 'react';
import { ActionIcon, Button, Modal, Popover, Stack, Text, TextInput } from '@mantine/core';
import {
  IconCalendarEvent,
  IconChartBar,
  IconClockHour4,
  IconFolder,
  IconPlayerPlayFilled,
  IconUsers,
} from '@tabler/icons-react';
import { useNow, useStore } from '../store';
import { useRunawayTimer } from './useRunawayTimer';
import { stopFix } from '../lib/fixes';
import { fmtClock, fmtDur } from '../lib/time';
import TopBar from './TopBar';
import CalendarView from './CalendarView';
import ReviewView from './ReviewView';
import DoneView from './DoneView';

export default function WebApp() {
  const now = useNow();
  const view = useStore((s) => s.view);
  const entries = useStore((s) => s.entries);
  const applyFix = useStore((s) => s.applyFix);
  const startTimer = useStore((s) => s.startTimer);
  const stopTimer = useStore((s) => s.stopTimer);
  const setView = useStore((s) => s.setView);
  const runaway = useRunawayTimer(now);
  const [pendingStart, setPendingStart] = useState<string | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickText, setQuickText] = useState('');

  const requestStart = (description: string) => {
    const text = description.trim() || 'New entry';
    if (runaway) {
      setPendingStart(text);
      return;
    }
    const running = entries.find((e) => e.end === null);
    if (running) stopTimer(running.id, now, 'web');
    startTimer(text, now);
  };

  const resolveAndStart = (mode: 'suggested' | 'now') => {
    if (!runaway || pendingStart === null) return;
    if (mode === 'suggested') {
      const fix = stopFix(runaway, entries, runaway.suggestedEnd);
      if (fix) applyFix({ ...fix, device: 'web' });
    } else {
      stopTimer(runaway.entryId, now, 'web');
    }
    startTimer(pendingStart, now);
    setPendingStart(null);
  };

  return (
    <>
      <nav className={`sidebar${view === 'calendar' ? '' : ' collapsed'}`} aria-label="Main">
        <Text className="side-label" fw={600} size="sm" px={10} pb={12} truncate>
          Freelance workspace
        </Text>
        <div className="side-item active">
          <IconClockHour4 size={18} />
          <span className="side-label" style={{ flex: 1 }}>Timer</span>
          <Popover opened={quickOpen} onChange={setQuickOpen} position="right-start" withArrow shadow="md">
            <Popover.Target>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                aria-label="Start timer from the sidebar"
                onClick={() => setQuickOpen((o) => !o)}
              >
                <IconPlayerPlayFilled size={14} />
              </ActionIcon>
            </Popover.Target>
            <Popover.Dropdown>
              <form
                onSubmit={(ev) => {
                  ev.preventDefault();
                  setQuickOpen(false);
                  requestStart(quickText);
                  setQuickText('');
                }}
              >
                <Stack gap="xs" w={240}>
                  <TextInput
                    data-autofocus
                    label="Start a timer"
                    placeholder="What are you working on?"
                    value={quickText}
                    onChange={(ev) => setQuickText(ev.currentTarget.value)}
                  />
                  <Button type="submit" leftSection={<IconPlayerPlayFilled size={14} />}>
                    Start
                  </Button>
                </Stack>
              </form>
            </Popover.Dropdown>
          </Popover>
        </div>
        <div className="side-section">ANALYZE</div>
        <div className="side-item muted">
          <IconChartBar size={18} /> <span className="side-label">Reports</span>
        </div>
        <div className="side-section">PLAN</div>
        <div className="side-item muted">
          <IconFolder size={18} /> <span className="side-label">Projects</span>
        </div>
        <div className="side-item muted">
          <IconCalendarEvent size={18} /> <span className="side-label">Calendar</span>
        </div>
        <div className="side-section">MANAGE</div>
        <div className="side-item muted">
          <IconUsers size={18} /> <span className="side-label">Clients</span>
        </div>
      </nav>

      <main className="web-main">
        <TopBar now={now} runaway={runaway} onStart={requestStart} />
        {view === 'calendar' && <CalendarView now={now} onStart={requestStart} />}
        {view === 'review' && <ReviewView now={now} />}
        {view === 'done' && <DoneView now={now} />}
      </main>

      <Modal
        opened={pendingStart !== null && runaway !== null}
        onClose={() => setPendingStart(null)}
        title={<Text fw={600}>Yesterday's timer is still running</Text>}
        centered
        size={420}
      >
        {runaway && (
          <Stack gap="sm">
            <Text size="sm" c="dimmed">
              "{entries.find((e) => e.id === runaway.entryId)?.description}" has run{' '}
              {fmtDur(runaway.end - runaway.start)}.
              {runaway.basis === 'event'
                ? ` Your call ended at ${fmtClock(runaway.suggestedEnd)}.`
                : ` Your plan ended at ${fmtClock(runaway.suggestedEnd)}.`}{' '}
              Starting "{pendingStart}" would stop it now.
            </Text>
            <Button size="md" onClick={() => resolveAndStart('suggested')}>
              Stop it at {fmtClock(runaway.suggestedEnd)} and start
            </Button>
            <Button size="md" variant="default" onClick={() => resolveAndStart('now')}>
              Stop it now and start · {fmtDur(runaway.end - runaway.start)}
            </Button>
            <Button
              variant="subtle"
              onClick={() => {
                setPendingStart(null);
                setView('review');
              }}
            >
              Review yesterday first →
            </Button>
          </Stack>
        )}
      </Modal>
    </>
  );
}
