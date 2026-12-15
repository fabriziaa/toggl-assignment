import { useEffect, useState } from 'react';
import { Anchor, Badge, Button, Group, Paper, Progress, Radio, Stack, Text, TextInput, ThemeIcon } from '@mantine/core';
import { IconArrowLeft, IconCheck, IconPlayerSkipForward } from '@tabler/icons-react';
import { initialEntries, YESTERDAY } from '../data/scenario';
import { basisPhrase, fillFix, mergeFix, stopFix, trimFix } from '../lib/fixes';
import { dayTotal, doubleCounted, plannedTotal, type GapIssue, type Issue, type OverlapIssue, type RunawayIssue } from '../lib/issues';
import { planBlocks } from '../data/scenario';
import { fmtClock, fmtDur, parseClock } from '../lib/time';
import { reviewItems, useStore, type ReviewItem } from '../store';
import ReviewTimeline from './ReviewTimeline';

export default function ReviewView({ now }: { now: number }) {
  const state = useStore();
  const items = reviewItems(state, now);
  const open = items.filter((i) => i.status === 'open' || i.status === 'skipped');
  const resolved = items.length - open.length;
  const firstOpen = items.find((i) => i.status === 'open') ?? items.find((i) => i.status === 'skipped');
  const activeId =
    state.activeIssueId && open.some((i) => i.issue.id === state.activeIssueId)
      ? state.activeIssueId
      : (firstOpen?.issue.id ?? null);

  const billable = dayTotal(state.entries, YESTERDAY, now);
  const was = dayTotal(initialEntries, YESTERDAY, now);
  const twice = doubleCounted(state.entries, YESTERDAY, now);

  return (
    <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <Group px="lg" py="sm" justify="space-between" style={{ borderBottom: '1px solid var(--t-border)' }}>
        <Button variant="subtle" color="gray" leftSection={<IconArrowLeft size={16} />} onClick={() => state.setView('calendar')}>
          Calendar
        </Button>
        <Text fw={600} size="lg">
          Review yesterday · Mon 14 Dec
        </Text>
        <Group gap="sm" w={200} justify="flex-end">
          <Text size="sm" c="dimmed">
            {resolved} of {items.length} resolved
          </Text>
          <Progress value={items.length ? (resolved / items.length) * 100 : 100} w={70} size="sm" />
        </Group>
      </Group>

      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', display: 'flex', gap: 28, padding: '20px 24px' }}>
        <Paper p="md" withBorder bg="var(--t-bg)" style={{ flexShrink: 0, alignSelf: 'flex-start' }}>
          <ReviewTimeline
            entries={state.entries}
            openIssues={open.map((i) => i.issue)}
            activeIssueId={activeId}
            preview={state.preview}
            now={now}
          />
        </Paper>

        <Stack gap="sm" style={{ flex: 1, minWidth: 340, maxWidth: 620 }}>
          <Text size="sm" c="dimmed">
            Nothing changes until you apply. Every fix can be undone.
          </Text>
          {items.length === 0 && (
            <Paper p="md" withBorder>
              <Text>Nothing to review: yesterday looks right.</Text>
            </Paper>
          )}
          {items.map((item) =>
            item.issue.id === activeId ? (
              <ActiveCard key={item.issue.id} item={item} now={now} />
            ) : (
              <CollapsedCard key={item.issue.id} item={item} />
            ),
          )}
        </Stack>
      </div>

      <Group px="lg" py="sm" justify="space-between" style={{ borderTop: '1px solid var(--t-border)' }} wrap="nowrap">
        <Group gap="md" align="baseline" wrap="nowrap">
          <Text size="sm" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
            Billable to Lumen Studio
          </Text>
          {Math.round(was) !== Math.round(billable) && (
            <Text size="md" c="dark.3" td="line-through" style={{ whiteSpace: 'nowrap' }}>
              {fmtDur(was)}
            </Text>
          )}
          <Text fz={24} fw={700} style={{ whiteSpace: 'nowrap' }}>
            {fmtDur(billable)}
          </Text>
          {twice > 0.5 && (
            <Text size="sm" c="var(--t-warn)" style={{ whiteSpace: 'nowrap' }}>
              incl. {fmtDur(twice)} counted twice
            </Text>
          )}
          <Text size="sm" c="dimmed" style={{ whiteSpace: 'nowrap' }} visibleFrom="xl">
            · planned {fmtDur(plannedTotal(planBlocks, YESTERDAY))}
          </Text>
        </Group>
        <Group gap="sm" wrap="nowrap">
          {open.length > 0 && (
            <Text size="sm" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
              {open.length} open · stays flagged on Mon
            </Text>
          )}
          {state.changes.length + state.dismissed.length > 0 && (
            <Button variant="subtle" color="gray" onClick={state.undoAll}>
              Undo all
            </Button>
          )}
          <Button variant={open.length ? 'default' : 'filled'} onClick={() => state.setView('done')}>
            Finish review
          </Button>
        </Group>
      </Group>
    </div>
  );
}

