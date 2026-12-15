import { useState } from 'react';
import { ActionIcon, Badge, Button, Popover, Stack, Text, TextInput } from '@mantine/core';
import { IconPlayerPlayFilled, IconPlayerStopFilled } from '@tabler/icons-react';
import { useStore } from '../store';
import { stopFix } from '../lib/fixes';
import type { RunawayIssue } from '../lib/issues';
import { dayOf, fmtClock, fmtDur, fmtTimer } from '../lib/time';

interface Props {
  now: number;
  runaway: RunawayIssue | null;
  onStart: (description: string) => void;
}

export default function TopBar({ now, runaway, onStart }: Props) {
  const entries = useStore((s) => s.entries);
  const applyFix = useStore((s) => s.applyFix);
  const stopTimer = useStore((s) => s.stopTimer);
  const setView = useStore((s) => s.setView);
  const [catchOpen, setCatchOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const running = entries.find((e) => e.end === null);
  const sinceYesterday = running && dayOf(running.start) < dayOf(now);

  const onStop = () => {
    if (!running) return;
    if (runaway) setCatchOpen((o) => !o);
    else stopTimer(running.id, now, 'web');
  };

  return (
    <header className="topbar">
      {running ? (
        <div className="topbar-desc">{running.description}</div>
      ) : (
        <form
          style={{ flex: 1 }}
          onSubmit={(ev) => {
            ev.preventDefault();
            onStart(draft);
            setDraft('');
          }}
        >
          <TextInput
            variant="unstyled"
            size="lg"
            aria-label="What are you working on?"
            placeholder="What are you working on?"
            value={draft}
            onChange={(ev) => setDraft(ev.currentTarget.value)}
            styles={{ input: { fontSize: 20, fontWeight: 500 } }}
          />
        </form>
      )}
      {running && (
        <Badge variant="light" color="pink" size="lg" radius="sm" tt="none">
          {running.client}
        </Badge>
      )}
      <div className="timer-readout">
        <Text fw={600} size="lg" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {running ? fmtTimer(now - running.start) : '0:00:00'}
        </Text>
        {sinceYesterday && (
          <Text size="xs" fw={600} c={runaway ? 'var(--t-warn)' : 'dimmed'}>
            running since yesterday {fmtClock(running.start)}
          </Text>
        )}
      </div>
      {running ? (
        <Popover opened={catchOpen} onChange={setCatchOpen} position="bottom-end" withArrow shadow="lg" width={340}>
          <Popover.Target>
            <ActionIcon size={44} radius={999} aria-label="Stop timer" onClick={onStop}>
              <IconPlayerStopFilled size={18} />
            </ActionIcon>
          </Popover.Target>
          <Popover.Dropdown p="md">
            {runaway && (
              <Stack gap="sm">
                <div>
                  <Text fw={600}>This timer started yesterday at {fmtClock(runaway.start)}</Text>
                  <Text size="sm" c="dimmed" mt={4}>
                    {runaway.basis === 'event'
                      ? `Your calendar call "${runaway.basisTitle}" ended at ${fmtClock(runaway.suggestedEnd)}.`
                      : `Your planned block ended at ${fmtClock(runaway.suggestedEnd)}.`}
                  </Text>
                </div>
                <Button
                  size="md"
                  onClick={() => {
                    const fix = stopFix(runaway, entries, runaway.suggestedEnd);
                    if (fix) applyFix({ ...fix, device: 'web' });
                    setCatchOpen(false);
                  }}
                >
                  Stop at {fmtClock(runaway.suggestedEnd)} · {fmtDur(runaway.suggestedEnd - runaway.start)}
                </Button>
                <Button
                  size="md"
                  variant="default"
                  onClick={() => {
                    stopTimer(runaway.entryId, now, 'web');
                    setCatchOpen(false);
                  }}
                >
                  Stop now · {fmtDur(now - runaway.start)}
                </Button>
                <Button
                  variant="subtle"
                  onClick={() => {
                    setCatchOpen(false);
                    setView('review');
                  }}
                >
                  Review all of yesterday →
                </Button>
              </Stack>
            )}
          </Popover.Dropdown>
        </Popover>
      ) : (
        <ActionIcon
          size={44}
          radius={999}
          aria-label="Start timer"
          onClick={() => {
            onStart(draft);
            setDraft('');
          }}
        >
          <IconPlayerPlayFilled size={18} />
        </ActionIcon>
      )}
    </header>
  );
}

