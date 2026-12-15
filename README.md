# toggl-assignment

**Review yesterday**: a working prototype for fixing a messy day in Toggl Track, on the web and the phone.

A freelancer on day two opens Toggl on their laptop. Yesterday has a timer still running since 16:30, two logs that overlap, and two hours with nothing logged inside planned client time. The prototype lets them catch the running timer before it gets locked in, review yesterday one issue at a time, and see the phone show the same corrected record.

## Run it

```bash
npm install
npm run dev
```

The laptop (web) and the phone are rendered side by side and share one state, so a change on one shows on the other. **Reset scenario** in the top bar restores the starting data. The clock starts at Tue 15 Dec, 09:12 and ticks in real time.

## Things to try

1. **Stop the running timer** from the top bar. Because it started yesterday, Toggl asks first and suggests stopping at 17:00, when the call's calendar event ended.
2. **Start today's work** from the ▶ on Tuesday's "Onboarding deck" block or from the sidebar. Starting a timer would end yesterday's at the current time, so the same question comes up first.
3. **Review yesterday** from the banner or the "3 issues" warning on Monday's header:
   - each issue comes with a suggested fix that you can preview on the timeline before applying;
   - the gap is asked as a question rather than suggested;
   - every fix can be undone, and any issue can be marked as right;
   - you can finish with issues skipped: they stay flagged on that day.
4. **Watch the phone** update after each fix on the web, or stop the timer from the phone and watch the web update.

## How it's built

- React 19, TypeScript, Vite
- [Mantine](https://mantine.dev) as the component library, themed with colours, type and radii sampled from Toggl's web app
- Zustand for the state shared by web and phone
- Tabler icons

```
src/
  data/scenario.ts     fake entries, planned blocks and calendar events
  lib/issues.ts        detection: runaway timer, overlap, unlogged planned time
  lib/fixes.ts         fixes as before/after entry sets, so each can be undone
  store.ts             shared state, simulated clock, review list
  web/                 laptop: calendar, top bar catch, review, done
  phone/               phone: timer, day lists, sync notice
```

## Assumptions

- One client (Lumen Studio) and one timezone; every entry is billable.
- Google Calendar is connected, and the call is a calendar event. Without an event, the suggestion falls back to the end of the planned block.
- Detection thresholds:
  - a timer is flagged when it runs 30+ minutes past its event or planned block, or crosses midnight;
  - overlaps over 1 minute are flagged;
  - unlogged stretches of 30+ minutes inside planned time are flagged.
- Sync between devices is immediate, with a short simulated delay on the phone.

## Not built

- Flagging overlaps while logging.
- Delivering the phone nudge (only the opt-in is shown).
- Conflicts when the phone is offline while the web is fixing the same entry.
- Editing on the phone.
- Days with several clients.