function issueTitle(issue: Issue) {
  switch (issue.kind) {
    case 'runaway':
      return issue.running
        ? `Timer still running since ${fmtClock(issue.start)} yesterday`
        : `Timer ran ${fmtDur(issue.end - issue.start)}`;
    case 'overlap':
      return `Two logs overlap for ${fmtDur(issue.end - issue.start)}`;
    case 'gap':
      return `Nothing logged ${fmtClock(issue.start)}–${fmtClock(issue.end)}`;
  }
}

const NUM: Record<Issue['kind'], string> = { runaway: '1', overlap: '2', gap: '3' };

function CollapsedCard({ item }: { item: ReviewItem }) {
  const undoChange = useStore((s) => s.undoChange);
  const restoreIssue = useStore((s) => s.restoreIssue);
  const setActiveIssue = useStore((s) => s.setActiveIssue);
  const { issue, status, change } = item;

  return (
    <Paper p="sm" px="md" withBorder>
      <Group justify="space-between" wrap="nowrap">
        <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
          {status === 'fixed' || status === 'dismissed' ? (
            <ThemeIcon radius="xl" size={24}>
              <IconCheck size={14} />
            </ThemeIcon>
          ) : (
            <ThemeIcon radius="xl" size={24} color="dark.4">
              {status === 'skipped' ? <IconPlayerSkipForward size={12} /> : NUM[issue.kind]}
            </ThemeIcon>
          )}
          <Text size="sm" style={{ minWidth: 0 }}>
            {status === 'fixed' && change ? (
              <>
                <b>{change.label}</b>
                <span style={{ color: 'var(--t-dim)' }}> · {change.detail}</span>
                {change.device === 'phone' && <span style={{ color: 'var(--t-dim)' }}> · on phone</span>}
              </>
            ) : status === 'dismissed' ? (
              <>
                <b>{issue.kind === 'gap' ? 'Marked as a break' : 'Marked as right'}</b>
                <span style={{ color: 'var(--t-dim)' }}> · {issueTitle(issue)}</span>
              </>
            ) : (
              <>
                <b>{issueTitle(issue)}</b>
                {status === 'skipped' && <span style={{ color: 'var(--t-dim)' }}> · skipped</span>}
              </>
            )}
          </Text>
        </Group>
        {status === 'fixed' && change && (
          <Button variant="subtle" size="compact-sm" onClick={() => undoChange(change.id)}>
            Undo
          </Button>
        )}
        {status === 'dismissed' && (
          <Button variant="subtle" size="compact-sm" onClick={() => restoreIssue(issue.id)}>
            Reopen
          </Button>
        )}
        {(status === 'skipped' || status === 'open') && (
          <Button variant="subtle" size="compact-sm" onClick={() => setActiveIssue(issue.id)}>
            Review
          </Button>
        )}
      </Group>
    </Paper>
  );
}

function CardShell({ issue, reason, children }: { issue: Issue; reason: React.ReactNode; children: React.ReactNode }) {
  return (
    <Paper p="lg" withBorder style={{ borderColor: 'var(--t-pink)', borderWidth: 1.5 }}>
      <Stack gap="md">
        <Group gap="sm" wrap="nowrap" align="flex-start">
          <ThemeIcon radius="xl" size={26} color="yellow.4" c="#131213" style={{ background: 'var(--t-warn)' }}>
            {NUM[issue.kind]}
          </ThemeIcon>
          <div>
            <Text fw={600} size="lg">
              {issueTitle(issue)}
            </Text>
            <Text size="sm" c="dimmed" mt={4} style={{ lineHeight: 1.5 }}>
              {reason}
            </Text>
          </div>
        </Group>
        {children}
      </Stack>
    </Paper>
  );
}

function Option({ value, label, suggested }: { value: string; label: React.ReactNode; suggested?: boolean }) {
  return (
    <Radio.Card value={value} p="sm" radius="md" style={{ borderColor: 'var(--t-border)' }}>
      <Group wrap="nowrap" gap="sm">
        <Radio.Indicator />
        <Text component="span" size="sm" style={{ flex: 1 }}>
          {label}
        </Text>
        {suggested && (
          <Badge size="sm" variant="light">
            Suggested
          </Badge>
        )}
      </Group>
    </Radio.Card>
  );
}

