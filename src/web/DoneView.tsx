import { Button, Checkbox, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { IconCircleCheckFilled, IconDeviceMobile } from '@tabler/icons-react';
import { initialEntries, planBlocks, YESTERDAY } from '../data/scenario';
import { dayTotal, effectiveEnd, entriesOnDay, plannedTotal } from '../lib/issues';
import { fmtClock, fmtDur } from '../lib/time';
import { reviewItems, toSimTime, useStore } from '../store';

const START = 12 * 60;
const END = 18 * 60;
const pct = (m: number) => `${((Math.min(Math.max(m, START), END) - START) / (END - START)) * 100}%`;

export default function DoneView({ now }: { now: number }) {
  const state = useStore();
  const items = reviewItems(state, now);
  const open = items.filter((i) => i.status === 'open' || i.status === 'skipped');
  const billable = dayTotal(state.entries, YESTERDAY, now);
  const was = dayTotal(initialEntries, YESTERDAY, now);
  const planned = plannedTotal(planBlocks, YESTERDAY);
  const dayEntries = entriesOnDay(state.entries, YESTERDAY);
  const synced = state.phoneSync ? fmtClock(toSimTime(state.phoneSync.at, state.baseline)) : null;

  return (
    <div style={{ flex: 1, minHeight: 0, overflow: 'auto', display: 'flex', justifyContent: 'center', padding: '32px 24px' }}>
      <Stack gap="md" w={640}>
        <div>
          <Text size="sm" fw={600} c="pink.5">
            Review done · Mon 14 Dec
          </Text>
          <Title order={2} fz={28} mt={4}>
            {open.length ? 'Yesterday is almost ready to bill' : 'Yesterday is ready to bill'}
          </Title>
        </div>

        <Paper p="lg" withBorder>
          <Group align="baseline" gap="sm">
            <Text fz={36} fw={700}>
              {fmtDur(billable)}
            </Text>
            <Text c="dimmed">billable to Lumen Studio</Text>
            <Text size="sm" c="dimmed" ml="auto">
              Planned {fmtDur(planned)}
              {Math.round(was) !== Math.round(billable) ? ` · was ${fmtDur(was)}` : ''}
            </Text>
          </Group>
          <div style={{ position: 'relative', height: 28, background: 'var(--t-surface)', borderRadius: 6, marginTop: 14 }}>
            {dayEntries.map((e) => (
              <div
                key={e.id}
                title={`${e.description} ${fmtClock(e.start)}–${fmtClock(effectiveEnd(e, now))}`}
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: pct(e.start),
                  width: `calc(${pct(effectiveEnd(e, now))} - ${pct(e.start)})`,
                  background: e.source === 'review' ? 'var(--t-pink-deep)' : 'var(--t-pink)',
                  borderRight: '1px solid var(--t-bg)',
                }}
              />
            ))}
          </div>
          <Group justify="space-between" mt={4}>
            {[12, 13, 14, 15, 16, 17, 18].map((h) => (
              <Text key={h} size="xs" c="dimmed">
                {h}:00
              </Text>
            ))}
          </Group>
        </Paper>

        <Paper px="lg" py={4} withBorder>
          {items.map((item, i) => (
            <Group
              key={item.issue.id}
              justify="space-between"
              py="sm"
              wrap="nowrap"
              style={{ borderBottom: i < items.length - 1 ? '1px solid var(--t-border)' : undefined }}
            >
              <Text size="sm">
                {item.status === 'fixed' && item.change ? (
                  <>
                    <b>{item.change.label}</b>
                    <span style={{ color: 'var(--t-dim)' }}> · {item.change.detail}</span>
                  </>
                ) : item.status === 'dismissed' ? (
                  <b>{item.issue.kind === 'gap' ? 'Gap kept as a break' : 'Kept as it was, marked as right'}</b>
                ) : (
                  <span style={{ color: 'var(--t-warn)' }}>
                    <b>Still open</b> · stays flagged on Mon
                  </span>
                )}
              </Text>
              {item.status === 'fixed' && item.change && (
                <Button variant="subtle" size="compact-sm" onClick={() => state.undoChange(item.change!.id)}>
                  Undo
                </Button>
              )}
              {(item.status === 'open' || item.status === 'skipped') && (
                <Button variant="subtle" size="compact-sm" onClick={() => {
                  state.setView('review');
                  state.setActiveIssue(item.issue.id);
                }}>
                  Fix
                </Button>
              )}
            </Group>
          ))}
        </Paper>

        <Group gap="sm" p="md" wrap="nowrap" style={{ background: 'var(--t-pink-bg)', borderRadius: 12 }}>
          <IconDeviceMobile size={20} color="var(--t-pink)" style={{ flexShrink: 0 }} />
          <Text size="sm">
            <b>Your phone is up to date.</b> It shows the same {fmtDur(billable)}
            {synced ? `, synced ${synced}` : ''}.
          </Text>
          <IconCircleCheckFilled size={18} color="var(--t-pink)" style={{ marginLeft: 'auto', flexShrink: 0 }} />
        </Group>

        <Paper p="md" withBorder style={{ borderStyle: 'dashed', borderColor: 'var(--t-pink)' }}>
          <Group wrap="nowrap" gap="lg">
            <div style={{ flex: 1 }}>
              <Text fw={600}>Catch it next time?</Text>
              <Text size="sm" c="dimmed" mt={4}>
                Get a phone nudge when a timer runs 30 min past its calendar event or planned block: "Your call ended at
                17:00. Stop the timer there?"
              </Text>
            </div>
            <Checkbox
              label="Turn on"
              checked={state.nudgeOn}
              onChange={(ev) => state.setNudge(ev.currentTarget.checked)}
            />
          </Group>
        </Paper>

        <Group gap="sm">
          <Button size="md" onClick={() => state.setView('calendar')}>
            Start today
          </Button>
          <Button size="md" variant="default" onClick={() => state.setView('review')}>
            Back to the review
          </Button>
        </Group>
      </Stack>
    </div>
  );
}