function ActiveCard({ item, now }: { item: ReviewItem; now: number }) {
  if (item.issue.kind === 'runaway') return <RunawayCard issue={item.issue} now={now} />;
  if (item.issue.kind === 'overlap') return <OverlapCard issue={item.issue} />;
  return <GapCard issue={item.issue} />;
}

function Actions({ onApply, applyLabel, issue, rightLabel }: { onApply: () => void; applyLabel: string; issue: Issue; rightLabel?: string }) {
  const skipIssue = useStore((s) => s.skipIssue);
  const dismissIssue = useStore((s) => s.dismissIssue);
  return (
    <Group gap="sm">
      <Button size="md" onClick={onApply}>
        {applyLabel}
      </Button>
      <Button size="md" variant="default" onClick={() => skipIssue(issue.id)}>
        Skip for now
      </Button>
      {rightLabel && (
        <Anchor component="button" size="sm" ml="auto" onClick={() => dismissIssue(issue)}>
          {rightLabel}
        </Anchor>
      )}
    </Group>
  );
}

function RunawayCard({ issue, now }: { issue: RunawayIssue; now: number }) {
  const entries = useStore((s) => s.entries);
  const applyFix = useStore((s) => s.applyFix);
  const setPreview = useStore((s) => s.setPreview);
  const [choice, setChoice] = useState('suggested');
  const [custom, setCustom] = useState(fmtClock(issue.suggestedEnd));

  const customEnd = parseClock(custom);
  const end =
    choice === 'suggested'
      ? issue.suggestedEnd
      : choice === 'later'
        ? issue.suggestedEnd + 30
        : customEnd !== null && customEnd > issue.start
          ? customEnd
          : null;
  const fix = end !== null ? stopFix(issue, entries, end) : null;
  const minuteNow = Math.floor(now);

  useEffect(() => {
    setPreview(fix ? { remove: fix.before.map((e) => e.id), add: fix.after } : null);
  }, [end, minuteNow]);

  return (
    <CardShell
      issue={issue}
      reason={
        <>
          It has run {fmtDur(issue.end - issue.start)}.{' '}
          {issue.basis === 'event'
            ? `Your calendar event "${issue.basisTitle}" ended at ${fmtClock(issue.suggestedEnd)}.`
            : `Your planned block ended at ${fmtClock(issue.suggestedEnd)}.`}
        </>
      }
    >
      <Radio.Group value={choice} onChange={setChoice}>
        <Stack gap="xs">
          <Option
            value="suggested"
            suggested
            label={
              <>
                <b>Stop at {fmtClock(issue.suggestedEnd)}</b>, {basisPhrase(issue)} · {fmtDur(issue.suggestedEnd - issue.start)}
              </>
            }
          />
          <Option value="later" label={<>Stop at {fmtClock(issue.suggestedEnd + 30)} · {fmtDur(issue.suggestedEnd + 30 - issue.start)}</>} />
          <Option value="custom" label="Stop at another time" />
        </Stack>
      </Radio.Group>
      {choice === 'custom' && (
        <TextInput
          size="sm"
          w={140}
          type="time"
          label="Stop time"
          value={custom}
          onChange={(ev) => setCustom(ev.currentTarget.value)}
          error={end === null ? `After ${fmtClock(issue.start)}` : undefined}
        />
      )}
      <Actions
        issue={issue}
        applyLabel={end !== null ? `Stop at ${fmtClock(end)}` : 'Stop'}
        onApply={() => fix && applyFix({ ...fix, device: 'web' })}
        rightLabel="It really ran this long"
      />
    </CardShell>
  );
}

function OverlapCard({ issue }: { issue: OverlapIssue }) {
  const entries = useStore((s) => s.entries);
  const applyFix = useStore((s) => s.applyFix);
  const dismissIssue = useStore((s) => s.dismissIssue);
  const setPreview = useStore((s) => s.setPreview);
  const [choice, setChoice] = useState(issue.sameWork ? 'merge' : 'trim');
  const a = entries.find((e) => e.id === issue.aId);
  const b = entries.find((e) => e.id === issue.bId);
  const merge = mergeFix(issue, entries);
  const trim = trimFix(issue, entries);
  const fix = choice === 'merge' ? merge : choice === 'trim' ? trim : null;

  useEffect(() => {
    setPreview(fix ? { remove: fix.before.map((e) => e.id), add: fix.after } : null);
  }, [choice]);

  const merged = merge?.after[0];
  return (
    <CardShell
      issue={issue}
      reason={
        issue.sameWork ? (
          <>
            Same client and description, one logged on the {a?.source} and one on your {b?.source}. It looks like the
            same work tracked twice, so Lumen Studio would be billed for {fmtClock(issue.start)}–{fmtClock(issue.end)} twice.
          </>
        ) : (
          <>These two logs cover the same minutes, so that time would be billed twice.</>
        )
      }
    >
      <Radio.Group value={choice} onChange={setChoice}>
        <Stack gap="xs">
          {merged && merged.end !== null && (
            <Option
              value="merge"
              suggested={issue.sameWork}
              label={
                <>
                  <b>Merge into one:</b> {fmtClock(merged.start)}–{fmtClock(merged.end)} · {fmtDur(merged.end - merged.start)}
                </>
              }
            />
          )}
          {trim && (
            <Option
              value="trim"
              suggested={!issue.sameWork}
              label={<>Keep the first, trim the second to {trim.detail.replace('now ', '')}</>}
            />
          )}
          <Option
            value="keep"
            label={
              <>
                Keep both as they are <span style={{ color: 'var(--t-warn)' }}>(bills {fmtDur(issue.end - issue.start)} twice)</span>
              </>
            }
          />
        </Stack>
      </Radio.Group>
      <Actions
        issue={issue}
        applyLabel={choice === 'merge' ? 'Apply merge' : choice === 'trim' ? 'Apply trim' : 'Keep both'}
        onApply={() => (fix ? applyFix({ ...fix, device: 'web' }) : dismissIssue(issue))}
        rightLabel="This is right, don't flag"
      />
    </CardShell>
  );
}

function GapCard({ issue }: { issue: GapIssue }) {
  const applyFix = useStore((s) => s.applyFix);
  const dismissIssue = useStore((s) => s.dismissIssue);
  const skipIssue = useStore((s) => s.skipIssue);
  const setPreview = useStore((s) => s.setPreview);
  const [answer, setAnswer] = useState<'all' | 'part' | null>(null);
  const [from, setFrom] = useState(fmtClock(issue.start));
  const [to, setTo] = useState(fmtClock(Math.min(issue.start + 60, issue.end)));

  const fromM = parseClock(from);
  const toM = parseClock(to);
  const partValid = fromM !== null && toM !== null && fromM >= issue.start && toM <= issue.end && toM > fromM;
  const fix =
    answer === 'all' ? fillFix(issue, issue.start, issue.end) : answer === 'part' && partValid ? fillFix(issue, fromM!, toM!) : null;

  useEffect(() => {
    setPreview(fix ? { remove: [], add: fix.after } : null);
  }, [answer, from, to]);

  return (
    <CardShell
      issue={issue}
      reason={
        <>
          Your plan had {issue.planTitle.toLowerCase()} for {issue.client} here. Only you know this one: were you working?
        </>
      }
    >
      <Group gap="xs">
        <Button variant={answer === 'all' ? 'filled' : 'default'} radius="xl" onClick={() => setAnswer('all')}>
          Yes, all {fmtDur(issue.end - issue.start)}
        </Button>
        <Button variant={answer === 'part' ? 'filled' : 'default'} radius="xl" onClick={() => setAnswer('part')}>
          Part of it…
        </Button>
        <Button variant="default" radius="xl" onClick={() => dismissIssue(issue)}>
          No, it was a break
        </Button>
      </Group>
      {answer === 'part' && (
        <Group gap="xs" align="flex-end">
          <TextInput type="time" label="From" size="sm" w={110} value={from} onChange={(ev) => setFrom(ev.currentTarget.value)} />
          <TextInput type="time" label="To" size="sm" w={110} value={to} onChange={(ev) => setTo(ev.currentTarget.value)} />
          {!partValid && (
            <Text size="xs" c="var(--t-warn)" pb={8}>
              Pick a range inside {fmtClock(issue.start)}–{fmtClock(issue.end)}
            </Text>
          )}
        </Group>
      )}
      <Group gap="sm">
        <Button size="md" disabled={!fix} onClick={() => fix && applyFix({ ...fix, device: 'web' })}>
          {fix ? `Add ${fmtClock(fix.after[0].start)}–${fmtClock(fix.after[0].end ?? 0)} as ${issue.planTitle}` : 'Add time'}
        </Button>
        <Button size="md" variant="default" onClick={() => skipIssue(issue.id)}>
          Skip for now
        </Button>
      </Group>
    </CardShell>
  );
}
